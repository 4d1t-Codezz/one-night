// The microphone. It starts only when the player clicks for it. Sound is measured live and thrown away: nothing is recorded, saved or sent.
/** pitch of a short slice of sound (the YIN method). Returns { hz, clear } where clear runs from 0 (noise) to 1 (a steady note) */
export function pitch(x, sr, lo = 70, hi = 900) {
  const W = x.length >> 1, mx = Math.min(W - 1, Math.floor(sr / lo)), mn = Math.max(2, Math.floor(sr / hi)), d = new Float32Array(mx + 2); let run = 0, best = -1; for (let t = 1; t <= mx + 1; t++) { let s = 0; for (let i = 0; i < W; i += 2) { const q = x[i] - x[i + t]; s += q * q; } run += s; d[t] = run ? s * t / run : 1; }
  for (let t = mn; t <= mx; t++) if (d[t] < 0.18) { while (t + 1 <= mx && d[t + 1] < d[t]) t++; best = t; break; } if (best < 0) { let m = 1; for (let t = mn; t <= mx; t++) if (d[t] < m) { m = d[t]; best = t; } if (m > 0.45) return { hz: 0, clear: 0 }; } const a = d[best - 1], b = d[best], c = d[best + 1], k = a + c - 2 * b, off = k ? 0.5 * (a - c) / k : 0; return { hz: sr / (best + Math.max(-1, Math.min(1, off))), clear: Math.max(0, 1 - b) };
}
export const rms = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length); };
export const note = hz => hz > 0 ? 69 + 12 * Math.log2(hz / 440) : 0;

export class Voice { // turns slices of sound into: is the player singing, how loud, how steady
  constructor() { this.floor = 0.006; this.level = 0; this.on = false; this.hz = 0; this.steady = 0; this.hist = []; this.start = -9; this.hang = 0; this.trace = []; }
  feed(x, sr, t) { const r = rms(x); this.floor = r < this.floor ? this.floor * 0.9 + r * 0.1 : Math.min(0.03, this.floor * 1.0008 + 1e-7); const th = Math.max(0.011, this.floor * 2.6), loud = r > th; if (loud) { if (!this.on) this.start = t; this.hang = t + 0.16; } const was = this.on; this.on = loud || t < this.hang; this.level += (Math.min(1, r * 5.5) - this.level) * 0.5; this.fresh = this.on && !was; const p = loud ? pitch(x, sr) : { hz: 0, clear: 0 }; this.hz = p.clear > 0.72 ? p.hz : 0; const n = note(this.hz); this.hist.push(n); if (this.hist.length > 10) this.hist.shift(); const h = this.hist.filter(v => v > 0); let dev = 0; if (h.length > 3) { const m = h.slice().sort((a, b) => a - b)[h.length >> 1]; dev = h.reduce((a, v) => a + Math.min(3, Math.abs(v - m)), 0) / h.length; } this.steady += ((h.length > 3 ? Math.max(0, 1 - dev / 1.6) : 0) - this.steady) * 0.25; this.trace.push({ t, n, v: this.level }); if (this.trace.length > 240) this.trace.shift(); return this; }
}
export class Mic {
  constructor(sound) { this.s = sound; this.v = new Voice(); this.live = false; this.hear = false; }
  async start() { const st = this.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }); const c = this.s.c; this.src = c.createMediaStreamSource(st); this.an = c.createAnalyser(); this.an.fftSize = 2048; this.src.connect(this.an); this.x = new Float32Array(2048); this.pa = this.s.G(0); const hp = this.s.F('highpass', 120, 0.7, this.pa); this.src.connect(hp); this.pa.connect(this.s.fx); this.live = true; st.getAudioTracks()[0].onended = () => this.stop(); this.setHear(this.hear); }
  /** play the voice through the venue echo. Off unless asked for, because speakers would squeal */
  setHear(on) { this.hear = on; if (this.pa) this.pa.gain.setTargetAtTime(on ? 0.9 : 0, this.s.c.currentTime, 0.05); }
  read(t) { if (!this.live) return this.v; this.an.getFloatTimeDomainData(this.x); return this.v.feed(this.x, this.s.c.sampleRate, t); }
  stop() { this.live = false; this.st?.getTracks().forEach(t => t.stop()); try { this.src?.disconnect(); this.pa?.disconnect(); } catch { /* already gone */ } this.v = new Voice(); }
}
