// Finds the beat in a song file. Plain maths with no browser parts, so the tests can run it directly.
// Steps: split into short slices, measure how much new sound starts in each, find the tempo that repeats best, then place beats along the strongest path.
export const FPS = 86.1328125; // slices per second (44100 / 512)

function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]];[im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1; for (let i = 0; i < n; i += len) { let r = 1, m = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * r - im[q] * m, xi = re[q] * m + im[q] * r; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = r * wr - m * wi; m = r * wi + m * wr; r = t; } } }
}
const smooth = (a, w) => { const n = a.length, o = new Float32Array(n); let s = 0; for (let i = -w; i < n; i++) { if (i + w < n) s += a[i + w]; if (i - w - 1 >= 0) s -= a[i - w - 1]; if (i >= 0) o[i] = s / (Math.min(n - 1, i + w) - Math.max(0, i - w) + 1); } return o; };
const pct = (a, p) => { const b = Float32Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(b.length * p))] || 0; };

/** loudness and "new sound" curves */
export function curves(x, sr) {
  const hop = sr / FPS, N = sr > 30000 ? 1024 : 512, n = Math.max(1, Math.floor((x.length - N) / hop)), win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N), edges = [0, 120, 250, 500, 1000, 2000, 4000, 8000, 14000].map(f => Math.min(N / 2, Math.round(f * N / sr)));
  const flux = new Float32Array(n), low = new Float32Array(n), all = new Float32Array(n), lowFlux = new Float32Array(n); let prev = new Float32Array(8);
  for (let f = 0; f < n; f++) {
    const o = Math.floor(f * hop); for (let i = 0; i < N; i++) { re[i] = x[o + i] * win[i]; im[i] = 0; } fft(re, im); const now = new Float32Array(8); let tot = 0;
    for (let b = 0; b < 8; b++) { let e = 0; for (let k = Math.max(1, edges[b]); k < Math.max(edges[b] + 1, edges[b + 1]); k++) e += re[k] * re[k] + im[k] * im[k]; tot += e; now[b] = Math.log10(1e-4 + e); if (b === 0) low[f] = e; }
    let s = 0; for (let b = 0; b < 8; b++) s += Math.max(0, now[b] - prev[b]) * (b === 0 ? 1.7 : 1); flux[f] = f ? s : 0; lowFlux[f] = f ? Math.max(0, now[0] - prev[0]) : 0; all[f] = Math.sqrt(tot); low[f] = Math.sqrt(low[f]); prev = now;
  }
  const loc = smooth(flux, Math.round(FPS * 0.6)), on = flux.map((v, i) => Math.max(0, v - loc[i])), q = pct(on, 0.98) || 1; return { n, on: on.map(v => Math.min(2, v / q)), low, all, lowFlux };
}
export function tempo(on, low = null, { lo = 62, hi = 178 } = {}) {
  const ac = (x, lag) => { const a = Math.floor(lag), f = lag - a; let s = 0; for (let i = 0; i + a + 1 < x.length; i++) s += x[i] * (x[i + a] * (1 - f) + x[i + a + 1] * f); return s / (x.length - lag); }, peak = (x, L) => Math.max(ac(x, L - 1), ac(x, L), ac(x, L + 1)), all = ac(on, 0) || 1, lz = low ? ac(low, 0) || 1 : 1;
  // high sounds alone can fit a wrong, two-thirds tempo; kicks and bass notes cannot, so they get their own vote
  const sc = bpm => { const L = FPS * 60 / bpm; let s = (0.7 * ac(on, L) + ac(on, L * 2) + ac(on, L * 4)) / all; if (low) s += 0.8 * (0.6 * peak(low, L) + peak(low, L * 2) + peak(low, L * 4)) / lz; return s * Math.exp(-0.5 * (Math.log2(bpm / 104) / 0.75) ** 2); }; let best = [0, 0];
  for (let b = lo; b <= hi; b += 0.5) { const s = sc(b); if (s > best[1]) best = [b, s]; } low = null; best[1] = 0; const c = best[0]; for (let b = c - 0.6; b <= c + 0.6; b += 0.05) { const s = sc(b); if (s > best[1]) best = [b, s]; } return best[0];
}
export function track(on, bpm, tight = 260) {
  const P = FPS * 60 / bpm, n = on.length, sm = new Float32Array(n), C = new Float32Array(n), B = new Int32Array(n).fill(-1), w = 2; for (let i = 0; i < n; i++) { let s = 0, t = 0; for (let k = -w * 2; k <= w * 2; k++) { const g = Math.exp(-0.5 * (k / w) ** 2); if (on[i + k] !== undefined) { s += on[i + k] * g; t += g; } } sm[i] = s / t; } const q = pct(sm, 0.95) || 1;
  for (let i = 0; i < n; i++) { let m = -1e9, at = -1; for (let j = Math.max(0, Math.round(i - 2 * P)); j <= i - P / 2; j++) { const s = C[j] - tight * Math.log((i - j) / P) ** 2 * 0.1; if (s > m) { m = s; at = j; } } C[i] = sm[i] / q + Math.max(0, m); if (m > 0) B[i] = at; }
  let e = n - 1, m = -1e9; for (let i = Math.max(0, n - Math.round(P * 1.5)); i < n; i++) if (C[i] > m) { m = C[i]; e = i; } const o = []; while (e >= 0) { o.push(e); e = B[e]; } return o.reverse();
}
/** steady the grid: replace each beat with the local straight-line fit, which removes the jitter of single slices */
export function steady(b, w = 8) { return b.map((_, i) => { const a = Math.max(0, i - w), z = Math.min(b.length - 1, i + w); let sx = 0, sy = 0, xx = 0, xy = 0, n = 0; for (let k = a; k <= z; k++) { const x = k - i; sx += x; sy += b[k]; xx += x * x; xy += x * b[k]; n++; } const d = n * xx - sx * sx, m = d ? (n * xy - sx * sy) / d : 0; const fit = (sy - m * sx) / n; return Math.abs(fit - b[i]) < 0.07 ? fit : b[i]; }); }

/** x: one channel of sound. Returns { bpm, beats (seconds), first (index of the first strong beat of a bar), kick, loud, drops } */
export function analyze(x, sr) {
  const c = curves(x, sr), punch = c.low.map((v, i) => i > 1 ? Math.max(0, v - c.low[i - 2]) : 0), bpm0 = tempo(c.on, punch), off = 512 / 44100, raw = track(c.on, bpm0).map(f => f / FPS + off); const beats = steady(raw); const gaps = beats.slice(1).map((v, i) => v - beats[i]).sort((a, b) => a - b), bpm = gaps.length ? 60 / gaps[gaps.length >> 1] : bpm0;
  const at = t => Math.max(0, Math.min(c.n - 1, Math.round((t - off) * FPS))), ph = [0, 0, 0, 0]; beats.forEach((t, i) => { let m = 0; for (let k = -2; k <= 2; k++) m = Math.max(m, c.lowFlux[at(t) + k] || 0); ph[i % 4] += m; }); const first = ph.indexOf(Math.max(...ph));
  const ql = pct(c.low, 0.97) || 1, qa = pct(c.all, 0.97) || 1, kick = c.low.map(v => Math.min(1.2, v / ql)), slow = smooth(c.all.map(v => Math.min(1.2, v / qa)), Math.round(FPS * 1.2)), bass = smooth(kick, Math.round(FPS * 2)), top = pct(bass, 0.9) || 1; bass.forEach((v, i) => { bass[i] = v / top; });
  // the moments where the low end comes in hard, snapped to the start of a bar
  const drops = []; for (let i = first; i < beats.length; i += 4) { const t = beats[i], a = bass[at(t - 2.2)], b = bass[at(t + 2.4)]; if (b > 0.6 && b - a > 0.34 && (!drops.length || t - drops[drops.length - 1] > 14)) drops.push(+t.toFixed(2)); }
  return { bpm: +bpm.toFixed(2), beats: beats.map(v => +v.toFixed(3)), first, kick, loud: slow, on: c.on, drops, len: x.length / sr };
}
/** where we are in the beat list: 12.25 means a quarter of the way from beat 12 to beat 13. Carries on before the first and after the last beat. */
export function beatAt(beats, t) { const n = beats.length; if (n < 2) return t * 1.6; if (t <= beats[0]) return (t - beats[0]) / (beats[1] - beats[0]); if (t >= beats[n - 1]) return n - 1 + (t - beats[n - 1]) / (beats[n - 1] - beats[n - 2]); let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; beats[m] <= t ? a = m : b = m; } return a + (t - beats[a]) / (beats[b] - beats[a]); }
export function timeOf(beats, k) { const n = beats.length, i = Math.max(0, Math.min(n - 2, Math.floor(k))); return beats[i] + (k - i) * (beats[i + 1] - beats[i]); }
