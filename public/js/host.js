import { avatar, h, hydrateSprites, installTiles, sprite, syncList, toaster } from './pixel.js';
import { clearSongs, loadSongs, saveSongs, songFromFile } from './songs.js';
import { Player } from './player.js';

const $ = id => document.getElementById(id);
installTiles();
hydrateSprites();
const toast = toaster($('toast'));
const player = new Player();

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

const rules = { system: 'classic', timer: false, retry: false };
try { Object.assign(rules, JSON.parse(localStorage.getItem('sarabanda_rules'))); } catch { /* restano i valori base */ }

let game = { active: false, phase: 'idle', bookedId: null, excluded: [], title: null, teams: [] };
let songs = [];
let current = null;    // canzone in gioco
let revealed = false;
let countdown = null;  // numero mostrato, oppure null
let loading = false;
let attempt = 0;       // cambia quando si annulla un avvio in corso

// ---------------------------------------------------------------- server

const socket = io({ auth: { role: 'judge', key: new URLSearchParams(location.search).get('k') } });
const send = (event, data) => new Promise(resolve => socket.emit(event, data, resolve));

socket.on('not_judge', () => {
    socket.disconnect();
    $('lobby').hidden = $('game').hidden = true;
    $('blocked').hidden = false;
});

let firstState = true;
socket.on('state', next => {
    if (!$('blocked').hidden) return;
    const before = game;
    game = next;

    // Pagina ricaricata a metà canzone: la musica non c'è più, spegni i buzzer
    if (firstState && game.phase === 'open') send('close');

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
    $('claims').append(bar);
});

// ---------------------------------------------------------------- canzoni

async function addSongs(files) {
    const known = new Set(songs.map(s => s.id));
    const added = [...files].map(songFromFile).filter(s => s && !known.has(s.id));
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
    if (!songs.length) return toast('Prima aggiungi qualche canzone.');
    if (loading || game.bookedId) return;
    if (songs.every(s => s.played)) {
        markPlayed(songs, false);
        toast('Canzoni finite: si ricomincia da capo.');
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
        await player.wake();
        await send('new_round');
        await player.load(song.file);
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
            toast(`Non riesco a leggere "${song.name}". Passa alla prossima.`);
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
    } else if (player.buffer && current) {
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
    player.pause();
    player.buffer = null;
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
    if (withSound && team.sound) new Audio('/Sounds/' + encodeURIComponent(team.sound)).play().catch(console.error);
    document.querySelectorAll('dialog[open]').forEach(d => d.close());

    $('booking-avatar').replaceChildren(avatar(team.avatar));
    $('booking-name').textContent = team.name;
    $('answers').replaceChildren(...SYSTEMS[rules.system].map((a, i) =>
        h('button', { className: `btn ${a.color}`, onclick: () => answer(a) },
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
    if (!game.bookedId) return;
    closeBooking();
    const after = await send('answer', { delta, exclude: Boolean(wrong) && !rules.retry });
    if (!wrong) {
        player.right();
        return reveal();
    }
    player.wrong();
    if (revealed || !player.buffer) return;
    if (after.teams.some(t => t.connected && !after.excluded.includes(t.id))) {
        player.play();
        send('open');
    } else {
        toast('Hanno sbagliato tutti! Rivela il titolo o cambia canzone.');
    }
    render();
}

$('booking').addEventListener('cancel', e => e.preventDefault());

// ---------------------------------------------------------------- disegno

function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

function render() {
    $('lobby').hidden = game.active;
    $('game').hidden = !game.active;
    $('no-teams').hidden = game.teams.length > 0;
    $('start').disabled = !songs.length || !game.teams.length;
    $('clear-songs').hidden = !songs.length;
    if (songs.length) $('drop-text').textContent = songs.length === 1 ? '1 canzone pronta. Aggiungine altre' : `${songs.length} canzoni pronte. Aggiungine altre`;
    else $('drop-text').replaceChildren('Trascina qui le canzoni', h('br'), 'o clicca per sceglierle');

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

    const best = Math.max(0, ...game.teams.map(t => t.score));
    syncList($('podiums'), game.teams, team => h('div', { className: 'podium' },
        h('div', { className: 'screen' }, avatar(team.avatar),
            h('div', { className: 'crown' }, sprite('crown', 3)),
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
        el.querySelector('.crown').hidden = team.score < 1 || team.score < best;
        el.querySelector('.unplugged').hidden = team.connected;
        setText(el.querySelector('.score'), String(team.score));
    });

    const played = songs.filter(s => s.played).length;
    setText($('counter'), `CANZONE ${played}/${songs.length}`);

    // Insegna al centro del palco
    let title = 'Pronti?', note = 'Premi Nuova canzone';
    if (countdown) [title, note] = [String(countdown), 'Silenzio in sala...'];
    else if (loading) [title, note] = ['...', 'Metto su il disco'];
    else if (revealed && current) [title, note] = [current.name, ''];
    else if (player.playing) [title, note] = ['Che canzone è?', 'Buzzer accesi'];
    else if (current) [title, note] = ['Che canzone è?', 'In pausa'];
    setText($('sign').querySelector('h2'), title);
    setText($('sign').querySelector('p'), note);
    $('sign').classList.toggle('big', Boolean(countdown));
    $('sign').classList.toggle('lit', revealed && Boolean(current));

    const running = player.playing || loading;
    $('next').disabled = loading;
    $('pause').disabled = !running && !(player.buffer && current);
    $('pause').replaceChildren(sprite(running ? 'pause' : 'play'), loading ? 'Annulla' : running ? 'Pausa' : 'Riprendi');
    $('reveal').disabled = !current || loading || revealed;

    $('booking-reveal').hidden = revealed || !current;
    setText($('booking-text'), revealed && current ? `Era: ${current.name}` : 'si è prenotata!');

    if ($('playlist').open) renderPlaylist();
}

function renderPlaylist() {
    $('songs').replaceChildren(...songs.map(song => h('li', { className: song.played ? 'played' : '' },
        h('span', {}, song.name),
        h('button', { className: 'btn icon', 'aria-label': `Suona ${song.name}`, onclick: () => { $('playlist').close(); playSong(song); } }, sprite('play')))));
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
        const target = levels ? levels[bin] / 255 * ROWS : 1;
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

async function setupJoin() {
    const nets = await (await fetch('/api/join')).json();
    const show = i => {
        document.querySelectorAll('.url').forEach(el => { el.textContent = nets[i]?.url ?? 'Nessuna rete: collega il PC al WiFi e ricarica.'; });
        document.querySelectorAll('.net').forEach(el => { el.value = i; });
        document.querySelectorAll('canvas.qr').forEach(cv => {
            cv.hidden = !nets[i];
            if (!nets[i]) return;
            const { size, bits } = nets[i];
            cv.width = cv.height = size + 8; // margine bianco richiesto dai lettori
            const ctx = cv.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.fillStyle = '#1c1426';
            [...bits].forEach((b, n) => { if (b === '1') ctx.fillRect(4 + n % size, 4 + Math.floor(n / size), 1, 1); });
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
addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('over'); addSongs(e.dataTransfer.files); });
$('clear-songs').addEventListener('click', () => {
    if (!confirm('Togliere tutte le canzoni dalla lista? I file sul PC non si toccano.')) return;
    songs = [];
    clearSongs().catch(console.error);
    render();
});

$('start').addEventListener('click', () => { player.wake(); send('start'); });
$('reset').addEventListener('click', () => {
    if (confirm('Terminare la partita? Squadre e punteggi vengono azzerati.')) send('reset');
});
$('next').addEventListener('click', nextSong);
$('pause').addEventListener('click', togglePause);
$('reveal').addEventListener('click', reveal);
$('booking-reveal').addEventListener('click', reveal);

const openDialog = (id, before) => () => { before?.(); $(id).showModal(); };
document.querySelectorAll('.open-settings').forEach(b => b.addEventListener('click', openDialog('settings')));
$('open-songs').addEventListener('click', openDialog('playlist', renderPlaylist));
$('open-qr').addEventListener('click', openDialog('qr'));
document.querySelectorAll('dialog .close').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

const form = $('rules');
form.elements.system.value = rules.system;
form.elements.timer.checked = rules.timer;
form.elements.retry.checked = rules.retry;
form.addEventListener('change', () => {
    rules.system = form.elements.system.value;
    rules.timer = form.elements.timer.checked;
    rules.retry = form.elements.retry.checked;
    localStorage.setItem('sarabanda_rules', JSON.stringify(rules));
});

addEventListener('keydown', e => {
    if (!game.active || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const booking = $('booking').open;
    if (!booking && document.querySelector('dialog[open]')) return;
    if (e.code === 'Space') {
        e.preventDefault();
        if (!booking) nextSong();
    } else if (e.key.toLowerCase() === 'r') {
        reveal();
    } else if (booking) {
        const choice = SYSTEMS[rules.system][Number(e.key) - 1];
        if (choice) answer(choice);
    }
});
// SPAZIO su un bottone appena cliccato non deve premerlo di nuovo
addEventListener('keyup', e => { if (e.code === 'Space' && game.active && !document.querySelector('dialog[open]')) e.preventDefault(); });

loadSongs().then(saved => {
    const known = new Set(songs.map(s => s.id));
    songs = [...saved.filter(s => !known.has(s.id)), ...songs];
    render();
}).catch(console.error);
