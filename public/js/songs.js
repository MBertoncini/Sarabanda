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
export const clearSongs = () => run('readwrite', store => store.clear());

export function songFromFile(file) {
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i.test(file.name)) return null;
    return {
        id: `${file.name}|${file.size}`,
        name: file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim(),
        file,
        played: false
    };
}
