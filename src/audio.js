// audio.js — suara sintetis WebAudio lokal (nol file, nol request jaringan).
// Semua bunyi dibuat dari osilator; modul ini tidak pernah menyentuh jaringan.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.drone = null;
  }

  /** Harus dipanggil dari gestur pengguna (kebijakan autoplay browser). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this._startDrone();
    } catch { this.ctx = null; }
  }

  _startDrone() {
    // Dengung sungai malam: dua osilator rendah + LFO pelan.
    const g = this.ctx.createGain(); g.gain.value = 0.035; g.connect(this.ctx.destination);
    const o1 = this.ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
    const o2 = this.ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 82.5;
    const o2g = this.ctx.createGain(); o2g.gain.value = 0.4;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoG = this.ctx.createGain(); lfoG.gain.value = 0.015;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    o1.connect(g); o2.connect(o2g); o2g.connect(g);
    o1.start(); o2.start(); lfo.start();
    this.drone = { g, o1, o2, lfo };
  }

  _tone(freq, dur, type = 'sine', vol = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  pickup() { this._tone(660, 0.18, 'sine', 0.14); this._tone(880, 0.22, 'sine', 0.12, 0.07); }
  deliver() {
    // Lonceng kecil: tiga nada naik.
    this._tone(523, 0.3, 'triangle', 0.16);
    this._tone(659, 0.3, 'triangle', 0.16, 0.09);
    this._tone(784, 0.5, 'triangle', 0.18, 0.18);
  }
  graze() { this._tone(1180, 0.12, 'square', 0.07); this._tone(1560, 0.16, 'square', 0.06, 0.05); }
  crash() {
    this._tone(160, 0.4, 'sawtooth', 0.2);
    this._tone(70, 0.55, 'sine', 0.22, 0.05);
  }
  whirl() { this._tone(220, 0.5, 'sawtooth', 0.1); this._tone(180, 0.5, 'sawtooth', 0.1, 0.1); }
  waveUp() { this._tone(440, 0.15, 'triangle', 0.12); this._tone(587, 0.2, 'triangle', 0.12, 0.1); }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.6, 'triangle', 0.15, i * 0.14));
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
