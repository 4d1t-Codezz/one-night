# Detailed hands for the performer: the public-domain MakeHuman hand, smoothed, in six poses that the game blends between. Writes public/hands.bin + hands.json
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from garments import *; import json
import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000); k.SetProcessAffinityMask(ctypes.c_void_p(k.GetCurrentProcess()), ctypes.c_size_t(0xFFF0000))
from mathutils.bvhtree import BVHTree; from mathutils import Vector
R0 = pathlib.Path(__file__).resolve().parents[2]
def raw(): # the body before any curling
    V, F, g = [], [], ''
    for l in open(R / 'base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g = l.split()[1]
        elif l.startswith('f ') and g == 'body': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
    V = np.array(V)
    for n, w in [('african-male-young', 1), ('universal-male-young-averagemuscle-averageweight', .65), ('universal-male-young-maxmuscle-averageweight', .35)]:
        for l in open(R / f'{n}.target'):
            if l[0] not in '#\n': p = l.split(); V[int(p[0])] += w * np.array([float(x) for x in p[1:4]])
    return V, F
V, F = raw(); sk = json.load(open(R / 'default.mhskel')); W = json.load(open(R / 'default_weights.mhw'))['weights']; Jn = {a: V[v].mean(0) for a, v in sk['joints'].items()}; head = {b: Jn[v['head']] for b, v in sk['bones'].items()}; tail = {b: Jn[v['tail']] for b, v in sk['bones'].items()}; names = list(sk['bones']); par = {b: sk['bones'][b]['parent'] for b in names}
S = 'R'; wr = f'wrist.{S}'; across = head['finger2-1.R'] - head['finger5-1.R']; fwd = head['finger3-1.R'] - head[wr]; palm = np.cross(across, fwd); palm /= np.linalg.norm(palm)
Z = fwd / np.linalg.norm(fwd); Y = -palm - Z * (-palm @ Z); Y /= np.linalg.norm(Y); X = np.cross(Y, Z); side = np.sign(X @ across) # Z along the fingers, Y out of the back of the hand; side says where the thumb is
print('thumb side', side); A = np.array([X, Y, Z])
#            index..little [knuckle, middle, tip]      thumb [base, middle, tip]  spread  thumb swing (towards the palm, across it)
POSE = {'relax': ([[.22, .38, .22], [.30, .46, .26], [.38, .52, .30], [.46, .56, .30]], [.05, .20, .20], .03, (.10, .0)),
 'grip': ([[1.02, 1.32, .80], [1.08, 1.36, .82], [1.14, 1.38, .84], [1.20, 1.36, .84]], [.15, .55, .50], -.02, (.62, .30)),
 'open': ([[-.06, .06, .04], [-.02, .06, .04], [-.02, .07, .05], [-.04, .10, .06]], [-.10, -.02, -.10], .13, (-.10, -.16)),
 'point': ([[.02, .10, .06], [1.28, 1.55, .85], [1.34, 1.58, .85], [1.38, 1.55, .85]], [.20, .62, .55], .0, (.62, .42)),
 'fist': ([[1.36, 1.62, .88], [1.40, 1.64, .88], [1.44, 1.64, .88], [1.48, 1.58, .88]], [.25, .70, .62], -.02, (.68, .48)),
 'cup': ([[.48, .52, .30], [.50, .55, .32], [.52, .58, .34], [.54, .60, .34]], [.0, .15, .15], .05, (.15, .0))}
order = sorted([b for b in names if b.endswith('.R') and (b.startswith(('metacarpal', 'finger')) or b == wr)], key=lambda b: (b != wr, not b.startswith('metacarpal'), b))
def posed(fing, thumb, spread, swing):
    Rg, Hg, D = {}, {}, np.zeros_like(V); up = -palm
    for b in order:
        p = par[b]; P, hp, Hp = Rg.get(p, np.eye(3)), head.get(p, np.zeros(3)), Hg.get(p, head.get(p, np.zeros(3))); Q = np.eye(3)
        if b.startswith('finger'):
            f, s = int(b[6]), int(b[8]); d = tail[b] - head[b]; ax = np.cross(d, palm); ax /= np.linalg.norm(ax)
            if f == 1:
                if s == 1: Q = rot(Z, side * swing[0] * -1) @ rot(palm, side * swing[1]) # swing the thumb in front of the palm, then across
                tx = np.cross(d, palm * .55 - across / np.linalg.norm(across) * .85); tx /= np.linalg.norm(tx); Q = Q @ rot(tx, thumb[s - 1])
            else: Q = rot(ax, fing[f - 2][s - 1]); Q = (rot(palm, (f - 3.4) * spread * -side * -1) @ Q) if s == 1 else Q
        Rg[b] = P @ Q; Hg[b] = P @ (head[b] - hp) + Hp if p in Rg else head[b]
    for b in order:
        if W.get(b): w = np.array(W[b]); i = w[:, 0].astype(int); D[i] += w[:, 1:2] * ((V[i] - head[b]) @ Rg[b].T + Hg[b] - V[i])
    return V + D, Rg, Hg
w = np.zeros(len(V))
for b in order:
    if W.get(b): q = np.array(W[b]); w[q[:, 0].astype(int)] += q[:, 1]
near = np.zeros(len(V), bool); e = head['lowerarm01.R']; t = ((V - e) @ (head[wr] - e)) / ((head[wr] - e) @ (head[wr] - e)); d = np.linalg.norm(V - head[wr], axis=1); near = (t > .875) & (d < 3.2); faces = [f for f in F if all(near[i] for i in f)]; used = sorted({i for f in faces for i in f}); m = {a: i for i, a in enumerate(used)}; faces = [[m[i] for i in f] for f in faces]; print('base points', len(used), 'faces', len(faces))
me0 = None; out = {}; info = {}
for n, p in POSE.items():
    Vp, Rg, Hg = posed(*p); L = (Vp[used] - head[wr]) @ A.T / 10; me = bpy.data.meshes.new(n); me.from_pydata(L.tolist(), [], faces); ob = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(ob); mod = ob.modifiers.new('s', 'SUBSURF'); mod.levels = 1; mod.render_levels = 1; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    ev.calc_loop_triangles(); v = np.array([x.co[:] for x in ev.vertices]); nn = np.array([x.normal[:] for x in ev.vertices]); tr = np.array([x.vertices[:] for x in ev.loop_triangles]); tree = BVHTree.FromPolygons(v.tolist(), tr.tolist()); rng = np.random.default_rng(3); dirs = rng.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; ao = np.zeros(len(v))
    for i in range(len(v)):
        o = Vector(v[i] + nn[i] * .0008); h = 0; c = 0
        for r in dirs: x = r @ nn[i]; r = r if x > 0 else -r; x = abs(x); c += x; h += x if tree.ray_cast(o, Vector(r), .05)[0] is None else 0
        ao[i] = h / c
    out[n] = (v, nn, ao); info[n] = {b[6:9]: ((Hg[b] - head[wr]) @ A.T / 10).round(4).tolist() for b in order if b.startswith('finger')}
    if me0 is None: me0 = tr; rest = v
    print(n, len(v), len(tr), 'ao', ao.min().round(2), ao.mean().round(2))
# palm side is paler: from the open hand, where each point faces
on = out['open'][1]; tone = np.clip((-on[:, 1] + .12) * 1.5, 0, 1) * np.clip((out['open'][0][:, 2] + .015) / .03, 0, 1)
g = info['grip']; c = np.array([(np.array(g[f'{f}-1']) + np.array(g[f'{f}-2']) + np.array(g[f'{f}-3'])) / 3 for f in (2, 3, 4, 5)]); axis = c[0] - c[3]; axis /= np.linalg.norm(axis)
# the same turn the body uses to bring its arm into a T, so the game knows how the hand sits on its bone at rest
B_ = load('male', .35, {'african': 1}); Rl = to_dirs(B_['P'], TPOSE); G = np.eye(3); ch = []; i = BONES.index('RHand')
while i >= 0: ch.append(i); i = PARENT[i]
for i in reversed(ch): G = G @ Rl.get(BONES[i], np.eye(3))
buf = bytearray()
def put(a, ty):
    a = np.ascontiguousarray(a, ty)
    while len(buf) % 4: buf.append(0)
    o = len(buf); buf.extend(a.tobytes()); return [o, int(a.size), ty]
J = dict(n=len(rest), i=put(me0, 'u2'), tone=put(np.round(tone * 255), 'u1'), rest=(G @ A.T).round(6).tolist(), side=float(side), mic=dict(p=c.mean(0).round(5).tolist(), d=axis.round(5).tolist()), joints=info, poses={n: dict(p=put(np.round(v / .25 * 32767), 'i2'), n=put(np.round(x * 127), 'i1'), a=put(np.round(a * 255), 'u1')) for n, (v, x, a) in out.items()})
(R0 / 'public/hands.bin').write_bytes(buf); (R0 / 'public/hands.json').write_text(json.dumps(J, separators=(',', ':'))); print(len(buf) // 1024, 'KB', J['mic'], J['rest'])
