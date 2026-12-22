// Disegna le facce buffe pronte e le salva in Facce/ come PNG trasparenti da 56x56.
// Uso: npm run facce. Per aggiungerne una basta una voce in FACES.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIZE = 56, CX = 28, CY = 31;
const OUT = path.join(__dirname, '..', 'Facce');

const K = '#1c1426', W = '#ffffff', RED = '#d8343f', DARK = '#8c1c3a', PINK = '#ff8f9c', GOLD = '#ffc83d';
const ROSE = ['#f8c8a0', '#dd9a70'], TAN = ['#dda070', '#b87848'], BROWN = ['#a5683f', '#7d4a2a'], PALE = ['#fde3cf', '#e0b09a'];

class Face {
    px = new Map();
    dot(x, y, color) {
        x = Math.round(x); y = Math.round(y);
        if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) color ? this.px.set(y * SIZE + x, color) : this.px.delete(y * SIZE + x);
    }
    rect(x, y, w, h, color) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, color); return this; }
    oval(cx, cy, rx, ry, color, keep = () => true) {
        for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
            if (((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1 && keep(x, y)) this.dot(x, y, color);
        }
        return this;
    }
    line(points, width, color) {
        for (let n = 0; n + 1 < points.length; n++) {
            const [[x0, y0], [x1, y1]] = [points[n], points[n + 1]], steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
            for (let i = 0; i <= steps; i++) this.rect(Math.round(x0 + (x1 - x0) * i / steps - (width - 1) / 2), Math.round(y0 + (y1 - y0) * i / steps - (width - 1) / 2), width, width, color);
        }
        return this;
    }
    both(paint) { paint(-1); paint(1); return this; }

    // ---- pezzi di faccia
    head([light, dark], rx = 19, ry = 22) {
        this.both(s => this.oval(CX + s * rx, CY + 1, 4, 5, light).oval(CX + s * (rx + 1), CY + 1, 1, 2, dark));
        return this.oval(CX, CY, rx, ry, dark).oval(CX - 1, CY - 1, rx - 1, ry - 1, light);
    }
    eyes({ r = 5, gap = 8, y = 27, look = [0, 0], cross = 0, iris = K, pupil = 2 } = {}) {
        return this.both(s => this.oval(CX + s * gap, y, r + 1, r + 1, K).oval(CX + s * gap, y, r, r, W)
            .oval(CX + s * gap + look[0] - s * cross, y + look[1], pupil, pupil, iris)
            .dot(CX + s * gap + look[0] - s * cross - 1, y + look[1] - 1, W));
    }
    brows(points, width, color) { return this.both(s => this.line(points.map(([x, y]) => [CX + s * x, y]), width, color)); }
    nose(color, dark, rx = 4, ry = 4, y = 35) { return this.oval(CX, y, rx, ry, dark).oval(CX - 1, y - 1, rx - 1, ry - 1, color).rect(CX - 2, y - ry + 1, 2, 1, W); }
    cheeks(color = PINK, y = 38) { return this.both(s => this.oval(CX + s * 13, y, 3, 2, color)); }
    grin(y, w, depth, inside = DARK) { // bocca aperta che ride
        this.oval(CX, y, w + 1, depth + 1, K, (_, yy) => yy >= y - 1).oval(CX, y, w, depth, inside, (_, yy) => yy >= y);
        return this.oval(CX, y, w - 1, 2, W, (_, yy) => yy >= y);
    }
}

const FACES = {
    Baffone: f => {
        f.both(s => f.oval(CX + s * 19, 25, 5, 7, '#8a4b2a'));
        f.head(ROSE).rect(CX - 8, 12, 7, 2, W).eyes({ r: 4, y: 26, look: [1, 1] }).brows([[4, 19], [12, 17]], 3, '#8a4b2a');
        f.grin(43, 6, 4);
        f.both(s => f.oval(CX + s * 7, 40, 8, 4, '#6b3418').line([[CX + s * 13, 40], [CX + s * 20, 37], [CX + s * 22, 32], [CX + s * 19, 30]], 3, '#6b3418').line([[CX + s * 3, 38], [CX + s * 12, 38]], 1, '#a8623a'));
        f.nose('#ff7a6b', '#d8343f', 6, 5, 34);
    },
    Nonna: f => {
        const g = '#d5d2e0', d = '#a5a0b8';
        f.oval(CX, 6, 8, 6, d).oval(CX - 1, 5, 6, 4, g).oval(CX, 22, 23, 15, d).oval(CX - 1, 21, 21, 13, g).head(PALE, 18, 21);
        f.oval(CX, 14, 17, 5, g).line([[18, 12], [26, 16], [28, 16], [38, 12]], 1, d);
        f.eyes({ r: 6, gap: 9, y: 28, pupil: 1 }).both(s => f.oval(CX + s * 9, 28, 8, 8, '#c4478f', (x, y) => ((x - CX - s * 9) ** 2 + (y - 28) ** 2) > 42));
        f.rect(CX - 1, 27, 3, 2, '#c4478f').nose('#fbd0bd', '#e0a08c', 3, 3, 38).cheeks('#ffb0b8', 41);
        f.oval(CX, 45, 5, 2, RED).rect(CX - 5, 45, 11, 1, DARK).both(s => f.line([[CX + s * 9, 43], [CX + s * 10, 47]], 1, '#e0b09a'));
    },
    Secchione: f => {
        const h = '#e2672a';
        f.oval(CX, 18, 20, 12, h).head(PALE, 18, 21).oval(CX, 12, 16, 5, h).line([[27, 8], [31, 2], [35, 3]], 3, h).line([[27, 8], [23, 3]], 2, h);
        f.eyes({ r: 7, gap: 9, y: 27, pupil: 3, iris: '#3f7fd6' });
        f.both(s => f.oval(CX + s * 9, 27, 9, 9, K, (x, y) => ((x - CX - s * 9) ** 2 + (y - 27) ** 2) > 48).dot(CX + s * 9 - 4, 23, '#8fd0f0'));
        f.rect(CX - 1, 26, 3, 2, W).nose('#fbd0bd', '#e0a08c', 3, 3, 37);
        for (const [x, y] of [[14, 38], [17, 40], [20, 38], [36, 38], [39, 40], [42, 38]]) f.dot(x, y, h);
        f.line([[20, 43], [24, 44], [32, 44], [36, 43]], 1, K).rect(CX - 4, 44, 9, 7, K).rect(CX - 3, 44, 3, 6, W).rect(CX + 1, 44, 3, 6, W);
    },
    Linguaccia: f => {
        const h = '#3f7fd6';
        for (const [x, y] of [[12, 9], [19, 3], [27, 0], [35, 3], [43, 8]]) f.line([[CX + (x - CX) * .6, 16], [x, y]], 6, h);
        f.oval(CX, 17, 18, 8, h).head(TAN).oval(CX, 12, 15, 4, h);
        f.oval(20, 27, 7, 7, K).oval(20, 27, 6, 6, W).oval(21, 28, 2, 2, K).line([[32, 28], [36, 25], [41, 28]], 2, K);
        f.brows([[5, 18], [12, 17]], 2, '#23427f').nose('#eeb088', '#b87848', 4, 3, 35).grin(40, 10, 4);
        f.oval(31, 48, 5, 7, K, (_, y) => y > 42).oval(31, 47, 4, 7, '#ff6f7f', (_, y) => y > 42).line([[31, 44], [31, 50]], 1, RED);
    },
    Fifone: f => {
        const h = '#fbe28a';
        for (let i = 0; i < 9; i++) f.line([[14 + i * 3.5, 15], [9 + i * 4.8, i % 2]], 3, i % 2 ? '#e0b84a' : h);
        f.head(PALE).eyes({ r: 8, gap: 9, y: 26, pupil: 1 }).brows([[4, 13], [12, 16]], 2, '#a87820').nose('#fbd0bd', '#e0a08c', 2, 2, 36);
        f.oval(CX, 45, 7, 7, K).oval(CX, 45, 6, 6, DARK).rect(CX - 4, 40, 9, 2, W).oval(CX, 50, 4, 2, PINK).oval(45, 20, 1, 3, '#8fd0f0').oval(10, 40, 1, 3, '#8fd0f0');
    },
    Pirata: f => {
        f.head(TAN).oval(CX, 14, 20, 12, DARK, (_, y) => y < 18).oval(CX, 13, 19, 11, RED, (_, y) => y < 17);
        for (const [x, y] of [[16, 10], [25, 6], [34, 10], [21, 13], [30, 13], [40, 13]]) f.rect(x, y, 2, 2, W);
        f.line([[47, 16], [53, 13]], 3, RED).line([[47, 17], [53, 21]], 3, DARK).line([[10, 20], [46, 30]], 2, K).oval(20, 25, 6, 6, K).rect(17, 21, 2, 2, '#4a4058');
        f.oval(36, 27, 6, 6, K).oval(36, 27, 5, 5, W).oval(35, 28, 2, 2, K).line([[31, 20], [41, 20]], 3, '#3a2418');
        f.oval(CX, 46, 14, 8, '#3a2418', (_, y) => y > 41).nose('#eeb088', '#b87848', 5, 4, 35).grin(42, 8, 4).rect(30, 42, 3, 2, GOLD).oval(9, 38, 3, 3, GOLD).oval(9, 38, 1, 1, null);
    },
    Innamorata: f => {
        const h = '#4a2030';
        for (let a = 0; a < 11; a++) f.oval(CX + Math.cos(Math.PI * a / 10) * 20, 24 - Math.sin(Math.PI * a / 10) * 17, 6, 6, a % 2 ? h : '#6a3044');
        f.both(s => f.oval(CX + s * 21, 34, 5, 6, h)).head(BROWN, 18, 21).both(s => f.oval(CX + s * 8, 13, 8, 4, h));
        f.both(s => {
            const x = CX + s * 9;
            f.oval(x - 3, 25, 4, 4, DARK).oval(x + 3, 25, 4, 4, DARK);
            for (let i = 0; i < 8; i++) f.rect(x - 7 + i, 27 + i, 15 - i * 2, 1, DARK);
            f.oval(x - 3, 25, 3, 3, RED).oval(x + 3, 25, 3, 3, RED);
            for (let i = 0; i < 7; i++) f.rect(x - 6 + i, 27 + i, 13 - i * 2, 1, RED);
            f.rect(x - 4, 23, 2, 2, W);
        });
        f.nose('#c98a5e', '#7d4a2a', 3, 2, 38).cheeks('#d0605a', 40).grin(42, 8, 6).oval(CX, 47, 4, 1, '#ff6f7f');
    },
    Dormiglione: f => {
        f.head(ROSE).oval(CX, 15, 20, 10, '#23427f', (_, y) => y < 18).oval(CX, 14, 19, 9, '#3f7fd6', (_, y) => y < 17);
        f.line([[34, 7], [46, 7], [51, 16]], 7, '#3f7fd6').oval(51, 23, 4, 4, W).rect(8, 16, 41, 4, W).rect(8, 19, 41, 1, '#c9b9a0');
        f.both(s => f.line([[CX + s * 4, 28], [CX + s * 6, 30], [CX + s * 11, 30], [CX + s * 13, 28]], 2, K).line([[CX + s * 5, 33], [CX + s * 11, 33]], 1, '#dd9a70'));
        f.nose('#ff9d8a', '#d86a5a', 5, 4, 36).oval(CX, 45, 4, 4, K).oval(CX, 45, 3, 3, DARK).rect(32, 46, 2, 7, '#8fd0f0').oval(32, 52, 2, 2, '#8fd0f0').cheeks(PINK, 40);
    },
    Pagliaccio: f => {
        f.both(s => { for (const [x, y, r] of [[18, 15, 7], [22, 22, 6], [20, 29, 6]]) f.oval(CX + s * x, y, r, r, '#d98324').oval(CX + s * x - 1, y - 1, r - 2, r - 2, '#ff9d3c'); });
        f.head(PALE).rect(23, 3, 11, 7, '#4fae4a').rect(23, 8, 11, 2, GOLD).rect(18, 10, 21, 2, '#24683f');
        f.both(s => f.oval(CX + s * 8, 25, 6, 8, W).line([[CX + s * 8, 17], [CX + s * 8, 34]], 2, '#3f7fd6').oval(CX + s * 8, 26, 4, 4, K).oval(CX + s * 8, 26, 3, 3, W).oval(CX + s * 8, 27, 1, 1, K));
        f.oval(CX, 44, 14, 7, RED).oval(CX, 43, 12, 5, W).grin(43, 9, 4).nose('#ff5a5a', DARK, 6, 6, 35);
    },
    Barbone: f => {
        const h = '#e2672a', d = '#b84818';
        f.oval(CX, 19, 21, 14, h).head(ROSE).oval(CX, 12, 17, 5, h);
        f.oval(CX, 43, 21, 12, d, (_, y) => y > 31).oval(CX, 42, 20, 11, h, (_, y) => y > 32);
        for (let i = 0; i < 7; i++) f.line([[11 + i * 6, 40], [12 + i * 5.5, 49]], 1, d);
        f.eyes({ r: 3, gap: 6, y: 28, pupil: 1 }).line([[14, 22], [20, 20], [28, 22], [36, 20], [42, 22]], 4, d).nose('#ff9d8a', '#d86a5a', 5, 5, 35).oval(CX, 44, 6, 3, K).oval(CX, 44, 5, 2, DARK).rect(25, 42, 3, 2, W);
        f.oval(39, 47, 2, 2, W).oval(39, 47, 1, 1, GOLD); // l'uovo della colazione
    },
    Strabica: f => {
        const h = '#b8862c';
        f.both(s => f.line([[CX + s * 17, 16], [CX + s * 24, 13], [CX + s * 25, 24]], 6, h).rect(CX + s * 20 - 1, 13, 3, 5, RED));
        f.oval(CX, 19, 20, 13, h).head(ROSE, 18, 21).oval(CX, 13, 16, 5, h).line([[28, 7], [28, 17]], 1, '#e8bc58');
        f.eyes({ r: 7, gap: 8, y: 28, cross: 5, look: [0, 1] }).brows([[3, 19], [11, 17]], 2, h).nose('#ff9d8a', '#d86a5a', 4, 3, 37).grin(42, 9, 6).rect(25, 42, 3, 3, DARK).cheeks(PINK, 40);
    },
    Rocker: f => {
        for (let i = 0; i < 7; i++) f.line([[21 + i * 2.4, 13], [17 + i * 3.7, i % 2 ? 0 : 3]], 4, i % 2 ? '#ff4fa0' : '#c42a78');
        f.head(PALE).both(s => f.oval(CX + s * 13, 15, 4, 3, '#e8c8b8'));
        f.rect(10, 22, 37, 3, K).both(s => f.oval(CX + s * 9, 27, 8, 6, K, (_, y) => y > 22).line([[CX + s * 9 - 4, 25], [CX + s * 9 - 1, 28]], 1, '#8fd0f0'));
        f.nose('#fbd0bd', '#e0a08c', 4, 3, 37).line([[20, 44], [27, 46], [36, 42]], 3, K).line([[23, 45], [27, 46], [34, 43]], 1, W).oval(48, 39, 2, 2, GOLD).rect(31, 38, 2, 2, GOLD);
        for (let i = 0; i < 14; i++) f.dot(18 + i * 7 % 21, 48 + i % 4, '#b89aa0');
    },
    Nasone: f => {
        f.head(TAN).oval(CX, 15, 20, 11, '#24683f', (_, y) => y < 17).oval(CX, 14, 19, 10, '#4fae4a', (_, y) => y < 16).rect(24, 7, 9, 6, W).rect(27, 8, 3, 4, RED).rect(5, 16, 33, 4, '#24683f').rect(5, 16, 33, 2, '#4fae4a');
        f.eyes({ r: 4, gap: 7, y: 26, cross: 2, look: [0, 1] });
        f.line([[21, 49], [26, 51], [33, 50], [36, 47]], 2, K).oval(CX, 38, 9, 10, '#b87848').oval(CX - 1, 37, 8, 9, '#f0b48c').both(s => f.oval(CX + s * 4, 45, 2, 1, '#7d4a2a')).oval(24, 34, 2, 3, '#fbd6bc').cheeks('#e07860', 42);
    },
    Verdino: f => {
        const g = ['#a5cf6a', '#6f9c45'];
        f.oval(CX, 17, 19, 11, '#4a3020').head(g).oval(CX, 11, 15, 4, '#4a3020').line([[20, 12], [17, 18]], 3, '#4a3020');
        f.eyes({ r: 5, gap: 8, y: 26, look: [0, 2], pupil: 1 }).both(s => f.oval(CX + s * 8, 24, 5, 4, g[1], (_, y) => y < 25)).brows([[3, 18], [12, 20]], 2, '#4a3020');
        f.both(s => f.oval(CX + s * 12, 42, 8, 7, g[1]).oval(CX + s * 12 - 1, 41, 7, 6, '#bfe386')).nose('#bfe386', g[1], 3, 3, 35).line([[25, 44], [27, 42], [29, 44], [31, 42]], 2, K);
        f.oval(45, 21, 2, 3, '#8fd0f0').oval(11, 28, 1, 2, '#8fd0f0');
    },
    Cuoco: f => {
        f.both(s => f.oval(CX + s * 12, 8, 8, 7, '#d8d0e0').oval(CX + s * 12, 7, 7, 6, W)).oval(CX, 7, 11, 7, W).rect(13, 10, 31, 9, W).rect(13, 17, 31, 2, '#c9b9a0').line([[21, 9], [21, 15]], 1, '#d8d0e0').line([[34, 9], [34, 15]], 1, '#d8d0e0');
        const px = new Map(f.px); f.px.clear();
        f.head(BROWN); px.forEach((c, i) => f.px.set(i, c));
        f.both(s => f.line([[CX + s * 5, 28], [CX + s * 8, 25], [CX + s * 12, 28]], 2, K)).brows([[5, 22], [11, 21]], 2, '#2a1d22');
        f.cheeks('#d0605a', 35).grin(42, 7, 7).oval(CX, 48, 4, 2, '#ff6f7f').both(s => f.line([[CX + s * 2, 40], [CX + s * 9, 41], [CX + s * 13, 37], [CX + s * 12, 35]], 2, '#2a1d22')).nose('#c98a5e', '#7d4a2a', 5, 4, 35);
    },
    Vampira: f => {
        const h = '#241a38';
        f.oval(CX, 28, 23, 25, h).oval(CX - 6, 10, 9, 3, '#5d5482').head(['#cfc6ec', '#9d90c8'], 18, 21).oval(CX, 11, 15, 4, h);
        for (let i = 0; i < 7; i++) f.rect(CX - i, 12 + 6 - i, i * 2 + 1, 1, h);
        f.eyes({ r: 5, gap: 8, y: 28, iris: RED, look: [1, -1] }).both(s => f.oval(CX + s * 8, 25, 6, 4, '#7a4fb0', (_, y) => y < 26)).brows([[3, 20], [12, 16]], 2, h);
        f.nose('#ddd6f4', '#9d90c8', 3, 2, 37).oval(CX, 44, 8, 3, DARK).rect(20, 43, 17, 1, K).both(s => f.rect(CX + s * 5 - 1, 44, 3, 3, W).dot(CX + s * 5, 47, W)).rect(33, 49, 1, 3, RED);
    }
};

// ---------------------------------------------------------------- PNG

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = data => { let c = 0xffffffff; for (const b of data) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
}
function png(face) {
    const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
    face.px.forEach((color, i) => raw.writeUInt32BE(parseInt(color.slice(1) + 'ff', 16), Math.floor(i / SIZE) * (SIZE * 4 + 1) + 1 + (i % SIZE) * 4));
    const head = Buffer.alloc(13);
    head.writeUInt32BE(SIZE, 0);
    head.writeUInt32BE(SIZE, 4);
    head.set([8, 6, 0, 0, 0], 8);
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync(OUT, { recursive: true });
for (const [name, paint] of Object.entries(FACES)) {
    const face = new Face();
    paint(face);
    fs.writeFileSync(path.join(OUT, name + '.png'), png(face));
}
console.log(`${Object.keys(FACES).length} facce in ${OUT}`);
