// La foto della squadra: ritaglio ovale, pochi pixel e pochi colori, ma la faccia resta riconoscibile.
import { cutOval } from './pixel.js';

export const PHOTO_SIZE = 128;
const COLORS = 48;
const DITHER = 10; // quanto si nota il retino tra una tinta e l'altra

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Taglio mediano: divide i colori della foto in gruppi e tiene la media di ognuno
function palette(px, count) {
    const all = [];
    for (let i = 0; i < px.length; i += 4) if (px[i + 3]) all.push([px[i], px[i + 1], px[i + 2]]);
    const measure = colors => {
        let range = -1, axis = 0;
        for (let c = 0; c < 3; c++) {
            let min = 255, max = 0;
            for (const p of colors) { min = Math.min(min, p[c]); max = Math.max(max, p[c]); }
            if (max - min > range) { range = max - min; axis = c; }
        }
        return { colors, axis, weight: range * Math.sqrt(colors.length) };
    };
    const boxes = [measure(all)];
    while (boxes.length < count) {
        boxes.sort((a, b) => b.weight - a.weight);
        if (boxes[0].weight === 0) break;
        const { colors, axis } = boxes.shift();
        colors.sort((a, b) => a[axis] - b[axis]);
        const half = colors.length >> 1;
        boxes.push(measure(colors.slice(0, half)), measure(colors.slice(half)));
    }
    return boxes.map(({ colors }) => [0, 1, 2].map(c => colors.reduce((sum, p) => sum + p[c], 0) / colors.length));
}

function pixelate(image) {
    const { data: px, width } = image;
    // Un filo di contrasto e saturazione, da cartone animato
    for (let i = 0; i < px.length; i += 4) {
        const gray = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
        for (let c = 0; c < 3; c++) px[i + c] = ((gray + (px[i + c] - gray) * 1.2) - 128) * 1.08 + 130;
    }
    const colors = palette(px, COLORS);
    for (let i = 0; i < px.length; i += 4) {
        const n = i / 4, x = n % width, y = Math.floor(n / width);
        const shift = (BAYER[(y % 4) * 4 + x % 4] / 15 - 0.5) * DITHER;
        const r = px[i] + shift, g = px[i + 1] + shift, b = px[i + 2] + shift;
        let best = colors[0], distance = Infinity;
        for (const c of colors) {
            const d = 0.3 * (r - c[0]) ** 2 + 0.59 * (g - c[1]) ** 2 + 0.11 * (b - c[2]) ** 2;
            if (d < distance) { distance = d; best = c; }
        }
        px[i] = best[0]; px[i + 1] = best[1]; px[i + 2] = best[2];
    }
    return image;
}

export async function openPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        // Copia ridotta: gli scatti dei telefoni sono enormi
        const scale = Math.min(1, 1024 / Math.min(img.naturalWidth, img.naturalHeight));
        const copy = document.createElement('canvas');
        copy.width = Math.round(img.naturalWidth * scale);
        copy.height = Math.round(img.naturalHeight * scale);
        const ctx = copy.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, copy.width, copy.height);
        return copy;
    } finally {
        URL.revokeObjectURL(url);
    }
}

// view: { x, y } centro dell'inquadratura da 0 a 1, zoom da 1 in su. Corregge x e y se escono dalla foto.
export function drawPhoto(target, photo, view) {
    const side = Math.min(photo.width, photo.height) / view.zoom;
    const clamp = (v, size) => Math.min(1 - side / 2 / size, Math.max(side / 2 / size, v));
    view.x = clamp(view.x, photo.width);
    view.y = clamp(view.y, photo.height);

    // Riduzione a metà per volta: più nitida di un salto unico
    let src = photo, sx = view.x * photo.width - side / 2, sy = view.y * photo.height - side / 2, s = side;
    while (s > PHOTO_SIZE * 2) {
        const next = document.createElement('canvas');
        next.width = next.height = Math.max(PHOTO_SIZE, Math.round(s / 2));
        next.getContext('2d').drawImage(src, sx, sy, s, s, 0, 0, next.width, next.height);
        src = next; sx = sy = 0; s = next.width;
    }
    target.width = target.height = PHOTO_SIZE;
    const ctx = target.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, sx, sy, s, s, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
    cutOval(ctx, PHOTO_SIZE);
    ctx.putImageData(pixelate(ctx.getImageData(0, 0, PHOTO_SIZE, PHOTO_SIZE)), 0, 0);
    return side;
}
