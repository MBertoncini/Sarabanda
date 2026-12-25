// Le canzoni restano nel browser del giudice (IndexedDB): ricaricando la pagina non si perdono.
let opening;

function database() {
    opening ??= new Promise((resolve, reject) => {
        const req = indexedDB.open('sarabanda', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('songs', { keyPath: 'id' });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
    return opening;
}

async function run(mode, action) {
    const db = await database();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('songs', mode);
        const req = action(tx.objectStore('songs'));
        tx.oncomplete = () => resolve(req?.result);
        tx.onerror = tx.onabort = () => reject(tx.error);
    });
}

export const loadSongs = () => run('readonly', store => store.getAll());
export const saveSongs = songs => run('readwrite', store => { songs.forEach(s => store.put(s)); });
export const removeSongs = songs => run('readwrite', store => { songs.forEach(s => store.delete(s.id)); });

export function songFromFile(file, mode) {
    const video = file.type.startsWith('video/') || /\.(mp4|m4v|webm|mov)$/i.test(file.name);
    if (video ? mode !== 'film' : !file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i.test(file.name)) return null;
    return {
        id: `${mode === 'film' ? 'film|' : ''}${file.name}|${file.size}`,
        mode,
        name: file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim(),
        file,
        video,
        played: false
    };
}

// Gli spezzoni scaricati con "npm run film". Senza elenco la modalità film parte vuota.
export async function loadFilms() {
    const res = await fetch('/film/elenco.json', { cache: 'no-cache' });
    if (!res.ok) return [];
    return (await res.json()).map(({ file, film, start, length }) =>
        ({ id: `film/${file}`, mode: 'film', name: film, url: `/film/${file}`, video: true, start, length, played: false }));
}
