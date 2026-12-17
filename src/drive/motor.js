// The sound of driving, made from oscillators and noise: engine with gears, wind, wet tyres and wall scraping.
import { noise } from '../audio/engine.js';
const GEARS = [0, 17, 29, 43, 60, 82, 120];
export class Motor {
  constructor(s) {
    const c = this.c = s.c, G = s.G, F = s.F; this.s = s; this.out = G(0, s.fx); this.gear = 2; this.rpm = 2000; this.cut = 0;
    const sh = c.createWaveShaper(), n = 1025, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = Math.tanh(x * 2.4) * 0.8; } sh.curve = a; this.lp = F('lowpass', 900, 0.9, this.out); this.body = F('peaking', 130, 1.1, this.lp); this.body.gain.value = 7; sh.connect(this.body); this.drive = G(0.5, sh);
    // a V8-like pulse: the firing note, its half, and a slow uneven layer underneath
    this.o = [[1, 'sawtooth', 0.42], [0.5, 'sawtooth', 0.42], [0.25, 'square', 0.16], [1.503, 'triangle', 0.14]].map(([r, t, k]) => { const o = c.createOscillator(); o.type = t; o.connect(G(k, this.drive)); o.start(); return { o, r }; });
    const src = (type, f, q) => { const b = c.createBufferSource(); b.buffer = noise(c); b.loop = true; const fl = F(type, f, q), g = G(0, s.fx); b.connect(fl); fl.connect(g); b.start(); return { b, fl, g }; }; this.wind = src('bandpass', 700, 0.5); this.road = src('highpass', 2600, 0.4); this.intake = src('bandpass', 420, 1.4); this.rub = src('bandpass', 2800, 1.2);
  }
  /** v: m/s, gas 0..1, boost, rub: touching the wall, level 0..1 */
  set(dt, { v, gas, boost, rub, level = 1 }) {
    const t = this.c.currentTime, S = (p, x, k = 0.04) => p.setTargetAtTime(x, t, k); if (v > GEARS[this.gear] * 0.97 && this.gear < 6 && gas > 0.2) { this.gear++; this.cut = 0.13; if (v > 30) this.s.play('click', 0, 0.5); } else if (v < GEARS[this.gear - 1] * 0.86 && this.gear > 1) { this.gear--; this.cut = 0.06; } this.cut = Math.max(0, this.cut - dt);
    const lo = GEARS[this.gear - 1] * 0.72, hi = GEARS[this.gear], r = 1500 + 5900 * Math.min(1, Math.max(0, (v - lo) / (hi - lo))) + (boost ? 350 : 0); this.rpm += (r - this.rpm) * (1 - Math.exp(-dt * 13)); const f = this.rpm / 60 * 4 * 0.5; for (const { o, r: k } of this.o) S(o.frequency, f * k, 0.02); const load = this.cut > 0 ? 0.1 : 0.28 + 0.72 * gas;
    S(this.out.gain, level * (0.10 + 0.17 * load)); S(this.drive.gain, 0.25 + 0.65 * load); S(this.lp.frequency, 420 + 2600 * load * (this.rpm / 7400) + (boost ? 900 : 0)); const w = Math.min(1, v / 95); S(this.wind.g.gain, level * w * w * 0.30); S(this.wind.fl.frequency, 380 + 900 * w); S(this.road.g.gain, level * w * 0.045); S(this.intake.g.gain, level * (boost ? 0.26 : 0.05 * gas)); S(this.intake.fl.frequency, 300 + this.rpm * 0.12); S(this.rub.g.gain, level * (rub ? 0.35 : 0), 0.02);
  }
  stop() { const t = this.c.currentTime; for (const g of [this.out, this.wind.g, this.road.g, this.intake.g, this.rub.g]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.12); } for (const { o } of this.o) o.stop(t + 1); for (const x of [this.wind, this.road, this.intake, this.rub]) x.b.stop(t + 1); }
}
