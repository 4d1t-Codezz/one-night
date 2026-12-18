// The lighting desk: groups of lamps that run patterns in time with the song, coloured by the chosen mood.
import * as THREE from 'three';
export const MOODS = {
  amber: { name: 'Amber', note: 'Warm sodium light in thick fog', a: [1, 0.42, 0.10], b: [1, 0.68, 0.34], key: [1, 0.80, 0.58], haze: 1.05, amb: [0.030, 0.016, 0.008], fog: [0.011, 0.0055, 0.002], css: '#ff8a2a' },
  white: { name: 'White', note: 'Clean and hard, almost no colour', a: [0.92, 0.96, 1], b: [1, 0.9, 0.78], key: [1, 0.97, 0.92], haze: 0.8, amb: [0.022, 0.022, 0.026], fog: [0.005, 0.0056, 0.0066], css: '#f3f1ec' },
  red: { name: 'Red', note: 'Deep red with white hits', a: [1, 0.045, 0.02], b: [1, 0.20, 0.10], key: [1, 0.72, 0.62], haze: 1, amb: [0.028, 0.007, 0.006], fog: [0.010, 0.0014, 0.001], css: '#e0261a' },
  cold: { name: 'Cold', note: 'Steel blue, slow and empty', a: [0.22, 0.50, 1], b: [0.62, 0.84, 1], key: [0.86, 0.94, 1], haze: 0.95, amb: [0.011, 0.018, 0.032], fog: [0.0018, 0.0046, 0.0095], css: '#6fa8ff' },
  dawn: { name: 'Dawn', note: 'Teal below, orange above', a: [1, 0.36, 0.10], b: [0.08, 0.68, 0.74], key: [1, 0.9, 0.78], haze: 0.95, amb: [0.017, 0.018, 0.021], fog: [0.0055, 0.0045, 0.0046], css: '#39b3ae' },
};
const PATTERNS = {
  still: () => [0, 0, 1], breathe: (u, v, b) => [0, 0, 0.7 + 0.3 * Math.sin(b * 0.39 + u * 3)], pulse: (u, v, b, t, p) => [0, 0, 0.18 + 1.1 * p], down: () => [0, 0, 0.9],
  wave: (u, v, b) => [0, 0, 0.12 + 1.2 * Math.max(0, Math.sin(b * 1.571 - u * 6.283)) ** 2], chase: (u, v, b) => [0, 0, Math.floor(u * 4) === Math.floor(b * 2) % 4 ? 1.5 : 0.1], rows: (u, v, b, t, p) => [0, 0, Math.floor(v * 3.99) === Math.floor(b) % 4 ? 0.5 + p : 0.12],
  fan: (u, v, b) => [(u - 0.5) * 1.1 * Math.sin(b * 0.196), (v - 0.5) * 0.7, 0.9], sweep: (u, v, b) => [Math.sin(b * 0.39 + u * 2.2) * 0.55, Math.cos(b * 0.31 + v * 2) * 0.4, 0.9], cross: (u, v, b, t, p) => [(v > 0.5 ? 1 : -1) * 0.5, Math.sin(b * 0.196) * 0.45, 0.5 + 0.6 * p],
  circle: (u, v, b) => [Math.cos(b * 0.785 + u * 6.283) * 0.5, Math.sin(b * 0.785 + u * 6.283) * 0.5, 0.95], crowd: (u, v, b) => [(u - 0.5) * 1.5, 0.75 + 0.2 * Math.sin(b * 0.78 + v * 3), 1], split: (u, v, b, t, p) => [(u > 0.5 ? 1 : -1) * (0.25 + 0.25 * Math.sin(b * 0.39)), 0, Math.floor(b) % 2 === (u > 0.5 ? 1 : 0) ? 0.4 + p : 0.35],
};
const CALMP = ['breathe', 'down', 'wave', 'fan'], BIGP = ['rows', 'sweep', 'split', 'cross', 'circle', 'chase', 'pulse', 'crowd'];
/** how moving lamps swing. u: place round the ring 0 to 1, i: lamp number, b: beats. Gives [sideways, in and out], about a quarter turn at 1 */
export const MOVE = {
  still: () => [0, 0], sway: (u, i, b) => [0.42 * Math.sin(b * 0.785), 0.2 * Math.sin(b * 0.393 + 1)], wave: (u, i, b) => [0, 0.7 * Math.sin(b * 1.571 - u * 18.85)],
  circle: (u, i, b) => [0.55 * Math.cos(b * 1.571 + u * 6.283), 0.55 * Math.sin(b * 1.571 + u * 6.283)], inout: (u, i, b) => [0, -0.75 * Math.cos(b * 1.571)], wild: (u, i, b) => [1.1 * Math.sin(b * 0.9 + i * 2.4), 0.9 * Math.sin(b * 0.7 + i * 1.7 + 1)],
};
/** how bright each lamp is from moment to moment. p: the kick, 1 on the beat and fading */
export const FLASH = {
  steady: () => 1, beat: (u, i, b, p) => 0.45 + 0.9 * p, breathe: (u, i, b) => 0.62 + 0.38 * Math.sin(b * 0.785 + u * 6.283),
  chase: (u, i, b) => ((Math.floor(u * 8 + 1e-4) - Math.floor(b * 2)) % 8 + 8) % 8 < 2 ? 1.35 : 0.07, flip: (u, i, b) => (i + Math.floor(b)) % 2 ? 0.05 : 1.3,
  sparkle: (u, i, b) => { const q = Math.sin(i * 127.1 + Math.floor(b * 4) * 311.7) * 43758.5453; return q - Math.floor(q) > 0.7 ? 1.6 : 0.05; },
};
/** what the show picks by itself: calm bars sway and breathe, big bars chase and flip. sec: which eight bars we are in, lv: how hard they hit, 0 to 1 */
export function autoFx(sec, lv) { if (lv < 0.38) return [['sway', 'still', 'wave'][sec % 3], sec % 2 ? 'breathe' : 'steady']; if (lv < 0.7) return [['wave', 'sway', 'circle', 'inout'][sec % 4], ['beat', 'steady', 'beat', 'chase'][sec % 4]]; return [['circle', 'wild', 'wave', 'inout', 'wild'][sec % 5], ['beat', 'chase', 'flip', 'beat', 'sparkle'][sec % 5]]; }
const D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3();
export class Desk {
  constructor(rig) { this.rig = rig; this.groups = []; this.mood = MOODS.amber; this.dark = 0; this.darkTo = 0; this.strobe = 0; this.t0 = 0; this.hz = 11; this.flash = 1; this.master = 1; this.hit = 0; this.soft = false; this.keyK = 1; this.spot = 1; this.spotK = 1; }
  /** flash for this long, starting with a flash right now */
  strobeFor(sec, t = this.now) { if (!(this.strobe > 0)) this.t0 = t; this.strobe = Math.max(this.strobe, sec); }
  /** lamps: list with .p and .d set; col picks the mood's first or second colour */
  group(name, lamps, { col = 'a', k = 1, calm = CALMP, big = BIGP, fixed = false, swing = 1 } = {}) { const g = { name, lamps, col, k, calm, big, fixed, swing, pat: calm[0], old: calm[0], mix: 1, on: 1 }; lamps.forEach((l, i) => { l.b = l.d.clone(); l.k0 = l.k; l.u ??= lamps.length > 1 ? i / (lamps.length - 1) : 0.5; l.v ??= 0.5; l.cur = new THREE.Vector3(); }); this.groups.push(g); return g; }
  section(i, energy) { for (const [n, g] of this.groups.entries()) { const list = energy > 0.55 ? g.big : g.calm, p = list[(i * 7 + n * 3) % list.length]; if (p !== g.pat) { g.old = g.pat; g.pat = p; g.mix = 0; } g.on = energy > 0.3 || n % 2 === 0 || g.fixed ? 1 : 0.35; } }
  update(dt, t, beat, pulse, energy) {
    this.now = t; this.dark += (this.darkTo - this.dark) * Math.min(1, dt * (this.darkTo ? 42 : 20)); this.spotK += (this.spot - this.spotK) * Math.min(1, dt * 16); this.hit = Math.max(0, this.hit - dt * 2.6); const M = this.mood; let s = 1; this.flash = 1; if (this.strobe > 0) { this.strobe -= dt; this.flash = ((t - this.t0) * this.hz) % 1 < 0.24 ? 1 : 0; /* real strobes: a short hard flash, then black */ s = this.soft ? 0.7 + 0.5 * Math.sin(t * 8) : this.flash ? 2.6 : 0.03; } const open = (1 - this.dark) * this.master * s;
    for (const g of this.groups) { g.mix = Math.min(1, g.mix + dt * 1.3); const w = g.mix * g.mix * (3 - 2 * g.mix), A = PATTERNS[g.old], B = PATTERNS[g.pat], c = g.col === 'key' ? M.key : M[g.col], fl = this.hit;
      for (const l of g.lamps) { const p = B(l.u, l.v, beat, t, pulse); let dx = p[0], dz = p[1], k = p[2]; if (w < 1) { const q = A(l.u, l.v, beat, t, pulse); dx = q[0] + (dx - q[0]) * w; dz = q[1] + (dz - q[1]) * w; k = q[2] + (k - q[2]) * w; }
        if (!g.fixed) { N.copy(l.b); X.set(1, 0, 0).addScaledVector(N, -N.x); if (X.lengthSq() < 0.05) X.set(0, 0, 1).addScaledVector(N, -N.z); X.normalize(); Y.crossVectors(N, X); D.copy(N).addScaledVector(X, dx * g.swing).addScaledVector(Y, dz * g.swing).normalize(); l.d.lerp(D, Math.min(1, dt * 6)).normalize(); } else k = g.col === 'key' ? this.keyK : k;
        l.k = l.k0 * g.k * g.on * (g.fixed ? open : open * (k * (0.55 + 0.6 * energy) + fl * 1.5)); if (g.col === 'key') l.k = l.k0 * g.k * this.keyK * this.spotK * (1 - this.dark) * (this.strobe > 0 && !this.soft ? 0.6 + 0.4 * s : 1); l.c.setRGB(c[0] + (1 - c[0]) * fl * 0.7, c[1] + (0.95 - c[1]) * fl * 0.7, c[2] + (0.85 - c[2]) * fl * 0.7); } }
  }
}
