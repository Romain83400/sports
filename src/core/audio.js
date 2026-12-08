/* ======================= AUDIO SYNTHÉTIQUE ======================= */
import { SM } from './sm.js';

class Sound {
  constructor() {
    this.ctx = null;
  }
  get on() {
    return SM.save.settings.sound;
  }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(f, d = 0.12, type = 'triangle', v = 0.12, delay = 0, slide = 0) {
    if (!this.on) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay,
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t);
    o.stop(t + d + 0.03);
  }
  noise(d = 0.3, v = 0.15, delay = 0, freq = 2000) {
    if (!this.on) return;
    this.init();
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * d),
      buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate),
      data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(),
      f = this.ctx.createBiquadFilter(),
      g = this.ctx.createGain();
    f.type = 'bandpass';
    f.frequency.value = freq;
    g.gain.value = v;
    src.buffer = buf;
    src.connect(f);
    f.connect(g);
    g.connect(this.ctx.destination);
    src.start(this.ctx.currentTime + delay);
  }
  click() {
    this.tone(900, 0.04, 'square', 0.04);
  }
  tear() {
    this.noise(0.35, 0.35, 0, 3200);
    this.noise(0.25, 0.2, 0.1, 1200);
    this.tone(220, 0.25, 'sawtooth', 0.05, 0.05, 2.5);
  }
  whoosh() {
    this.noise(0.25, 0.15, 0, 900);
  }
  flip(r) {
    const rk = SM.RARITIES[r] ? SM.RARITIES[r].rank : 0;
    const seqs = [
      [392],
      [440, 554],
      [440, 554, 659],
      [523, 659, 784, 1046],
      [523, 659, 784, 1046, 1318],
      [392, 523, 659, 784, 1046, 1318, 1568],
      [440, 554, 659, 880, 1108, 1318],
      [349, 440, 523, 698, 880, 1046, 1396],
      [330, 415, 494, 659, 831, 988, 1319],
      [392, 494, 587, 784, 988, 1175, 1568, 1976],
    ];
    (seqs[rk] || seqs[0]).forEach((f, i) => this.tone(f, 0.22 + rk * 0.05, rk >= 4 ? 'sine' : 'triangle', 0.09 + rk * 0.012, i * 0.06));
    if (rk >= 4) this.tone(65, 0.9, 'sine', 0.25, 0, 0.5);
  }
  rumble() {
    this.tone(55, 1.4, 'sawtooth', 0.08, 0, 1.8);
    this.noise(1.2, 0.08, 0, 200);
  }
  coin() {
    this.tone(988, 0.08, 'square', 0.05);
    this.tone(1319, 0.18, 'square', 0.05, 0.07);
  }
  good() {
    this.tone(523, 0.1, 'triangle', 0.12);
    this.tone(784, 0.2, 'triangle', 0.12, 0.08);
  }
  bad() {
    this.tone(196, 0.18, 'sawtooth', 0.08);
    this.tone(147, 0.25, 'sawtooth', 0.08, 0.1);
  }
  fanfare() {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, i * 0.09));
  }
}
SM.sfx = new Sound();
