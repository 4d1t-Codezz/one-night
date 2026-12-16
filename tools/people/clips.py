# CMU motion capture (free for all uses) -> our skeleton, 30 frames a second, looped. Also a few hand-made crowd moves.
import numpy as np, pathlib, sys, os
sys.path.insert(0, os.path.dirname(__file__)); from body import *
D = pathlib.Path(__file__).resolve().parents[2] / 'raw' / 'bvh'
SRC = {'Hips': 'Hips', 'Spine': 'Spine', 'Chest': 'Spine1', 'Neck': 'Neck1', 'Head': 'Head', 'LShoulder': 'LeftShoulder', 'LArm': 'LeftArm', 'LFore': 'LeftForeArm', 'LHand': 'LeftHand', 'RShoulder': 'RightShoulder', 'RArm': 'RightArm', 'RFore': 'RightForeArm', 'RHand': 'RightHand', 'LUpLeg': 'LeftUpLeg', 'LLeg': 'LeftLeg', 'LFoot': 'LeftFoot', 'LToe': 'LeftToeBase', 'RUpLeg': 'RightUpLeg', 'RLeg': 'RightLeg', 'RFoot': 'RightFoot', 'RToe': 'RightToeBase'}
def bvh(name, step=4):
    t = (D / f'{name}.bvh').read_text(); h, m = t.split('MOTION'); names, par, off, st, cur = [], [], [], [], -1
    for l in h.split('\n'):
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): names.append(w[1]); par.append(st[-1] if st else -1); cur = len(names) - 1
        elif w[0] == 'End': cur = -2
        elif w[0] == '{': st.append(cur)
        elif w[0] == '}': st.pop()
        elif w[0] == 'OFFSET' and st[-1] != -2: off.append([float(x) for x in w[1:]])
    L = m.strip().split('\n')[2:]; A = np.array([l.split() for l in [L[0]] + L[1::step]], float); n = len(names); root = A[:, :3]; e = np.radians(A[:, 3:].reshape(len(A), n, 3)); c, s = np.cos(e), np.sin(e); I = np.zeros((len(A), n, 3, 3)); Z, Y, X = [np.broadcast_to(np.eye(3), I.shape).copy() for _ in range(3)]
    Z[..., 0, 0] = Z[..., 1, 1] = c[..., 0]; Z[..., 0, 1] = -s[..., 0]; Z[..., 1, 0] = s[..., 0]; Y[..., 0, 0] = Y[..., 2, 2] = c[..., 1]; Y[..., 0, 2] = s[..., 1]; Y[..., 2, 0] = -s[..., 1]; X[..., 1, 1] = X[..., 2, 2] = c[..., 2]; X[..., 1, 2] = -s[..., 2]; X[..., 2, 1] = s[..., 2]
    R = Z @ Y @ X; G = np.zeros_like(R)
    for i in range(n): G[:, i] = R[:, i] if par[i] < 0 else G[:, par[i]] @ R[:, i]
    return {k: i for i, k in enumerate(names)}, G, root, np.array(off), par
def q_of(M):
    from scipy.spatial.transform import Rotation as Ro; return Ro.from_matrix(M.reshape(-1, 3, 3)).as_quat().reshape(*M.shape[:-2], 4)
def retarget(name, legk):
    ix, G, root, off, par = bvh(name); Gt = np.stack([G[1:, ix[SRC[b]]] @ G[0, ix[SRC[b]]].T for b in BONES], 1); L = np.zeros_like(Gt)
    for i, p in enumerate(PARENT): L[:, i] = Gt[:, i] if p < 0 else np.swapaxes(Gt[:, p], 1, 2) @ Gt[:, i]
    return Gt, L, (root[1:] - [0, 0, 0]) * 0.056444 * legk
def smooth_quat(q):
    for i in range(1, len(q)): f = (q[i] * q[i - 1]).sum(-1) < 0; q[i][f] *= -1
    return q
def yaw_fix(Gt, root, turn=True):
    """faces forward on average and removes the drift across the floor"""
    f = Gt[:, 0, :, 2].mean(0); a = -np.arctan2(f[0], f[2]); R = rot(np.array([0, 1., 0]), a); return R
def loop(L, r, lo, hi, blend=9):
    """finds the pair of frames that match best, then blends the end into the start"""
    n = len(L); q = smooth_quat(q_of(L).copy()); best = (1e9, 0, 0); v = np.gradient(q, axis=0); X = np.concatenate([q.reshape(n, -1), v.reshape(n, -1) * 4, (r[:, 1:2] - r[:, 1:2].mean()) * 6], 1)
    for a in range(blend, n - lo, 2):
        for b in range(a + lo, min(n - 1, a + hi), 2): d = np.linalg.norm(X[a] - X[b]) - (b - a) * .0008; best = min(best, (d, a, b))
    d, a, b = best; Q, Rr = q[a:b].copy(), r[a:b].copy()
    for i in range(blend):
        u = (i + 1) / (blend + 1); u = u * u * (3 - 2 * u); k = b - a - blend + i; p = q[a - blend + i]; s = np.sign((p * Q[k]).sum(-1, keepdims=True)); Q[k] = Q[k] * (1 - u) + p * s * u; Q[k] /= np.linalg.norm(Q[k], axis=-1, keepdims=True); Rr[k, 1] = Rr[k, 1] * (1 - u) + r[a - blend + i, 1] * u
        Rr[k, 0::2] += u * 0
    return Q, Rr, (round(d, 2), a, b)
CL = [('idle', '140_07', None, 60, 200), ('talk', '18_08', (1, 16), 120, 300), ('listen', '19_08', (1, 16), 100, 260), ('walk', '93_07', None, 26, 40), ('strut', '105_23', (1, 10), 28, 90), ('dance1', '111_05', None, 90, 210), ('dance2', '113_04', None, 90, 220), ('dance3', '141_12', None, 50, 130), ('dance4', '60_01', (1, 17), 90, 240), ('dance5', '143_35', None, 100, 300), ('dance6', '15_04', (95, 150), 60, 240), ('jump', '49_02', (1, 9), 14, 34), ('wave', '13_26', (1, 24), 60, 200), ('drink', '13_09', None, 100, 260), ('spin', '05_02', None, 90, 240)]
def made(fn, n=30):
    """a looping move described by where each limb points"""
    T = np.array(P0); Ls, rs = [], []
    for i in range(n):
        d, r, ex = fn(i / n * 2 * np.pi); l = to_dirs(T, d)
        for b, M in ex.items(): l[b] = l[b] @ M
        Ls.append([l[b] for b in BONES]); rs.append(r)
    return smooth_quat(q_of(np.array(Ls))), np.array(rs)
P0 = None
def bounce(t, amp=.05): # knees give on the beat
    y = -amp * (.5 + .5 * np.cos(t)); k = np.sqrt(max(0, -y)) * 1.15; d = {}
    for s, x in (('L', 1), ('R', -1)): d[s + 'UpLeg'] = (s + 'Leg', (x * .10, -1, k * 1.0)); d[s + 'Leg'] = (s + 'Foot', (x * .03, -1, -k * .9))
    return d, y
rx = lambda a: rot(np.array([1., 0, 0]), a); ry = lambda a: rot(np.array([0, 1., 0]), a); rz = lambda a: rot(np.array([0, 0, 1.]), a); flat = lambda k: {'LFoot': rx(k), 'RFoot': rx(k)}
def hype(t): d, y = bounce(t); u = .5 + .5 * np.cos(t); d.update(RArm=('RFore', (-.35, .95, .25)), RFore=('RHand', (-.10 - .1 * u, 1, .45 + .6 * u)), LArm=('LFore', (.45, -1, .15)), LFore=('LHand', (.25, -.5 + .2 * u, 1))); return d, (0, y, 0), {'Chest': rx(.10 + .10 * u), 'Head': rx(-.18 - .1 * u)}
def hands(t): d, y = bounce(2 * t, .03); s = np.sin(t) * .34; d.update(RArm=('RFore', (-.42 + s, 1, .1)), RFore=('RHand', (-.05 + s * 1.3, 1, .12)), LArm=('LFore', (.42 + s, 1, .1)), LFore=('LHand', (.05 + s * 1.3, 1, .12))); return d, (s * .12, y, 0), {'Spine': rz(-s * .25), 'Head': rx(-.2)}
def phone(t): d, y = bounce(t, .008); s = np.sin(t) * .03; d.update(RArm=('RFore', (-.28, .55 + s, 1)), RFore=('RHand', (.12 + s, 1, .35)), LArm=('LFore', (.38, -1, .1)), LFore=('LHand', (.1, -1, .5))); return d, (0, y, 0), {'Head': rx(-.22)}
def clap(t): d, y = bounce(t, .02); u = .5 + .5 * np.cos(t); g = .06 + .30 * (1 - u); d.update(RArm=('RFore', (-.5, .35, .9)), RFore=('RHand', (.75 - g * 1.6, .8, .5)), LArm=('LFore', (.5, .35, .9)), LFore=('LHand', (-.75 + g * 1.6, .8, .5))); return d, (0, y, 0), {'Head': rx(-.15)}
def nod(t): d, y = bounce(t, .018); u = .5 + .5 * np.cos(t); d.update(RArm=('RFore', (-.30, -1, .05)), RFore=('RHand', (-.05, -1, .45)), LArm=('LFore', (.30, -1, .05)), LFore=('LHand', (.05, -1, .45))); return d, (0, y, 0), {'Chest': rx(.04 * u), 'Head': rx(-.02 + .22 * u)}
def drive(t): d = {}; s = np.sin(t) * .01; [d.update({a + 'UpLeg': (a + 'Leg', (x * .22, .12, 1)), a + 'Leg': (a + 'Foot', (x * .02, -.75, .7)), a + 'Arm': (a + 'Fore', (x * .28, -.75, .75)), a + 'Fore': (a + 'Hand', (-x * .12, .32, 1))}) for a, x in (('L', 1), ('R', -1))]; return d, (0, s * 0 - .42, 0), {'Spine': rx(-.22), 'Head': rx(.14)}
def build(PT, legk=1.0):
    global P0; P0 = PT; out = {}; hy = PT[0][1]
    for name, f, win, lo, hi in CL:
        Gt, L, r = retarget(f, legk); w = slice(int(win[0] * 30), int(win[1] * 30)) if win else slice(1, None); Gt, L, r = Gt[w], L[w].copy(), r[w].copy(); R = yaw_fix(Gt, r); L[:, 0] = R @ L[:, 0]; r = r @ R.T; r0 = r[:, [0, 2]].mean(0); gy = np.percentile(r[:, 1], 60); Q, rr, info = loop(L, r, lo, hi); n = len(Q)
        sp = (rr[-1] - rr[0]) / n * 30; lin = np.linspace(0, 1, n)[:, None] * (rr[-1] - rr[0])[None]; rr[:, 0] -= lin[:, 0] + rr[0, 0]; rr[:, 2] -= lin[:, 2] + rr[0, 2]; rr[:, [0, 2]] -= rr[:, [0, 2]].mean(0)
        rr[:, 1] = rr[:, 1] - gy; out[name] = dict(q=Q, r=rr, speed=float(np.hypot(sp[0], sp[2]))); print(name, f, 'frames', n, 'match', info, 'speed', round(out[name]['speed'], 2))
    for fn, n in ((hype, 18), (hands, 48), (phone, 60), (clap, 16), (nod, 20), (drive, 60)): Q, r = made(fn, n); out[fn.__name__] = dict(q=Q, r=r, speed=0.)
    return out
if __name__ == '__main__':
    d = np.load(D.parent / 'parts' / 'ye.npz'); build(d['P'])
