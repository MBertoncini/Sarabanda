// Scarica in public/film/ gli spezzoni della modalità film (circa 2 GB) e ne scrive l'elenco.
// Uso: npm run film. Riprende da dove era rimasto: i file già scaricati non si toccano.
// I film sono in tools/film.json: url è l'anteprima ufficiale del catalogo Apple, start il secondo
// da cui parte lo spezzone e length quanto dura, scelti per non mostrare il titolo.
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

const OUT = path.join(__dirname, '..', 'public', 'film');
const FILMS = JSON.parse(fs.readFileSync(path.join(__dirname, 'film.json'), 'utf8'));

async function download({ id, url }) {
    const target = path.join(OUT, `${id}.mp4`);
    if (fs.existsSync(target)) return;
    const res = await fetch(url, { signal: AbortSignal.timeout(300_000) });
    if (!res.ok) throw new Error(`risposta ${res.status}`);
    // Il nome definitivo arriva solo a file completo
    const partial = `${target}.parte`;
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(partial));
    const size = fs.statSync(partial).size, expected = Number(res.headers.get('content-length'));
    if (expected && size !== expected) throw new Error('download interrotto, riprova');
    fs.renameSync(partial, target);
}

async function main() {
    fs.mkdirSync(OUT, { recursive: true });
    const failed = new Set();
    const queue = [...FILMS];
    // Pochi alla volta, per non martellare il servizio
    await Promise.all(Array.from({ length: 5 }, async () => {
        for (let next; (next = queue.shift());) {
            try {
                await download(next);
                console.log(next.film);
            } catch (err) {
                failed.add(next.id);
                console.error(`${next.film}: ${err.message}`);
            }
        }
    }));
    const ready = FILMS.filter(({ id }) => !failed.has(id));
    const list = ready.map(({ id, film, start, length }) => ({ file: `${id}.mp4`, film, start, length }));
    fs.writeFileSync(path.join(OUT, 'elenco.json'), JSON.stringify(list, null, 1));
    console.log(`${ready.length} film su ${FILMS.length} pronti in public/film/`);
    if (failed.size) process.exitCode = 1;
}

main();
