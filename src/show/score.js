// Scoring, notes and crowd mood. Plain rules with no graphics or sound, so the tests can play whole songs against them.
export const WINDOW = { perfect: 0.055, good: 0.1, ok: 0.15 };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rng = s => () => (s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296);
// where hits fall inside one bar, in half beats (0 to 7)
const BARS = { easy: [[0, 4], [0, 2, 4], [0, 4, 6], [2, 6], [0, 2, 4, 6]], normal: [[0, 2, 4, 6], [0, 3, 4, 6], [0, 2, 3, 6], [0, 1, 4, 6], [0, 3, 6, 7], [0, 2, 4, 5, 6]], hard: [[0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7], [0, 1, 3, 4, 6, 7], [0, 1, 2, 3, 4, 6], [0, 2, 3, 5, 6, 7]] };
const SHAPES = [[0, 1, 2, 3], [3, 2, 1, 0], [0, 2, 1, 3], [1, 2, 0, 3], [0, 0, 3, 3], [1, 1, 2, 2], [0, 3, 1, 2]];

/** Notes for the keys, laid on the song's own beats. With a song file, loud half-beats are kept and quiet stretches are left empty.
 *  returns [{t, lane, hold (seconds), i}] */
export function makeNotes(beats, first, end, { level = 'normal', seed = 1, on = null, loud = null, fps = 86.1328 } = {}) {
  const r = rng(seed * 7919 + 13), out = [], n = beats.length, half = (i, h) => { const k = i + (h >> 1), a = beats[k], b = beats[k + 1]; return a === undefined ? null : h & 1 ? (b === undefined ? null : (a + b) / 2) : a; }, pick = a => a[Math.floor(r() * a.length)]; let A = pick(BARS[level]), B = pick(BARS[level]), sh = pick(SHAPES), last = -9, bar = 0; const at = t => Math.round(t * fps);
  for (let i = first; i + 4 <= n; i += 4, bar++) { if (bar % 16 === 0) { A = pick(BARS[level]); B = pick(BARS[level]); sh = pick(SHAPES); } const ph = bar % 4, rest = bar % 8 === 7; let hs = ph === 3 ? B : A; if (rest) hs = [0]; const t0 = beats[i]; if (t0 > end - 2.5) break; if (bar < 1 && t0 < 1.5) continue;
    if (loud && (loud[at(t0 + 0.6)] || 0) < 0.16) continue; hs.forEach((h, k) => { const t = half(i, h); if (t === null || t - last < (level === 'easy' ? 0.42 : level === 'hard' ? 0.15 : 0.23)) return; if (on && h & 1) { let m = 0; for (let q = -3; q <= 3; q++) m = Math.max(m, on[at(t) + q] || 0); if (m < 0.28) return; } const lane = (sh[(k + (ph === 2 ? 1 : 0)) % 4] + (ph === 3 ? 1 : 0)) % 4; const hold = rest ? (beats[Math.min(n - 1, i + 2)] - t0) : 0; out.push({ t, lane, hold, i: out.length }); last = t + hold; }); }
  return out;
}
/** beats where something big should happen: real drops if we know them, otherwise every eight bars. returns [{beat, t}] */
export function moments(beats, first, end, drops) { const o = []; if (drops?.length >= 2) { for (const t of drops) if (t < end - 4 && t > 4) { let k = 0; while (k < beats.length - 1 && beats[k] < t - 0.03) k++; o.push({ beat: k - first, t: beats[k] }); } return o; } for (let k = first + 32; k < beats.length; k += 32) if (beats[k] < end - 4) o.push({ beat: k - first, t: beats[k] }); return o; }

export const FX = { // seconds to wait before using it again, and how much the crowd likes it
  fireworks: { cool: 14, k: 0.11 }, flames: { cool: 2.4, k: 0.035 }, sparks: { cool: 6, k: 0.05 }, smoke: { cool: 4, k: 0.035 }, confetti: { cool: 16, k: 0.10 }, strobe: { cool: 7, k: 0.04 }, lasers: { cool: 1, k: 0.05 }, blackout: { cool: 0.8, k: 0.02 }, phones: { cool: 2, k: 0.05 }, sing: { cool: 14, k: 0.10 }, drop: { cool: 18, k: 0.15 }, jump: { cool: 3, k: 0.04 }, spin: { cool: 3, k: 0.04 }, hands: { cool: 5, k: 0.05 },
};
export class Score {
  constructor() { this.points = 0; this.combo = 0; this.best = 0; this.energy = 0.42; this.n = { perfect: 0, good: 0, ok: 0, miss: 0 }; this.used = {}; this.last = {}; this.peak = 0.42; this.sumE = 0; this.time = 0; this.sing = { on: 0, want: 0, hit: 0, steady: 0, steadyN: 0 }; this.big = 0; this.idle = 0; this.t = 0; }
  get mult() { return 1 + Math.min(3, Math.floor(this.combo / 12)); }
  /** err: seconds early or late */
  hit(err) { const e = Math.abs(err), g = e <= WINDOW.perfect ? 'perfect' : e <= WINDOW.good ? 'good' : 'ok'; this.n[g]++; this.combo++; this.best = Math.max(this.best, this.combo); this.points += { perfect: 100, good: 70, ok: 40 }[g] * this.mult; this.add({ perfect: 0.014, good: 0.009, ok: 0.004 }[g]); this.idle = 0; return g; }
  hold(sec) { this.points += Math.round(sec * 90) * this.mult; this.add(sec * 0.006); }
  miss() { this.n.miss++; this.combo = 0; this.add(-0.016); }
  add(v) { this.energy = clamp(this.energy + (v > 0 ? v * (1.15 - this.energy) : v * (0.35 + this.energy)), 0.06, 1); this.peak = Math.max(this.peak, this.energy); }
  /** one slice of singing. want: true while a lyric line is due, false in a gap, null when we have no lyrics */
  voice(dt, { on, fresh = false, steady = 0, want = null, beat = 0 }) {
    const s = this.sing; if (want) s.want += dt; if (on) { s.on += dt; this.idle = 0; s.steady += steady * dt; s.steadyN += dt; const fit = want === null ? 0.75 : want ? 1 : 0.15; if (want) s.hit += dt; this.points += dt * 130 * fit * (0.6 + 0.7 * steady) * this.mult; this.add(dt * 0.085 * fit * (0.55 + 0.6 * steady)); } else if (want) this.add(-dt * 0.022);
    if (fresh) { const h = beat * 2, e = Math.abs(h - Math.round(h)); if (e < 0.22) { this.points += 60 * this.mult; this.add(0.008); this.combo++; this.best = Math.max(this.best, this.combo); return 'on beat'; } } return null;
  }
  ready(name, t) { return t - (this.last[name] ?? -99) >= FX[name].cool; }
  left(name, t) { return clamp(1 - (t - (this.last[name] ?? -99)) / FX[name].cool); }
  /** near: how many beats away the nearest big moment is. Returns the bonus used, or 0 if it was not ready */
  fx(name, t, near = 99) { if (!this.ready(name, t)) return 0; const since = t - (this.last[name] ?? -99), c = (this.used[name] = (this.used[name] || 0) + 1), kinds = Object.keys(this.used).length, fresh = clamp(since / (FX[name].cool * 4), 0.35, 1) / (1 + Math.max(0, c - 4) * 0.12), big = Math.abs(near) <= 1.05, b = big ? 3 : 1; this.last[name] = t; if (big && !(this.bigT > t - 4)) { this.big++; this.bigT = t; } this.points += Math.round(1800 * FX[name].k * fresh * b) * 10 * 0.5; this.add(FX[name].k * fresh * (big ? 1.7 : 1) * (1 + kinds * 0.02)); this.idle = 0; return b; }
  tick(dt, loud = 0.7) { this.t += dt; this.idle += dt; const rest = 0.30 + 0.12 * loud, pull = this.energy > rest ? 0.010 + 0.014 * this.energy + (this.idle > 6 ? 0.02 : 0) : -0.012; this.energy = clamp(this.energy - pull * dt, 0.06, 1); this.sumE += this.energy * dt; this.time += dt; this.peak = Math.max(this.peak, this.energy); }
  result() { const n = this.n, tot = n.perfect + n.good + n.ok + n.miss, acc = tot ? (n.perfect + n.good * 0.8 + n.ok * 0.5) / tot : null, s = this.sing, voice = s.on > 3 ? clamp((s.want > 3 ? s.hit / s.want : clamp(s.on / Math.max(20, this.time * 0.45))) * 0.75 + (s.steadyN ? s.steady / s.steadyN : 0) * 0.35) : null, mood = this.time ? this.sumE / this.time : this.energy, show = clamp(Object.keys(this.used).length / 7 * 0.6 + Math.min(1, this.big / 4) * 0.4), perf = acc === null && voice === null ? 0.15 : Math.max(acc ?? 0, voice ?? 0), total = clamp(perf * 0.42 + clamp((mood - 0.25) / 0.55) * 0.36 + show * 0.22), stars = total > 0.86 ? 5 : total > 0.68 ? 4 : total > 0.48 ? 3 : total > 0.28 ? 2 : 1; return { points: Math.round(this.points), acc, voice, mood, show, total, stars, best: this.best, peak: this.peak, n: { ...n }, big: this.big }; }
}
export const merge = list => { const f = k => { const a = list.map(r => r[k]).filter(v => v !== null && v !== undefined); return a.length ? a.reduce((x, y) => x + y) / a.length : null; }, total = f('total') || 0; return { points: list.reduce((a, r) => a + r.points, 0), acc: f('acc'), voice: f('voice'), mood: f('mood') || 0, show: f('show') || 0, total, stars: total > 0.86 ? 5 : total > 0.68 ? 4 : total > 0.48 ? 3 : total > 0.28 ? 2 : 1, best: Math.max(0, ...list.map(r => r.best)), peak: Math.max(0, ...list.map(r => r.peak)), big: list.reduce((a, r) => a + r.big, 0), songs: list.length }; };
