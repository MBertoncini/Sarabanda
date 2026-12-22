// L'omino di una squadra nella pagina: la sua faccia con braccia e gambe, animata secondo l'umore.
import { faceOf, h, INK, spriteCanvas } from './pixel.js';
import { FACE, fitFace, limbs, stamp } from './singers.js';

const W = 104, H = 104, ZOOM = 2; // disegnato al doppio, così le foto restano nitide
const still = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, abs, max } = Math;

// Ogni umore è una posa in funzione del tempo
const MOODS = {
    idle: t => ({ step: max(0, sin(t * 2.2)) * sin(t * 9) * .6, tilt: sin(t * 2.2) * 4, arms: [-38 + sin(t * 2.2) * 10, 38 + sin(t * 2.2) * 10] }),
    dance: t => ({ step: sin(t * 8), jump: abs(sin(t * 8)) * 3, tilt: sin(t * 4) * 9, arms: [-95 + sin(t * 8) * 45, 95 + sin(t * 8) * 45] }),
    happy: t => ({ step: sin(t * 14), jump: abs(sin(t * 7)) * 9, tilt: sin(t * 7) * 6, arms: [-150 + sin(t * 14) * 18, 150 + sin(t * 14) * 18] }),
    sad: t => ({ tilt: 10 + sin(t * 1.2) * 2, arms: [-8, 8] })
};

// face: id di una faccia, oppure un canvas che può cambiare mentre lo si guarda (l'anteprima della foto)
export function omino(face, mood = 'idle') {
    const cv = h('canvas', { className: 'omino', width: W * ZOOM, height: H * ZOOM });
    cv.face = face;
    cv.dataset.mood = mood;
    cv.start = Math.random() * 9; // ognuno col suo ritmo
    draw(cv, 0);
    return cv;
}

const inked = new WeakMap();
// La faccia col contorno, già alla misura dello schermo
function outlined(face, live) {
    if (!live && inked.has(face)) return inked.get(face);
    const size = FACE * ZOOM, c = document.createElement('canvas'), g = c.getContext('2d');
    if (live) face = Object.assign(document.createElement('canvas'), { width: face.width, height: face.height, source: face });
    if (live) face.getContext('2d').drawImage(face.source, 0, 0);
    const small = fitFace(face, size);
    c.width = c.height = size + ZOOM * 2;
    for (const [dx, dy] of [[0, ZOOM], [ZOOM * 2, ZOOM], [ZOOM, 0], [ZOOM, ZOOM * 2]]) g.drawImage(small, dx, dy);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = INK.k;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(small, ZOOM, ZOOM);
    if (!live) inked.set(face, c);
    return c;
}

function draw(cv, now) {
    const g = cv.getContext('2d'), t = still.matches ? 0 : now + cv.start;
    const { step = 0, jump = 0, tilt = 0, arms } = MOODS[cv.dataset.mood](t);
    const live = cv.face instanceof HTMLCanvasElement;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(ZOOM, 0, 0, ZOOM, 0, 0);
    g.imageSmoothingEnabled = false;
    const x = W / 2, y = H - 3, leg = 14;
    stamp(g, { x, y: y - jump }, c => limbs(c, { leg, step, arms }));
    g.translate(x, Math.round(y - jump - leg - 2));
    g.rotate(tilt * Math.PI / 180);
    g.drawImage(outlined(live ? cv.face : faceOf(cv.face).canvas, live), -FACE / 2 - 1, -FACE - 1, FACE + 2, FACE + 2);
    if (cv.dataset.prize) g.drawImage(spriteCanvas(cv.dataset.prize), -15, -FACE - 11, 30, 20);
}

// Un solo orologio per tutti gli omini a schermo
let last = 0;
function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 70) return;
    last = now;
    for (const cv of document.querySelectorAll('canvas.omino')) if (cv.offsetParent) draw(cv, now / 1000);
}
requestAnimationFrame(loop);
