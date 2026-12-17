# Packs the noted sound strengths into raw/live/four.npy. usage: load_four.py file… ; readings made at normal speed go to four_x1.npy
import re, sys, numpy as np
A = {c: i for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')}; TOP = [-8, -5, -4, -12]
def rd(f):
    s = max(re.findall(r'[A-Za-z]{1000,}', open(f, encoding='utf8').read()), key=len)[2:-2]; r = []; i = c = 0
    while i + 5 <= len(s):
        if s[i] == 'z': c = A[s[i + 1]] * 140608 + A[s[i + 2]] * 2704 + A[s[i + 3]] * 52 + A[s[i + 4]]; i += 5
        else: c += A[s[i]] + 1; i += 1
        r.append([c / 200] + [10 ** (((A[x] - 51) * .9 + t) / 20) for x, t in zip(s[i:i + 4], TOP)]); i += 4
    return np.array([x for x in r if len(x) == 5])
if __name__ == '__main__':
    R = np.vstack([rd(f) for f in sys.argv[1:]]); R = R[np.argsort(R[:, 0])]; t = R[:, 0]; print(len(R), 'readings', t[0], 'to', t[-1], 'holes over a quarter second:', [(round(a), round(b)) for a, b in zip(t[:-1], t[1:]) if b - a > .25][:30]); np.save('raw/live/four.npy', R)
