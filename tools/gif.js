// Crea in GIF/pixel una versione minuscola e "a pixel" di ogni immagine in GIF/.
// Gli originali non vengono toccati. Serve ffmpeg installato.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'GIF');
const OUT = path.join(SRC, 'pixel');
fs.mkdirSync(OUT, { recursive: true });

// Ritaglio quadrato, 64x64, 8 fotogrammi al secondo, 5 secondi, 24 colori
const FILTER = "fps=8,crop='min(iw,ih)':'min(iw,ih)',scale=64:64:flags=area,eq=saturation=1.35:contrast=1.12," +
    'split[a][b];[a]palettegen=max_colors=24:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=3';

for (const file of fs.readdirSync(SRC).filter(f => /\.(gif|png|jpe?g|webp)$/i.test(f))) {
    const target = path.join(OUT, file.replace(/\.[^.]+$/, '.gif'));
    if (fs.existsSync(target) && !process.argv.includes('--tutte')) continue;
    const run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-t', '5', '-i', path.join(SRC, file),
        '-filter_complex', FILTER, '-loop', '0', target], { encoding: 'utf8' });
    if (run.error) {
        console.error('ffmpeg non trovato: installalo con "winget install ffmpeg" e riprova.');
        process.exit(1);
    }
    const kb = f => Math.round(fs.statSync(f).size / 1024);
    console.log(run.status === 0
        ? `${file}: ${kb(path.join(SRC, file))} KB -> ${kb(target)} KB`
        : `${file}: saltata (${run.stderr.trim()})`);
}
