// Riproduzione della canzone ed effetti sonori sintetizzati
export class Player {
    ctx = null;
    buffer = null;
    source = null;
    offset = 0;      // punto della canzone da cui (ri)partire
    startedAt = 0;
    onend = () => {};

    get playing() { return this.source !== null; }

    get awake() { return this.ctx?.state === 'running'; }

    // I browser permettono l'audio solo dopo un click sulla pagina: senza, resume() resta in attesa
    // per sempre. Risponde se l'audio è acceso.
    async wake() {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 256;
            this.analyser.connect(this.ctx.destination);
        }
        await Promise.race([this.ctx.resume(), new Promise(resolve => setTimeout(resolve, 400))]);
        return this.awake;
    }

    async load(file) {
        this.pause();
        this.buffer = null;
        this.buffer = await this.ctx.decodeAudioData(await file.arrayBuffer());
        this.offset = this.buffer.duration * (0.1 + Math.random() * 0.6);
    }

    play() {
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
        if (!this.playing) return;
        const source = this.source;
        this.source = null;
        this.offset += this.ctx.currentTime - this.startedAt;
        source.stop();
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
