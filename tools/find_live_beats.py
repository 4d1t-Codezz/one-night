# The beat of the Houston recording, song by song: where every beat falls, which one starts the bar, how hard each bar hits, and where the drops are.
# Input: how strong four ranges of sound were (kick, low middle, middle, snare and hats), about 47 times a second, noted while the recording played in YouTube's player. No sound is kept.
# Output: public/live.json. usage: find_live_beats.py [song …]   (with song names: only shows the working, writes nothing)
import json, sys, numpy as np
D = np.load('raw/live/four.npy'); D = D[np.argsort(D[:, 0])]
H = json.load(open('data/houston.json', encoding='utf8'))['songs']; S = {s['t']: s for s in json.load(open('public/songs.json', encoding='utf8'))['songs']}
# Tempo of the released song, where the song list has none or a wrong one. Only a nudge: the recording has to agree.
HINT = {'Niggas in Paris': 70, 'Mercy': 70, 'Black Skinhead': 130, 'Power': 77, 'Bound 2': 74.5, 'Fade': 115, 'Carnival': 74, 'Runaway': 85, 'Timeless': 120, 'Fein': 74, 'Come to Life': None, 'Ghost Town': None}
FS = 100; SHIFT = 0.018   # seconds the readings sit behind the sound: the same 30 seconds noted at normal and at four times the speed differ by 12 ms, so 16, and a little for the rise of each hit
only = sys.argv[1:]

def grid(t0, t1):
    q = D[(D[:, 0] >= t0 - .3) & (D[:, 0] <= t1 + .3)]
    if len(q) < 400: return None
    g = np.arange(t0, t1, 1 / FS); X = np.stack([np.interp(g, q[:, 0], q[:, k]) for k in range(1, 5)]); gap = np.interp(g, q[1:, 0], np.diff(q[:, 0])) > .25
    return g, X, gap
def onsets(X, gap):
    O = []
    for x in X:
        y = np.log1p(x / (np.percentile(x, 60) + 1e-6) * 4); y = np.convolve(y, np.hanning(5) / np.hanning(5).sum(), 'same'); d = np.maximum(0, np.roll(y, -1) - np.roll(y, 1)); d[gap] = 0; d[:3] = d[-3:] = 0
        m = np.convolve(d, np.ones(FS * 3) / (FS * 3), 'same'); O.append(np.minimum(np.maximum(0, d - m) / (d.std() + 1e-9), 5))
    return np.array(O)
def acf(o, n):
    o = o - o.mean(); F = np.fft.rfft(o, 2 * len(o)); a = np.fft.irfft(F * np.conj(F))[:n]; return a / (a[0] + 1e-9) * len(o) / np.maximum(1, len(o) - np.arange(n))
def at(a, lag): return np.interp(lag, np.arange(len(a)), a)
B = 62 * 1.0015 ** np.arange(515)          # every tempo tried, 62 to 134
def scores(O, hint=None):
    n = min(FS * 14, int(O.shape[1] * .7)); A = sum(w * acf(o, n) for w, o in zip((1, .5, .6, .9), O)) / 3; P = 60 / B * FS; L = np.arange(n)
    get = lambda k: np.where(P * k < n - 2, np.interp(P * k, L, A), 0); cnt = lambda ks: np.maximum(1, sum((P * k < n - 2) * 1 for k in ks)); mean = lambda ks: sum(get(k) for k in ks) / cnt(ks)
    # a beat, two beats and above all the bar (four beats) and whole bars have to repeat; three and five beats should not
    s = .6 * get(1) + .8 * get(2) + 1.3 * get(4) + 1.2 * mean((8, 12, 16)) - .5 * mean((3, 5)) - .25 * mean((.75, 1.25, 1.5, 2.5, 3.5, 5, 7)); s = s * np.exp(-.5 * (np.log2(B / 92) / .9) ** 2)
    return s + (.12 * np.exp(-.5 * ((B / hint - 1) / .02) ** 2) if hint else 0)
def stretches(O, hint):
    """[start, end, tempo] of each part of the song: he often slows a song down or runs one into another"""
    W, HOP = 20, 4; dur = O.shape[1] / FS; T = np.arange(0, max(1, dur - W), HOP); R = np.array([scores(O[:, int(t * FS):int((t + W) * FS)], hint) for t in T]); n = len(B); S_ = R[0].copy(); back = []
    for r in R[1:]:
        best = S_.max() - 1.3; j = np.full(n, int(S_.argmax())); M = np.full(n, best)
        for d in range(-4, 5):
            q = np.roll(S_, d) - .012 * abs(d); q[:max(0, d)] = -9; q[n + min(0, d):] = -9; m = q > M; M[m] = q[m]; j[m] = np.arange(n)[m] - d
        back.append(j); S_ = M + r
    p = [int(S_.argmax())]
    for j in back[::-1]: p.append(int(j[p[-1]]))
    p = p[::-1]; cut = [0] + [i for i in range(1, len(p)) if abs(p[i] - p[i - 1]) > 6] + [len(p)]; out = []
    for x, y in zip(cut, cut[1:]): out.append([0 if x == 0 else T[x] + W / 2 - 2, dur if y == len(p) else T[y] + W / 2 - 2, float(B[int(np.median(p[x:y]))]), float(np.median(R[np.arange(x, y), p[x:y]]))])
    return out
def follow(o, b, t0):
    """the beat's place all through the song: the best steady path, which may bend a little, or jump at a cut if the music insists"""
    N = 48; p = 60 / b; W, HOP = 8.0, 1.0; T = np.arange(0, len(o) / FS - W, HOP); L = []; ph = np.arange(N) / N
    for a in T:
        w = o[int(a * FS):int((a + W) * FS)]; m = w.mean() + 1e-6; k0 = np.ceil(a / p); row = []
        for f in ph: i = (np.arange(k0, (a + W) / p - 1) + f) * p - a; row.append(np.interp(i * FS, np.arange(len(w)), w).mean() / m)
        L.append(row)
    L = np.array(L); d = np.abs(np.arange(N)[:, None] - np.arange(N)[None]); d = np.minimum(d, N - d); cost = np.minimum(d * .55, 18.0); S_ = L[0]; back = []
    for row in L[1:]: M = S_[None] - cost; j = M.argmax(1); back.append(j); S_ = M.max(1) + row
    path = [int(S_.argmax())]
    for j in back[::-1]: path.append(int(j[path[-1]]))
    path = np.array(path[::-1]); un = np.unwrap(path / N * 2 * np.pi) / (2 * np.pi); good = L[np.arange(len(L)), path]; rest = np.median(L, 1); sm = np.convolve(np.pad(un, 2, 'edge'), np.ones(5) / 5, 'valid'); jump = np.abs(np.diff(un)).max() if len(un) > 1 else 0
    return T + W / 2, sm if jump < .12 else un, good, rest, p

KICK, SNARE, HALF = np.array([1, -.2, -.3, -.1, .2, -.1, -.3, -.2]), np.array([-.5, -.2, .9, -.2, -.5, -.2, .9, -.2]), np.array([-.5, -.2, -.1, -.2, 1.5, -.2, -.1, -.2])
def bars_of(ne, te, O):
    """where the bar starts, four bars at a time: the kick falls on one, the snare on two and four (or on three when it is half time)"""
    pick = lambda y: np.array([y[max(0, int(x * FS) - 3):int(x * FS) + 4].max() for x in te]); z = lambda x: (x - x.mean()) / (x.std() + 1e-9); k, sn = z(pick(O[0])), z(pick(O[3]) + .4 * pick(O[2])); c0 = np.arange(ne[0], ne[-1] + 1, 32); c0 = c0[:-1] if len(c0) > 1 and ne[-1] - c0[-1] < 16 else c0; R = []
    for x in c0:
        m = (ne >= x) & (ne < x + 32); R.append([sum(K[(ne[m] - ph) % 8] @ y[m] for K, y in ((KICK, k),)) / 8 + max(SNARE[(ne[m] - ph) % 8] @ sn[m], HALF[(ne[m] - ph) % 8] @ sn[m]) / 8 for ph in range(8)])
    R = np.array(R); S_ = R[0].copy(); back = []; COST = 9.0
    for r in R[1:]: q = int(S_.argmax()); j = np.where(S_ >= S_[q] - COST, np.arange(8), q); back.append(j); S_ = S_[j] - COST * (j != np.arange(8)) + r
    p = [int(S_.argmax())]
    for j in back[::-1]: p.append(int(j[p[-1]]))
    p = p[::-1]; out = []
    for x, v in zip(c0, p):
        if out and out[-1][2] == v: out[-1][1] = x + 32
        else: out.append([x, x + 32, v])
    out[-1][1] = ne[-1] + 1; t = np.sort(R.sum(0)); return out, float((t[-1] - t[-2]) / len(R))
out = {}
def settle(o, b):
    """the exact tempo: the one whose beats stay together longest"""
    def go(b): T, u, good, rest, p = follow(o, b, 0); return (float(np.median((u[6:] - u[:-6]) / (T[6:] - T[:-6]))) if len(T) > 8 else 0), good, rest, T, u, p
    for _ in range(3): k, good, rest, T, u, p = go(b); b = b / (1 + k * p) if abs(k * p) < .02 else b
    return (b,) + go(b)
for s in H:
    if only and s['t'] not in only: continue
    t0, t1 = s['at'] + (1 if s['at'] else 0), s['at'] + s['sec'] - .5; q = grid(t0, t1)
    if q is None: print(s['t'], 'not heard'); continue
    g, X, gap = q; O = onsets(X, gap); o = O[0] * 1.0 + O[1] * .35 + O[2] * .4 + O[3] * .8; o = np.convolve(o, [.2, .6, .2], 'same'); known = HINT[s['t']] if s['t'] in HINT else S[s['t']].get('bpm'); dur = len(o) / FS
    if known:
        while known >= 134: known /= 2
        while known < 62: known *= 2
    parts = [x for x in stretches(O, known)]; NN, TT, sure, shown = [], [], [], []; loud = 20 * np.log10(np.sqrt((X ** 2 * np.array([1, 1, 1, 2])[:, None]).sum(0)) + 1e-5); z = lambda x: x / (x.mean() + 1e-9)
    # where one tempo hands over to the next: the moment after which the new beats fit better
    fits = []
    for a, b, bpm, _ in parts: a2, b2 = max(0, a - 12), min(dur, b + 12); fits.append((a2, settle(o[int(a2 * FS):int(b2 * FS)], bpm)))
    for i in range(1, len(parts)):
        c = parts[i][0]; lo, hi = max(parts[i - 1][0] + 8, c - 10), min(parts[i][1] - 8, c + 10)
        if hi <= lo: continue
        t = np.arange(lo, hi, .5); v = []
        for a2, (b, k, good, rest, T, u, p) in fits[i - 1:i + 1]: v.append(np.interp(t, a2 + T, good / (rest + 1e-9)))
        d = v[0] - v[1]; parts[i][0] = parts[i - 1][1] = float(t[int(np.argmax(np.cumsum(d)))])
    for (a, e, _, r), (a2, (b, k, good, rest, T, u, p)) in zip(parts, fits):
        bt = lambda n: np.interp(n, np.r_[T[0] - 30, T, T[-1] + 30] / p - np.r_[u[0], u, u[-1]], np.r_[T[0] - 30, T, T[-1] + 30]) + a2; ne = np.arange(np.floor((a - a2) / p) - 3, np.ceil((e - a2) / p) + 4, .5); te = bt(ne); ok = (te > a) & (te < e - .05); ne, te = np.round(ne[ok] * 2).astype(int), te[ok]
        if len(ne) < 16: continue
        runs, edge_ = bars_of(ne, te, O)
        for first, last, ph in runs:
            m = (ne >= first) & (ne < last) & ((ne - ph) % 2 == 0); n, tb = (ne[m] - ph) // 2, te[m]
            if len(n) < 2: continue
            # count on from the part before, so that bars stay bars
            if NN: prev = NN[-1][-1] + (tb[0] - TT[-1][-1]) / p; base = n[0] % 4; n = n - n[0] + base + 4 * int(round((prev - base) / 4)); n = n + (4 if n[0] <= NN[-1][-1] + .4 * (tb[0] - TT[-1][-1]) / p else 0)
            else: n = n - n[0] + n[0] % 4
            NN.append(n); TT.append(tb)
        m = (T + a2 > a) & (T + a2 < e); sure.append((float(np.mean(good[m]) / np.mean(rest[m])) if m.any() else 1, e - a)); shown.append(f"{a:.0f}-{e:.0f}s {b:.2f} ({r:.2f}, held {sure[-1][0]:.2f}, {'/'.join(str(x[2]) for x in runs)} by {edge_:.2f})")
    if not NN: print(s['t'], 'nothing steady'); continue
    nn, tb = np.concatenate(NN).astype(int), np.concatenate(TT); n0 = int(np.ceil(nn[0] / 4) * 4); held = sum(v * w for v, w in sure) / sum(w for _, w in sure)
    # how hard each bar hits, 0 to 9, and the drops: the bass comes in hard after a thin bar or two
    bars = np.arange(n0, nn[-1] - 2, 4); at_ = np.interp(np.r_[bars, bars[-1] + 4], nn, tb); cutp = [(int(x * FS), max(int(x * FS) + 1, int(y * FS))) for x, y in zip(at_, at_[1:])]; lev = np.array([loud[x:y].mean() for x, y in cutp]); low = np.array([20 * np.log10(X[0][x:y].mean() + 1e-5) for x, y in cutp]); lo, hi = np.percentile(lev, 8), np.percentile(lev, 92); lv = np.clip((lev - lo) / max(5.0, hi - lo), 0, 1); drops = []
    for i in range(1, len(bars) - 1):
        j = low[i:i + 2].mean() - low[max(0, i - 2):i].mean() + .5 * (lev[i:i + 2].mean() - lev[max(0, i - 2):i].mean())
        if j > 7 and lv[i] > .5 and bars[i] > 4: drops.append((j, int(bars[i])))
    keep = []
    for j, x in sorted(drops, reverse=True):
        if all(abs(x - y) >= 24 for y in keep) and len(keep) < 5: keep.append(x)
    edge = set(int(x[0]) for x in NN) | set(int(x[-1]) for x in NN) if len(NN) > 1 else set()
    an = [[round(float(t0 + x) - SHIFT, 3), int(m)] for x, m in zip(tb, nn) if m % 8 == 0 or m in edge]; main = max(zip([x[1] - x[0] for x in parts], [f[1][0] for f in fits]))[1]
    out[s['t']] = dict(bpm=round(main, 2), sure=round(held, 2), a=an, f=n0, l=''.join(str(int(round(v * 9))) for v in lv), x=sorted(keep)); print(f"{s['t'][:27]:27} known {known or 0:6.1f}  held {held:4.2f}  " + ' | '.join(shown) + f"  {out[s['t']]['l'][:40]} drops {sorted(keep)}")
if not only:
    J = {k: {q: v[q] for q in ('bpm', 'a', 'f', 'l', 'x')} for k, v in out.items() if v['sure'] >= 1.3}; json.dump(J, open('public/live.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(J), 'kept of', len(out), [k for k in out if k not in J])
