# Public-domain MakeHuman body -> simple 23-bone body in metres, facing +Z, with fingers curled round a microphone.
import json, numpy as np, pathlib
R = pathlib.Path(__file__).resolve().parents[2] / 'raw' / 'mh'
BONES = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'LShoulder', 'LArm', 'LFore', 'LHand', 'RShoulder', 'RArm', 'RFore', 'RHand', 'LUpLeg', 'LLeg', 'LFoot', 'LToe', 'RUpLeg', 'RLeg', 'RFoot', 'RToe']
PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19]
def simple(b):
    s = {'L': 'L', 'R': 'R'}.get(b[-1], '') if b[-2] == '.' else ''; n = b[:-2] if s else b
    if n in ('root', 'pelvis', 'spine05'): return 'Hips'
    if n in ('spine04', 'spine03'): return 'Spine'
    if n in ('spine02', 'spine01', 'breast'): return 'Chest'
    if n.startswith('neck'): return 'Neck'
    if n in ('clavicle', 'shoulder01'): return s + 'Shoulder'
    if n.startswith('upperarm'): return s + 'Arm'
    if n.startswith('lowerarm'): return s + 'Fore'
    if n == 'wrist' or n.startswith(('metacarpal', 'finger')): return s + 'Hand'
    if n.startswith('upperleg'): return s + 'UpLeg'
    if n.startswith('lowerleg'): return s + 'Leg'
    if n == 'foot': return s + 'Foot'
    if n.startswith('toe'): return s + 'Toe'
    return 'Head'
def rot(axis, a):
    x, y, z = axis / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])
def align(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v)
    return np.eye(3) if s < 1e-7 else rot(v, np.arctan2(s, a @ b))
def load(sex='male', muscle=0.25, mix=None):
    V, F, g, G = [], [], '', {}
    for l in open(R / 'base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g = l.split()[1]
        elif l.startswith('f '):
            f = [int(x.split('/')[0]) - 1 for x in l.split()[1:]]
            if g == 'body': F.append(f)
            G.setdefault(g, set()).update(f)
    V = np.array(V); T = [(f'{k}-{sex}-young', w) for k, w in (mix or {'african': 1}).items()] + [(f'universal-{sex}-young-averagemuscle-averageweight', 1 - muscle), (f'universal-{sex}-young-maxmuscle-averageweight', muscle)]
    for n, w in T:
        for l in open(R / f'{n}.target'):
            if l[0] in '#\n': continue
            p = l.split(); V[int(p[0])] += w * np.array([float(x) for x in p[1:4]])
    sk = json.load(open(R / 'default.mhskel')); W = json.load(open(R / 'default_weights.mhw'))['weights']; J = {k: V[v].mean(0) for k, v in sk['joints'].items()}
    head = {b: J[v['head']] for b, v in sk['bones'].items()}; tail = {b: J[v['tail']] for b, v in sk['bones'].items()}
    n = len(V); used = np.zeros(n, bool); used[[i for f in F for i in f]] = True
    # curl the fingers: right hand closes on the microphone, left hand is relaxed
    names = list(sk['bones']); par = {b: sk['bones'][b]['parent'] for b in names}
    def curl(side, amt, thumb):
        nonlocal V
        Rg, tg = {}, {}
        wr = f'wrist.{side}'; across = head[f'finger2-1.{side}'] - head[f'finger5-1.{side}']; fwd = head[f'finger3-1.{side}'] - head[wr]; palm = np.cross(across, fwd) * (1 if side == 'L' else -1); palm /= np.linalg.norm(palm)
        order = sorted([b for b in names if b.endswith('.' + side) and (b.startswith(('metacarpal', 'finger')) or b == wr)], key=lambda b: (b != wr, not b.startswith('metacarpal'), b))
        for b in order:
            p = par[b]; P = Rg.get(p, np.eye(3)); o = tg.get(p, lambda x: x); a = 0; ax = across
            if b.startswith('finger'):
                f, s = int(b[6]), int(b[8]); d = tail[b] - head[b]; ax = np.cross(d, -palm); ax /= np.linalg.norm(ax) + 1e-9; a = (thumb if f == 1 else amt)[s - 1] * (1 + (f - 3) * 0.06 if f > 1 else 1)
            Q = P @ rot(ax, a) if a else P; h = head[b]; H = o(h); Rg[b] = Q; tg[b] = (lambda Q, h, H: lambda x: (x - h) @ Q.T + H)(Q, h, H)
        D = np.zeros((n, 3))
        for b in order:
            if b in W and W[b]:
                w = np.array(W[b]); i = w[:, 0].astype(int); D[i] += w[:, 1:2] * (tg[b](V[i]) - V[i])
        V = V + D
    curl('R', [1.15, 1.45, 0.9], [0.35, 0.5, 0.6]); curl('L', [0.35, 0.5, 0.3], [0.1, 0.2, 0.2])
    Wm = np.zeros((n, len(BONES)))
    for b, l in W.items():
        j = BONES.index(simple(b))
        for i, w in l: Wm[int(i), j] += w
    s = Wm.sum(1, keepdims=True); Wm = np.where(s > 0, Wm / np.maximum(s, 1e-9), 0)
    pos = {'Hips': (head['upperleg01.L'] + head['upperleg01.R']) / 2, 'Spine': head['spine04'], 'Chest': head['spine02'], 'Neck': head['neck01'], 'Head': head['head']}
    for s in 'LR': pos.update({s + 'Shoulder': head[f'clavicle.{s}'], s + 'Arm': head[f'upperarm01.{s}'], s + 'Fore': head[f'lowerarm01.{s}'], s + 'Hand': head[f'wrist.{s}'], s + 'UpLeg': head[f'upperleg01.{s}'], s + 'Leg': head[f'lowerleg01.{s}'], s + 'Foot': head[f'foot.{s}'], s + 'Toe': head[f'toe1-1.{s}'] * 0.5 + head[f'toe5-1.{s}'] * 0.5})
    P = np.array([pos[b] for b in BONES]); y0 = V[used][:, 1].min(); V = (V - [0, y0, 0]) / 10; P = (P - [0, y0, 0]) / 10
    return dict(V=V, F=F, W=Wm, P=P, used=used)
def pose(V, W, P, Rl):
    """Rl: local rotation per bone (dict). Returns posed points, joints, and a function that undoes the pose."""
    n = len(BONES); Rg = [None] * n; Pg = [None] * n
    for i in range(n):
        p = PARENT[i]; L = Rl.get(BONES[i], np.eye(3)); Rg[i] = L if p < 0 else Rg[p] @ L; Pg[i] = P[i] if p < 0 else Pg[p] + Rg[p] @ (P[i] - P[p])
    Rg, Pg = np.array(Rg), np.array(Pg); T = Pg - np.einsum('nij,nj->ni', Rg, P)
    def fwd(v, w): return np.einsum('vb,bij,vj->vi', w, Rg, v) + w @ T
    def inv(v, w): M = np.einsum('vb,bij->vij', w, Rg); return np.linalg.solve(M, (v - w @ T)[..., None])[..., 0]
    return fwd(V, W), Pg, fwd, inv
def to_dirs(P, dirs):
    """Local rotations that point each named bone along a wanted direction. dirs: {bone: (child, direction)}"""
    n = len(BONES); Rg = [np.eye(3)] * n; out = {}
    for i in range(n):
        p = PARENT[i]; Pa = np.eye(3) if p < 0 else Rg[p]; L = np.eye(3); b = BONES[i]
        if b in dirs: c, d = dirs[b]; cur = Pa @ (P[BONES.index(c)] - P[i]); G = align(cur, np.array(d, float)) @ Pa; L = Pa.T @ G
        Rg[i] = Pa @ L; out[b] = L
    return out
TPOSE = {}
for s, x in (('L', 1), ('R', -1)): TPOSE.update({s + 'Arm': (s + 'Fore', (x, 0, 0)), s + 'Fore': (s + 'Hand', (x, 0, 0)), s + 'UpLeg': (s + 'Leg', (x * 0.06, -1, 0)), s + 'Leg': (s + 'Foot', (x * 0.02, -1, 0))})
if __name__ == '__main__':
    b = load(); print('height', b['V'][b['used']][:, 1].max(), 'verts', b['used'].sum(), 'faces', len(b['F'])); print({n: p.round(3).tolist() for n, p in zip(BONES, b['P'])}); print('weightless', (b['W'][b['used']].sum(1) < .5).sum())
