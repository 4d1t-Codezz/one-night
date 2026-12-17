# How well public/live.json sits on the recording, song by song: how much harder the kick and the snare hit on the beat than between beats, and where the hardest hit falls. usage: check_beats.py
import json, sys, numpy as np
sys.argv = ['x', '-']; src = open('tools/find_live_beats.py', encoding='utf8').read(); exec(src[:src.index('out = {}')])
J = json.load(open('public/live.json', encoding='utf8')); bad = []
for s in H:
    j = J.get(s['t']); q = grid(s['at'] + .5, s['at'] + s['sec'] - .5)
    if not j or q is None: print(f"{s['t']:30} no beat"); continue
    g, X, gap = q; O = onsets(X, gap); o = O[0] + .35 * O[1] + .4 * O[2] + .8 * O[3]; a = np.array(j['a'], float); k = j['bpm'] / 60; g = g - SHIFT; b = np.where(g < a[0, 0], a[0, 1] + (g - a[0, 0]) * k, np.where(g > a[-1, 0], a[-1, 1] + (g - a[-1, 0]) * k, np.interp(g, a[:, 0], a[:, 1])))
    h = np.array([o[((b % 1) * 32).astype(int) % 32 == i].mean() for i in range(32)]); h = np.convolve(np.r_[h[-1], h, h[0]], [.25, .5, .25], 'valid'); e = (int(h.argmax()) + .5) / 32; e = e - 1 if e > .5 else e; ms = e * 60 / j['bpm'] * 1000; on = h[[31, 0]].mean() / h.mean(); good = abs(ms) < 60 and on > 1.25; bad += [] if good else [s['t']]
    print(f"{s['t']:30} {j['bpm']:6.2f}  on the beat {on:4.2f}x  hardest hit {ms:+5.0f} ms  {'ok' if good else 'LOOK'}")
print(len(bad), 'to look at:', bad)
