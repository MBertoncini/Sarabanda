// Riproduzione della canzone ed effetti sonori sintetizzati
export class Player {
    ctx = null;
    buffer = null;
    source = null;
    offset = 0;      // punto della canzone da cui (ri)partire
    startedAt = 0;
    onend = () => {};

    get playing() { return this.source !== null; }

    // I browser permettono l'audio solo dopo un click: va chiamata da un gesto
    wake() {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 256;
            this.analyser.connect(this.ctx.destination);
        }
        return this.ctx.resume();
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
    wrong() { this.tone('sawtooth', 160, 70, 0.5, 0.2); }
}
