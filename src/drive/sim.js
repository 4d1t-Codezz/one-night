// The rules of the drive: the car, the traffic, near misses and crashes. No graphics in here, so it can be tested by itself.
// s is distance along the road, x is metres to the right of the middle of our side.
export const LANE = 3.7, LANES = 4, HALF = LANE * LANES / 2, WALL = HALF + 1.9, LEN = 7400, TUNNEL = [3100, 3820];
export const CAR = { len: 4.62, wide: 2.02, top: 84, boost: 103 };
export const KINDS = [{ id: 'sedan', len: 4.75, wide: 1.86 }, { id: 'suv', len: 4.9, wide: 1.98 }, { id: 'hatch', len: 4.15, wide: 1.82 }, { id: 'van', len: 5.9, wide: 2.1 }, { id: 'truck', len: 9.4, wide: 2.5 }];
export const laneX = i => (i + 0.5) * LANE - HALF, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const random = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** how sharply the road turns at a distance (1 / radius). Positive bends right */
export const bend = s => { const k = clamp(s / 500, 0, 1) * clamp((LEN + 100 - s) / 500, 0, 1); return k * (Math.sin(s / 410) * 0.00092 + Math.sin(s / 173 + 1.3) * 0.00062 + Math.sin(s / 880 + 2) * 0.0006); };

export class Drive {
  constructor({ seed = 7, heat = 1, len = LEN } = {}) {
    this.r = random(seed); this.len = len; this.heat = heat; this.s = 0; this.x = laneX(2); this.v = 24; this.vx = 0; this.yaw = 0; this.boost = 0.35; this.cars = []; this.row = 130; this.t = 0; this.points = 0; this.combo = 0; this.best = 0; this.hold = 0; this.near = 0; this.close = 0; this.crashes = 0; this.scrapes = 0; this.safe = 0; this.top = 0; this.done = false; this.events = []; this.wob = 0; this.rub = 0; this.boosting = false; this.n = 0;
    this.fill();
  }
  say(type, o = {}) { this.events.push({ type, ...o }); }
  /** rows of traffic, always with at least one lane open when they appear */
  fill() {
    while (this.row < this.s + 620) { const r = this.r, p = this.row / this.len, busy = this.heat * (0.55 + 0.75 * p), n = clamp(1 + (r() < busy * 0.72 ? 1 : 0) + (r() < busy * 0.26 ? 1 : 0), 1, 3), L = [0, 1, 2, 3].sort(() => r() - 0.5).slice(0, n);
      for (const l of L) { const q = r(), k = q < 0.42 ? 0 : q < 0.66 ? 1 : q < 0.84 ? 2 : q < 0.93 || l < 2 ? 3 : 4, K = KINDS[k], base = [36, 33.5, 31, 28][l] + (r() - 0.5) * 4 - (k === 4 ? 3 : 0); this.cars.push({ id: this.n++, k, len: K.len, wide: K.wide, s: this.row + (r() - 0.5) * 16, x: laneX(l) + (r() - 0.5) * 0.3, lane: l, to: l, v: base, want: base, sig: 0, sigT: 0, brake: 0, vx: 0, yaw: 0, rel: 1, c: r(), next: 2 + r() * 12, hit: 0 }); } this.row += 50 + r() * 38 - 14 * p; }
  }
  traffic(dt) {
    const C = this.cars.sort((a, b) => a.s - b.s); this.row += 31 * dt; for (let i = 0; i < C.length; i++) { const c = C[i];
      let want = c.want + (c.push || 0); if (c.push) c.push *= Math.exp(-dt * 0.35); let ahead = 1e9, lead = null; for (let j = i + 1; j < C.length && C[j].s - c.s < 40; j++) { const o = C[j]; if (Math.abs(o.x - c.x) > 1.9 && o.lane !== c.lane) continue; ahead = o.s - c.s - (o.len + c.len) / 2; lead = o; break; } if (lead && ahead < 16) want = Math.min(want, lead.v - (ahead < 7 ? 4 : 0)); c.brake = want < c.v - 1.2 ? 1 : Math.max(0, c.brake - dt * 3); c.v += clamp(want - c.v, -9 * dt, 4 * dt);
      const gap = c.s - this.s; c.next -= dt; if (c.next < 0 && c.lane === c.to && !c.hit) { c.next = 4 + this.r() * 11; if (c.k < 4 && gap > 70 && this.r() < 0.55) { const to = c.lane + (this.r() < 0.5 ? -1 : 1); if (to >= 0 && to < LANES && !C.some(o => o !== c && (o.lane === to || o.to === to) && Math.abs(o.s - c.s) < 17)) { c.to = to; c.sig = Math.sign(to - c.lane); c.sigT = 0; } } }
      if (c.to !== c.lane) { c.sigT += dt; if (c.sigT > 1.1) { const tx = laneX(c.to), d = tx - c.x; c.vx += (clamp(d * 1.5, -2.1, 2.1) - c.vx) * Math.min(1, dt * 4); if (Math.abs(d) < 0.12) { c.lane = c.to; c.sig = 0; } } } else if (!c.hit) c.vx += (clamp((laneX(c.lane) - c.x) * 0.8, -0.5, 0.5) - c.vx) * Math.min(1, dt * 3);
      if (c.hit) { c.hit = Math.max(0, c.hit - dt); c.vx *= Math.exp(-dt * 1.6); } c.x = clamp(c.x + c.vx * dt, -WALL + c.wide / 2, WALL - c.wide / 2); c.s += c.v * dt; c.yaw = c.vx / Math.max(12, c.v) + (c.spin || 0); if (c.spin) c.spin *= Math.exp(-dt * 1.3);
    }
    // never let four cars sit side by side: the one in front speeds up and opens a gap
    this.sort = (this.sort || 0) - dt; if (this.sort < 0) { this.sort = 0.25; const A = C.filter(c => c.s > this.s + 20).sort((a, b) => a.s - b.s); for (let i = 0; i < A.length; i++) { const L = new Set(); let j = i; while (j < A.length && A[j].s - A[i].s < 24) { L.add(A[j].lane); L.add(A[j].to); j++; } if (L.size >= LANES) { const f = A[j - 1], b = A[i]; f.push = Math.max(f.push || 0, 8); b.push = -5; i = j; } } }
    this.cars = C.filter(c => c.s > this.s - 90 && c.s < this.s + 700); this.fill();
  }
  /** i: {steer -1..1, gas 0..1, stop 0..1, boost} */
  step(dt, i) { let n = Math.max(1, Math.ceil(dt / (1 / 120))); const h = dt / n; while (n--) this.tick(h, i); }
  tick(dt, i) {
    if (this.done) return; this.t += dt; const v0 = this.v, fast = this.v / CAR.top; this.boosting = !!i.boost && this.boost > 0 && i.gas > 0.1 && this.v > 15; if (this.boosting) { this.boost = Math.max(0, this.boost - dt * 0.30); if (this.boost === 0) this.boosting = false; } const top = this.boosting ? CAR.boost : CAR.top; let a = i.gas * (this.boosting ? 30 : 21) * (1 - (this.v / top) ** 1.7); if (this.v > top) a = -7; a -= i.stop * 34; if (i.gas < 0.05 && i.stop < 0.05) a -= 5 * fast + 1.5; this.v = clamp(this.v + a * dt, 0, CAR.boost);
    // steering: quick, always in control, a little wider at speed
    const want = i.steer * (3.2 + 11.5 * clamp(this.v / 62, 0, 1)) * clamp(this.v / 9, 0, 1); this.vx += (want - this.vx) * (1 - Math.exp(-dt * (Math.abs(i.steer) > 0.05 ? 7.5 : 10))); this.x += (this.vx - bend(this.s) * this.v * this.v * 0.10) * dt; this.s += this.v * dt; this.top = Math.max(this.top, this.v); this.wob *= Math.exp(-dt * 2.6); this.safe = Math.max(0, this.safe - dt); const yaw = Math.atan2(this.vx, Math.max(14, this.v)) * 1.25 + Math.sin(this.t * 19) * this.wob * 0.16; this.yaw += (yaw - this.yaw) * (1 - Math.exp(-dt * 14)); this.acc = (this.v - v0) / dt;
    const lim = WALL - CAR.wide / 2; this.rub = 0; if (Math.abs(this.x) > lim) { this.x = Math.sign(this.x) * lim; this.rub = Math.sign(this.x); this.vx *= Math.exp(-dt * 20); this.v = Math.max(10, this.v - 15 * dt); if (!this.was) { this.scrapes++; this.drop(); this.say('wall', { side: this.rub }); } this.was = 0.3; } else this.was = Math.max(0, (this.was || 0) - dt);
    this.traffic(dt); let n = 0; for (const c of this.cars) { const rel = c.s - this.s, dx = c.x - this.x, gapX = Math.abs(dx) - (c.wide + CAR.wide) / 2, gapS = Math.abs(rel) - (c.len + CAR.len) / 2;
      if (c.rel > 0 && rel <= 0 && !c.hit && this.v - c.v > 7) { if (gapX > 0 && gapX < 1.6) { n++; const o = this.cars.some(q => q !== c && Math.sign(q.x - this.x) === -Math.sign(dx) && Math.abs(q.s - this.s) < 9 && Math.abs(q.x - this.x) - (q.wide + CAR.wide) / 2 < 1.7); this.pass(gapX, Math.sign(dx), o); } } c.rel = rel;
      if (gapX < 0 && gapS < 0 && !this.safe) this.bump(c, gapX, gapS, dx, rel); }
    if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) this.drop(true); } if (this.s >= this.len) { this.done = true; this.say('home'); }
  }
  pass(gap, side, split) { const g = gap < 0.4 ? 2 : gap < 0.85 ? 1 : 0; this.combo++; this.best = Math.max(this.best, this.combo); this.hold = 3.4; this.near++; if (g === 2) this.close++; const p = Math.round((100 + 130 * g + (split ? 200 : 0)) * Math.min(8, 1 + (this.combo - 1) * 0.25) * clamp(this.v / 62, 0.5, 1.6) / 10) * 10; this.points += p; this.boost = Math.min(1, this.boost + 0.07 + 0.05 * g + (split ? 0.08 : 0)); this.say('near', { grade: g, split, side, points: p, combo: this.combo }); }
  drop(quiet) { if (this.combo > 1) this.say('lost', { combo: this.combo, quiet }); this.combo = 0; this.hold = 0; }
  bump(c, gapX, gapS, dx, rel) {
    const side = Math.sign(dx) || 1; if (gapX > -0.55 && gapS < -0.6) { this.scrapes++; this.x += side * (gapX - 0.05); this.vx = -side * 3.5; c.vx = side * 3; c.hit = 1.2; this.v *= 0.9; this.wob = 0.6; this.safe = 0.5; this.say('swipe', { side }); } else { this.crashes++; const dv = Math.abs(this.v - c.v); if (rel > 0) { this.s = c.s - (c.len + CAR.len) / 2 - 0.1; const v = this.v; this.v = Math.max(9, c.v * 0.62); c.v = Math.min(62, c.v + (v - c.v) * 0.45); } else { c.v *= 0.6; this.v += 3; } c.hit = 3; c.vx = side * (2 + dv * 0.04); c.spin = side * 0.35; this.vx = -side * 5; this.wob = 1; this.safe = 1.7; this.say('crash', { side, hard: dv }); } this.drop();
  }
  result() { const stars = clamp(1 + (this.near > 12 ? 1 : 0) + (this.near > 30 ? 1 : 0) + (this.best >= 12 ? 1 : 0) + (this.crashes <= 1 ? 1 : 0) - (this.crashes > 5 ? 1 : 0), 1, 5); return { points: this.points, near: this.near, close: this.close, best: this.best, crashes: this.crashes, scrapes: this.scrapes, sec: this.t, top: this.top, stars }; }
}
/** a careful driver that aims for the emptiest lane; used by the tests and by the headless play-through */
export function pilot(d, nerve = 0) {
  let best = d.x, bs = -1e9, seen = 0; for (let l = 0; l < LANES * 2 - 1; l++) {
    const x = laneX(l / 2), lo = Math.min(x, d.x), hi = Math.max(x, d.x), move = Math.abs(x - d.x) / 11 + 0.15; let free = 260;
    for (const c of d.cars) { const rel = c.s - d.s, w = (c.wide + CAR.wide) / 2 + (nerve ? 0.28 : 0.45), cx = c.x + c.vx * 0.5, L = (c.len + CAR.len) / 2; if (rel < -L - 1 || rel > 260) continue; const to = Math.max(0, rel - L), leave = c.to !== c.lane && Math.abs(laneX(c.to) - x) < w; if (Math.abs(cx - x) < w || leave) free = Math.min(free, to); else if (cx > lo - w && cx < hi + w && to < move * Math.max(0, d.v - c.v) + 3) free = Math.min(free, to * 0.5); }
    const k = Math.min(free, 150) - Math.abs(x - d.x) * 4 - (l % 2 ? (nerve ? -30 * nerve : 8) : 0); if (k > bs) { bs = k; best = x; seen = free; }
  }
  const e = best - d.x, lead = Math.min(99, ...d.cars.filter(c => c.s > d.s && Math.abs(c.x - d.x) < (c.wide + CAR.wide) / 2 + 0.2).map(c => (c.s - d.s - 4.7) / Math.max(1, d.v - c.v))); return { steer: clamp(e * 0.9 - d.vx * 0.04 + bend(d.s) * d.v * d.v * 0.1 / 12, -1, 1), gas: lead < 1.1 || seen < 40 ? 0 : 1, stop: lead < 0.8 ? 1 : 0, boost: false };
}
