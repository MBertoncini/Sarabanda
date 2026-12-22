// Tutta la grafica del gioco è disegnata qui, un carattere per pixel.
// Per ritoccare uno sprite basta modificare le sue righe.

export const INK = {
    '.': null,
    k: '#1c1426', // inchiostro
    w: '#fbf3dd', // carta
    s: '#c9b9a0', // carta in ombra
    r: '#d8343f', // rosso
    R: '#8c1c3a', // rosso scuro
    p: '#ff7a6b', // rosso chiaro
    y: '#ffc83d', // giallo
    o: '#d98324', // giallo scuro
    g: '#4fae4a', // verde
    G: '#24683f', // verde scuro
    b: '#3f7fd6', // azzurro
    B: '#23427f', // blu
    c: '#8fd0f0', // celeste
    m: '#7a6f86', // grigio
    M: '#4a4058'  // grigio scuro
};

const SPRITES = {
    // Cuffie e tasto pausa: l'idea del logo originale
    logo: `
...........kkkkkkkkkk...........
........kkkccccccccckkkk........
......kkcccbbbbbbbbbbbbbkk......
.....kccbbbkkkkkkkkkkbbbBBk.....
....kcbbbkk..........kkbbBBk....
...kcbbkk..............kkbBBk...
...kcbk....kkkkkkkkkk....kbBk...
..kcbk...kkyyyyyyyyyykk...kbBk..
..kcbk..kyyoooooooooooyk..kbBk..
..kcbk..kyorrrrrrrrrrRok..kbBk..
..kcbk.kyorprrrrrrrrrrRok.kbBk..
.kkkkk.kyorprwwkrrwwkrRok.kkkkk.
kccbbBkkyorrrwwkrrwwkrRokkccbbBk
kcbbbBRkyorrrwwkrrwwkrRokRcbbbBk
kcbbbBRkyorrrwwkrrwwkrRokRcbbbBk
kcbbbBRkyorrrwwkrrwwkrRokRcbbbBk
kcbbbBRkyorrrwwkrrwwkrRokRcbbbBk
kcbbbBRkyorrrrkkrrrkkrRokRcbbbBk
kcbbBBRk.kyorrrrrrrrRRok.kRcbbBBk
kbbBBBRk.kyooRRRRRRRRook.kRbbBBBk
.kBBBBk...kkoooooooookk...kBBBBk.
..kkkk......kkkkkkkkk......kkkk..`,
    play: `
kkk.......
kwwkk.....
kwwwwkk...
kwwwwwwkk.
kwwwwwwwwk
kwwwwwwwwk
kwwwwwwkk.
kwwwwkk...
kwwkk.....
kkk.......`,
    pause: `
kkkk..kkkk
kwwk..kwwk
kwwk..kwwk
kwwk..kwwk
kwwk..kwwk
kwwk..kwwk
kwwk..kwwk
kwwk..kwwk
kwsk..kwsk
kkkk..kkkk`,
    eye: `
...kkkkkk...
.kkwwwwwwkk.
kwwwbbbbwwwk
kwwbbkkbbwwk
kwwbbkkbbwwk
kwwwbbbbwwwk
.kkwwwwwwkk.
...kkkkkk...`,
    gear: `
....kkkk....
.kkkkwwkkkk.
.kwwwwwwwwk.
.kwwwwwwwwk.
kkwwkkkkwwkk
kwwwk..kwwwk
kwwwk..kwwwk
kkwwkkkkwwkk
.kwwwwwwwwk.
.kwwwwwwwwk.
.kkkkwwkkkk.
....kkkk....`,
    list: `
kkkkkkkkkkk
kwwwwwwwwwk
kwrkkkkkkwk
kwwwwwwwwwk
kwrkkkkkkwk
kwwwwwwwwwk
kwrkkkkkkwk
kwwwwwwwwwk
kkkkkkkkkkk`,
    note: `
....kkkkkkk
....kyyyyyk
....kykkkyk
....kyk.kyk
....kyk.kyk
....kyk.kyk
.kkkkyk.kyk
kyyyyykkkyk
kyyyokyyyyk
.kkkkkyyyok
......kkkk.`,
    crown: `
k....kk....k
kk..kyyk..kk
kykkyyyykkyk
kyyyyyyyyyyk
kyyryyyyryyk
kyyyyyyyyyyk
kooooooooook
kkkkkkkkkkkk`,
    dice: `
kkkkkkkkkkk
kwwwwwwwwwk
kwkkwwwkkwk
kwkkwwwkkwk
kwwwwwwwwwk
kwwwwrrwwwk
kwwwwwwwwwk
kwkkwwwkkwk
kwkkwwwkkwk
kssssssssk.
kkkkkkkkkk.`,
    check: `
........kkk
.......kwwk
......kwwwk
kkk..kwwwk.
kwwkkwwwk..
kwwwwwwk...
.kwwwwk....
..kwwk.....
...kk......`,
    cross: `
kkk....kkk
kwwk..kwwk
kwwwkkwwwk
.kwwwwwwk.
..kwwwwk..
..kwwwwk..
.kwwwwwwk.
kwwwkkwwwk
kwwk..kwwk
kkk....kkk`,
    half: `
kkkkkkkkkk
kwwwwkkkkk
kwwwwkMMMk
kwwwwkMMMk
kwwwwkMMMk
kwwwwkMMMk
kwwwwkkkkk
kkkkkkkkkk`,
    speaker: `
....kkk....
...kwwk..k.
kkkwwwk.k.k
kwwwwwk.k.k
kwwwwwk.k.k
kwwwwwk.k.k
kkkwwwk.k.k
...kwwk..k.
....kkk....`,
    camera: `
....kkkk......
.kkkkyykkkkkk.
kwwwwwwwwwwwwk
kwwwkkkkkwwrwk
kwwkccbbbkwwwk
kwkcwbbbbBkwwk
kwkcbbbbbBkwwk
kwkbbbbbBBkwwk
kwwkbbBBBkwwwk
ksssskkkkssssk
.kkkkkkkkkkkk.`,
    unplugged: `
kk.......kk
kwk.....kwk
.kwkkkkkwk.
..kwyyywk..
..kywywyk..
..kyywyyk..
..kywywyk..
..kwyyywk..
.kwkkkkkwk.
kwk.....kwk
kk.......kk`,
    phone: `
kkkkkkkk
kwwkkwwk
kwwwwwwk
kbccbbbk
kbcbbbbk
kbbbbbbk
kbbbbbbk
kbbbbbbk
kbbbbbBk
kwwkkwwk
kwwkkwwk
kkkkkkkk`,
    disc: `
...kkkkkk...
.kkMMMMMMkk.
.kMMmMMMMMk.
kMmMMMMMMMMk
kMMMMrrMMMMk
kMMMrwwrMMMk
kMMMrwwrMMMk
kMMMMrrMMMMk
kMMMMMMMMmMk
.kMMMMMmMMk.
.kkMMMMMMkk.
...kkkkkk...`
};

// Stesso disegno, altri colori
const TINTS = {
    'crown-gold': ['crown', {}],
    'crown-silver': ['crown', { y: '#e3e8f2', o: '#8d96ad', r: '#3f7fd6' }],
    'crown-bronze': ['crown', { y: '#e0905a', o: '#8f4d2c', r: '#24683f' }]
};

const MONO = new Set(['play', 'pause', 'gear', 'check', 'cross', 'speaker']);

const cache = new Map();

function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
}

function spriteData(name) {
    if (cache.has(name)) return cache.get(name);
    const [shape, tint] = TINTS[name] ?? [name, {}];
    const ink = { ...INK, ...tint };
    const rows = SPRITES[shape].trim().split('\n');
    const w = Math.max(...rows.map(r => r.length));
    const [c, ctx] = canvas(w, rows.length);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (!ink[ch]) return;
        ctx.fillStyle = ink[ch];
        ctx.fillRect(x, y, 1, 1);
    }));
    const data = { canvas: c, url: c.toDataURL(), w, h: rows.length };
    cache.set(name, data);
    return data;
}

export const spriteCanvas = name => spriteData(name).canvas;

// Sprite come <img>; scale = quanti pixel dello schermo per ogni pixel disegnato
export function sprite(name, scale = 2) {
    const { url, w, h } = spriteData(name);
    const img = new Image(w * scale, h * scale);
    img.src = url;
    img.alt = '';
    img.className = MONO.has(name) ? 'px mono' : 'px';
    return img;
}

// Riempie gli elementi <i data-sprite="nome" data-scale="3"> scritti nell'HTML
export function hydrateSprites(root = document) {
    root.querySelectorAll('i[data-sprite]').forEach(i =>
        i.replaceWith(sprite(i.dataset.sprite, Number(i.dataset.scale) || 2)));
    const icon = document.querySelector('link[rel=icon]');
    if (icon) icon.href = spriteData('logo').url;
}

// ---- Sfondi ripetuti, passati al CSS come variabili

function tile(w, h, paint) {
    const [c, ctx] = canvas(w, h);
    paint((color, x, y, tw = 1, th = 1) => { ctx.fillStyle = INK[color] || color; ctx.fillRect(x, y, tw, th); });
    return `url(${c.toDataURL()})`;
}

export function installTiles() {
    const set = (name, value) => document.documentElement.style.setProperty(name, value);

    // Piega del sipario
    const fold = ['R', 'R', 'r', 'r', 'r', 'p', 'r', 'r', 'r', 'R', 'R', '#5e1230'];
    set('--tile-curtain', tile(12, 1, dot => fold.forEach((c, x) => dot(c, x, 0))));

    // Mantovana: piega più smerlo con la frangia gialla
    set('--tile-valance', tile(24, 16, dot => {
        for (let x = 0; x < 24; x++) {
            const depth = Math.round(8 + 5 * Math.sin((x + 0.5) / 24 * Math.PI));
            dot(fold[x % 12], x, 0, 1, depth);
            dot('y', x, depth, 1, 1);
            dot(x % 2 ? 'o' : 'y', x, depth + 1, 1, 1);
            dot('k', x, depth + 2, 1, 1);
        }
    }));

    // Assi del palco
    set('--tile-floor', tile(32, 16, dot => {
        dot('#a85f34', 0, 0, 32, 16);
        dot('#c67a42', 0, 0, 32, 1);
        dot('#c67a42', 0, 8, 32, 1);
        dot('#6e3826', 0, 7, 32, 1);
        dot('#6e3826', 0, 15, 32, 1);
        dot('#6e3826', 9, 0, 1, 7);
        dot('#6e3826', 25, 8, 1, 7);
        dot('#8f4d2c', 14, 3, 7, 1);
        dot('#8f4d2c', 3, 11, 9, 1);
    }));

    // Carta da parati della platea: notine su blu
    set('--tile-wall', tile(32, 32, dot => {
        dot('#23427f', 0, 0, 32, 32);
        for (const [x, y] of [[4, 4], [20, 20]]) {
            dot('#2d5196', x + 3, y, 1, 6);
            dot('#2d5196', x + 4, y, 2, 1);
            dot('#2d5196', x + 5, y + 1, 1, 2);
            dot('#2d5196', x + 1, y + 5, 3, 2);
        }
    }));
}

// ---- Il bottone gigante del telefono

const BUTTON_COLORS = {
    off: ['#4a4058', '#7a6f86', '#a79cb0', '#332a42'],
    on: ['#8c1c3a', '#d8343f', '#ff7a6b', '#5e1230'],
    mine: ['#24683f', '#4fae4a', '#a5dc7a', '#174a30']
};

export function drawButton(cv, look, pressed) {
    const W = 72, H = 66;
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    const disc = (cy, rx, ry, color) => {
        ctx.fillStyle = color;
        for (let y = -ry; y <= ry; y++) {
            const half = Math.round(rx * Math.sqrt(1 - (y * y) / ((ry + 0.5) * (ry + 0.5))));
            ctx.fillRect(W / 2 - half, cy + y, half * 2, 1);
        }
    };
    const [side, face, light, dark] = BUTTON_COLORS[look];
    const top = pressed ? 31 : 26;

    for (const y of [33, 36, 38]) disc(y, 35, 27, INK.k); // base
    disc(36, 34, 26, INK.s);
    disc(34, 34, 26, INK.w);
    for (let y = 35; y >= top; y--) disc(y, 29, 22, INK.k);
    for (let y = 34; y > top; y--) disc(y, 28, 21, y > 32 ? dark : side); // fianco
    disc(top, 28, 21, light);           // cupola: filo di luce, faccia, ombra
    disc(top + 1, 28, 20, face);

    // riflesso a gradini
    ctx.fillStyle = light;
    ctx.fillRect(17, top - 11, 3, 5);
    ctx.fillRect(20, top - 14, 4, 3);
    ctx.fillRect(24, top - 16, 6, 2);

    // simbolo pausa
    for (const x of [27, 39]) {
        ctx.fillStyle = side;
        ctx.fillRect(x + 1, top - 8, 7, 19);
        ctx.fillStyle = look === 'off' ? INK.s : INK.w;
        ctx.fillRect(x, top - 9, 6, 18);
    }
}

// ---- Piccoli aiuti per costruire la pagina senza mai passare da innerHTML

export function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
        else if (key in el) el[key] = value;
        else el.setAttribute(key, value);
    }
    el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
    return el;
}

// ---- Le facce delle squadre, ritagliate: foto ovali o disegni già trasparenti

const OVAL = 0.4; // mezza larghezza dell'ovale, rispetto al lato

// Toglie tutto quello che sta fuori dall'ovale
export function cutOval(ctx, size) {
    const image = ctx.getImageData(0, 0, size, size), half = size / 2;
    for (let i = 0; i < size * size; i++) {
        const x = (i % size + 0.5 - half) / (size * OVAL), y = (Math.floor(i / size) + 0.5 - half) / half;
        if (x * x + y * y > 1) image.data[i * 4 + 3] = 0;
    }
    ctx.putImageData(image, 0, 0);
}

// Faccia di riserva, mentre si carica quella vera o se manca
function plainFace() {
    const [c, ctx] = canvas(56, 56);
    ctx.fillStyle = INK.y;
    ctx.fillRect(0, 0, 56, 56);
    ctx.fillStyle = INK.k;
    for (const [x, y, w, t] of [[18, 20, 5, 9], [33, 20, 5, 9], [18, 38, 20, 3], [15, 35, 3, 3], [38, 35, 3, 3]]) ctx.fillRect(x, y, w, t);
    cutOval(ctx, 56);
    return c;
}

const faces = new Map();

// { canvas, ready }: canvas è subito utilizzabile e diventa la faccia vera quando ready si risolve
export function faceOf(id) {
    if (faces.has(id)) return faces.get(id);
    const face = { canvas: plainFace(), ready: Promise.resolve() };
    faces.set(id, face);
    if (id === null) return face;
    const img = new Image();
    img.src = '/avatar/' + encodeURIComponent(id);
    face.ready = img.decode().then(() => {
        const side = Math.min(img.naturalWidth, img.naturalHeight), size = Math.min(side, 256);
        const [c, ctx] = canvas(size, size);
        ctx.imageSmoothingEnabled = side > size;
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        // Angolo pieno: è una foto qualsiasi, va ritagliata
        if (ctx.getImageData(0, size - 1, 1, 1).data[3] > 0) cutOval(ctx, size);
        face.canvas = c;
    }).catch(() => { faces.delete(id); });
    return face;
}

export function avatar(id, className = 'avatar') {
    const face = faceOf(id), cv = h('canvas', { className });
    const paint = () => {
        cv.width = face.canvas.width;
        cv.height = face.canvas.height;
        cv.getContext('2d').drawImage(face.canvas, 0, 0);
    };
    paint();
    face.ready.then(paint);
    return cv;
}

// Corona per i primi tre, a parità di punti la stessa; serve almeno un punto
export function medal(team, teams) {
    if (team.score < 1) return null;
    return ['crown-gold', 'crown-silver', 'crown-bronze'][teams.filter(t => t.score > team.score).length] ?? null;
}

// "Artista - Titolo" su due righe
export const splitTitle = title => title.replace(/\s+[-–]\s+/, '\n');

// Il titolo più grande che entra nello spazio, senza spezzare le parole
export function fitText(el, width, height) {
    let low = 24, high = 400;
    el.style.width = `${width}px`;
    el.style.maxWidth = `${width}px`;
    el.style.overflowWrap = 'normal'; // una parola troppo lunga deve sporgere, non andare a capo
    while (high - low > 2) {
        const size = (low + high) >> 1;
        el.style.fontSize = `${size}px`;
        if (el.scrollWidth <= width && el.scrollHeight <= height) low = size; else high = size;
    }
    el.style.fontSize = `${low}px`;
    el.style.width = el.style.maxWidth = el.style.overflowWrap = '';
}

export function toaster(el) {
    let timer;
    return message => {
        el.textContent = message;
        el.classList.add('show');
        clearTimeout(timer);
        timer = setTimeout(() => el.classList.remove('show'), 3500);
    };
}

// Riusa gli elementi già a schermo: gli omini non ripartono a ogni aggiornamento
export function syncList(parent, items, create, update) {
    const old = new Map([...parent.children].map(el => [el.dataset.key, el]));
    items.forEach((item, i) => {
        let el = old.get(item.id);
        if (!el) {
            el = create(item);
            el.dataset.key = item.id;
        }
        old.delete(item.id);
        update(el, item);
        if (parent.children[i] !== el) parent.insertBefore(el, parent.children[i] || null);
    });
    old.forEach(el => el.remove());
}
