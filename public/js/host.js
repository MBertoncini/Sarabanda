import { avatar, fitText, h, hydrateSprites, installTiles, medal, splitTitle, sprite, syncList, toaster } from './pixel.js';
import { loadFilms, loadSongs, removeSongs, saveSongs, songFromFile } from './songs.js';
import { Player } from './player.js';
import { celebration } from './celebrate.js';
import { omino } from './omino.js';

const $ = id => document.getElementById(id);
installTiles();
hydrateSprites();
const toast = toaster($('toast'));
const player = new Player($('screen'));
const party = celebration($('party'));

const SYSTEMS = {
    classic: [
        { label: 'Giusto', icon: 'check', color: 'green', delta: 1 },
        { label: 'Sbagliato', icon: 'cross', color: 'red', delta: -1, wrong: true }
    ],
    full: [
        { label: 'Tutti e due', icon: 'check', color: 'green', delta: 2 },
        { label: 'Uno solo', icon: 'half', color: 'yellow', delta: 1 },
        { label: 'Nessuno', icon: 'cross', color: 'red', delta: -2, wrong: true }
    ]
};

// Due scalette separate: si indovina la canzone, oppure il film da cui viene
const MODES = {
    canzoni: {
        next: 'Nuova canzone', question: 'Che canzone è?', counter: 'CANZONE', full: 'Titolo e artista', wait: 'Metto su il disco', accept: 'audio/*',
        empty: 'Prima aggiungi qualche canzone.', over: 'Canzoni finite: si ricomincia da capo.',
        clear: 'Svuota la lista', confirm: 'Togliere tutte le canzoni dalla lista? I file sul PC non si toccano.',
        drop: ['Trascina qui le canzoni', 'o clicca per sceglierle'], remote: 'Nessuna canzone: aggiungile dal PC',
        ready: n => n === 1 ? '1 canzone pronta' : `${n} canzoni pronte`, more: 'Aggiungine altre'
    },
    film: {
        next: 'Nuovo film', question: 'Che film è?', counter: 'FILM', full: 'Film e attore', wait: 'Luci in sala, si spegne tutto', accept: 'video/*,audio/*',
        empty: 'Prima aggiungi qualche spezzone di film.', over: 'Film finiti: si ricomincia da capo.',
        clear: 'Togli i miei file', confirm: 'Togliere i film che hai aggiunto tu? I file sul PC non si toccano.',
        drop: ['Trascina qui gli spezzoni', 'o clicca per sceglierle'], remote: 'Nessun film: aggiungili dal PC',
        ready: n => n === 1 ? '1 film pronto' : `${n} film pronti`, more: 'Aggiungine altri'
    }
};
let mode = localStorage.getItem('sarabanda_mode') === 'film' ? 'film' : 'canzoni';

// Le regole in vigore le tiene il server; il palco le ricorda per la prossima volta
const savedRules = { system: 'classic', timer: false, retry: false, goals: [] };
try { Object.assign(savedRules, JSON.parse(localStorage.getItem('sarabanda_rules'))); } catch { /* restano i valori base */ }
let rules = savedRules;

// Un solo dispositivo, il palco, ha le canzoni e le suona. Gli altri giudici sono telecomandi:
// disegnano la stessa pagina con lo stato che il palco pubblica (mirror) e gli mandano i comandi.
let isStage = false;
let stageOnline = false;
let mirror = { mode: 'canzoni', current: null, revealed: false, countdown: null, loading: false, playing: false, ready: false, audio: true };
let mirrorSongs = [];

let game = { active: false, phase: 'idle', bookedId: null, excluded: [], title: null, teams: [], reached: [] };
const library = { canzoni: [], film: [] };
let songs = library[mode]; // la scaletta della modalità in corso
let current = null;    // canzone in gioco
let revealed = false;
let countdown = null;  // numero mostrato, oppure null
let loading = false;
let attempt = 0;       // cambia quando si annulla un avvio in corso

// ---------------------------------------------------------------- server

const client = Math.random().toString(36).slice(2);
const socket = io({
    auth: done => done({ role: 'judge', key: new URLSearchParams(location.search).get('k'), client, stage: isStage })
});
const send = (event, data) => new Promise(resolve => socket.emit(event, data, resolve));

socket.on('not_judge', () => {
    socket.disconnect();
    $('lobby').hidden = $('game').hidden = true;
    $('blocked').hidden = false;
});

// Avvisi visibili a tutti i giudici, non solo a chi guarda il palco
function say(message) {
    toast(message);
    socket.emit('stage_say', { message });
}
socket.on('say', ({ message }) => toast(message));

socket.on('stage', ({ id, info }) => {
    const was = isStage;
    isStage = id === socket.id;
    stageOnline = id !== null;
    if (info) mirror = info;
    else if (!isStage) mirror = { ...mirror, current: null, revealed: false, countdown: null, loading: false, playing: false, ready: false, audio: true };
    if (isStage && !info) {
        published = publishedSongs = null;
        if (!was) player.wake().then(render); // a volte il browser lo concede anche senza click
    }
    if (was && !isStage) { cancelStart(); player.pause(); }
    render();
});
socket.on('songs', list => { mirrorSongs = list; render(); });

const commands = {
    next: () => nextSong(),
    pause: () => togglePause(),
    mode: data => setMode(data.mode),
    reveal: () => reveal(),
    play: ({ id }) => {
        const song = songs.find(s => s.id === id);
        if (song) playSong(song);
    },
    // La squadra evita che un tocco in ritardo giudichi la prenotazione successiva
    answer: ({ teamId, index }) => {
        const choice = SYSTEMS[rules.system][index];
        if (choice && teamId === game.bookedId) answer(choice);
    }
};
// Le finestre lasciate aperte sul PC coprirebbero il palco a chi guarda
const closeWindows = () => document.querySelectorAll('dialog[open]:not(#booking)').forEach(d => d.close());

socket.on('judge_joined', () => {
    if (!isStage) return;
    $('judge-qr').close();
    toast('Un giudice si è collegato da un altro dispositivo.');
});
socket.on('command', ({ name, data }) => {
    closeWindows();
    if (isStage && Object.hasOwn(commands, name)) commands[name](data ?? {});
});
function act(name, data = {}) {
    if (isStage) commands[name](data);
    else socket.emit('command', { name, data });
}

socket.on('celebrate', data => {
    if (isStage) closeWindows();
    if (!isStage) return party.start(data);
    const theme = player.loadTheme(data.show);
    let over = false, paused = null;
    party.start(data, async () => {
        const buffer = await theme;
        if (over) return;
        if (!buffer) return player.fanfare();
        if (player.playing) { paused = current; player.pause(); }
        player.playTheme(buffer);
        render();
    }, () => {
        over = true;
        player.stopTheme();
        // Riprende la canzone di prima, se nel frattempo non è cambiata e nessuno si è prenotato
        if (paused && paused === current && !loading && !game.bookedId) player.play();
        render();
    });
});
socket.on('celebrate_end', () => party.stop());
$('party').addEventListener('click', () => send('celebrate_end'));

let firstState = true;
socket.on('state', next => {
    if (!$('blocked').hidden) return;
    const before = game;
    game = next;

    if (game.rules) {
        rules = game.rules;
        if (isStage) localStorage.setItem('sarabanda_rules', JSON.stringify(rules));
        fillRules();
    } else if (isStage) {
        send('rules', savedRules);
    }

    // Pagina ricaricata a metà canzone: la musica non c'è più, spegni i buzzer
    if (firstState && isStage && game.phase === 'open') send('close');

    if (game.bookedId && game.bookedId !== before.bookedId) openBooking(!firstState);
    if (!game.bookedId && $('booking').open) closeBooking();
    if (before.active && !game.active) stopEverything();
    firstState = false;
    render();
});

socket.on('disconnect', reason => {
    if (reason !== 'io client disconnect') toast('Server non raggiungibile, riprovo...');
});

socket.on('claim', ({ socketId, teamId, name }) => {
    const answer = ok => { send('claim_reply', { socketId, ok }); bar.remove(); };
    const bar = h('div', {},
        h('span', {}, `Un altro telefono vuole rientrare con "${name}"`),
        h('button', { className: 'btn green', onclick: () => answer(true) }, 'Sì'),
        h('button', { className: 'btn', onclick: () => answer(false) }, 'No'));
    bar.dataset.team = teamId;
    bar.dataset.socket = socketId;
    $('claims').append(bar);
});

socket.on('claim_done', ({ socketId }) => {
    for (const bar of [...$('claims').children]) if (bar.dataset.socket === socketId) bar.remove();
});

// ---------------------------------------------------------------- canzoni

// Si cambia solo prima della partita, a palco fermo
function setMode(next) {
    if (game.active || next === mode || !Object.hasOwn(MODES, next)) return;
    mode = next;
    songs = library[mode];
    localStorage.setItem('sarabanda_mode', mode);
    render();
}

async function addSongs(files) {
    const known = new Set(songs.map(s => s.id));
    const added = [...files].map(file => songFromFile(file, mode)).filter(s => s && !known.has(s.id));
    if (!added.length) return toast('Nessuna canzone nuova tra questi file.');
    songs.push(...added);
    render();
    try {
        await saveSongs(added);
    } catch (err) {
        console.error(err);
        toast('Canzoni pronte, ma non salvate: ricaricando la pagina andranno riaggiunte.');
    }
}

function markPlayed(list, played) {
    list.forEach(s => { s.played = played; });
    saveSongs(list).catch(console.error);
}

function nextSong() {
    if (!songs.length) return say(MODES[mode].empty);
    if (loading || game.bookedId) return;
    if (songs.every(s => s.played)) {
        markPlayed(songs, false);
        say(MODES[mode].over);
    }
    const left = songs.filter(s => !s.played);
    playSong(left[Math.floor(Math.random() * left.length)]);
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function playSong(song) {
    if (loading || game.bookedId) return;
    loading = true;
    const mine = ++attempt;
    const cancelled = () => mine !== attempt;
    current = song;
    revealed = false;
    player.pause();
    try {
        if (!await player.wake()) {
            say('Serve un click sulla pagina del PC per accendere l\'audio.');
            current = null;
            return;
        }
        await send('new_round');
        await player.load(song);
        if (cancelled()) return;
        for (countdown = 3; countdown > 0; countdown--) {
            player.tick();
            render();
            await wait(1000);
            if (cancelled()) return;
        }
        countdown = null;
        markPlayed([song], true);
        player.play();
        send('open');
    } catch (err) {
        console.error(err);
        if (!cancelled()) {
            say(`Non riesco a leggere "${song.name}". Passa alla prossima.`);
            markPlayed([song], true);
            current = null;
        }
    } finally {
        if (!cancelled()) {
            loading = false;
            countdown = null;
        }
        render();
    }
}

function cancelStart() {
    attempt++;
    loading = false;
    countdown = null;
}

function togglePause() {
    if (loading) {
        cancelStart();
        current = null;
    } else if (player.playing) {
        player.pause();
        send('close');
    } else if (player.ready && current) {
        player.play();
        if (!revealed) send('open');
    }
    render();
}

function reveal() {
    if (!current || loading || revealed) return;
    revealed = true;
    send('reveal', { title: current.name });
    player.play();
    render();
}

player.onend = () => { send('close'); render(); };

function stopEverything() {
    cancelStart();
    player.unload();
    current = null;
    revealed = false;
    if (songs.length) markPlayed(songs, false);
}

// ---------------------------------------------------------------- prenotazione

let timer = null;

function openBooking(withSound) {
    const team = game.teams.find(t => t.id === game.bookedId);
    if (!team) return;
    player.pause();
    if (withSound && isStage && team.sound) new Audio('/Sounds/' + encodeURIComponent(team.sound)).play().catch(console.error);
    document.querySelectorAll('dialog[open]').forEach(d => d.close());

    $('booking-avatar').replaceChildren(omino(team.avatar, 'happy'));
    $('booking-name').textContent = team.name;
    $('answers').replaceChildren(...SYSTEMS[rules.system].map((a, i) =>
        h('button', { className: `btn ${a.color}`, onclick: () => act('answer', { teamId: team.id, index: i }) },
            sprite(a.icon), `${a.label} ${a.delta > 0 ? '+' : ''}${a.delta}`, h('kbd', {}, i + 1))));
    $('booking').showModal();
    document.activeElement?.blur(); // niente risposte partite per sbaglio con SPAZIO

    clearInterval(timer);
    $('timer').hidden = !rules.timer;
    if (!rules.timer) return;
    let left = 10;
    const draw = () => $('timer').replaceChildren(...Array.from({ length: 10 }, (_, i) => h('i', { className: i < left ? 'on' : '' })));
    draw();
    timer = setInterval(() => {
        left--;
        draw();
        if (left <= 3 && left > 0) player.tick();
        if (left === 0) { clearInterval(timer); player.gong(); }
    }, 1000);
}

function closeBooking() {
    clearInterval(timer);
    $('booking').close();
}

async function answer({ delta, wrong }) {
    if (!game.bookedId || !$('booking').open) return; // già giudicata, magari dal telefono
    closeBooking();
    const after = await send('answer', { delta, exclude: Boolean(wrong) && !rules.retry });
    if (!wrong) {
        player.right();
        return reveal();
    }
    player.wrong();
    if (revealed || !player.ready) return;
    if (after.teams.some(t => t.connected && !after.excluded.includes(t.id))) {
        player.play();
        send('open');
    } else {
        say('Hanno sbagliato tutti! Rivela il titolo o passa alla prossima.');
    }
    render();
}

$('booking').addEventListener('cancel', e => e.preventDefault());

// ---------------------------------------------------------------- disegno

function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

function fitTitles() {
    document.querySelector('.stage').style.setProperty('--floor', `${document.querySelector('.floor').offsetHeight + 12}px`);
    const title = $('sign').querySelector('h2');
    title.style.fontSize = '';
    if ($('sign').classList.contains('lit') && !$('game').hidden) {
        const stage = document.querySelector('.stage');
        const free = stage.clientHeight - document.querySelector('.floor').offsetHeight - 124 - 80; // sopra i comandi, sotto le coroncine
        fitText(title, innerWidth * 0.84 - 48, Math.max(70, free));
    }
    const answer = $('booking-title');
    if ($('booking').open && !answer.hidden) {
        answer.style.fontSize = '24px';
        const others = $('booking').scrollHeight - answer.offsetHeight;
        fitText(answer, answer.clientWidth, Math.max(120, innerHeight * 0.94 - others));
    }
}
addEventListener('resize', fitTitles);
document.fonts.ready.then(fitTitles);

let published = null, publishedSongs = null;

function publish(view) {
    const info = JSON.stringify(view);
    if (info !== published) { published = info; socket.emit('stage_info', view); }
    const list = songs.map(({ id, name, played }) => ({ id, name, played }));
    const text = JSON.stringify(list);
    if (text !== publishedSongs) { publishedSongs = text; socket.emit('stage_songs', { songs: list }); }
}

function render() {
    const view = isStage ? {
        mode,
        current: current?.name ?? null, revealed, countdown, loading,
        playing: player.playing, ready: Boolean(player.ready && current), audio: player.awake
    } : mirror;
    if (isStage) publish(view);
    draw(view, isStage ? songs : mirrorSongs);
}

function draw({ mode, current, revealed, countdown, loading, playing, ready, audio }, songs) {
    document.body.classList.toggle('remote', !isStage);
    const words = MODES[mode] ?? MODES.canzoni;
    for (const b of $('modes').children) {
        b.classList.toggle('yellow', b.dataset.mode === mode);
        b.setAttribute('aria-pressed', b.dataset.mode === mode);
    }
    setText($('next-label'), words.next);
    setText($('full-label'), words.full);
    setText($('clear-songs'), words.clear);
    $('files').accept = words.accept;
    const cinema = isStage && Boolean(player.film && current) && !loading && !revealed; // poi la scena è del titolo
    $('screen').hidden = !cinema;
    document.querySelector('.stage').classList.toggle('cinema', cinema);
    $('audio-off').hidden = !isStage || audio || !songs.length;
    $('no-stage').hidden = isStage || stageOnline;
    $('no-audio').hidden = isStage || !stageOnline || audio || !songs.length;
    $('drop').disabled = !isStage;
    $('more-songs').hidden = !isStage;
    const goal = rules.goals.find(g => !game.reached.includes(g));
    $('goal').hidden = !goal;
    setText($('goal'), `PRIMO A ${goal}`);
    $('lobby').hidden = game.active;
    $('game').hidden = !game.active;
    $('no-teams').hidden = game.teams.length > 0;
    $('start').disabled = !songs.length || !game.teams.length;
    $('clear-songs').hidden = !isStage || !songs.some(s => s.file);
    if (!isStage) $('drop-text').textContent = songs.length ? `${words.ready(songs.length)} sul PC` : words.remote;
    else if (songs.length) $('drop-text').textContent = `${words.ready(songs.length)}. ${words.more}`;
    else $('drop-text').replaceChildren(words.drop[0], h('br'), words.drop[1]);

    for (const bar of $('claims').children) {
        const team = game.teams.find(t => t.id === bar.dataset.team);
        if (!team || team.connected) bar.remove();
    }

    syncList($('lobby-teams'), game.teams, team => h('div', { className: 'ticket' },
        avatar(team.avatar),
        h('div', {}, h('b', {}, team.name), h('small')),
        h('button', { className: 'ghost-btn', title: 'Togli la squadra', 'aria-label': `Togli ${team.name}`, onclick: () => removeTeam(team) }, sprite('cross', 2))
    ), (el, team) => {
        el.classList.toggle('offline', !team.connected);
        setText(el.querySelector('small'), team.connected ? team.members : 'Scollegata');
    });

    syncList($('podiums'), game.teams, team => h('div', { className: 'podium' },
        h('div', { className: 'screen' }, omino(team.avatar),
            h('div', { className: 'unplugged', title: 'Scollegata' }, sprite('unplugged', 6))),
        h('div', { className: 'desk' },
            h('div', { className: 'name' }, team.name),
            h('div', { className: 'score' }),
            h('div', { className: 'adjust' },
                h('button', { 'aria-label': `Togli un punto a ${team.name}`, onclick: () => send('adjust', { teamId: team.id, delta: -1 }) }, '-'),
                h('button', { 'aria-label': `Dai un punto a ${team.name}`, onclick: () => send('adjust', { teamId: team.id, delta: 1 }) }, '+')))
    ), (el, team) => {
        el.classList.toggle('offline', !team.connected);
        el.classList.toggle('excluded', game.excluded.includes(team.id));
        el.classList.toggle('booked', game.bookedId === team.id);
        const figure = el.querySelector('.omino'), dataset = figure.dataset;
        dataset.prize = medal(team, game.teams) ?? '';
        dataset.mood = !team.connected || game.excluded.includes(team.id) ? 'sad' : game.bookedId === team.id ? 'happy' : playing ? 'dance' : 'idle';
        el.querySelector('.unplugged').hidden = team.connected;
        setText(el.querySelector('.score'), String(team.score));
    });

    const played = songs.filter(s => s.played).length;
    setText($('counter'), `${words.counter} ${played}/${songs.length}`);

    // Insegna al centro del palco
    let title = 'Pronti?', note = `Premi ${words.next}`;
    if (countdown) [title, note] = [String(countdown), 'Silenzio in sala...'];
    else if (loading) [title, note] = ['...', words.wait];
    else if (revealed && current) [title, note] = [splitTitle(current), ''];
    else if (playing) [title, note] = [words.question, 'Buzzer accesi'];
    else if (current) [title, note] = [words.question, 'In pausa'];
    setText($('sign').querySelector('h2'), title);
    setText($('sign').querySelector('p'), note);
    $('sign').classList.toggle('big', Boolean(countdown));
    $('sign').classList.toggle('lit', revealed && Boolean(current));

    const running = playing || loading;
    $('next').disabled = loading;
    $('pause').disabled = !running && !ready;
    $('pause').replaceChildren(sprite(running ? 'pause' : 'play'), loading ? 'Annulla' : running ? 'Pausa' : 'Riprendi');
    $('reveal').disabled = !current || loading || revealed;

    $('booking-reveal').hidden = revealed || !current;
    const shown = Boolean(revealed && current);
    $('booking').classList.toggle('shown', shown);
    $('booking-title').hidden = !shown;
    if (shown) setText($('booking-title'), splitTitle(current));
    setText($('booking-text'), shown ? 'ci ha preso?' : 'si è prenotata!');
    fitTitles();

    if ($('playlist').open) renderPlaylist(songs);
}

function renderPlaylist(list = isStage ? songs : mirrorSongs) {
    $('songs').replaceChildren(...list.map(song => h('li', { className: song.played ? 'played' : '' },
        h('span', {}, song.name),
        h('button', { className: 'btn icon', 'aria-label': `Suona ${song.name}`, onclick: () => { $('playlist').close(); act('play', { id: song.id }); } }, sprite('play')))));
}

function removeTeam(team) {
    if (confirm(`Togliere "${team.name}" dal gioco?`)) send('remove', { teamId: team.id });
}

// Equalizzatore a mattoncini sul fondale
const eq = $('eq'), eqCtx = eq.getContext('2d');
const COLS = 40, ROWS = 18;
eq.width = COLS * 6;
eq.height = ROWS * 5;
const heights = new Float32Array(COLS);
let lastFrame = 0;
function drawEq(now) {
    requestAnimationFrame(drawEq);
    if (now - lastFrame < 50 || !game.active) return; // 20 fps, come si deve
    lastFrame = now;
    const levels = player.levels();
    for (let x = 0; x < COLS; x++) {
        // colonne specchiate: i bassi al centro
        const bin = Math.floor(Math.abs(x - COLS / 2 + 0.5) * 3.2);
        // Il telecomando non sente la musica: colonne finte ma allegre
        const target = levels ? levels[bin] / 255 * ROWS
            : !isStage && mirror.playing ? ROWS * (0.35 + 0.3 * Math.sin(now / 170 + bin * 1.7) * Math.sin(now / 410 + bin)) : 1;
        heights[x] = Math.max(target, heights[x] - 1);
        for (let y = 0; y < ROWS; y++) {
            const on = y < heights[x];
            eqCtx.fillStyle = !on ? '#2b2038' : y > ROWS * 0.75 ? '#d8343f' : y > ROWS * 0.5 ? '#ffc83d' : '#3f7fd6';
            eqCtx.fillRect(x * 6, eq.height - (y + 1) * 5, 5, 4);
        }
    }
}
requestAnimationFrame(drawEq);

// ---------------------------------------------------------------- QR

function drawQr(cv, { size, bits }) {
    cv.width = cv.height = size + 8; // margine bianco richiesto dai lettori
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#1c1426';
    [...bits].forEach((b, n) => { if (b === '1') ctx.fillRect(4 + n % size, 4 + Math.floor(n / size), 1, 1); });
}

async function openJudgeQr() {
    const link = (await send('judge_links'))[$('join-net').selectedIndex];
    if (!link) return toast('Nessuna rete: collega il PC al WiFi.');
    drawQr($('judge-code'), link);
    $('judge-qr').showModal();
}

async function setupJoin() {
    const nets = await (await fetch('/api/join')).json();
    const show = i => {
        document.querySelectorAll('.url').forEach(el => { el.textContent = nets[i]?.url ?? 'Nessuna rete: collega il PC al WiFi e ricarica.'; });
        document.querySelectorAll('.net').forEach(el => { el.value = i; });
        document.querySelectorAll('canvas.qr').forEach(cv => {
            cv.hidden = !nets[i];
            if (!nets[i]) return;
            drawQr(cv, nets[i]);
        });
    };
    document.querySelectorAll('.net').forEach(el => {
        el.hidden = nets.length < 2;
        el.replaceChildren(...nets.map((n, i) => h('option', { value: i }, n.name)));
        el.addEventListener('change', () => show(Number(el.value)));
    });
    show(0);
}
setupJoin().catch(console.error);

// ---------------------------------------------------------------- comandi

$('drop').addEventListener('click', () => $('files').click());
$('more-songs').addEventListener('click', () => $('files').click());
$('files').addEventListener('change', e => { addSongs(e.target.files); e.target.value = ''; });
// Si può lasciare i file ovunque nella pagina
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', () => $('drop').classList.remove('over'));
addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('over'); if (isStage) addSongs(e.dataTransfer.files); });
$('clear-songs').addEventListener('click', () => {
    if (!confirm(MODES[mode].confirm)) return;
    // I film scaricati restano: si tolgono solo i file aggiunti a mano
    removeSongs(songs.filter(s => s.file)).catch(console.error);
    songs = library[mode] = songs.filter(s => !s.file);
    render();
});

for (const b of $('modes').children) b.addEventListener('click', () => act('mode', { mode: b.dataset.mode }));
$('start').addEventListener('click', () => send('start'));
$('take-stage').addEventListener('click', () => send('take_stage'));
document.querySelectorAll('.open-judge').forEach(b => b.addEventListener('click', openJudgeQr));

// Il primo click sulla pagina, ovunque cada, accende l'audio e tiene acceso lo schermo
const noSleep = new NoSleep();
addEventListener('click', () => {
    if (isStage && !player.awake) player.wake().then(render);
    if (!noSleep.isEnabled) Promise.resolve(noSleep.enable()).catch(console.error);
});
addEventListener('keydown', () => { if (isStage && !player.awake) player.wake().then(render); });

$('reset').addEventListener('click', () => {
    if (confirm('Terminare la partita? Squadre e punteggi vengono azzerati.')) send('reset');
});
$('next').addEventListener('click', () => act('next'));
$('pause').addEventListener('click', () => act('pause'));
$('reveal').addEventListener('click', () => act('reveal'));
$('booking-reveal').addEventListener('click', () => act('reveal'));

const openDialog = (id, before) => () => { before?.(); $(id).showModal(); };
document.querySelectorAll('.open-settings').forEach(b => b.addEventListener('click', openDialog('settings')));
$('open-songs').addEventListener('click', openDialog('playlist', () => renderPlaylist()));
$('open-qr').addEventListener('click', openDialog('qr'));
document.querySelectorAll('dialog .close').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

const form = $('rules');
function fillRules() {
    form.elements.system.value = rules.system;
    form.elements.timer.checked = rules.timer;
    form.elements.retry.checked = rules.retry;
    if (document.activeElement !== form.elements.goals) form.elements.goals.value = rules.goals.join(', ');
}
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('change', async () => {
    await send('rules', {
        system: form.elements.system.value,
        timer: form.elements.timer.checked,
        retry: form.elements.retry.checked,
        goals: (form.elements.goals.value.match(/\d+/g) ?? []).map(Number)
    });
    form.elements.goals.value = rules.goals.join(', '); // come le ha capite il server
});

addEventListener('keydown', e => {
    if (!game.active || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const booking = $('booking').open;
    if (!booking && document.querySelector('dialog[open]')) return;
    if (e.code === 'Space') {
        e.preventDefault();
        if (party.on) send('celebrate_end');
        else if (!booking) act('next');
    } else if (e.key.toLowerCase() === 'r') {
        act('reveal');
    } else if (booking) {
        act('answer', { teamId: game.bookedId, index: Number(e.key) - 1 });
    }
});
// SPAZIO su un bottone appena cliccato non deve premerlo di nuovo
addEventListener('keyup', e => { if (e.code === 'Space' && game.active && !document.querySelector('dialog[open]')) e.preventDefault(); });

const orEmpty = list => list.catch(err => { console.error(err); return []; });
Promise.all([orEmpty(loadSongs()), orEmpty(loadFilms())]).then(([saved, films]) => {
    // Dei film scaricati il browser ricorda solo quali sono già passati
    const played = new Set(saved.filter(s => s.played).map(s => s.id));
    films.forEach(f => { f.played = played.has(f.id); });
    const found = [...films, ...saved.filter(s => s.file)];
    for (const name of Object.keys(library)) {
        const known = new Set(library[name].map(s => s.id));
        library[name].unshift(...found.filter(s => (s.mode ?? 'canzoni') === name && !known.has(s.id)));
    }
    render();
});
