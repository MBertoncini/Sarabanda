import { avatar, drawButton, fitText, h, hydrateSprites, installTiles, medal, splitTitle, sprite, syncList, toaster } from './pixel.js';
import { drawPhoto, openPhoto } from './photo.js';
import { celebration } from './celebrate.js';
import { omino } from './omino.js';

const $ = id => document.getElementById(id);
installTiles();
hydrateSprites();
const toast = toaster($('toast'));
const party = celebration($('party'));

let game = null;
let options = { avatars: [], sounds: [], teamNames: [], membersHint: '' };
let teamId = null;
let chosenAvatar = null;
let chosenSound = null;
let sending = false;

const memory = {
    get token() { try { return localStorage.getItem('sarabanda_token'); } catch { return null; } },
    set token(value) {
        try { value ? localStorage.setItem('sarabanda_token', value) : localStorage.removeItem('sarabanda_token'); } catch { /* navigazione privata */ }
    }
};
let token = memory.token;

// ---------------------------------------------------------------- server

const socket = io();

// Vale anche quando cade la rete: a ogni nuova connessione la squadra rientra da sola
socket.on('connect', () => { if (token) socket.emit('rejoin', { token }); });

socket.on('disconnect', reason => {
    if (reason !== 'io server disconnect') render();
});

socket.on('state', next => {
    game = next;
    if (game.phase === 'open' || game.phase === 'booked') party.stop(); // il bottone prima di tutto
    render();
});

// Subito dopo arriva sempre lo stato aggiornato, che la ferma se i buzzer sono accesi
socket.on('celebrate', data => { if (teamId) party.start(data); });
socket.on('celebrate_end', () => party.stop());
$('party').addEventListener('click', () => party.stop());

socket.on('joined', data => {
    teamId = data.teamId;
    token = memory.token = data.token;
    sending = false;
    $('notice').hidden = true;
    render();
});

socket.on('left', ({ message }) => {
    teamId = token = memory.token = null;
    sending = false;
    if (message) toast(message);
    render();
});

socket.on('problem', ({ message }) => {
    sending = false;
    toast(message);
    render();
});

socket.on('replaced', () => {
    teamId = null;
    $('login').hidden = $('play').hidden = true;
    $('notice').hidden = false;
});
$('take-back').addEventListener('click', () => { token = memory.token; $('notice').hidden = true; socket.connect(); });

// ---------------------------------------------------------------- iscrizione

const pick = list => list[Math.floor(Math.random() * list.length)];
// Nomi italiani per i suoni di serie; per gli altri si usa il nome del file
const SOUND_NAMES = {
    'cartoon clown fun nose sound': 'naso da clown', 'cartoon fart sound': 'puzzetta', 'cartoon sad party horn': 'trombetta triste',
    'cartoon toy whistle': 'fischietto', 'creepy little creature': 'mostrino', 'drum joke accent': 'ba-dum tss',
    'falling male scream': 'urlo in caduta', 'funny cartoon melody': 'musichetta', 'funny giggling': 'risatine',
    'funny squeaky toy hits': 'paperella', 'funny system break down': 'robot rotto', 'joke drums': 'rullata'
};
const fileLabel = file => file.replace(/\.[^.]+$/, '').replace(/^mixkit-/, '').replace(/-\d+$/, '').replace(/[-_]+/g, ' ');

const usedBy = key => new Set((game?.teams ?? []).map(t => t[key]));
// Un doppione si può scegliere solo quando non resta altro
function takenIn(key, all) {
    const used = usedBy(key);
    return all.some(x => !used.has(x)) ? used : new Set();
}

const soundName = file => SOUND_NAMES[fileLabel(file)] ?? fileLabel(file);

// ---- La foto. La fotocamera nella pagina richiederebbe HTTPS: si usa quella del telefono.

const photoCanvas = $('photo').querySelector('canvas');
const dancer = omino(null, 'dance'); // anteprima dell'omino scelto
$('dancer').append(dancer);
let photo = null;
let usePhoto = false;
let view = { x: 0.5, y: 0.5, zoom: 1 };
let frame = 0;

function redrawPhoto() {
    frame ||= requestAnimationFrame(() => { frame = 0; drawPhoto(photoCanvas, photo, view); });
}

async function takePhoto(e) {
    const [file] = e.target.files;
    e.target.value = '';
    if (!file) return;
    try {
        photo = await openPhoto(file);
    } catch (err) {
        console.error(err);
        return toast('Non riesco ad aprire questa foto. Provatene un\'altra.');
    }
    view = { x: 0.5, y: 0.5, zoom: 1 };
    $('zoom').value = 1;
    usePhoto = true;
    $('shoot').querySelector('span').textContent = 'Rifatela';
    redrawPhoto();
    render();
}

$('shoot').addEventListener('click', () => $('camera-file').click());
$('gallery').addEventListener('click', () => $('gallery-file').click());
$('camera-file').addEventListener('change', takePhoto);
$('gallery-file').addEventListener('change', takePhoto);
$('zoom').addEventListener('input', e => { view.zoom = Number(e.target.value); redrawPhoto(); });
$('photo').addEventListener('click', () => { usePhoto = true; render(); });
$('photo').addEventListener('pointerdown', e => $('photo').setPointerCapture(e.pointerId));
$('photo').addEventListener('pointermove', e => {
    if (!photo || !$('photo').hasPointerCapture(e.pointerId)) return;
    const perPixel = Math.min(photo.width, photo.height) / view.zoom / photoCanvas.clientWidth;
    view.x -= e.movementX * perPixel / photo.width;
    view.y -= e.movementY * perPixel / photo.height;
    redrawPhoto();
});

const photoFile = () => new Promise(resolve => {
    drawPhoto(photoCanvas, photo, view);
    photoCanvas.toBlob(resolve, 'image/png');
});

let preview = null;
function playPreview(file) {
    preview?.pause();
    preview = new Audio('/Sounds/' + encodeURIComponent(file));
    preview.play().catch(console.error);
}

fetch('/api/options').then(r => r.json()).then(data => {
    options = data;
    $('name').placeholder = pick(options.teamNames);
    $('members').placeholder = options.membersHint;
    $('avatars').replaceChildren(...options.avatars.map(id => {
        const b = h('button', { type: 'button', 'aria-label': id, onclick: () => { chosenAvatar = id; usePhoto = false; render(); } }, avatar(id));
        b.dataset.value = id;
        return b;
    }));
    $('sounds').replaceChildren(...options.sounds.map(file => {
        const b = h('button', { type: 'button', onclick: () => { chosenSound = file; playPreview(file); render(); } }, sprite('speaker'), soundName(file));
        b.dataset.value = file;
        return b;
    }));
    render();
}).catch(() => toast('Non riesco a caricare immagini e suoni. Ricarica la pagina.'));

function renderLogin() {
    const avatars = takenIn('avatar', options.avatars);
    const sounds = takenIn('sound', options.sounds);
    if (!chosenAvatar || avatars.has(chosenAvatar)) chosenAvatar = pick(options.avatars.filter(a => !avatars.has(a))) ?? null;
    if (!chosenSound || sounds.has(chosenSound)) chosenSound = pick(options.sounds.filter(s => !sounds.has(s))) ?? null;
    const mark = (box, taken, chosen) => {
        for (const b of box.children) {
            b.disabled = taken.has(b.dataset.value);
            b.classList.toggle('taken', b.disabled);
            b.classList.toggle('chosen', b.dataset.value === chosen);
            b.setAttribute('aria-pressed', b.dataset.value === chosen);
        }
    };
    mark($('avatars'), avatars, usePhoto ? null : chosenAvatar);
    dancer.face = usePhoto ? photoCanvas : chosenAvatar;
    $('photo-box').hidden = !photo;
    $('photo').classList.toggle('chosen', usePhoto);
    mark($('sounds'), sounds, chosenSound);
    $('enter').disabled = sending;

    const lost = game.teams.filter(t => !t.connected);
    $('comeback').hidden = !lost.length;
    syncList($('lost-teams'), lost, team => h('button', {
        type: 'button', className: 'team',
        onclick: () => { socket.emit('claim', { teamId: team.id }); toast('Chiesto al giudice, attendi il suo sì.'); }
    }, avatar(team.avatar), h('span', {}, `Rientra con ${team.name}`)), () => {});
}

// Il dado passa tutti i nomi prima di ripetersi
let nameBag = [];
$('dice').addEventListener('click', () => {
    const used = new Set(game?.teams.map(t => t.name));
    nameBag = nameBag.filter(n => !used.has(n));
    if (!nameBag.length) nameBag = options.teamNames.filter(n => !used.has(n));
    const name = pick(nameBag);
    if (!name) return;
    nameBag = nameBag.filter(n => n !== name);
    $('name').value = name;
});

$('login').addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    if (!socket.connected) return toast('Server non raggiungibile. Sei sul WiFi giusto?');
    const name = $('name').value.trim();
    if (!name) { $('name').focus(); return toast('Scrivi il nome della squadra.'); }
    sending = true;
    render();
    socket.emit('register', {
        name, members: $('members').value, avatar: chosenAvatar, sound: chosenSound,
        photo: usePhoto ? await photoFile() : null
    });
});

// ---------------------------------------------------------------- gara

const buttonCanvas = $('buzz').querySelector('canvas');
let pressed = false;
let wasMine = false;

function describe(me) {
    if (!socket.connected) return ['off', 'Connessione persa', 'Riprovo da solo...'];
    if (!game.active) return ['off', 'Siete dentro!', 'Il giudice sta per cominciare'];
    if (game.phase === 'booked') {
        const team = game.teams.find(t => t.id === game.bookedId);
        return team === me ? ['mine', 'Tocca a voi!', 'Dite la risposta ad alta voce'] : ['other', team.name, 'si è prenotata'];
    }
    if (game.phase === 'revealed') return ['off', splitTitle(game.title), 'Ecco la risposta!'];
    if (game.excluded.includes(me.id)) return ['off', 'Sbagliato!', 'Fuori fino alla prossima canzone'];
    if (game.phase === 'open') return ['on', 'Lo riconoscete?', 'Premete per primi!'];
    return ['off', 'Orecchie aperte', 'La musica sta per partire'];
}

function renderPlay(me) {
    const [look, headline, hint] = describe(me);
    $('play').dataset.look = look;
    $('headline').textContent = headline;
    $('headline').style.fontSize = '';
    if (game.phase === 'revealed') fitText($('headline'), document.querySelector('.arena').clientWidth - 32, innerHeight * 0.18);
    $('hint').textContent = hint;
    $('my-name').textContent = me.name;
    $('my-score').textContent = me.score;
    if ($('my-avatar').dataset.id !== me.id) {
        $('my-avatar').dataset.id = me.id;
        $('my-avatar').replaceChildren(avatar(me.avatar));
    }

    if (look !== 'on') pressed = false;
    $('buzz').hidden = look === 'other';
    $('other').hidden = look !== 'other';
    if (look === 'other' && $('other').dataset.id !== game.bookedId) {
        $('other').dataset.id = game.bookedId;
        $('other').replaceChildren(omino(game.teams.find(t => t.id === game.bookedId).avatar, 'happy'));
    }
    drawButton(buttonCanvas, look === 'other' ? 'off' : look, pressed || look === 'mine');
    if (look === 'mine' && !wasMine) navigator.vibrate?.([80, 40, 160]);
    wasMine = look === 'mine';

    const ranked = [...game.teams].sort((a, b) => b.score - a.score);
    syncList($('ranking'), ranked, team => h('li', {}, h('span'), avatar(team.avatar), h('span', {}, team.name), h('span')), (li, team) => {
        const [place, , score] = li.querySelectorAll('span');
        const prize = medal(team, ranked);
        const rank = prize ?? String(1 + ranked.filter(t => t.score > team.score).length);
        if (place.dataset.rank !== rank) {
            place.dataset.rank = rank;
            place.replaceChildren(prize ? sprite(prize) : rank);
        }
        score.textContent = team.score;
        li.classList.toggle('me-row', team === me);
        li.classList.toggle('offline', !team.connected);
    });
}

function buzz(e) {
    e.preventDefault();
    if (pressed || $('play').dataset.look !== 'on') return;
    pressed = true;
    socket.emit('buzz');
    drawButton(buttonCanvas, 'on', true);
}
// pointerdown scatta al tocco, senza aspettare che il dito si alzi; click serve alla tastiera
$('buzz').addEventListener('pointerdown', buzz);
$('buzz').addEventListener('click', buzz);
$('buzz').addEventListener('contextmenu', e => e.preventDefault());

function render() {
    if (!game || !$('notice').hidden) return;
    const me = game.teams.find(t => t.id === teamId);
    // In attesa del rientro automatico non mostrare per un attimo l'iscrizione
    if (!me && token && !teamId) return;
    $('login').hidden = Boolean(me);
    $('play').hidden = !me;
    if (me) renderPlay(me); else renderLogin();
}

// ---------------------------------------------------------------- schermo acceso

// L'API ufficiale richiede HTTPS; NoSleep ripiega su un video muto. Serve un tocco.
const noSleep = new NoSleep();
addEventListener('click', () => {
    if (teamId || sending) Promise.resolve(noSleep.enable()).catch(console.error);
});
