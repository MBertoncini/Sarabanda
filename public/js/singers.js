// Le stelle della musica: marionette in pixel art. Le teste sono disegnate a caratteri, solo la metà
// sinistra (dal bordo al centro): l'altra è specchiata. Braccia e gambe sono snodate e si muovono ad angoli.
import { INK, spriteCanvas } from './pixel.js';

const SKIN = { f: '#f6c39a', F: '#d99368', R: '#a8323f', w: '#ffffff', k: '#1c1426' };

const SINGERS = {
    freddie: {
        ink: { ...SKIN, h: '#2a1d22', H: '#5b434a' },
        head: `
.....hhhhhh
...hhhhHHHh
..hhhHHhhhh
.hhhhhhhhhh
.hhhhhfffff
.hhhfffffff
.hhffffffff
.hhfhhhhhff
ffhffffffff
fFfffwwkfff
fFfffwwkffF
.fffffffffF
..ffffffFFF
..fffhhhhhh
..ffhhhhhhh
..ffhhwwwww
...ffffRRRR
...ffffffff
....ffffFFF
......fffff`,
        // giubbotto giallo con le fibbie, pantaloni bianchi con la riga rossa
        torso: { y: '#ffd23f', o: '#d98324', w: '#ffffff', b: '#3a2c30' },
        body: [[2, '..yyyyyww'], [3, 'yyyyyyyww'], [1, 'yyybbbbww'], [3, 'yyyyyyyww'], [1, 'yyybbbbww'], [3, 'oyyyyyyww'], [1, '.oybbbbww'], [4, '.oyyyyyyw'], [2, '.oooooooo'], [2, '..bbbbbww']],
        sleeve: '#ffd23f', hand: SKIN.f, thigh: '#f4f1ea', shin: '#f4f1ea', stripe: '#d8343f', shoe: '#ffffff'
    },
    michael: {
        ink: { ...SKIN, f: '#c98a5e', F: '#99603c', h: '#1a1218', j: '#2c2540', J: '#5d5482' },
        head: `
.....jjjjjj
....jjjJJJj
....jjjjjjj
....wwwwwww
....wwwwwww
.jjjjjjjjjj
jjjJJJJjjjj
..hhhffffff
..hhfffffff
.hhhfhhhhff
.hhffffffff
.hhffwwkfff
.hhffwwkfff
.hhfffffffF
.hhfffffffF
.hhhfffffff
..hhfffRRRR
...hfffffff
.....fffFFF
.......ffff`,
        extra: [['#1a1218', 12, 7, 2, 3], ['#1a1218', 13, 9, 1, 3]], // il ricciolo
        torso: { j: '#2c2540', J: '#6a60a0', w: '#ffffff', y: '#ffc83d' },
        body: [[2, '..jjjjjww'], [1, 'jjJjjjjww'], [2, 'jjjjjJjww'], [1, 'jjjjjjjww'], [2, 'jjJjjjjww'], [2, 'jjjjJjjww'], [2, '.jjjjjjww'], [2, '.jJjjjjww'], [4, '.jjjjJjww'], [2, '..jjjyyyy'], [2, '..jjjjjjj']],
        sleeve: '#3b3358', hand: '#c98a5e', glove: '#ffffff', thigh: '#2c2540', shin: '#2c2540', sock: '#ffffff', shoe: '#14101f'
    },
    bowie: {
        ink: { ...SKIN, f: '#fbe3d0', F: '#dfae97', h: '#e0481f', H: '#ff8a3c', w: '#ffffff', p: '#f0a08c' },
        head: `
.......h.hh
....h.hhHHh
...hhhhHHhh
..hhhHHhhhh
.hhhHHhhhhh
..hhhhhhhhh
.hhhhhhfhhf
..hhhffffff
.hhhfffffff
..hhfffffff
.hhffwwkfff
.hhffwwkfff
.hhfffffffF
hhhfffffffF
hhhfpfffFFF
.hhffpfffff
hhh.ffFRRRR
hhh..ffffff
.h....ffFFF
.......ffff`,
        // il fulmine di Aladdin Sane
        extra: [['#3f7fd6', 15, 6, 3, 1], ['#3f7fd6', 14, 7, 4, 1], ['#3f7fd6', 14, 8, 3, 1], ['#3f7fd6', 13, 9, 4, 1], ['#3f7fd6', 12, 10, 6, 1], ['#3f7fd6', 12, 11, 6, 1], ['#3f7fd6', 15, 12, 3, 1], ['#3f7fd6', 14, 13, 3, 1], ['#3f7fd6', 14, 14, 2, 1], ['#3f7fd6', 13, 15, 2, 1], ['#3f7fd6', 13, 16, 1, 1], ['#d8343f', 14, 6, 3, 1], ['#d8343f', 13, 7, 4, 1], ['#d8343f', 13, 8, 3, 1], ['#d8343f', 12, 9, 4, 1], ['#d8343f', 11, 10, 6, 1], ['#d8343f', 11, 11, 6, 1], ['#d8343f', 14, 12, 3, 1], ['#d8343f', 13, 13, 3, 1], ['#d8343f', 13, 14, 2, 1], ['#d8343f', 12, 15, 2, 1], ['#d8343f', 12, 16, 1, 1], ['#ffffff', 15, 10, 2, 2], ['#1c1426', 14, 10, 1, 2]],
        torso: { b: '#2f64c8', c: '#7fd2ee', r: '#d8343f', y: '#ffc83d' },
        body: [[2, 'yyrrrbbff'], [2, 'yrrrbbbcf'], [2, 'rrrbbbccc'], [2, 'rrbbbcccr'], [2, '.bbbcccrr'], [2, '.bbcccrrr'], [2, '.bcccrrrb'], [2, '.cccrrrbb'], [3, '.yyyyyyyy'], [3, '.bbbrrrcc']],
        sleeve: '#d8343f', hand: '#fbe3d0', thigh: '#2f64c8', shin: '#7fd2ee', sock: '#d8343f', shoe: '#8c1c3a'
    },
    angus: {
        ink: { ...SKIN, h: '#6b4028', H: '#96603c', g: '#23427f', G: '#16294f' },
        head: `
......ggggg
....ggggggg
...gggggggg
...gggggggg
..GGGGGGGGG
.hhhhfhfhff
.hhHhffffff
hhHhfffffff
hhHhfhhhhff
.hhhfffffff
hhHhffwkfff
hhHhffwkffF
.hhhfffffFF
hhHhfffffff
hhhhfffkkkk
hhhhffkwwww
hh.hffkRRRR
h.h.ffkkkkk
h....ffffff
.......ffff`,
        extra: [['#ffc83d', 10, 1, 2, 1], ['#ffc83d', 9, 2, 4, 1], ['#ffc83d', 9, 3, 1, 1], ['#ffc83d', 12, 3, 1, 1]], // la A sul berretto
        torso: { g: '#23427f', G: '#16294f', w: '#ffffff', r: '#d8343f', y: '#ffc83d' },
        body: [[2, '..gggywwr'], [4, 'ggggyywwr'], [4, 'gggggyywr'], [4, '.ggggyyww'], [4, '.gggggywy'], [4, '.GGGGGGGG']],
        sleeve: '#23427f', hand: SKIN.f, thigh: '#23427f', shin: SKIN.f, sock: '#fbf3dd', shoe: '#14101f', shorts: true
    },
    celentano: {
        ink: { ...SKIN, f: '#eab48a', F: '#c58558', h: '#2a1c18', S: '#b98a70', H: '#4d362c' },
        head: `
......hhhhh
....hhhHHHh
...hhhHhhhh
..hhhhhhhhh
..hhhhhffff
..hhfffffff
..hhfffffff
..hffffffff
..hfhhhhhff
..hhhhhhhhf
fffffffffff
fFfffwwkffF
fFffFwwkffF
.ffffFFfffF
.ffffffffFF
..ffffffFFF
..fFfffffFF
..fFkkkkkkk
..ffkwwwwww
..Sffkwwwww
...SSffffff
....SSSSSSS
.....SSSSSS`,
        torso: { w: '#fbf3dd', W: '#c9b9a0', f: '#eab48a', k: '#2a2035', y: '#ffc83d' },
        body: [[2, '..wwkwwff'], [4, 'wwwwkwwff'], [4, 'wwwwkwwwf'], [4, '.wwwkwwww'], [5, '.WwwkwwwW'], [1, '..kkkkkyy'], [2, '..kkkkkkk']],
        sleeve: '#fbf3dd', hand: '#eab48a', thigh: '#3a2d48', shin: '#3a2d48', shoe: '#8f4d2c'
    },
    carra: {
        ink: { ...SKIN, f: '#fbd0ac', F: '#e39f7c', h: '#ffe07a', H: '#fff6c8', b: '#3f7fd6', R: '#e0243f' },
        head: `
.....hhhhhh
...hhhHHHHh
..hhhHHhhhh
.hhhHHhhhhh
.hhhHhhhhhh
hhhhHhhhhhh
hhhhhhhHhhh
hhhhhhhHhhh
hhhhfhhhhhh
hhHhffhhhfh
hhHfkkkkfff
hhHfbwwkfff
hhHfbwwkfff
hhHffffffff
hhHhfffffFF
hhhhfffffff
hhhhffRRRRR
hhhh.ffRRRR
hhh..ffffff
.hh....ffff`,
        torso: { r: '#e0243f', R: '#9c1530', y: '#ffc83d', w: '#ffb3a8' },
        body: [[2, '..rrrrrff'], [2, '.rrwrrrrf'], [4, '.rrrrrwrr'], [4, '..rrwrrrr'], [4, '..rrrrrwr'], [2, '..yyyyyyy'], [4, '.rrrrwrrr']],
        sleeve: '#e0243f', hand: '#fbd0ac', thigh: '#e0243f', shin: '#e0243f', shoe: '#ffc83d', flare: 8, thin: true
    }
};

// ---- Un foglio trasparente: ci si disegna una figura, le si dà il contorno e la si timbra sul palco

const SIZE = 220, OX = 110, OY = 180; // il punto (OX, OY) è dove poggiano i piedi
const sheet = () => {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    return c.getContext('2d');
};
const layer = sheet(), shadow = sheet(), inked = sheet();

export function stamp(g, { x, y, rot = 0, sx = 1, sy = 1 }, paint) {
    layer.clearRect(0, 0, SIZE, SIZE);
    layer.save();
    layer.imageSmoothingEnabled = false;
    layer.translate(OX, OY);
    paint(layer);
    layer.restore();
    shadow.globalCompositeOperation = 'copy';
    shadow.drawImage(layer.canvas, 0, 0);
    shadow.globalCompositeOperation = 'source-in';
    shadow.fillStyle = INK.k;
    shadow.fillRect(0, 0, SIZE, SIZE);
    inked.clearRect(0, 0, SIZE, SIZE);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) inked.drawImage(shadow.canvas, dx, dy);
    inked.drawImage(layer.canvas, 0, 0);
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(Math.round(x), Math.round(y));
    g.rotate(rot * Math.PI / 180);
    g.scale(sx, sy);
    g.drawImage(inked.canvas, -OX, -OY);
    g.restore();
}

export function rect(c, color, x, y, w, h = 1) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
}

// Segmento spesso, a quadratini. Restituisce la punta. Angoli in gradi: 0 giù, 90 avanti, 180 su.
export function limb(c, x, y, angle, length, from, to, color) {
    const a = angle * Math.PI / 180, ex = x + Math.sin(a) * length, ey = y + Math.cos(a) * length;
    const steps = Math.ceil(length);
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, w = Math.round(from + (to - from) * t);
        rect(c, color, x + (ex - x) * t - w / 2, y + (ey - y) * t - w / 2, w, w);
    }
    return [ex, ey];
}

const heads = new Map();
function headOf(name) {
    if (heads.has(name)) return heads.get(name);
    const { head, ink, extra = [] } = SINGERS[name];
    const rows = head.trim().split('\n');
    const c = document.createElement('canvas');
    c.width = rows[0].length * 2;
    c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        rect(g, ink[ch], x, y, 1);
        rect(g, ink[ch], c.width - 1 - x, y, 1);
    }));
    extra.forEach(e => rect(g, ...e));
    heads.set(name, c);
    return c;
}

const THIGH = 14, SHIN = 14, TRUNK = 22;
const rad = a => a * Math.PI / 180;

// pose: legs e arms sono [dietro, davanti], ognuno [angolo sopra, angolo sotto].
// I piedi restano a terra da soli: piegando le gambe la figura si abbassa.
export function puppet(g, name, { x, y, face = 1, rot = 0, lean = 0, jump = 0, tilt = 0, nod = 0, stretch = 1, legs, arms, hold, back }) {
    const who = SINGERS[name];
    stamp(g, { x, y: y - jump, rot, sx: face }, c => {
        const reach = ([a, b]) => Math.cos(rad(a)) * THIGH * stretch + Math.cos(rad(b)) * SHIN * stretch;
        const hip = -Math.max(reach(legs[0]), reach(legs[1])) - 4;
        const top = hip - TRUNK;
        const hands = [];

        const leg = i => {
            const [a, b] = legs[i], side = i ? 4 : -4;
            const [kx, ky] = limb(c, side, hip, a, THIGH * stretch, 7, 6, who.thigh);
            if (who.shorts) limb(c, kx, ky, a, 1, 6, 6, SKIN.f);
            const [fx, fy] = limb(c, kx, ky, b, SHIN * stretch, who.shorts ? 5 : 6, who.flare ?? 5, who.shin);
            if (who.sock) limb(c, kx + (fx - kx) * .6, ky + (fy - ky) * .6, b, SHIN * stretch * .4, 5, 5, who.sock);
            if (who.stripe) limb(c, side + 2, hip, a, THIGH * stretch, 1, 1, who.stripe);
            if (who.stripe) limb(c, kx + 2, ky, b, SHIN * stretch, 1, 1, who.stripe);
            rect(c, who.shoe, fx - 3, fy + 1, 9, 4);
        };
        const arm = i => {
            const [a, b] = arms[i], w = who.thin ? 4 : 5;
            const [ex, ey] = limb(c, lean + (i ? 7 : -7), top + 4, a, 12, w + 1, w, who.sleeve);
            const [hx, hy] = limb(c, ex, ey, b, 11, w, w, who.sleeve);
            rect(c, i && who.glove || who.hand, hx - 3, hy - 3, 6, 6);
            hands[i] = [hx, hy];
        };

        back?.(c, { hip, top, lean });
        arm(0);
        leg(0);
        leg(1);
        let row = 0;
        for (const [count, half] of who.body) for (let n = 0; n < count; n++, row++) {
            const dx = Math.round(lean * (1 - row / TRUNK));
            [...half].forEach((ch, i) => {
                const color = who.torso[ch] ?? who.ink[ch];
                if (!color) return;
                rect(c, color, dx - 9 + i, top + row, 1);
                rect(c, color, dx + 8 - i, top + row, 1);
            });
        }
        const head = headOf(name);
        c.save();
        c.imageSmoothingEnabled = false;
        c.translate(Math.round(lean * 1.15), Math.round(top + 2 + nod));
        c.rotate(rad(tilt));
        c.drawImage(head, -head.width / 2, -head.height);
        c.restore();
        // La mano davanti passa sopra a tutto, attrezzi compresi
        hold?.(c, { hip, top, lean, hands, late: false });
        arm(1);
        hold?.(c, { hip, top, lean, hands, late: true });
    });
}

// ---- La squadra: una faccia con braccia e gambe, più quello che le stelle le mettono addosso

export const FACE = 56; // lato della faccia; l'ovale è largo circa 45

// La faccia alla misura richiesta, con i bordi netti
const fitted = new WeakMap();
export function fitFace(face, size) {
    const known = fitted.get(face)?.[size];
    if (known) return known;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = face.width > size;
    g.imageSmoothingQuality = 'high';
    g.drawImage(face, 0, 0, size, size);
    const image = g.getImageData(0, 0, size, size);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 127 ? 255 : 0;
    g.putImageData(image, 0, 0);
    fitted.set(face, { ...fitted.get(face), [size]: c });
    return c;
}

// Gambette e braccine, disegnate dietro alla faccia. Il punto (0, 0) è a terra, in mezzo ai piedi.
export function limbs(c, { size = FACE, leg = 14, step = 0, knees = 0, arms = [-40, 40] }) {
    const hip = -leg - 2, inside = 6; // le gambe partono da dentro la faccia
    for (const side of [-1, 1]) {
        // gambe di gomma: knees le piega verso l'esterno o l'interno
        const lift = Math.max(0, step * side) * 6, foot = -lift - 3;
        const x = side * size * .17, kx = x + side * knees, ky = (hip + foot) / 2;
        const line = (x0, y0, x1, y1) => { for (let i = 0; i <= 12; i++) rect(c, '#3f7fd6', x0 + (x1 - x0) * i / 12 - 2, y0 + (y1 - y0) * i / 12 - 2, 5, 5); };
        line(x, hip - inside, kx, ky);
        line(kx, ky, x, foot);
        rect(c, '#d8343f', x - (side < 0 ? 7 : 3), foot, 10, 5);
        rect(c, '#fbf3dd', x - (side < 0 ? 7 : 3), foot + 4, 10, 1);
    }
    [-1, 1].forEach((side, i) => {
        const [hx, hy] = limb(c, side * size * .38, hip - size * .4, arms[i], size * .4, 5, 4, '#ffc83d');
        rect(c, '#fbf3dd', hx - 4, hy - 3, 8, 7); // guantoni da cartone animato
        rect(c, '#fbf3dd', hx - 3, hy - 4, 6, 9);
        rect(c, '#c9b9a0', hx - 1, hy + 1, 1, 3);
        rect(c, '#c9b9a0', hx + 1, hy + 1, 1, 3);
    });
}

export function buddy(g, face, { x, y, rot = 0, sx = 1, sy = 1, jump = 0, size = FACE, leg = 14, step = 0, knees = 0, arms = [-40, 40], wear = [], shock = false }) {
    stamp(g, { x, y: y - jump, rot, sx, sy }, c => {
        const half = Math.round(size * .41), bottom = -leg - 2, top = bottom - size;
        const has = item => wear.includes(item);

        if (has('cape')) {
            for (let i = 0; i < size - 8; i++) rect(c, i % 9 < 2 ? '#8c1c3a' : '#d8343f', -half - 4 - i / 6, top + 16 + i, half * 2 + 8 + Math.round(i / 3));
            rect(c, '#fbf3dd', -half - 13, bottom + 7, half * 2 + 26, 4);
        }
        limbs(c, { size, leg, step, knees, arms });
        if (has('wig')) {
            for (let i = 0; i < size - 12; i++) { // più stretto in cima e in fondo
                const inset = Math.max(0, 6 - i, i - size + 16);
                rect(c, '#e8b83e', -half - 7 + inset, top + 4 + i, (half + 7 - inset) * 2);
            }
            rect(c, '#ffe07a', -half - 5, top + 8, 5, size - 17);
            rect(c, '#ffe07a', half, top + 8, 5, size - 17);
        }
        c.drawImage(fitFace(face, size), -size / 2, top);
        if (shock) { // solo sui pixel già disegnati
            c.save();
            c.globalCompositeOperation = 'source-atop';
            rect(c, 'rgba(143, 208, 240, .7)', -SIZE / 2, -SIZE, SIZE, SIZE * 2);
            c.restore();
        }
        if (has('bolt')) {
            for (const [color, w] of [['#3f7fd6', 9], ['#d8343f', 6]]) {
                const p = [[.7, .16], [.5, .5], [.66, .5], [.46, .88]];
                for (let n = 0; n < 3; n++) for (let i = 0; i <= 16; i++) {
                    rect(c, color, -size / 2 + size * (p[n][0] + (p[n + 1][0] - p[n][0]) * i / 16) - w / 2, top + size * (p[n][1] + (p[n + 1][1] - p[n][1]) * i / 16) - w / 2, w, w > 6 ? w - 2 : w);
                }
            }
        }
        if (has('cape')) for (let i = 0; i < 6; i++) { // collo di ermellino
            const dx = -half - 1 + i * (half * 2 + 2) / 6, dy = bottom - 11 + 7 * Math.sin((i + .5) / 6 * Math.PI);
            rect(c, '#fbf3dd', dx, dy, 10, 7);
            rect(c, '#1c1426', dx + 4, dy + 2, 2, 3);
        }
        if (has('wig')) { // il caschetto
            for (let i = 0; i < 18; i++) {
                const inset = [13, 9, 7, 5, 4, 3, 2, 1, 1][i] ?? 0;
                rect(c, '#ffe07a', -half - 4 + inset, top - 5 + i, (half + 4 - inset) * 2);
            }
            rect(c, '#fff6c8', -half + 7, top - 2, half * 2 - 20, 3);
            for (let i = 0; i < half / 2; i++) rect(c, i % 2 ? '#e8b83e' : '#ffe07a', -half + i * 4, top + 13, 4, i % 2 ? 1 : 3);
        }
        if (has('horns')) for (const side of [-1, 1]) for (let i = 0; i < 14; i++) {
            const w = Math.round(9 - i * .6);
            rect(c, i > 9 ? '#ff7a6b' : '#d8343f', side * (half - 10 + Math.round(4 * Math.sin(i / 4))) - w / 2, top + 8 - i, w);
        }
        if (has('hat')) fedora(c, 0, top + 10);
        for (const crown of wear.filter(w => w.startsWith('crown'))) c.drawImage(spriteCanvas(crown), -18, top - 13, 36, 24);
        if (has('helmet')) {
            const r = size / 2 + 7, cy = top + size / 2;
            c.fillStyle = 'rgba(143, 208, 240, .22)';
            for (let yy = -r; yy <= r; yy++) { const w = Math.round(Math.sqrt(r * r - yy * yy)); c.fillRect(-w, cy + yy, w * 2, 1); }
            for (let a = 0; a < 360; a += 3) rect(c, a % 90 < 60 ? '#fbf3dd' : '#c9b9a0', Math.cos(rad(a)) * r - 1.5, cy + Math.sin(rad(a)) * r - 1.5, 3, 3);
            for (let a = 195; a < 245; a += 4) rect(c, '#ffffff', Math.cos(rad(a)) * (r - 7) - 1, cy + Math.sin(rad(a)) * (r - 7) - 1, 3, 3);
        }
        if (has('guitar')) guitar(c, 4, bottom - 4, .9);
    });
}

export function fedora(c, x, y) {
    rect(c, '#2c2540', x - 15, y - 17, 30, 12);
    rect(c, '#5d5482', x - 10, y - 17, 12, 2);
    rect(c, '#ffffff', x - 15, y - 7, 30, 4);
    rect(c, '#2c2540', x - 25, y - 3, 50, 4);
    rect(c, '#5d5482', x - 20, y - 3, 18, 1);
}

// La diavoletta: corpo a due corna, manico in su
export function guitar(c, x, y) {
    for (let i = 0; i < 30; i++) rect(c, i % 5 ? '#5e3826' : '#c9b9a0', x + 5 + i, y - 4 - i * .55, 3, 4);
    rect(c, '#1c1426', x + 34, y - 25, 7, 6);
    rect(c, '#8c1c3a', x - 12, y - 6, 20, 14);
    rect(c, '#c4243a', x - 11, y - 7, 18, 12);
    rect(c, '#c4243a', x + 3, y - 12, 5, 6);
    rect(c, '#c4243a', x + 5, y + 4, 6, 4);
    rect(c, '#1c1426', x - 4, y - 5, 8, 7);
    rect(c, '#fbf3dd', x - 2, y - 3, 1, 4);
    rect(c, '#fbf3dd', x + 1, y - 3, 1, 4);
}
