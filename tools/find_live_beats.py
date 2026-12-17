# Beat times of the Houston recording. Input: how strong the bass and treble were, about 23 times a second, noted while the recording played in YouTube's player (no sound is kept). Output: public/live.json. usage: find_live_beats.py readings…
import json, sys, glob, re, numpy as np
rows = []
for f in sys.argv[1:]:
    s = open(f, encoding='utf8').read(); m = re.search(r'"?\s*([0-9a-z]{2000,})', s); s = m.group(1); i = 0; c = 0
    while i + 5 <= len(s):
        if s[i] == 'z': c = int(s[i + 1:i + 5], 36); i += 5
        else: c += int(s[i], 36); i += 1
        if i + 4 > len(s): break
        rows.append((c / 100, (int(s[i:i + 2], 36) / 8) ** 2, (int(s[i + 2:i + 4], 36) / 8) ** 2)); i += 4
A = np.array(sorted(set(rows))); H = json.load(open('data/houston.json', encoding='utf8'))['songs']; S = {s['t']: s for s in json.load(open('public/songs.json', encoding='utf8'))['songs']}; LAT = float(json.load(open('raw/live/latency.json'))['sec']) if glob.glob('raw/live/latency.json') else 0.0
# rough tempos, only used as a starting point; the recording decides
HINT = {'Niggas in Paris': 70, 'Mercy': 70, 'Black Skinhead': 130, 'Power': 77, 'Bound 2': 75, 'Fade': 115, 'Carnival': 74, 'Father': 75, 'King': 72}
FS = 50; out = {}
def env(t0, t1):
    q = A[(A[:, 0] >= t0 - .2) & (A[:, 0] <= t1 + .2)]
    if len(q) < (t1 - t0) * 12: return None
    g = np.arange(t0, t1, 1 / FS); e = 0
    for k, w in ((1, 1.0), (2, .6)):
        x = np.log1p(np.interp(g, q[:, 0], q[:, k])); d = np.maximum(0, np.gradient(x)); d = d / (np.convolve(d, np.ones(FS * 4) / (FS * 4), 'same') + 1e-6); e = e + w * np.minimum(d, 6)
    return np.convolve(e, [.25, .5, .25], 'same')
def comb(e, per, ph):
    i = np.arange(ph, len(e) / FS - .05, per) * FS; return np.interp(i, np.arange(len(e)), e)
def score(e, per, n=24):
    best = (-9, 0); m = e.mean()
    for p in np.arange(n) / n * per: v = comb(e, per, p); o = comb(e, per, p + per / 2 if p + per / 2 < per else p - per / 2); s = v.mean() / m + .25 * (v.mean() - o.mean()) / m; best = max(best, (s, p))
    return best
for s in H:
    t0, t1 = s['at'] + (2 if s['at'] else 0), s['at'] + s['sec'] - 1; have = A[(A[:, 0] >= t0) & (A[:, 0] <= t1)]
    if len(have) < 400: continue
    # the longest stretch listened to without a gap
    g = np.split(have[:, 0], np.nonzero(np.diff(have[:, 0]) > 1.5)[0] + 1); g = max(g, key=len); t0, t1 = g[0], g[-1]; e = env(t0, t1)
    if e is None or t1 - t0 < 16: continue
    base = S[s['t']].get('bpm') or HINT.get(s['t']); cand = np.arange(62, 150, .25) if not base else np.arange(base * .965, base * 1.035, .05)
    r = sorted(((score(e, 60 / b)[0] * (np.exp(-.5 * (np.log2(b / 92) / .55) ** 2) if not base else 1), b) for b in cand), reverse=True); bpm = r[0][1]
    if base and r[0][0] / max(score(e, 60 / b)[0] for b in (bpm * 1.07, bpm * .93)) < 1.12: r = sorted(((score(e, 60 / b)[0], b) for b in np.arange(62, 150, .25)), reverse=True); bpm = r[0][1]
    fine = max((score(e, 60 / b, 40) + (b,) for b in np.arange(bpm - .3, bpm + .3, .01))); sc, ph, bpm = fine; per = 60 / bpm
    # follow the beat through the song: where it sits in each 12 s stretch, allowing small moves only
    anchors = []; W = 12; prev = ph; k = 0
    for a in np.arange(0, t1 - t0 - W, 4):
        w = e[int(a * FS):int((a + W) * FS)]; loc = (prev - a) % per; best = max((comb(w, per, (loc + d) % per).mean() / (w.mean() + 1e-9) - abs(d) / per * .9, d) for d in np.arange(-.12, .121, .01)); prev = prev + best[1] * .5; n = round((a + W / 2 - prev) / per); anchors.append((round(t0 + prev + n * per, 3), n))
    # second best tempo family, as a check on how sure this is
    rival = max(score(e, 60 / b)[0] for b in (bpm * 1.07, bpm * .93, bpm * 1.13, bpm * .88)); sure = round(float(sc / rival), 2); out[s['t']] = dict(bpm=round(float(bpm), 2), sure=sure, a=anchors, odd=bool(base and abs(bpm / base - 1) > .05)); print(f"{s['t']:28} known {base or '-':>6}  found {bpm:6.2f}  strength {sc:4.2f}  sure {sure:4.2f}  heard {t0 - s['at']:.0f} to {t1 - s['at']:.0f}")
# one clock for each song: [time, beat] pairs; times are seconds into the recording
J = {k: dict(bpm=v['bpm'], a=[[round(t - LAT, 2), n] for t, n in v['a'][::2]]) for k, v in out.items() if v['sure'] >= 1.12 and not v['odd']}  # a tempo far from the known one is more likely a miscount than a new arrangement
json.dump(J, open('public/live.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(J), 'kept of', len(out))
