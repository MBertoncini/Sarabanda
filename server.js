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
    maxHttpBufferSize: 2e5, // la foto di una squadra pesa qualche decina di KB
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

// Al massimo 24 caratteri, come il campo del telefono
const DEFAULT_TEAMS = [
    'Duran Durum', 'Dire Stretti', 'Jovanotti in Bianco', 'Gianna e i 7 Nannini', 'Mina Vagante', 'Rettore Magnifico',
    'Ramazzotti e Ghiaccio', 'Elodie et Impera', 'Mahmood Swings', 'Ultimo Senza Ascensore', 'Lucio Dalla A alla Z',
    'Battiato ma Non Vinto', 'La Pausini Caffè', 'Nomadi Digitali', 'Max Pezzi di Ricambio', 'Tiziano Ferro da Stiro',
    'Måneskin Care', 'Guns N\' Rosé', 'Red Hot Chili Pecorino', 'Pink Freud', 'Rolling Scones', 'Spritz Girls',
    'Daft Pranzo', 'Fritto Fighters', 'Depeche Moda Uomo', 'Annalisa dei Conti', 'Ricchi, Poveri e Tirchi',
    'Elio e le Storie Stese', 'Bee Gin Tonic', 'Zucchero a Velo', 'Matia Bazar Cinese', 'Backstreet Bolliti'
];
const DEFAULT_MEMBERS = ['Ale, Vale e un imbucato', 'Noi tre e il cane', 'Teo e chi passava di lì', 'Sara, Edo e lo stonato',
    'I soliti, più uno bravo', 'Due che sanno, due no'];

const shuffle = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);

// Dal file si pescano tre nomi, dall'elenco di serie una frase già pronta
function membersHint() {
    const custom = readHints('nomi_membri.txt', null);
    return custom ? shuffle(custom).slice(0, 3).join(', ') : shuffle(DEFAULT_MEMBERS)[0];
}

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
        membersHint: membersHint()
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

app.get('/api/join', (req, res) => {
    res.json(localAddresses().map(({ name, address }) => {
        const { modules } = QRCode.create(joinUrl(address), { errorCorrectionLevel: 'M' });
        return { name, url: joinUrl(address), size: modules.size, bits: Array.from(modules.data, Number).join('') };
    }));
});

// ---------------------------------------------------------------- stato del gioco

// Il PC che ospita il server è sempre giudice; da un altro dispositivo serve questo codice
const JUDGE_KEY = process.env.JUDGE_KEY || crypto.randomBytes(3).toString('hex');

const newId = (bytes = 8) => crypto.randomBytes(bytes).toString('hex');

// phase: idle     buzzer spenti
//        open     musica in corso, ci si può prenotare
//        booked   una squadra sta rispondendo
//        revealed titolo svelato, buzzer spenti
const freshGame = () => ({ active: false, phase: 'idle', bookedId: null, excluded: new Set(), title: null, teams: [] });
let game = freshGame();

function publicState() {
    return {
        active: game.active,
        phase: game.phase,
        bookedId: game.bookedId,
        excluded: [...game.excluded],
        title: game.title,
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
    },
    adjust(data) {
        const team = findTeam(data.teamId);
        if (team && Number.isInteger(data.delta)) team.score += data.delta;
    },
    remove(data) {
        removeTeam(data.teamId);
    },
    claim_reply(data) {
        const socket = io.sockets.sockets.get(data.socketId);
        const team = socket && findTeam(socket.data.claim);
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
        io.emit('left', { message: 'Partita finita. Grazie per aver giocato!' });
    }
};

function isJudge(socket) {
    const { role, key } = socket.handshake.auth || {};
    if (role !== 'judge') return false;
    return /^(::1|127\.|::ffff:127\.)/.test(socket.handshake.address) || key === JUDGE_KEY;
}

// Un messaggio malformato non deve mai far cadere il server
function listen(socket, event, handler) {
    socket.on(event, (data, ack) => {
        try {
            handler(data && typeof data === 'object' ? data : {});
        } catch (err) {
            console.error(`Errore gestendo "${event}":`, err);
        }
        if (typeof ack === 'function') ack(publicState());
    });
}

io.on('connection', socket => {
    if (isJudge(socket)) {
        socket.join('judge');
        for (const [event, handler] of Object.entries(judgeEvents)) {
            listen(socket, event, data => { handler(data); broadcast(); });
        }
    } else if (socket.handshake.auth?.role === 'judge') {
        socket.emit('not_judge');
    } else {
        for (const [event, handler] of Object.entries(phoneEvents)) {
            listen(socket, event, data => handler(socket, data));
        }
    }
    socket.emit('state', publicState());

    socket.on('disconnect', () => {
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
    console.log(`Giudice, da un altro device: http://${first.address}:${PORT}/?k=${JUDGE_KEY}`);
    console.log(`Squadre, dal telefono:       ${joinUrl(first.address)}\n`);
    console.log(await QRCode.toString(joinUrl(first.address), { type: 'terminal', small: true }));
});
