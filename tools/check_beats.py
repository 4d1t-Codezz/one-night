# How well public/live.json sits on the recording: where inside the beat the bass and treble jump, for each song. usage: check_beats.py readings…
import json, re, sys, numpy as np
def rd(f):
    s = re.search(r'([0-9a-z]{2000,})', open(f, encoding='utf8').read()).group(1); i = c = 0; r = []
    while i + 5 <= len(s):
        if s[i] == 'z': c = int(s[i + 1:i + 5], 36); i += 5
        else: c += int(s[i], 36); i += 1
        if i + 4 > len(s): break
        r.append((c / 100, int(s[i:i + 2], 36), int(s[i + 2:i + 4], 36))); i += 4
    return r
A = np.array(sorted(set(sum((rd(f) for f in sys.argv[1:]), [])))); J = json.load(open('public/live.json', encoding='utf8')); H = json.load(open('data/houston.json', encoding='utf8'))['songs']; LAT = json.load(open('raw/live/latency.json'))['sec']
for s in H:
    j = J.get(s['t'])
    if not j: continue
    q = A[(A[:, 0] > s['at']) & (A[:, 0] < s['at'] + s['sec'])]; a = np.array(j['a']); t = q[1:, 0] - LAT; k = j['bpm'] / 60
    b = np.where(t < a[0, 0], a[0, 1] + (t - a[0, 0]) * k, np.where(t > a[-1, 0], a[-1, 1] + (t - a[-1, 0]) * k, np.interp(t, a[:, 0], a[:, 1]))); d = np.maximum(0, np.diff(q[:, 1])) + np.maximum(0, np.diff(q[:, 2])); d[np.diff(q[:, 0]) > .3] = 0
    h = np.array([d[((b % 1) * 8).round() % 8 == i].mean() for i in range(8)]); h /= h.mean(); print(f"{s['t']:30} {j['bpm']:6.2f}  " + ' '.join(f'{v:4.2f}' for v in h), '  hit on the beat' if h.argmax() in (0, 1, 7) else '  OFF: strongest at %d/8' % h.argmax())
