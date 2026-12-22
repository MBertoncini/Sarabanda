const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const fs = require('fs');
const crypto = require('crypto');
const QRCode = require('qrcode');

const PORT = Number(process.env.PORT) || 3000;

// Con l'eseguibile le cartelle stanno accanto al file .exe, altrimenti accanto a server.js
const BASE = process.pkg ? path.dirname(process.execPath) : __dirname;
const DIR = {
    public: path.join(BASE, 'public'),
    gif: path.join(BASE, 'GIF'),
    pixel: path.join(BASE, 'GIF', 'pixel'), // versioni leggere, create da "npm run gif"
    sounds: path.join(BASE, 'Sounds'),
    hints: path.join(BASE, 'Hint')
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 4e6, // la scaletta di chi ha migliaia di canzoni; le foto hanno un limite loro
    // Accetta solo le pagine servite da questo server
    allowRequest: (req, done) => {
        const origin = req.headers.origin;
        let ok = true;
        if (origin) {
            try { ok = new URL(origin).host === req.headers.host; } catch { ok = false; }
        }
        done(null, ok);
    }
});

// ---------------------------------------------------------------- file

const IMAGE = /\.(gif|png|jpe?g|webp)$/i;
const AUDIO = /\.(mp3|wav|ogg|m4a)$/i;

function listFiles(dir, filter) {
    try {
        return fs.readdirSync(dir).filter(f => filter.test(f));
    } catch {
        return [];
    }
}

const baseName = f => f.replace(/\.[^.]+$/, '');

// id avatar (nome senza estensione) -> file da servire; la versione leggera ha la precedenza
function avatarMap() {
    const map = new Map();
    for (const f of listFiles(DIR.gif, IMAGE)) map.set(baseName(f), path.join(DIR.gif, f));
    for (const f of listFiles(DIR.pixel, IMAGE)) map.set(baseName(f), path.join(DIR.pixel, f));
    return map;
}

function readHints(file, fallback) {
    try {
        const list = fs.readFileSync(path.join(DIR.hints, file), 'utf8')
            .split(/[,\n]/).map(s => s.trim()).filter(Boolean);
        if (list.length) return list;
    } catch { /* il file è facoltativo */ }
    return fallback;
}

// Usati solo se i file in Hint/ mancano o sono vuoti
const DEFAULT_TEAMS = ['I Piccioni', 'Le Tegole', 'Gli Armadi', 'I Telefoni', 'Le Sedie', 'I Termosifoni'];
const DEFAULT_MEMBERS = ['Marco', 'Giulia', 'Andrea', 'Francesca', 'Luca', 'Chiara'];

const shuffle = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);

app.use(express.static(DIR.public));
app.use('/Sounds', express.static(DIR.sounds));

// Foto delle squadre: solo in memoria, spariscono con la squadra o a fine partita
const PHOTO_PREFIX = 'foto:';
const PHOTO_SIZE = 128;

function isPhoto(data) {
    return Buffer.isBuffer(data) && data.length > 33 && data.length <= 150_000 &&
        data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) &&
        data.readUInt32BE(16) === PHOTO_SIZE && data.readUInt32BE(20) === PHOTO_SIZE;
}

app.get('/avatar/:id', (req, res) => {
    if (req.params.id.startsWith(PHOTO_PREFIX)) {
        const photo = findTeam(req.params.id.slice(PHOTO_PREFIX.length))?.photo;
        if (!photo) return res.sendStatus(404);
        return res.set({ 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' }).type('png').send(photo);
    }
    const file = avatarMap().get(req.params.id);
    if (!file) return res.sendStatus(404);
    res.sendFile(file, { maxAge: '1h' });
});

app.get('/api/options', (req, res) => {
    res.json({
        avatars: [...avatarMap().keys()],
        sounds: listFiles(DIR.sounds, AUDIO),
        teamNames: readHints('nomi_squadre.txt', DEFAULT_TEAMS),
        membersHint: shuffle(readHints('nomi_membri.txt', DEFAULT_MEMBERS)).slice(0, 3).join(', ')
    });
});

// ---------------------------------------------------------------- rete e QR

// Indirizzi IPv4 locali, con le schede virtuali (WSL, VirtualBox, VPN...) in fondo
function localAddresses() {
    const virtual = /virtual|vmware|vethernet|wsl|docker|hyper-v|vpn|tailscale|zerotier|tun|tap/i;
    const found = [];
    for (const [name, list] of Object.entries(os.networkInterfaces())) {
        for (const i of list) {
            if (i.family === 'IPv4' && !i.internal) found.push({ name, address: i.address });
        }
    }
    const rank = i => (virtual.test(i.name) ? 10 : 0) + (i.address.startsWith('169.254.') ? 5 : 0) +
        (i.address.startsWith('192.168.') ? 0 : 1);
    return found.sort((a, b) => rank(a) - rank(b));
}

const joinUrl = address => `http://${address}:${PORT}/mobile.html`;

const judgeUrl = address => `http://${address}:${PORT}/?k=${JUDGE_KEY}`;

// Un QR per ogni rete del PC
function links(toUrl) {
    return localAddresses().map(({ name, address }) => {
        const url = toUrl(address);
        const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
        return { name, url, size: modules.size, bits: Array.from(modules.data, Number).join('') };
    });
}

app.get('/api/join', (req, res) => res.json(links(joinUrl)));

// ---------------------------------------------------------------- stato del gioco

// Il PC che ospita il server è sempre giudice; da un altro dispositivo serve questo codice
const JUDGE_KEY = process.env.JUDGE_KEY || crypto.randomBytes(3).toString('hex');

const newId = (bytes = 8) => crypto.randomBytes(bytes).toString('hex');

// phase: idle     buzzer spenti
//        open     musica in corso, ci si può prenotare
//        booked   una squadra sta rispondendo
//        revealed titolo svelato, buzzer spenti
// reached: obiettivi già raggiunti, punti -> id della squadra arrivata per prima
const freshGame = () => ({ active: false, phase: 'idle', bookedId: null, excluded: new Set(), title: null, teams: [], reached: new Map() });
let game = freshGame();

// Le regole sopravvivono alla fine della partita. Finché sono null valgono quelle salvate sul PC.
let rules = null;

function cleanRules(data) {
    const goals = (Array.isArray(data.goals) ? data.goals : []).filter(n => Number.isInteger(n) && n > 0 && n <= 999);
    return {
        system: data.system === 'full' ? 'full' : 'classic',
        timer: Boolean(data.timer),
        retry: Boolean(data.retry),
        goals: [...new Set(goals)].sort((a, b) => a - b).slice(0, 10)
    };
}

function publicState() {
    return {
        active: game.active,
        phase: game.phase,
        bookedId: game.bookedId,
        excluded: [...game.excluded],
        title: game.title,
        rules,
        reached: [...game.reached.keys()],
        teams: game.teams.map(({ id, name, members, avatar, sound, score, socketId }) =>
            ({ id, name, members, avatar, sound, score, connected: socketId !== null }))
    };
}

const broadcast = () => io.emit('state', publicState());
const findTeam = id => game.teams.find(t => t.id === id);

function cleanText(value, max) {
    return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

// Collega un telefono a una squadra; se la squadra era aperta altrove, vince l'ultimo arrivato
function attach(socket, team) {
    const old = team.socketId && team.socketId !== socket.id && io.sockets.sockets.get(team.socketId);
    team.socketId = socket.id;
    socket.data.teamId = team.id;
    if (old) {
        old.data.teamId = null;
        old.emit('replaced');
        old.disconnect(true);
    }
    socket.emit('joined', { teamId: team.id, token: team.token });
    broadcast();
}

function removeTeam(id) {
    const team = findTeam(id);
    if (!team) return;
    game.teams = game.teams.filter(t => t !== team);
    game.excluded.delete(id);
    if (game.bookedId === id) {
        game.bookedId = null;
        game.phase = game.title ? 'revealed' : 'idle';
    }
    const socket = team.socketId && io.sockets.sockets.get(team.socketId);
    if (socket) {
        socket.data.teamId = null;
        socket.emit('left', { message: 'Il giudice ha tolto la squadra dal gioco.' });
    }
    broadcast();
}

// ---------------------------------------------------------------- obiettivi

const SHOWS = ['freddie', 'michael', 'bowie', 'angus', 'celentano', 'carra'];
let showBag = [];

// Dopo ogni punto guadagnato: chi arriva per primo a un obiettivo si prende lo spettacolo
function checkGoals(team, delay) {
    const fresh = (rules?.goals ?? []).filter(g => team.score >= g && !game.reached.has(g));
    if (!fresh.length) return;
    fresh.forEach(g => game.reached.set(g, team.id));
    if (!showBag.length) showBag = shuffle(SHOWS); // niente repliche finché non sono passati tutti
    const points = fresh.at(-1);
    io.emit('celebrate', {
        name: team.name, avatar: team.avatar, points, delay,
        show: showBag.pop(), encore: points === rules.goals.at(-1)
    });
}

// ---------------------------------------------------------------- palco

// Un solo giudice alla volta ha le canzoni e fa suonare la musica: il palco, di solito il PC.
// Gli altri giudici sono telecomandi: vedono quello che pubblica il palco e gli mandano i comandi.
const noStage = () => ({ id: null, client: null, info: null, songs: [] });
let stage = noStage();

const broadcastStage = () => io.to('judge').emit('stage', { id: stage.id, info: stage.info });
const broadcastSongs = () => io.to('judge').emit('songs', stage.songs);

function takeStage(socket) {
    stage = { ...noStage(), id: socket.id, client: socket.handshake.auth.client };
    broadcastStage();
}

const stageEvents = {
    take_stage(socket) {
        if (!stage.id) takeStage(socket);
    },
    stage_info(socket, data) {
        if (socket.id !== stage.id) return;
        stage.info = data;
        broadcastStage();
    },
    stage_songs(socket, data) {
        if (socket.id !== stage.id || !Array.isArray(data.songs)) return;
        stage.songs = data.songs;
        broadcastSongs();
    },
    stage_say(socket, data) {
        if (socket.id === stage.id) socket.to('judge').emit('say', { message: cleanText(data.message, 200) });
    },
    command(socket, data) {
        if (stage.id) io.to(stage.id).emit('command', data);
        else socket.emit('say', { message: 'Il PC con la musica non è collegato.' });
    }
};

// ---------------------------------------------------------------- telefoni

const phoneEvents = {
    register(socket, data) {
        if (socket.data.teamId) return;
        const fail = message => socket.emit('problem', { message });
        const name = cleanText(data.name, 24);
        const members = cleanText(data.members, 80);
        const avatars = [...avatarMap().keys()];
        const sounds = listFiles(DIR.sounds, AUDIO);

        if (!name) return fail('Scrivi il nome della squadra.');
        if (game.teams.some(t => t.name.toLowerCase() === name.toLowerCase())) {
            return fail('C\'è già una squadra con questo nome.');
        }
        const photo = data.photo ? data.photo : null;
        if (photo && !isPhoto(photo)) return fail('Foto non valida, riprova a scattarla.');
        if (!photo && avatars.length && !avatars.includes(data.avatar)) return fail('Scegli un\'immagine.');
        if (sounds.length && !sounds.includes(data.sound)) return fail('Scegli un suono.');

        // Doppioni ammessi solo quando le scelte libere sono finite
        const taken = (key, all) => {
            const used = new Set(game.teams.map(t => t[key]));
            return used.has(data[key]) && all.some(x => !used.has(x));
        };
        if (!photo && taken('avatar', avatars)) return fail('Immagine appena presa da un\'altra squadra.');
        if (taken('sound', sounds)) return fail('Suono appena preso da un\'altra squadra.');

        const id = newId(4);
        const team = {
            id, token: newId(16), name, members, photo,
            avatar: photo ? PHOTO_PREFIX + id : avatars.length ? data.avatar : null,
            sound: sounds.length ? data.sound : null,
            score: 0, socketId: null
        };
        game.teams.push(team);
        attach(socket, team);
        console.log(`Squadra registrata: ${name}`);
    },

    // Rientro automatico: il telefono conserva il token segreto della squadra
    rejoin(socket, data) {
        const team = typeof data.token === 'string' && game.teams.find(t => t.token === data.token);
        if (!team) return socket.emit('left', {});
        attach(socket, team);
    },

    // Rientro da un altro telefono: decide il giudice
    claim(socket, data) {
        const team = findTeam(data.teamId);
        if (!team || team.socketId || socket.data.teamId) return;
        socket.data.claim = team.id;
        io.to('judge').emit('claim', { socketId: socket.id, teamId: team.id, name: team.name });
    },

    buzz(socket) {
        const team = findTeam(socket.data.teamId);
        if (!team || game.phase !== 'open' || game.excluded.has(team.id)) return;
        game.phase = 'booked';
        game.bookedId = team.id;
        broadcast();
    }
};

// ---------------------------------------------------------------- giudice

const judgeEvents = {
    start() {
        game.active = true;
    },
    new_round() {
        game.phase = 'idle';
        game.bookedId = null;
        game.title = null;
        game.excluded.clear();
        io.emit('celebrate_end');
    },
    open() {
        if (game.phase === 'idle') game.phase = 'open';
    },
    close() {
        if (game.phase === 'open') game.phase = 'idle';
    },
    reveal(data) {
        game.title = cleanText(data.title, 200) || '???';
        if (game.phase !== 'booked') game.phase = 'revealed';
    },
    answer(data) {
        const team = findTeam(game.bookedId);
        if (!team || !Number.isInteger(data.delta)) return;
        team.score += data.delta;
        if (data.exclude) game.excluded.add(team.id);
        game.bookedId = null;
        game.phase = game.title ? 'revealed' : 'idle';
        checkGoals(team, 3000); // prima si legge il titolo
    },
    adjust(data) {
        const team = findTeam(data.teamId);
        if (!team || !Number.isInteger(data.delta)) return;
        team.score += data.delta;
        // Punto dato per errore e tolto: l'obiettivo torna in palio
        for (const [goal, id] of game.reached) {
            if (id === team.id && data.delta < 0 && team.score < goal) game.reached.delete(goal);
        }
        checkGoals(team, 0);
    },
    rules(data) {
        rules = cleanRules(data);
        for (const goal of game.reached.keys()) if (!rules.goals.includes(goal)) game.reached.delete(goal);
        // Un obiettivo aggiunto a partita iniziata e già superato non è più in palio
        const leader = [...game.teams].sort((a, b) => b.score - a.score)[0];
        for (const goal of rules.goals) if (leader?.score >= goal && !game.reached.has(goal)) game.reached.set(goal, leader.id);
    },
    celebrate_end() {
        io.emit('celebrate_end');
    },
    judge_links() {
        return links(judgeUrl);
    },
    remove(data) {
        removeTeam(data.teamId);
    },
    claim_reply(data) {
        const socket = io.sockets.sockets.get(data.socketId);
        const team = socket && findTeam(socket.data.claim);
        io.to('judge').emit('claim_done', { socketId: data.socketId });
        if (!socket) return;
        socket.data.claim = null;
        if (!data.ok || !team || team.socketId) {
            return socket.emit('problem', { message: 'Il giudice non ha confermato il rientro.' });
        }
        team.token = newId(16);
        attach(socket, team);
    },
    reset() {
        game = freshGame();
        for (const s of io.sockets.sockets.values()) s.data.teamId = null;
        io.emit('celebrate_end');
        io.emit('left', { message: 'Partita finita. Grazie per aver giocato!' });
    }
};

const isLocal = socket => /^(::1|127\.|::ffff:127\.)/.test(socket.handshake.address);

function isJudge(socket) {
    const { role, key } = socket.handshake.auth || {};
    return role === 'judge' && (isLocal(socket) || key === JUDGE_KEY);
}

// Un messaggio malformato non deve mai far cadere il server
function listen(socket, event, handler) {
    socket.on(event, (data, ack) => {
        let result;
        try {
            result = handler(data && typeof data === 'object' ? data : {});
        } catch (err) {
            console.error(`Errore gestendo "${event}":`, err);
        }
        if (typeof ack === 'function') ack(result ?? publicState());
    });
}

io.on('connection', socket => {
    if (isJudge(socket)) {
        socket.join('judge');
        for (const [event, handler] of Object.entries(judgeEvents)) {
            listen(socket, event, data => { const result = handler(data); broadcast(); return result; });
        }
        for (const [event, handler] of Object.entries(stageEvents)) {
            listen(socket, event, data => handler(socket, data));
        }
        // Il PC sale sul palco da solo se è libero; chi c'era già lo riprende quando torna la rete
        const { client, stage: wasStage } = socket.handshake.auth;
        if (stage.id ? client && client === stage.client : isLocal(socket) || wasStage) takeStage(socket);
        socket.emit('stage', { id: stage.id, info: stage.info });
        socket.emit('songs', stage.songs);
        if (!isLocal(socket)) socket.to('judge').emit('judge_joined');
    } else if (socket.handshake.auth?.role === 'judge') {
        socket.emit('not_judge');
    } else {
        for (const [event, handler] of Object.entries(phoneEvents)) {
            listen(socket, event, data => handler(socket, data));
        }
    }
    socket.emit('state', publicState());

    socket.on('disconnect', () => {
        if (socket.id === stage.id) {
            stage = noStage();
            broadcastStage();
            broadcastSongs();
        }
        const team = findTeam(socket.data.teamId);
        if (team && team.socketId === socket.id) {
            team.socketId = null;
            broadcast();
        }
    });
});

// ---------------------------------------------------------------- avvio

server.on('error', err => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\nLa porta ${PORT} è già occupata: Sarabanda è forse già aperto in un'altra finestra?\n`);
    } else {
        console.error(err);
    }
    // Lascia leggere il messaggio a chi ha aperto l'eseguibile con un doppio click
    setTimeout(() => process.exit(1), process.pkg ? 15000 : 0);
});

server.listen(PORT, async () => {
    const [first] = localAddresses();
    console.log('\n--- SARABANDA ---\n');
    console.log(`Giudice, su questo PC:       http://localhost:${PORT}`);
    if (!first) return console.log('\nNessuna rete trovata: collega il PC al WiFi e riavvia.');
    console.log(`Giudice, da un altro device: ${judgeUrl(first.address)}`);
    console.log(`Squadre, dal telefono:       ${joinUrl(first.address)}\n`);
    console.log(await QRCode.toString(joinUrl(first.address), { type: 'terminal', small: true }));
});
