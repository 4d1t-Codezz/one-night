// How he moves. Everything is worked out from the beat: the knees drop on it, the feet step on it and stay planted in between, and each hand follows its own gesture.
// The same body is used for every camera, and the eyes sit on its head, so what you see from inside is what he is really doing.
import * as THREE from 'three';
import { handData } from '../core/hands.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
const frac = x => x - Math.floor(x), sin = Math.sin, cos = Math.cos;
/** a hit on the beat: 1 at the beat, falling away. sharp: how fast */
export const hit = (b, sharp = 4) => Math.exp(-frac(b) * sharp) * (1 - Math.exp(-(1 - frac(b)) * 14) * 0.0) + Math.exp(-(1 - frac(b)) * 13) * 0.75 * (1 - Math.exp(-frac(b) * sharp));
/** smooth rise and fall once a beat, lowest on the beat */
const dipOf = b => Math.pow(0.5 + 0.5 * cos(TAU * frac(b)), 1.35);
const rnd = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** gestures. Places are [right, up, forward] in metres from the spot he stands on, seen from his own body. f: where the fingers point, n: where the back of the hand faces.
 *  b: beats since the gesture began, e: how hard he goes, 0 to 1 */
export const LEFT = {
  rest: (b, e) => ({ p: [-0.31, 0.93 + 0.02 * dipOf(b), 0.10 + 0.07 * sin(b * Math.PI)], f: [-0.08, -1, 0.15], n: [-1, 0, 0.1], h: 'relax' }),
  chop: (b, e) => { const k = hit(b, 3.2), s = sin(b * Math.PI * 0.5) * 0.10; return { p: [-0.17 + s - 0.04 * k, 1.47 - 0.17 * k * (0.6 + 0.4 * e), 0.46 + 0.07 * k], f: [0.30 + s, 0.45 - 0.85 * k, 0.9], n: [-0.85, 0.42, 0.1], h: { open: 0.62, relax: 0.38 } }; },
  pump: (b, e) => { const k = hit(b, 3.6); return { p: [-0.27, 1.80 + 0.10 * e - 0.24 * k, 0.36 + 0.05 * k], f: [0.05, 1, 0.12 + 0.5 * k], n: [-0.25, 0.1, -1], h: 'fist' }; },
  point: (b, e) => { const k = hit(b, 4), a = -0.35 + 0.65 * sin(b * 0.39); return { p: [-0.20 + sin(a) * 0.34, 1.55 + 0.05 * sin(b * 0.6) - 0.05 * k, 0.42 + 0.12 * cos(a) + 0.04 * k], f: [sin(a), 0.16 - 0.2 * k, cos(a)], n: [-0.75, 0.66, 0], h: 'point' }; },
  raise: (b, e) => { const u = 0.5 - 0.5 * cos(Math.PI * b); return { p: [-0.30, 1.30 + 0.42 * u, 0.48], f: [-0.12, 0.25 + 0.5 * u, 1], n: [-0.1, -1, 0.35], h: { cup: 0.6, open: 0.4 } }; },
  wave: (b, e) => { const s = sin(Math.PI * 0.5 * b); return { p: [-0.20 + 0.27 * s, 1.97 - 0.06 * s * s, 0.28], f: [0.55 * s, 1, 0.08], n: [0, 0.1, -1], h: 'open' }; },
  wide: (b, e) => { const o = ss(b / 2); return { p: [-0.30 - 0.40 * o, 1.28 + 0.20 * o + 0.015 * sin(b), 0.36 - 0.06 * o], f: [-1, 0.14, 0.45], n: [0.1, -1, 0.1], h: 'open' }; },
  chest: (b, e) => ({ p: [-0.03, 1.28 - 0.015 * dipOf(b), 0.215], f: [1, 0.22, 0.05], n: [0, 0.1, 1], h: { relax: 0.6, open: 0.4 } }),
  roll: (b, e) => { const a = b * Math.PI; return { p: [-0.22 + 0.09 * cos(a), 1.40 + 0.11 * sin(a), 0.47 + 0.05 * cos(a)], f: [0.25, 0.3 + 0.4 * cos(a), 1], n: [-0.6, 0.8, 0], h: { relax: 0.7, cup: 0.3 } }; },
  ear: (b, e) => ({ p: [-0.205, 1.62 + 0.01 * sin(b * 2), 0.10], f: [-0.15, 0.95, 0.30], n: [-0.6, 0.1, -0.8], h: 'cup' }),
  knee: (b, e) => ({ p: [-0.17, 0.74 - 0.05 * dipOf(b), 0.36], f: [0.1, -0.75, 0.6], n: [-0.2, 0.6, 0.75], h: { cup: 0.8, relax: 0.2 } }),
  pads: (b, e) => { const k = hit(b * 2 + 0.5, 5); return { p: [-0.13 + 0.05 * Math.round(sin(Math.floor(b * 2) * 2.4)), 1.115 - 0.035 * k, 0.40], f: [0.12, -0.45 - 0.2 * k, 1], n: [0, 1, 0.35], h: { point: 0.45, relax: 0.55 } }; },
};
/** the right hand has the microphone. f and n here are worked out from where the microphone points (m), so the grille always ends up in the right place */
export const RIGHT = {
  mouth: (b, e) => ({ p: [0.045, 1.535 - 0.006 * hit(b), 0.175], m: [-0.10, 0.60, -0.78] }),
  hype: (b, e) => { const k = hit(b, 3.4); return { p: [0.17, 1.43 - 0.14 * k * (0.5 + 0.5 * e), 0.34 + 0.06 * k], m: [-0.25, 0.92, -0.25 + 0.5 * k] }; },
  up: (b, e) => { const k = hit(b, 3); return { p: [0.26, 1.90 - 0.16 * k, 0.30], m: [-0.15, 1, 0.1] }; },
  low: (b, e) => ({ p: [0.29, 1.00 - 0.02 * dipOf(b), 0.17 + 0.06 * sin(b * Math.PI + 1)], m: [-0.2, 0.35, 0.95] }),
  out: (b, e) => ({ p: [0.16 + 0.05 * sin(b * 0.5), 1.58 + 0.02 * sin(b), 0.62], m: [0, 0.42, 0.9] }),
  wide: (b, e) => { const o = ss(b / 2); return { p: [0.28 + 0.40 * o, 1.30 + 0.20 * o, 0.34 - 0.04 * o], m: [0.35, 0.93, 0.1] }; },
  pads: (b, e) => { const k = hit(b * 2, 5); return { p: [0.16, 1.14 - 0.03 * k, 0.40], m: [-0.75, 0.25, 0.6] }; },
};
/** what changes when you look out of his eyes: hands that would be just out of sight come into view. [right, up, forward] added on */
export const SEEN = { pump: [0.00, -0.17, 0.20], wave: [-0.17, -0.20, 0.30], chest: [-0.05, 0.06, 0.16], rest: [0, 0, 0], wide: [0.10, 0.06, 0.14], ear: [-0.02, -0.02, 0.10], chop: [-0.02, 0.03, 0.03], roll: [-0.03, 0.05, 0.03], raise: [0, -0.04, 0.06], pads: [0.02, 0.05, 0.17], point: [-0.04, 0, 0.04], knee: [0, 0, 0] };
const SEENR = { mouth: [0.060, -0.125, 0.31], hype: [0.05, 0.02, 0.13], up: [-0.02, -0.20, 0.22], low: [0, 0, 0], out: [0.02, -0.05, 0], wide: [-0.10, 0.06, 0.14], pads: [-0.02, 0.05, 0.17] };
/** whole-body grooves. Returns drop (m), side shift, forward lean, twist, head nod, and the foot pattern */
export const BODY = {
  stand: (b, e) => ({ dip: 0.018 + 0.030 * e * dipOf(b), side: 0.030 * sin(b * Math.PI * 0.5), lean: 0.05, twist: 0.04 * sin(b * Math.PI * 0.5), nod: 0.030 + 0.040 * e, feet: 'shift', wide: 0.15 }),
  rock: (b, e) => ({ dip: 0.035 + (0.045 + 0.035 * e) * dipOf(b), side: 0.065 * sin(b * Math.PI * 0.5 + 0.4), lean: 0.10 + 0.05 * dipOf(b), twist: 0.11 * sin(b * Math.PI * 0.5), nod: 0.07, feet: 'step', wide: 0.18 }),
  bounce: (b, e) => ({ dip: 0.06 + (0.07 + 0.05 * e) * dipOf(b), side: 0.03 * sin(b * Math.PI * 0.5), lean: 0.16 + 0.08 * dipOf(b), twist: 0.06 * sin(b * Math.PI), nod: 0.10, feet: 'stomp', wide: 0.22 }),
  low: (b, e) => ({ dip: 0.17 + 0.07 * dipOf(b), side: 0.07 * sin(b * Math.PI * 0.5), lean: 0.42 + 0.06 * dipOf(b), twist: 0.14 * sin(b * Math.PI * 0.5), nod: 0.09, feet: 'step', wide: 0.27 }),
  hop: (b, e) => ({ dip: 0.10 * dipOf(b) - 0.17 * Math.pow(sin(Math.PI * frac(b)), 1.4) * (0.5 + 0.5 * e) + 0.02, side: 0, lean: 0.10, twist: 0, nod: 0.06, feet: 'hop', wide: 0.17 }),
  bow: (b, e) => ({ dip: 0.04 + 0.025 * dipOf(b), side: 0.02 * sin(b * Math.PI * 0.5), lean: 0.30, twist: 0.03 * sin(b * Math.PI * 0.5), nod: 0.05, feet: 'still', wide: 0.17 }),
};
/** phrases he picks from, for each way of performing: [body, left hand, right hand, beats] */
export const PHRASES = {
  stand: [['stand', 'rest', 'mouth', 8], ['stand', 'chop', 'mouth', 8], ['stand', 'chest', 'mouth', 8], ['rock', 'roll', 'mouth', 8], ['stand', 'raise', 'mouth', 4], ['stand', 'rest', 'low', 4], ['stand', 'point', 'mouth', 8]],
  pace: [['rock', 'chop', 'mouth', 8], ['rock', 'roll', 'mouth', 8], ['low', 'chop', 'mouth', 4], ['rock', 'point', 'mouth', 8], ['bounce', 'pump', 'hype', 4], ['rock', 'rest', 'hype', 4], ['low', 'rest', 'mouth', 4], ['rock', 'raise', 'low', 4]],
  bounce: [['bounce', 'chop', 'mouth', 8], ['bounce', 'pump', 'hype', 8], ['low', 'chop', 'mouth', 4], ['hop', 'pump', 'hype', 4], ['rock', 'point', 'mouth', 8], ['bounce', 'raise', 'hype', 4], ['bounce', 'wave', 'mouth', 4]],
  desk: [['bow', 'pads', 'pads', 8], ['bow', 'pads', 'mouth', 8], ['stand', 'point', 'mouth', 8], ['bow', 'pads', 'pads', 4], ['stand', 'wide', 'mouth', 8]],
  calm: [['stand', 'rest', 'low', 8]],
};
export const ROUTINES = [['bounce', 'pump', 'up', 8], ['low', 'roll', 'hype', 8], ['rock', 'wave', 'up', 8], ['hop', 'pump', 'up', 8]];

/** a spring that chases a place, with a little overshoot, so hands have weight */
class Chase { constructor(f = 4.2, z = 0.62) { this.x = null; this.v = V(); this.f = f; this.z = z; } to(t, dt, f = this.f) { if (!this.x) { this.x = t.clone(); return this.x; } const w = f * TAU, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { const a = t.clone().sub(this.x).multiplyScalar(w * w).addScaledVector(this.v, -2 * this.z * w); this.v.addScaledVector(a, h).clampLength(0, this.max || 6.5); this.x.addScaledVector(this.v, h); } return this.x; } }
/** how early each part has to start, in seconds, so that it lands on the beat and not just after it (measured with tools/onbeat.py) */
const LEAD = { body: 0.045, nod: 0.056, left: 0.068, right: 0.056 };
class Num { constructor(f = 3, z = 0.75) { this.x = null; this.v = 0; this.f = f; this.z = z; } to(t, dt, f = this.f) { if (this.x === null) return this.x = t; const w = f * TAU, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * w * w - 2 * this.z * w * this.v) * h; this.x += this.v * h; } return this.x; } }
const m4 = new THREE.Matrix4(), q0 = Q(), q1 = Q(), q2 = Q(), UP = V(0, 1, 0);
/** turn from fingers direction and back-of-hand direction */
export function facing(f, n, o = Q()) { const z = f.clone().normalize(), y = n.clone().addScaledVector(z, -n.dot(z)).normalize(), x = V().crossVectors(y, z); return o.setFromRotationMatrix(m4.makeBasis(x, y, z)); }
const basis = (x, y, z, o) => o.setFromRotationMatrix(m4.makeBasis(x, y, z));

export class Dancer {
  /** man: the Body. height(x, z): the ground */
  constructor(man, height) {
    this.M = man; this.height = height; const H = handData(); this.restR = H.rest.clone(); const q = H.rest; this.restL = new THREE.Quaternion(q.x, -q.y, -q.z, q.w); this.micP = V(...H.mic.p); this.micD = V(...H.mic.d);
    this.hl = new Chase(4.4, 0.60); this.hr = new Chase(4.8, 0.66); this.ql = null; this.qr = null; this.n = {}; for (const k of ['dip', 'side', 'lean', 'twist', 'nod', 'wide']) this.n[k] = new Num(k === 'dip' ? 6 : k === 'lean' ? 1.9 : 2.8, 0.85); this.feet = [null, null]; this.phrase = null; this.pi = 0; this.style = 'stand'; this.yaw = 0; this.air = 0; this.air0 = 0; this.land = new Num(3.4, 0.42); this.land.x = 0; this.head = V(0, 1.66, 0.1); this.look = { nod: 0, roll: 0, yaw: 0 }; this.lastB = 0;
  }
  /** the next thing he does. now: skip to it at once */
  say(p, beats) { this.phrase = { b: p[0], l: p[1], r: p[2], from: this.beat || 0, till: (this.beat || 0) + (beats || p[3]), mine: true }; }
  jump() { if (this.air > 0 || this.wind) return; this.wind = 0.001; }
  pick(beat, lv) { const k = this.style, L = PHRASES[lv === undefined || k === 'desk' || k === 'calm' ? k : lv < 0.34 ? 'stand' : lv > 0.72 ? (k === 'stand' ? 'pace' : 'bounce') : k] || PHRASES.stand; let i; do i = Math.floor(rnd(++this.pi * 1.37 + this.style.length) * L.length); while (L.length > 1 && i === this.li); this.li = i; const p = L[i], from = Math.floor((beat + 0.05) / 4) * 4; this.lv = lv; this.phrase = { b: p[0], l: p[1], r: p[2], from, till: from + p[3] }; }
  /** w: {x, z} where he stands, yaw: where he looks, vel: how he moves, beat, e: energy, sing: microphone at the mouth */
  update(dt, w) {
    const M = this.M, b = this.beat = w.beat, e = clamp(w.e, 0, 1), n = this.n; if (w.style !== this.style) { this.style = w.style; if (!this.phrase?.mine) this.phrase = null; } const barNow = Math.floor((b + 0.05) / 4); if (!this.phrase || b >= this.phrase.till || b < this.phrase.from - 3 || (barNow !== this.bar && !this.phrase.mine && w.lv !== undefined && Math.abs(w.lv - (this.lv ?? w.lv)) > 0.36)) this.pick(b, w.lv); this.bar = barNow; const P = this.phrase, k0 = (w.bpm || 90) / 60, bb = b + LEAD.body * k0, bn = b + LEAD.nod * k0, pb = b - P.from + LEAD.left * k0, pr = b - P.from + LEAD.right * k0, B = BODY[P.b](bb, e);
    // the body follows the eyes a moment later, hips last
    let dy = turn(w.yaw - this.yaw); const lag = clamp(Math.abs(dy) > 0.9 ? 9 : 4.6, 0, 9); this.yaw = turn(this.yaw + dy * (1 - Math.exp(-dt * lag))); dy = turn(w.yaw - this.yaw); const yaw = this.yaw, sp = Math.hypot(w.vx, w.vz), go = clamp(sp / 1.4, 0, 1), stride = sp / k0; this.gait = stride > 0.95 ? 2 : stride < 0.80 ? 1 : this.gait || 1; const T = clamp(0.5 / k0, 0.2, 0.36) * (go > 0.3 ? 0.85 : 1) / (this.gait > 1 ? 1.25 : 1); // one step a beat, or two when he moves fast
   
    const dip = n.dip.to(B.dip * lerp(1, 0.7, go), dt), side = n.side.to(B.side * (1 - 0.6 * go), dt), lean = n.lean.to(B.lean + 0.05 * go, dt), twist = n.twist.to(B.twist, dt), wide = n.wide.to(B.wide, dt); let nod = B.nod * (0.55 + 0.6 * e);
    // jumping: a wind-up, the air, and a landing the knees soak up
    if (this.wind) { this.wind += dt; if (this.wind > 0.17) { this.wind = 0; this.air = 0.0001; } } let up = 0, crouch = this.wind ? 0.15 * ss(this.wind / 0.17) : 0; if (this.air > 0) { this.air += dt; const T = 0.56, u = this.air / T; up = 4 * 0.44 * u * (1 - u); if (u >= 1) { this.air = 0; up = 0; this.land.v = -2.3; w.thud?.(); } } const land = this.land.to(0, dt); crouch += Math.max(0, -land);
    const J = M.J, G = M.G, PP = M.P, loc = M.loc, hop = P.b === 'hop' ? Math.max(0, -B.dip) : 0, drop = Math.max(0, dip) + crouch;
    // ---- spine: hips, back, chest, neck, head
    const sway = side / 0.07, set = (i, x, y, z) => loc[i].setFromEuler(E.set(x, y, z)), breath = 0.012 * sin(w.t * 1.5); set(0, 0.10 * lean + 0.25 * drop, twist * 0.8, -0.035 * sway); set(1, 0.42 * lean + breath * 0.3, -twist * 0.5, 0.030 * sway); set(2, 0.40 * lean + breath + 0.03 * hit(bn) * e, -twist * 0.9 + dy * 0.35, 0.030 * sway); const beatNod = nod * (hit(bn, 3.4) - 0.35); set(3, -0.30 * lean + beatNod * 0.5, dy * 0.2, -0.02 * sway); set(4, -0.45 * lean + beatNod - clamp(w.pitch || 0, -0.6, 0.6) * 0.55, dy * 0.3, -0.03 * sway);
    const hipY = J[0].y - drop + up + hop, parent = PARENT; for (let i = 0; i < 5; i++) { const p = parent[i]; if (p < 0) { G[0].copy(loc[0]); PP[0].set(J[0].x - side, hipY, J[0].z - 0.10 * lean - 0.22 * drop); } else { G[i].copy(G[p]).multiply(loc[i]); PP[i].copy(J[i]).sub(J[p]).applyQuaternion(G[p]).add(PP[p]); } }
    // ---- feet: planted in the world, moved one at a time on the beat
    const c = cos(yaw), s = sin(yaw), world = (lx, lz) => [w.x + lx * c + lz * s, w.z - lx * s + lz * c], local = (x, z) => { const ax = x - w.x, az = z - w.z; return [ax * c - az * s, ax * s + az * c]; }, gy = this.height(w.x, w.z), lift0 = up + hop;
    for (const k of [0, 1]) {
      const sg = k ? -1 : 1, F = this.feet[k] ||= (() => { const q = world(sg * wide, 0); return { x: q[0], z: q[1], a: yaw + sg * 0.2, u: 1, lift: 0 }; })(), pat = B.feet, ph = (b + (T + 0.008) * k0) * (go > 0.25 ? this.gait : 1) + k, on = frac(ph / 2) * 2; let tx = sg * wide + side * -0.5, tz = 0.02, ta = yaw + sg * 0.22, want = false;
      if (pat === 'step' && go < 0.2) { tz = 0.10 * sin(Math.floor((b + k) / 2) * 1.9 + k); tx += -0.05 * sin(b * Math.PI * 0.5); } if (go > 0.05) { const lead = 0.30; const lv = [w.vx * c - w.vz * s, w.vx * s + w.vz * c]; tx = sg * lerp(wide, 0.095, go) + lv[0] * lead; tz = 0.02 + lv[1] * lead; }
      const q = world(tx, tz), off = Math.hypot(q[0] - F.x, q[1] - F.z), da = Math.abs(turn(ta - F.a)), due = on < 0.5; if (F.u >= 1 && !(this.feet[1 - k]?.u < 0.7) && !up) { const need = off > (go > 0.1 ? 0.10 : 0.16) || da > 0.45; if ((due && (need || (pat === 'step' || pat === 'stomp' || pat === 'shift' && Math.floor(b / 2) % 2 === 0) && F.did !== Math.floor(ph / 2))) || off > 0.42 || da > 1.0) { F.did = Math.floor(ph / 2); F.u = 0; F.x0 = F.x; F.z0 = F.z; F.a0 = F.a; F.hh = go > 0.1 ? 0.07 : pat === 'stomp' ? 0.11 : pat === 'step' ? 0.06 : 0.025; } }
      if (F.u < 1) { const was = F.u; F.u = Math.min(1, F.u + dt / T); const m = ss(F.u); F.x = lerp(F.x0, q[0], m); F.z = lerp(F.z0, q[1], m); F.a = F.a0 + turn(ta - F.a0) * m; F.lift = F.hh * sin(Math.PI * F.u); if (was < 1 && F.u >= 1) w.step?.(k, go); } else F.lift = 0;
      const l = local(F.x, F.z), fy = this.height(F.x, F.z) - gy + F.lift + lift0 + (up ? 0.05 * sg * 0 : 0), air = up > 0.02 || hop > 0.02; this.leg(k, V(l[0], fy + J[15].y, l[1] - 0.035), turn(F.a - yaw), (F.lift > 0.01 ? 0.35 * (1 - F.u) : 0) + (air ? 0.45 : 0), sg);
    }
    // ---- arms. Everything is placed from the body, then carried along by the chest
    const fly = this.wind || this.air ? 1 : 0; if (fly) { w.left ||= 'pump'; w.mic ||= 'up'; } const chest = PP[2].clone(), shift = V(chest.x - J[2].x, chest.y - J[2].y, chest.z - J[2].z), L = LEFT[P.l](pb, e), Rn = w.mic || P.r, R = RIGHT[Rn](pr, e), LL = w.left ? LEFT[w.left](pb, e) : L, eye = this.eye = lerp(this.eye || 0, w.fp ? 1 : 0, w.cut ? 1 : 1 - Math.exp(-dt * 30)), place = (p, o, a = [0, 0, 0]) => V(-p[0] - a[0] * eye, p[1] + a[1] * eye, p[2] + a[2] * eye).add(shift).addScaledVector(V(0, 0, 1), o || 0), dir = a => V(-a[0], a[1], a[2]);
    const walk = go * 0.10 * sin(b * Math.PI * this.gait), lp = this.hl.to(place(LL.p, (LL === L && P.l === 'rest' ? walk * 2 : walk * 0.4), SEEN[w.left || P.l]), dt, fly ? 7 : 4.6), rp0 = place(R.p, -walk * 0.4, SEENR[Rn]);
    const lq = facing(dir(LL.f), dir(LL.n)); this.ql ? this.ql.slerp(lq, 1 - Math.exp(-dt * 13)) : this.ql = lq; M.handL?.pose(LL.h); M.handR?.pose('grip');
    // right hand: turn it so the microphone runs along m, then step back from the grille to the wrist
    const md = dir(R.m).normalize(), fwd = Rn === 'mouth' ? V(0.62, 0.40, -0.10) : Rn === 'low' ? V(0.1, -1, 0.3) : V(0.30, 0.25, 0.9), fz = fwd.addScaledVector(md, -fwd.dot(md)).normalize(); { const a = this.micD, lz = V(0, 0, 1).addScaledVector(a, -a.z).normalize(), lx = V().crossVectors(a, lz), wx = V().crossVectors(md, fz); q0.setFromRotationMatrix(m4.makeBasis(wx, md, fz)); q1.setFromRotationMatrix(m4.makeBasis(lx, a, lz)).invert(); q0.multiply(q1); } this.qr ? this.qr.slerp(q0, 1 - Math.exp(-dt * 13)) : this.qr = q0.clone();
    const grille = Rn === 'mouth' || Rn === 'out' ? 0.10 : 0, wrist = rp0.clone().addScaledVector(md, -grille).sub(this.micP.clone().applyQuaternion(this.qr)); if (Rn === 'mouth') { const hd = PP[4], mouth = V(0.0, 0.015, 0.135).applyQuaternion(G[4]).add(hd); wrist.copy(mouth).addScaledVector(md, -0.125).sub(this.micP.clone().applyQuaternion(this.qr)); const a = SEENR.mouth; wrist.x -= a[0] * eye; wrist.y += a[1] * eye; wrist.z += a[2] * eye; } const rp = this.hr.to(wrist, dt, fly ? 7 : 5.4);
    this.arm(0, lp, this.ql, e); this.arm(1, rp, this.qr, e); M.writeBones(); M.hands?.(dt);
    // ---- what that does to the eyes: the head's real place, and a little of its turning
    const g = this.headAt = V(0, 0.075, 0.095).applyQuaternion(G[4]).add(PP[4]); this.head.lerp(g, 1 - Math.exp(-dt * 45)); this.look.nod = lerp(this.look.nod, beatNod * 0.95 + 0.10 * crouch + 0.05 * (lean - 0.1), 1 - Math.exp(-dt * 22)); this.look.roll = lerp(this.look.roll, -0.027 * sway * (0.5 + e) + 0.012 * sin(b * Math.PI * this.gait) * go, 1 - Math.exp(-dt * 9)); this.look.yaw = lerp(this.look.yaw, twist * 0.30, 1 - Math.exp(-dt * 9));
  }
  /** two bones from hip to ankle, knee forward */
  leg(k, t, a, pitch, sg) {
    const M = this.M, J = M.J, G = M.G, P = M.P, i = k ? 17 : 13; P[i].copy(J[i]).sub(J[0]).applyQuaternion(G[0]).add(P[0]); const h = P[i], l1 = J[i].distanceTo(J[i + 1]), l2 = J[i + 1].distanceTo(J[i + 2]), d = t.clone().sub(h), D = clamp(d.length(), 0.3, (l1 + l2) * 0.9985); d.normalize(); const pole = V(sin(a) * 0.9 + sg * 0.12, 0, cos(a)); pole.addScaledVector(d, -pole.dot(d)).normalize(); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), kn = h.clone().addScaledVector(d, x).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - x * x))), an = h.clone().addScaledVector(d, D);
    const aim = (r, v, z, o) => { const yr = r.clone().negate().normalize(), zr = V(0, 0, 1).addScaledVector(yr, -yr.z).normalize(), xr = V().crossVectors(yr, zr), y = v.clone().negate().normalize(), zz = z.clone().addScaledVector(y, -z.dot(y)).normalize(), xx = V().crossVectors(y, zz); basis(xx, y, zz, q0); basis(xr, yr, zr, q1); return o.copy(q0).multiply(q1.invert()); }; aim(J[i + 1].clone().sub(J[i]), kn.clone().sub(h), pole, G[i]); aim(J[i + 2].clone().sub(J[i + 1]), an.clone().sub(kn), pole, G[i + 1]); P[i + 1].copy(kn); P[i + 2].copy(an); G[i + 2].setFromEuler(E.set(pitch, a, 0, 'YXZ')); E.order = 'XYZ'; P[i + 3].copy(J[i + 3]).sub(J[i + 2]).applyQuaternion(G[i + 2]).add(an); G[i + 3].setFromEuler(E.set(pitch * 0.3, a, 0, 'YXZ')); E.order = 'XYZ';
  }
  /** shoulder to wrist. The collar bone helps when the hand goes high or far */
  arm(r, t, q, e) {
    const M = this.M, J = M.J, G = M.G, P = M.P, i = r ? 9 : 5, sg = r ? -1 : 1; P[i].copy(J[i]).sub(J[2]).applyQuaternion(G[2]).add(P[2]); const high = clamp((t.y - P[i].y - 0.05) / 0.5, 0, 1), far = clamp((t.z - 0.35) / 0.3, 0, 1); G[i].copy(G[2]).multiply(q1.setFromEuler(E.set(0, -sg * 0.22 * far, sg * 0.42 * high))); const S = P[i + 1].copy(J[i + 1]).sub(J[i]).applyQuaternion(G[i]).add(P[i]), l1 = J[i + 1].distanceTo(J[i + 2]), l2 = J[i + 2].distanceTo(J[i + 3]), d = t.clone().sub(S), D = clamp(d.length(), 0.12, (l1 + l2) * 0.992); d.normalize();
    const pole = V(sg * (0.55 + 0.5 * high), -1 + 0.7 * high, -0.30).applyQuaternion(G[2]); pole.addScaledVector(d, -pole.dot(d)).normalize(); const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), el = S.clone().addScaledVector(d, a).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - a * a))), W = S.clone().addScaledVector(d, D);
    const bone = (from, to, upv, o) => { const x = to.clone().sub(from).multiplyScalar(sg).normalize(), y = upv.clone().addScaledVector(x, -upv.dot(x)).normalize(); return basis(x, y, V().crossVectors(x, y), o); }, hand = G[i + 3].copy(q).multiply(q2.copy(r ? this.restR : this.restL).invert()), hy = V(0, 1, 0).applyQuaternion(hand), back = pole.clone().negate(); bone(S, el, back, G[i + 1]); const x = el.clone(); P[i + 2].copy(x); bone(el, W, hy.multiplyScalar(0.75).addScaledVector(back, 0.35), G[i + 2]); P[i + 3].copy(W);
  }
}
const PARENT = [-1, 0, 1, 2, 3], E = new THREE.Euler();
