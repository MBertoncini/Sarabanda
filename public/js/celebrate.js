// Lo spettacolo per chi raggiunge un obiettivo: una stella della musica sale sul palco e si occupa
// della squadra. Ogni scena è una funzione del tempo in secondi: per provarla basta cambiare t.
import { h, INK } from './pixel.js';
import { buddy, fedora, guitar, limb, puppet, rect } from './singers.js';

const W = 320, H = 180, FLOOR = 152;
const SCENE = 13, ENCORE = 9; // secondi

const { sin, cos, abs, floor, PI, min, max } = Math;
const prog = (t, from, to) => min(1, max(0, (t - from) / (to - from)));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const beat = (t, speed = 1) => abs(sin(t * PI * speed)); // rimbalzo

// ---------------------------------------------------------------- passi di danza

function walk(t, speed = 7) {
    const s = sin(t * speed);
    return [[s * 28, s * 28 - max(0, cos(t * speed)) * 40], [-s * 28, -s * 28 - max(0, -cos(t * speed)) * 40]];
}
const STAND = [[-10, -10], [10, 10]];
const flex = (t, power = 34) => { // il molleggiato: ginocchia dentro e fuori
    const k = (0.5 + 0.5 * sin(t * 9)) * power;
    return [[-k, k * .9], [k, -k * .9]];
};
const moonwalk = t => {
    const s = sin(t * 6), c = cos(t * 6);
    return [[s * 24, s * 24 - max(0, c) * 50], [-s * 24, -s * 24 - max(0, -c) * 50]];
};
const duckwalk = t => {
    const s = sin(t * 8);
    return [[22, -62 + s * 10], [70 + s * 14, 30 + s * 40]];
};
const strum = t => [[62, 118], [34, 74 + sin(t * 26) * 22]];
const withGuitar = (c, { hip, lean, late }) => { if (!late) guitar(c, lean / 2 + 2, hip - 5); };

// La mossa tipica di ognuno, usata nel gran finale
const MOVES = {
    freddie: t => ({ legs: [[-22, -14], [22, 14]], lean: 2, arms: [[-40, -70], [mix(120, 172, beat(t)), 176]], hold: micStand }),
    michael: t => ({ legs: moonwalk(t), lean: -2, arms: [[-30, 10], [120, 205]], tilt: 6 }),
    bowie: t => ({ legs: flex(t * .5, 14), jump: 3 + 3 * sin(t * 3), arms: [[-105 + sin(t * 3) * 12, -120], [105 - sin(t * 3) * 12, 120]] }),
    angus: t => ({ legs: duckwalk(t), jump: beat(t, 2) * 5, nod: sin(t * 16) * 1.5, tilt: sin(t * 16) * 12, arms: strum(t), hold: withGuitar }),
    celentano: t => ({ legs: flex(t), lean: sin(t * 4.5) * 7, tilt: sin(t * 4.5) * -9, arms: [[-35 + sin(t * 9) * 20, 20], [35 + sin(t * 9) * 20, 70]] }),
    carra: t => ({ legs: [[-14, -8], [14, 8]], lean: sin(t * 5) * 5, tilt: flip(t), arms: [[-150 + sin(t * 5) * 14, -165], [150 + sin(t * 5) * 14, 165]] })
};

// Il colpo di testa: giù piano, su di scatto
function flip(t) {
    const k = (t * .8) % 1;
    return k < .35 ? mix(0, 48, ease(k / .35)) : k < .55 ? mix(48, -46, ease((k - .35) / .2)) : mix(-46, 0, ease((k - .55) / .45));
}

function micStand(c, { hands, late }) {
    if (!late) return;
    const [x, y] = hands[1];
    limb(c, x - 5, y + 13, 160, 30, 2, 2, '#e3e8f2');
    rect(c, '#1c1426', x + 3, y - 20, 5, 6);
}

// ---------------------------------------------------------------- scenografie

const sky = (g, colors) => colors.forEach((c, i) => rect(g, c, 0, floor(i * FLOOR / colors.length), W, Math.ceil(FLOOR / colors.length)));

function boards(g, light = '#c67a42', base = '#a85f34', dark = '#6e3826') {
    rect(g, base, 0, FLOOR, W, H - FLOOR);
    rect(g, light, 0, FLOOR, W, 1);
    for (let y = 0; y < 3; y++) {
        rect(g, dark, 0, FLOOR + 8 + y * 9, W, 1);
        for (let x = 0; x < 6; x++) rect(g, dark, x * 60 + y * 23, FLOOR + 1 + y * 9, 1, 8);
    }
}

function beam(g, x, color, width = 40, sway = 0) {
    g.fillStyle = color;
    for (let y = 0; y < FLOOR + 6; y += 2) {
        const w = 6 + width * y / FLOOR;
        g.fillRect(floor(x + sway * y / FLOOR - w / 2), y, floor(w), 2);
    }
}

function rays(g, x, y, t, color) {
    g.fillStyle = color;
    for (let i = 0; i < 12; i++) {
        const a = i * PI / 6 + t * .35;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + cos(a) * 400, y + sin(a) * 400);
        g.lineTo(x + cos(a + .24) * 400, y + sin(a + .24) * 400);
        g.fill();
    }
}

function crowd(g, t, { clap = false, color = '#140d1e' } = {}) {
    for (let i = 0; i < 23; i++) {
        const x = i * 14.5 + (i % 2) * 3, y = H - 10 + (i % 3) * 3 - beat(t + (i % 3) * .06, 1) * 4;
        rect(g, color, x - 5, y - 5, 10, 9);
        rect(g, color, x - 3, y - 7, 6, 2);
        rect(g, color, x - 8, y + 4, 16, 14);
        if (i % 3 === 1 && !clap) continue;
        const open = clap ? beat(t, 1) * 6 : 6 + sin(t * 5 + i) * 2;
        for (const side of [-1, 1]) limb(g, x + side * 7, y + 5, side * (180 - open * 3), 17, 3, 3, color);
    }
}

const CONFETTI = ['#d8343f', '#ffc83d', '#4fae4a', '#3f7fd6', '#fbf3dd', '#ff7a6b'];
function confetti(g, t, count = 70) {
    if (t < 0) return;
    for (let i = 0; i < count; i++) {
        const fall = t * (34 + i % 7 * 6) - (i * 53 % 200);
        if (fall < 0) continue;
        const x = (i * 71 % W) + sin(t * 3 + i) * 7;
        rect(g, CONFETTI[i % 6], x, fall % (H + 10), sin(t * 9 + i) > 0 ? 4 : 2, 3);
    }
}

function sparkle(g, x, y, k, color = '#ffffff') {
    const s = floor(1 + 4 * sin(k * PI));
    rect(g, color, x - s, y, s * 2 + 1, 1);
    rect(g, color, x, y - s, 1, s * 2 + 1);
}
function sparkles(g, t, x, y, spread, count = 8, color) {
    for (let i = 0; i < count; i++) {
        const k = (t * 1.3 + i / count) % 1, n = floor(t * 1.3 + i / count) + i * 7;
        sparkle(g, floor(x + sin(n * 12.9) * spread), floor(y + sin(n * 78.2) * spread * .8), k, color);
    }
}

// ---------------------------------------------------------------- scene

const SHOWS = {
    // Freddie Mercury: botta e risposta col pubblico, poi incoronazione e squadra alzata come una coppa
    freddie: {
        title: name => `Freddie Mercury incorona ${name}`,
        draw(g, t, img) {
            sky(g, ['#1d1b4b', '#322a6b', '#5a3a86', '#94508f', '#d0707f']);
            const lift = ease(prog(t, 7.6, 8.6));
            if (lift) { g.globalAlpha = lift; rays(g, 182, 62, t, '#ffc83d'); g.globalAlpha = 1; }
            // torri delle luci
            for (const x of [22, 298]) {
                for (let y = 34; y < FLOOR; y += 10) { limb(g, x - 7, y, 45, 14, 1, 1, '#1c1426'); limb(g, x + 7, y, -45, 14, 1, 1, '#1c1426'); }
                rect(g, '#1c1426', x - 9, 30, 2, 124); rect(g, '#1c1426', x + 7, 30, 2, 124);
                for (let i = 0; i < 6; i++) rect(g, (floor(t * 3) + i) % 3 ? '#ffe9a8' : '#ffffff', x - 11 + i % 3 * 8, 22 + floor(i / 3) * 7, 6, 5);
            }
            boards(g);
            const singing = t > 2.4 && t < 5;
            const fx = mix(-30, 122, ease(prog(t, 0, 2.2))), closer = ease(prog(t, 5, 5.7));
            const x = fx + closer * 24 + lift * 36;
            const crowned = t > 6.6;

            let pose;
            if (t < 2.2) pose = { legs: walk(t), lean: 2, arms: [[-20 + sin(t * 7) * 25, 10], [110, 150]], hold: micStand };
            else if (singing) pose = { ...MOVES.freddie(t), tilt: -8 * beat(t) };
            else if (t < 5.7) pose = { legs: walk(t), arms: [[-20, 10], [40, 80]] };
            else if (t < 7.6) { // la corona scende dalle sue mani
                const down = ease(prog(t, 5.8, 6.6));
                pose = { legs: STAND, lean: 4, arms: [[mix(150, 95, down), mix(160, 110, down)], [mix(150, 95, down), mix(160, 110, down)]] };
            } else pose = { legs: flex(t * .45, 12), arms: [[mix(95, -168, lift), mix(110, -184, lift)], [mix(95, 168, lift), mix(110, 184, lift)]] };

            const bob = singing ? beat(t) * 8 : 0;
            const by = mix(FLOOR + 2, 88, lift);
            const team = () => buddy(g, img, {
                x: mix(198, x, lift), y: by, jump: lift === 1 ? beat(t, 1.5) * 5 : bob,
                rot: lift === 1 ? sin(t * 4) * 7 : 0, step: lift === 1 ? sin(t * 10) : 0,
                arms: singing || lift ? [-150 - beat(t) * 20, 150 + beat(t) * 20] : [-40, 40],
                wear: crowned ? ['cape', 'crown'] : []
            });
            team();
            puppet(g, 'freddie', { x, y: FLOOR + 4, ...pose });
            if (t > 5.2 && !crowned) buddyCrown(g, 198, mix(38, 76, ease(prog(t, 5.8, 6.6))));
            if (crowned) sparkles(g, t, mix(198, x, lift), by - 40, 44);
            crowd(g, t, { clap: singing });
            confetti(g, t - 7.8);
        }
    },

    // Michael Jackson: moonwalk sulle piastrelle luminose, cappello al volo, e tutti inclinati a 45 gradi
    michael: {
        title: name => `Michael Jackson insegna il moonwalk a ${name}`,
        draw(g, t, img) {
            sky(g, ['#171238', '#201a4e', '#2b2466', '#37307d']);
            for (let i = 0; i < 7; i++) { // palazzi
                const x = i * 48 - 8, top = 40 + (i * 37 % 34);
                rect(g, '#120d2b', x, top, 40, FLOOR - top);
                for (let n = 0; n < 15; n++) if ((n * 7 + i * 5) % 4 === 0) rect(g, '#ffc83d', x + 5 + n % 3 * 12, top + 8 + floor(n / 3) * 14, 6, 7);
            }
            rect(g, '#1c1426', 258, 60, 3, 92); rect(g, '#1c1426', 250, 56, 20, 5); rect(g, '#ffe9a8', 253, 61, 14, 7);
            const walkK = prog(t, 0, 3.6);
            const spin = prog(t, 3.6, 4.8), toss = prog(t, 5.2, 6.1);
            const together = prog(t, 6.8, 9.6);
            const lean = ease(prog(t, 10, 10.7)) * (1 - ease(prog(t, 12.2, 12.8)));
            let x = mix(345, 92, walkK);
            if (t > 6.8) x = mix(92, 60, together);
            const bx = 205 - together * 45;
            beam(g, x, 'rgba(255, 240, 190, .16)', 60);
            beam(g, bx, 'rgba(143, 208, 240, .16)', 60);
            // le piastrelle si accendono sotto i piedi
            rect(g, '#1c1426', 0, FLOOR, W, H - FLOOR);
            for (let i = 0; i < 10; i++) for (let n = 0; n < 2; n++) {
                const lit = abs(i * 32 + 16 - x) < 24 || (t > 6.8 && abs(i * 32 + 16 - bx) < 24);
                rect(g, lit ? ['#fff6c8', '#ffd76b'][n] : ['#3a3470', '#2b2466'][n], i * 32 + 1, FLOOR + 1 + n * 14, 30, 13);
            }
            const sliding = t < 3.6 || (t > 6.8 && t < 9.6);
            const pose = sliding ? { legs: moonwalk(t), lean: -2, arms: [[-24, 10], t < 3.6 ? [125, 210] : [30 + sin(t * 6) * 20, 60]] }
                : spin > 0 && spin < 1 ? { legs: [[-4, -4], [4, 4]], arms: [[-40, 60], [40, -60]] }
                    : toss > 0 && t < 6.8 ? { legs: STAND, lean: 5, arms: [[-60, -40], [mix(200, 95, prog(t, 5.2, 5.45)), mix(230, 95, prog(t, 5.2, 5.45))]] }
                        : { legs: [[-6, -6], [6, 6]], arms: [[-15, -5], [15, 25]] };
            buddy(g, img, {
                x: bx, y: FLOOR + 6, jump: t > 5.9 && t < 6.6 ? beat(t - 5.9, 1.43) * 9 : 0, rot: lean * 38,
                step: t > 6.8 && t < 9.6 ? sin(t * 9) : 0, sx: 1,
                arms: t > 6.8 && t < 9.6 ? [-40 + sin(t * 6) * 30, 40 + sin(t * 6) * 30] : t > 6 && t < 6.8 ? [-150, 150] : [-30, 30],
                wear: toss >= 1 ? ['hat'] : []
            });
            const turn = spin > 0 && spin < 1 ? cos(spin * PI * 6) : 1;
            puppet(g, 'michael', { x, y: FLOOR + 6, rot: lean * 38, face: abs(turn) < .2 ? .2 : turn, ...pose });
            if (toss > 0 && toss < 1) { // un secondo cappello, come nei concerti
                g.save();
                g.translate(floor(mix(x + 22, bx, toss)), floor(mix(78, 97, toss) - sin(toss * PI) * 46));
                g.rotate(floor(toss * 16) * PI / 8);
                fedora(g, 0, 8);
                g.restore();
            }
            if (toss >= 1) sparkles(g, t, bx, 92, 36, 5);
            crowd(g, t, { color: '#0b0818' });
            confetti(g, t - 10.6, 50);
        }
    },

    // David Bowie: arriva dallo spazio, regala il fulmine e porta la squadra in orbita
    bowie: {
        title: name => `David Bowie porta ${name} nello spazio`,
        draw(g, t, img) {
            const off = ease(prog(t, 5.6, 7)); // il palco resta giù
            rect(g, '#0d0a24', 0, 0, W, H);
            for (let i = 0; i < 90; i++) {
                const layer = 1 + i % 3, y = (i * 47 + off * (t - 5.6) * 26 * layer) % H;
                rect(g, ['#5d5482', '#8fd0f0', '#ffffff'][i % 3], i * 89 % W, y, layer > 2 ? 2 : 1, off ? layer + 1 : 1);
            }
            for (let y = -26; y <= 26; y++) { // pianeta con l'anello
                const w = floor(Math.sqrt(26 * 26 - y * y));
                rect(g, floor((y + 26) / 7) % 2 ? '#d0607a' : '#e88a7a', 262 - w, 44 + y, w * 2);
            }
            for (let a = 0; a < 360; a += 2) {
                const r = a * PI / 180;
                if (sin(r) > -.25) rect(g, '#ffc83d', 262 + cos(r) * 44, 46 + sin(r) * 9 + cos(r) * 8, 3, 2);
            }
            g.save();
            g.translate(0, floor(off * 70));
            for (let x = 0; x < W; x++) rect(g, '#6d6687', x, FLOOR - floor(3 * sin(x / 23) + 2 * sin(x / 9)), 1, 60);
            for (const [cx, w] of [[40, 24], [150, 34], [270, 28]]) { rect(g, '#4a4465', cx, FLOOR + 9, w, 4); rect(g, '#8f88aa', cx + 2, FLOOR + 13, w - 4, 1); }
            g.restore();

            const land = ease(prog(t, 0, 2.6));
            const paint = prog(t, 3.4, 5);
            const orbit = t > 7 ? (t - 7) * 1.25 : 0;
            const bowieX = mix(120, 160, off), bowieY = mix(mix(-20, FLOOR + 2, land), 128, off) + (off ? sin(t * 2) * 5 : 0);
            const start = { x: 200, y: FLOOR + 4 };
            const ring = { x: 160 + cos(orbit) * 98, y: 118 + sin(orbit) * 30 };
            const bx = mix(start.x, ring.x, off), by = mix(start.y, ring.y, off);
            const wear = [...t > 4.4 ? ['bolt'] : [], ...t > 6 ? ['helmet'] : []];
            const team = () => buddy(g, img, {
                x: bx, y: by, rot: off * sin(t * 1.7) * 22, size: 40,
                arms: off ? [-110 + sin(t * 3) * 25, 110 + sin(t * 3) * 25] : t < 2.6 ? [-150, 150] : [-35, 35],
                step: off ? sin(t * 5) : 0, wear
            });
            if (land < 1) beam(g, bowieX, 'rgba(143, 208, 240, .3)', 70);
            const behind = off && sin(orbit) < 0;
            if (behind) team();
            const brush = paint > 0 && paint < 1;
            puppet(g, 'bowie', {
                x: bowieX, y: bowieY,
                ...land < 1 ? { legs: [[-16, -40], [16, -10]], arms: [[-120, -140], [120, 140]] }
                    : off ? { ...MOVES.bowie(t), jump: 0 }
                        : { legs: STAND, lean: brush ? 5 : 0, arms: [[-25, 5], brush ? [mix(110, 70, paint), 95 + sin(t * 22) * 22] : [25, 60]] }
            });
            if (!behind) team();
            if (brush) sparkles(g, t * 2, 200, 118, 30, 9, '#ffc83d');
            if (t > 4.4 && t < 5.4) burst(g, 200, 118, prog(t, 4.4, 5.4));
            if (off) sparkles(g, t, 160, 90, 130, 9);
        }
    },

    // Angus Young: passo dell'oca, assolo, scossa e un paio di corna
    angus: {
        title: name => `Angus Young dà la scossa a ${name}`,
        draw(g, t, img) {
            sky(g, ['#2a0d1a', '#46101f', '#6b1524', '#94202a']);
            const rock = t > 6;
            for (let i = 0; i < 4; i++) beam(g, 40 + i * 80, 'rgba(255, 200, 61, .13)', 50, sin(t * 2 + i * 1.6) * 50);
            for (let i = 0; i < 6; i++) { // muro di amplificatori
                const x = i < 3 ? i * 34 - 6 : 216 + (i - 3) * 38, throb = rock || (t > 2.8 && t < 5) ? floor(beat(t + i * .1, 2) * 3) : 0;
                for (const y of [64, 108]) {
                    rect(g, '#1c1426', x, y, 32, 42);
                    rect(g, '#4a4058', x + 2, y + 8, 28, 32);
                    rect(g, '#ffc83d', x + 4, y + 3, 14, 2);
                    for (const [cx, cy] of [[9, 16], [23, 16], [9, 31], [23, 31]]) { rect(g, '#1c1426', x + cx - 5 - throb / 2, y + cy - 5, 10 + throb, 10); rect(g, '#7a6f86', x + cx - 2, y + cy - 2, 4, 4); }
                }
            }
            boards(g, '#7a6f86', '#4a4058', '#2c2540');
            const x = t < 2.8 ? mix(-40, 108, prog(t, 0, 2.8)) : t < 6 ? 108 : 108 + sin((t - 6) * 1.6) * 16;
            const zap = t > 4 && t < 6;
            const shake = zap ? (floor(t * 12) % 2 ? 2 : -2) : 0;
            const duck = t < 2.8 || t > 9.5;
            buddy(g, img, {
                x: 212 + shake, y: FLOOR + 6, jump: zap ? 10 : rock ? beat(t, 2) * 12 : 0,
                rot: rock ? sin(t * 12.5) * 14 : 0, blink: zap && floor(t * 5) % 2 === 0,
                arms: zap ? [-120, 120] : rock ? [-140, 60 + sin(t * 25) * 20] : [-35, 35],
                step: rock ? sin(t * 12.5) : 0, wear: rock ? ['horns', 'guitar'] : t > 5 ? ['horns'] : []
            });
            const solo = t >= 2.8 && t < 4;
            puppet(g, 'angus', {
                x, y: FLOOR + 6, arms: solo ? [[62, 118], [mix(170, 30, prog(t, 3.6, 4)), mix(190, 74, prog(t, 3.6, 4))]] : strum(t), hold: withGuitar,
                ...duck ? { legs: duckwalk(t), jump: beat(t, 2) * 6 } : { legs: [[-24, -16], [26, 14]], lean: rock ? sin(t * 12.5) * 4 : -4 },
                tilt: solo ? -14 : sin(t * 12.5) * 14, nod: sin(t * 12.5) * 2
            });
            if (zap) { // fulmine dalla chitarra alla squadra
                const n = floor(t * 7);
                for (const [color, w] of [['#3f7fd6', 5], ['#ffffff', 2]]) {
                    let px = x + 42, py = 101;
                    for (let i = 1; i <= 7; i++) {
                        const nx = mix(x + 42, 192, i / 7), ny = mix(101, 114, i / 7) + (i < 7 ? sin((n + i) * 37.7) * 15 : 0);
                        for (let k = 0; k <= 8; k++) rect(g, color, mix(px, nx, k / 8) - w / 2, mix(py, ny, k / 8) - w / 2, w, w);
                        [px, py] = [nx, ny];
                    }
                }
                sparkles(g, t * 2, 212, 110, 38, 9, '#ffe07a');
            }
            crowd(g, t);
            confetti(g, t - 8, 40);
        }
    },

    // Adriano Celentano: schiaccia la squadra come una molla, e le spuntano le gambe di gomma
    celentano: {
        title: name => `Adriano Celentano molleggia con ${name}`,
        draw(g, t, img) {
            rect(g, '#d98324', 0, 0, W, FLOOR);
            for (let i = 0; i < 5; i++) for (let n = 0; n < 3; n++) { // tappezzeria anni Settanta
                const cx = i * 80 + (n % 2) * 40, cy = 14 + n * 54;
                [[27, '#8f3d24'], [20, '#ffc83d'], [13, '#c4482c'], [6 + floor(beat(t + i * .2) * 3), '#fbf3dd']].forEach(([r, color]) => {
                    for (let y = -r; y <= r; y++) { const w = floor(Math.sqrt(r * r - y * y)); if (cy + y < FLOOR) rect(g, color, cx - w, cy + y, w * 2); }
                });
            }
            boards(g, '#fbf3dd', '#8f3d24', '#5e2418');
            const press = ease(prog(t, 3.2, 4.4)), fly = prog(t, 4.6, 6.6), rubber = t > 6.6;
            const x = mix(-30, 118, ease(prog(t, 0, 2.6)));
            const near = ease(prog(t, 2.7, 3.2)) * (1 - ease(prog(t, 5, 5.8)));
            const squash = t < 4.6 ? 1 - press * .55 : rubber ? 1 + sin(t * 18) * .05 : 1 + sin(fly * PI) * .25;
            if (fly > 0 && fly < 1) sparkles(g, t, 210, 130, 30, 6, '#fbf3dd');
            buddy(g, img, {
                x: 210 + (rubber ? sin(t * 4.5) * 7 : 0), y: FLOOR + 6, sy: squash, sx: 1 / Math.sqrt(squash),
                jump: sin(fly * PI) * 210, rot: rubber ? sin(t * 4.5) * 9 : fly > 0 && fly < 1 ? fly * 720 : 0,
                leg: rubber ? 30 - (0.5 + 0.5 * sin(t * 9)) * 9 : 10, knees: rubber ? (0.5 + 0.5 * sin(t * 9)) * 16 : 0,
                arms: rubber ? [-50 + sin(t * 9) * 35, 50 + sin(t * 9) * 35] : fly > 0 ? [-140, 140] : [-40, 40]
            });
            const move = MOVES.celentano(t);
            puppet(g, 'celentano', {
                x: x + near * 56, y: FLOOR + 6, ...move,
                stretch: rubber ? 1.12 : 1,
                ...near > .5 ? { legs: flex(1.4, 34 * press), lean: 6, tilt: 0, arms: t < 4.6 ? [[mix(150, 80, press), mix(100, 60, press)], [mix(150, 80, press), mix(100, 60, press)]] : [[-140, -160], [140, 160]] } : {},
                ...t > 5 && t < 6.6 ? { tilt: -16 } : {}
            });
            crowd(g, t, { color: '#3a1510' });
            confetti(g, t - 7, 50);
        }
    },

    // Raffaella Carrà: scende le scale, regala il caschetto e via di colpo di testa
    carra: {
        title: name => `Raffaella Carrà pettina ${name}`,
        draw(g, t, img) {
            sky(g, ['#3b1550', '#5a1d6b', '#842a7d', '#b03c86']);
            for (let i = 0; i < 9; i++) for (let y = 0; y < 60 - abs(4 - i) * 9; y += 6) // tende di paillettes
                rect(g, (floor(t * 5) + i + y / 6) % 4 ? '#d85a9c' : '#ffd6ec', i * 37 + 10 + sin(t * 2 + y / 9) * 2, y, 3, 4);
            for (let i = 0; i < 6; i++) { // scalinata con le lampadine
                const y = FLOOR - (6 - i) * 11, w = 96 + i * 20;
                rect(g, '#fbf3dd', 100 - w / 2, y, w, 12);
                rect(g, '#c9b9a0', 100 - w / 2, y + 3, w, 8);
                for (let n = 0; n < w / 12; n++) rect(g, (floor(t * 4) + n + i) % 3 ? '#ffc83d' : '#ffffff', 104 - w / 2 + n * 12, y + 5, 4, 4);
            }
            boards(g, '#ffb3d9', '#7d2a72', '#521a50');
            const down = prog(t, 0, 3), steps = floor(down * 6);
            const x = mix(100, 118, down), y = t < 3 ? FLOOR - (6 - steps) * 11 : FLOOR + 6;
            const near = ease(prog(t, 3, 3.6)) * (1 - ease(prog(t, 5.6, 6.2)));
            const comb = t > 3.6 && t < 5.4, wig = t > 5.4, dance = t > 6.2;
            beam(g, x + near * 34, 'rgba(255, 246, 200, .18)', 60);
            beam(g, 214, 'rgba(255, 246, 200, .18)', 60);
            buddy(g, img, {
                x: 214, y: FLOOR + 6, rot: dance ? flip(t) * .8 : 0, jump: dance ? 0 : wig ? beat(t, 2) * 8 : 0,
                arms: dance ? [-140 + sin(t * 5) * 14, 140 + sin(t * 5) * 14] : [-35, 35], wear: wig ? ['wig'] : []
            });
            if (comb) for (let i = 0; i < 14; i++) { // nuvola di lacca
                const k = (t * 1.4 + i / 14) % 1, r = floor(4 + k * 9);
                g.fillStyle = `rgba(255, 240, 250, ${.8 - k * .6})`;
                g.fillRect(floor(214 + cos(i * 2.4) * (12 + k * 26)) - r, floor(106 + sin(i * 2.4) * (10 + k * 22)) - r, r * 2, r * 2);
            }
            puppet(g, 'carra', {
                x: x + near * 34, y,
                ...t < 3 ? { legs: walk(t, 12), lean: sin(t * 6) * 4, arms: [[-100, -120], [100, 130]], tilt: sin(t * 6) * 8 }
                    : comb ? { legs: STAND, lean: 5, arms: [[80 + sin(t * 24) * 20, 110], [90 - sin(t * 24) * 20, 115]] }
                        : dance ? MOVES.carra(t) : { legs: STAND, arms: [[-130, -160], [130, 160]] }
            });
            if (wig) sparkles(g, t, 214, 100, 46, 9);
            crowd(g, t, { color: '#260c2e' });
            confetti(g, t - 6.2);
        }
    }
};

// Tutti sul palco: ognuno con la sua mossa, la squadra al centro sul piedistallo
const CAST = [['freddie', 24, 0], ['carra', 60, 8], ['michael', 98, 0], ['angus', 222, 0], ['bowie', 260, 8], ['celentano', 296, 0]];
function encore(g, t, img) {
    sky(g, ['#1d1b4b', '#322a6b', '#4a3486', '#6b3f94']);
    rays(g, 160, 84, t, 'rgba(255, 200, 61, .5)');
    boards(g);
    const enter = i => ease(prog(t, i * .22, i * .22 + .9));
    const cast = lower => CAST.forEach(([name, x, dy], i) => {
        if ((dy > 0) !== lower) return;
        const from = x < 160 ? -40 : 360, going = enter(i) < 1;
        const move = MOVES[name](t + i * .13);
        puppet(g, name, { x: mix(from, x, enter(i)), y: FLOOR + dy, face: x < 160 ? 1 : -1, ...move, ...going ? { legs: walk(t, 12) } : {} });
    });
    cast(false);
    const rise = ease(prog(t, .8, 1.8));
    const top = mix(FLOOR + 80, FLOOR - 20, rise);
    for (const [w, y, color] of [[64, 0, '#ffc83d'], [60, 4, '#d8343f'], [74, 16, '#ffc83d'], [70, 20, '#d8343f']]) rect(g, color, 160 - w / 2, top + y, w, 40);
    buddy(g, img, { x: 160, y: top, size: 56, jump: beat(t, 1.5) * 7, rot: sin(t * 4.7) * 6, arms: [-150 - sin(t * 9) * 15, 150 + sin(t * 9) * 15], wear: ['cape', 'crown'] });
    cast(true);
    sparkles(g, t, 160, 80, 70, 10);
    crowd(g, t, { clap: true });
    confetti(g, t + 1, 110);
}

function buddyCrown(g, x, y) {
    rect(g, INK.o, x - 18, y, 36, 5);
    rect(g, INK.y, x - 18, y - 5, 36, 6);
    for (const dx of [-18, -3, 12]) { rect(g, INK.y, x + dx, y - 13, 6, 9); rect(g, INK.r, x + dx + 2, y - 3, 2, 2); }
}

function burst(g, x, y, k) { // lampo di stelle quando il fulmine è finito
    for (let i = 0; i < 10; i++) sparkle(g, floor(x + cos(i * PI / 5) * k * 60), floor(y + sin(i * PI / 5) * k * 50), k, i % 2 ? '#ffc83d' : '#ffffff');
}

// ---------------------------------------------------------------- regia

const still = matchMedia('(prefers-reduced-motion: reduce)');

// Un fotogramma qualsiasi, comodo anche per provare le scene
export function drawFrame(g, show, t, image) {
    g.imageSmoothingEnabled = false;
    if (show === 'encore') encore(g, t, image);
    else SHOWS[show].draw(g, t, image);
}

export function celebration(root) {
    let timer = null, frame = 0;

    function stop() {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        timer = null;
        root.hidden = true;
        root.replaceChildren();
    }

    function start({ name, avatar, points, show, encore: again, delay = 0 }, onstart) {
        stop();
        const image = new Image();
        let ready = false;
        image.onload = () => { ready = true; };
        if (avatar !== null) image.src = '/avatar/' + encodeURIComponent(avatar);

        timer = setTimeout(() => {
            const cv = h('canvas', { width: W, height: H });
            const g = cv.getContext('2d');
            const caption = h('p', {}, SHOWS[show].title(name));
            root.replaceChildren(h('h2', {}, points === 1 ? 'PRIMI A 1 PUNTO!' : `PRIMI A ${points} PUNTI!`), cv, caption);
            root.hidden = false;
            onstart?.();
            // L'orologio corre anche a schermo spento: chi torna tardi non vede una festa già finita
            const begin = performance.now();
            let last = 0, current = show;
            const total = SCENE + (again ? ENCORE : 0);
            const loop = now => {
                const t = Math.max(0, now - begin) / 1000;
                if (t >= total) return stop();
                frame = requestAnimationFrame(loop);
                if (last && now - last < 38) return; // 25 fps bastano
                last = now;
                const scene = t < SCENE ? show : 'encore';
                if (scene !== current) { current = scene; caption.textContent = `Tutti sul palco per ${name}!`; }
                const local = t < SCENE ? t : t - SCENE;
                drawFrame(g, scene, still.matches ? 9.2 : local, ready ? image : null);
            };
            frame = requestAnimationFrame(loop);
        }, delay);
    }

    return { start, stop, get on() { return !root.hidden; } };
}
