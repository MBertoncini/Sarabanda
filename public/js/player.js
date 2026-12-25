// Riproduzione della canzone ed effetti sonori sintetizzati
export class Player {
    ctx = null;
    buffer = null;
    source = null;
    offset = 0;      // punto della canzone da cui (ri)partire
    startedAt = 0;
    film = null;     // lo spezzone in corso, { start, end }: suona dall'elemento video e non dal buffer
    theme = null;    // la musica dello spettacolo, separata dalla canzone da indovinare
    onend = () => {};

    constructor(video) {
        this.video = video;
        // Lo spezzone gira in tondo finché qualcuno indovina
        video.addEventListener('timeupdate', () => { if (this.film && video.currentTime >= this.film.end) video.currentTime = this.film.start; });
        video.addEventListener('ended', () => {
            if (!this.film) return;
            video.currentTime = this.film.start;
            video.play().catch(console.error);
        });
    }

    get playing() { return this.film ? !this.video.paused || this.video.ended : this.source !== null; }

    get ready() { return Boolean(this.buffer || this.film); }

    get awake() { return this.ctx?.state === 'running'; }

    // I browser permettono l'audio solo dopo un click sulla pagina: senza, resume() resta in attesa
    // per sempre. Risponde se l'audio è acceso.
    async wake() {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 256;
            this.analyser.connect(this.ctx.destination);
            this.ctx.createMediaElementSource(this.video).connect(this.analyser);
        }
        await Promise.race([this.ctx.resume(), new Promise(resolve => setTimeout(resolve, 400))]);
        return this.awake;
    }

    unload() {
        this.pause();
        this.buffer = this.film = this.request = null;
        this.video.removeAttribute('src');
        this.video.load();
        if (this.blob) URL.revokeObjectURL(this.blob);
        this.blob = null;
    }

    async loadFilm({ file, url, start = 0, length }) {
        const video = this.video;
        const once = event => new Promise((resolve, reject) => {
            const stop = new AbortController();
            const end = done => value => { stop.abort(); done(value); };
            video.addEventListener(event, end(resolve), { signal: stop.signal });
            video.addEventListener('error', end(() => reject(video.error)), { signal: stop.signal });
        });
        const mine = this.request = {};
        // Nel frattempo può essere stato chiesto un altro film
        const check = () => { if (mine !== this.request) throw new Error('Video sostituito da un altro'); };
        if (file) this.blob = URL.createObjectURL(file);
        video.src = url ?? this.blob;
        await once('loadedmetadata');
        check();
        // Un film intero parte da un punto a caso, uno spezzone dall'inizio
        if (file && video.duration > 300) start = video.duration * (0.1 + Math.random() * 0.6);
        const sought = once('seeked');
        video.currentTime = start;
        await sought;
        check();
        this.film = { start, end: Math.min(length ? start + length : Infinity, video.duration) };
    }

    async load(song) {
        this.unload();
        if (song.video) return this.loadFilm(song);
        const { file } = song;
        this.buffer = await this.ctx.decodeAudioData(await file.arrayBuffer());
        this.offset = this.buffer.duration * (0.1 + Math.random() * 0.6);
    }

    play() {
        if (this.film) return void this.video.play().catch(console.error);
        if (!this.buffer || this.playing) return;
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffer;
        source.connect(this.analyser);
        source.onended = () => {
            if (this.source !== source) return; // fermata da noi, non finita
            this.source = null;
            this.offset = 0;
            this.onend();
        };
        source.start(0, this.offset);
        this.source = source;
        this.startedAt = this.ctx.currentTime;
    }

    pause() {
        if (this.film) return this.video.pause();
        if (!this.playing) return;
        const source = this.source;
        this.source = null;
        this.offset += this.ctx.currentTime - this.startedAt;
        source.stop();
    }

    // La canzone dell'artista che sale sul palco: public/musica/<artista>.mp3, se c'è
    async loadTheme(name) {
        if (!this.ctx) return null;
        try {
            const res = await fetch(`/musica/${name}.mp3`);
            return res.ok ? await this.ctx.decodeAudioData(await res.arrayBuffer()) : null;
        } catch (err) {
            console.error(err);
            return null;
        }
    }

    playTheme(buffer) {
        this.stopTheme();
        const source = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        source.buffer = buffer;
        source.connect(gain).connect(this.analyser);
        source.start();
        this.theme = { source, gain };
    }

    // Sfuma invece di tagliare
    stopTheme() {
        if (!this.theme) return;
        const { source, gain } = this.theme;
        this.theme = null;
        const now = this.ctx.currentTime;
        gain.gain.setValueAtTime(1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.8);
        source.stop(now + 0.8);
    }

    levels() {
        if (!this.playing) return null;
        const data = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(data);
        return data;
    }

    tone(type, from, to, length, volume, delay = 0) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + length);
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + length);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + length);
    }

    tick() { this.tone('square', 880, 880, 0.08, 0.15); }
    gong() { this.tone('sine', 100, 50, 2, 0.8); this.tone('sine', 150, 75, 1.5, 0.4); }
    right() { [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.12, 0.12, i * 0.09)); }
    fanfare() {
        [[392, 0], [523, .15], [659, .3], [784, .45], [659, .7], [784, .85], [1047, 1]].forEach(([f, at]) => {
            this.tone('square', f, f, at === 1 ? 0.9 : 0.2, 0.12, at);
            this.tone('triangle', f / 2, f / 2, at === 1 ? 0.9 : 0.2, 0.2, at);
        });
    }
    wrong() { this.tone('sawtooth', 160, 70, 0.5, 0.2); }
}
