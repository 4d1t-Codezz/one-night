import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from garments import *
import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000); k.SetProcessAffinityMask(ctypes.c_void_p(k.GetCurrentProcess()), ctypes.c_size_t(0xFFF0000))
which = sys.argv[1]; sex, mix, mus = {'ye': ('male', {'african': 1}, .35), 'm': ('male', {'african': .4, 'caucasian': .35, 'asian': .25}, .15), 'f': ('female', {'african': .4, 'caucasian': .35, 'asian': .25}, .05)}[which]
bpy.ops.wm.read_factory_settings(use_empty=True); b = load(sex, mus, mix); V, P = b['V'], b['P']; S, SW = samples(b); J = lambda n: P[B[n]]; W = lambda *n: SW[:, [B[x] for x in n]].sum(1); H = V[b['used']][:, 1].max(); k = H / 1.815
col = (V[b['used']], None); remap = -np.ones(len(V), int); remap[b['used']] = np.arange(b['used'].sum()); tris = np.array([x for f in b['F'] for x in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])]); body = (V[b['used']], remap[tris]); parts = {}
arm = {s: (J(s + 'Arm'), J(s + 'Fore'), J(s + 'Hand')) for s in 'LR'}
def along(p, a, c): d = c - a; return (p - a) @ d / (d @ d)
lo = lambda *a: np.minimum.reduce(a)
def up_to_wrist(q, u): # positive where the sleeve stays
    ok = np.ones(len(q))
    for s, x in (('L', 1), ('R', -1)): a = arm[s]; side = q[:, 0] * x > a[1][0] * x * .93; ok = np.where(side, np.minimum(ok, (u - along(q, a[1], a[2])) * .25), ok)
    return ok
def cuff(q, u, w=.1):
    r = np.zeros(len(q))
    for s, x in (('L', 1), ('R', -1)): a = arm[s]; side = q[:, 0] * x > a[1][0] * x * .93; r = np.maximum(r, np.where(side, np.clip((along(q, a[1], a[2]) - u + w) / w, 0, 1), 0))
    return r
ny = J('Neck')[1]; hip = J('Hips')[1]; knee = J('LLeg')[1]; ank = J('LFoot')[1]; big = 1 if which == 'ye' else .8
def neckcut(q, r=.078, up=0): # a round collar that tilts forward
    c = J('Neck') + np.array([0, -.03, -.012]) * k; d = np.hypot(q[:, 0] * .92, (q[:, 2] - c[2]) * 1.0) - r * k; h = (c[1] + up - .05) - q[:, 1] - (q[:, 2] - c[2]) * .5; return np.maximum(d, h)
top = W('Spine', 'Chest', 'Hips', 'LShoulder', 'RShoulder', 'LArm', 'RArm', 'LFore', 'RFore') > .5
# loose trousers that stack over the boots
sel = (W('Hips', 'LUpLeg', 'RUpLeg', 'LLeg', 'RLeg', 'LFoot', 'RFoot') > .5) & (S[:, 1] < hip + .10) & (S[:, 1] > .05); h = np.clip((S[:, 1] - knee) / (hip - knee), 0, 1); r = (.044 - .026 * h) * big
v, t = shell(S[sel], r[sel], vox=.011, smooth=1.2, keep=lambda q: lo(hip + .085 - q[:, 1], q[:, 1] - .075)); v, t = remesh(v, t, .0145)
v, t = drape('pants', v, t, body, lambda q: np.maximum(np.clip((q[:, 1] - hip - .05) / .02, 0, 1), np.clip((.095 - q[:, 1]) / .012, 0, 1)), grow=.14, bend=3, stiff=12, mass=.4); parts['pants'] = rim(v, t)
over = lambda y0, r: (parts['pants'][0][::2][parts['pants'][0][::2][:, 1] > y0], r) # tops are cut big enough to start outside the trousers
def add(pts, rad, y0, r): q, e = over(y0, r); return np.vstack([pts, q]), np.append(rad, np.full(len(q), e))
# heavy jacket or hoodie: boxy body, long full sleeves bunched at the wrist, short at the hip
sel = top & (S[:, 1] > hip - .02); r = np.where(W('LFore', 'RFore') > .5, .040, np.where(W('LArm', 'RArm') > .5, .052, .060)) * big
q_, r_ = add(S[sel], r[sel], hip - .03, .022); v, t = shell(q_, r_, vox=.012, smooth=1.6, close=3, keep=lambda q: lo(q[:, 1] - hip - .015, up_to_wrist(q, .99), neckcut(q, .08, .02))); v, t = remesh(v, t, .0155)
v, t = drape('jacket', v, t, body, others=[parts['pants'][:2]], pin=lambda q: np.maximum.reduce([np.clip((q[:, 1] - ny + .07) / .04, 0, 1) * (np.abs(q[:, 0]) < .15), cuff(q, .97, .03), np.clip((hip + .035 - q[:, 1]) / .02, 0, 1)]), grow=.16, bend=6, stiff=14, mass=.5); parts['jacket'] = rim(v, t)
# long loose tee, down to the top of the thigh
legs = W('LUpLeg', 'RUpLeg') > .5; hem = hip - (.20 if which == 'ye' else .06) * k; sel = (top | (legs & (S[:, 1] > hem - .05))) & ((W('LArm', 'RArm', 'LFore', 'RFore') < .5) | (np.abs(S[:, 0]) < arm['L'][1][0] + .03)); r = np.where(W('LArm', 'RArm') > .5, .032, .036) * big; half = arm['L'][0] * .25 + arm['L'][1] * .75
def slv(q):
    ok = np.ones(len(q))
    for s, x in (('L', 1), ('R', -1)): a = arm[s]; ok = np.where(q[:, 0] * x > a[0][0] * x, np.minimum(ok, (.86 - along(q, a[0], a[1])) * .26), ok)
    return ok
q_, r_ = add(S[sel], r[sel], hem - .05, .024); c_ = np.random.default_rng(0); q_ = np.vstack([q_, np.stack([c_.uniform(-.03, .03, 500), c_.uniform(hem - .05, hip, 500), c_.uniform(-.07, .09, 500)], 1)]); r_ = np.append(r_, np.full(500, .05))
v, t = shell(q_, r_, vox=.011, smooth=1.7, close=5, keep=lambda q: lo(q[:, 1] - hem, slv(q), neckcut(q, .072)))
v, t = remesh(v, t, .0145); nn = normals(v, t); an = np.arctan2(v[:, 0], v[:, 2] + .01); lw = np.clip((ny - .12 - v[:, 1]) / (ny - .12 - hem), 0, 1); trunk = np.clip((arm['L'][0][0] * 1.05 - np.abs(v[:, 0])) / .05, 0, 1) # cut straight, with soft folds that deepen toward the hem
fold = np.sin(an * 7 + 2.1 * np.sin(v[:, 1] * 5)) * .5 + np.sin(an * 12.3 + 1.3 + v[:, 1] * 4) * .35 + np.sin(an * 4.1 - v[:, 1] * 9) * .35; slack = np.sin(v[:, 1] * 38 + np.sin(an * 3) * 2.5) * (1 - np.abs(lw - .75) * 2).clip(0, 1)
v = v + nn * ((fold * (.004 + .011 * lw) + slack * .004 + .012 * lw) * trunk * np.clip(lw * 4, 0, 1))[:, None]; parts['tee'] = rim(v, t, .006, 2)
# boots: soft upper and a thick sole that sits 3 cm below the bare foot
sel = (W('LFoot', 'LToe', 'RFoot', 'RToe', 'LLeg', 'RLeg') > .5) & (S[:, 1] < .24); up, ut = shell(S[sel], np.full(sel.sum(), .014), vox=.006, smooth=2.2, close=4, keep=lambda q: .215 - q[:, 1])
def shells(pts, rad, **kw):
    a = [shell(pts[pts[:, 0] * s > 0], rad, **kw) for s in (1, -1)]; return np.vstack([a[0][0], a[1][0]]), np.vstack([a[0][1], a[1][1] + len(a[0][0])])
def foot(flt, rr, **kw):
    R = []; 
    for s in (1, -1): q = S[sel & (S[:, 0] * s > 0)]; q = flt(q); R.append(shell(q, np.full(len(q), rr), **kw))
    return np.vstack([R[0][0], R[1][0]]), np.vstack([R[0][1], R[1][1] + len(R[0][0])])
parts['boot'] = rim(*foot(lambda q: q, .014, vox=.0065, smooth=2.0, close=4, keep=lambda q: .215 - q[:, 1]), .008)
parts['sole'] = foot(lambda q: np.concatenate([np.stack([q[q[:, 1] < .06][:, 0], np.full((q[:, 1] < .06).sum(), y), q[q[:, 1] < .06][:, 2]], 1) for y in (-.014, -.004, .006)]), .018, vox=.0065, smooth=.9, close=5)
# head coverings
hd = W('Head', 'Neck') > .5; eye = J('Head')[1] + .075 * k; parts['mask'] = shell(S[hd & (S[:, 1] > ny - .02)], np.full((hd & (S[:, 1] > ny - .02)).sum(), .007), vox=.006, smooth=2.6 if which == 'ye' else 2, close=5, keep=lambda q: q[:, 1] - ny + .02)
hb = J('Head'); cap = hd & (S[:, 1] > hb[1] + .10 * k + (S[:, 2] - hb[2]) * .55); parts['cap'] = shell(S[cap], np.full(cap.sum(), .009 if sex == 'male' else .016), vox=.006, smooth=1.8, close=6)
if which == 'ye':
    sel = hd & (S[:, 1] > ny - .01); v, t = shell(S[sel], np.full(sel.sum(), .036), vox=.010, smooth=2, close=6, keep=lambda q: lo(np.maximum(hb[2] + .05 - q[:, 2], (np.hypot(q[:, 0] / .088, (q[:, 1] - hb[1] - .062) / .112) - 1) * .09), q[:, 1] - ny + .035)); v, t = remesh(v, t, .014); v, t = drape('hood', v, t, (parts['mask'][0], parts['mask'][1]), lambda q: np.clip((ny + .0 - q[:, 1]) / .03, 0, 1), grow=.07, bend=4, stiff=14, frames=30); parts['hood'] = rim(v, t, .01)
if sex == 'female':
    back = hd & (S[:, 1] > hb[1] - .02) & ((S[:, 2] < hb[2] + .02) | (S[:, 1] > hb[1] + .13 * k)); e = S[back]; tail = np.concatenate([e] + [e[(e[:, 2] < hb[2] - .03) & (e[:, 1] < hb[1] + .08)] - [0, d, .012] for d in (.06, .12, .18)]); parts['cap'] = shell(tail, np.full(len(tail), .02), vox=.008, smooth=2, close=5)
# skin that stays visible
fw = b['W'][tris].mean(1); skin = lambda m: clean_multi(V, tris[m])
def clean_multi(v, t): u, i = np.unique(t, return_inverse=True); return v[u], i.reshape(-1, 3)
parts['hands'] = skin((fw[:, [B['LHand'], B['RHand']]].sum(1) > .5) | (fw[:, [B['LFore'], B['RFore']]].sum(1) > .5)); parts['head'] = skin(fw[:, [B['Head'], B['Neck'], ]].sum(1) > .35); parts['arms'] = skin(fw[:, [B[x] for x in ('LArm', 'RArm', 'LFore', 'RFore', 'LHand', 'RHand')]].sum(1) > .5)
# back to a T-pose, with bone weights and soft contact shading
R = to_dirs(P, TPOSE); Tb, PT, fwd, inv = pose(V, b['W'], P, R); full = lambda names: (np.vstack([parts[n][0] for n in names]), np.vstack([parts[n][1] + o for n, o in zip(names, np.cumsum([0] + [len(parts[n][0]) for n in names[:-1]]))]))
save = {'P': PT, 'H': H}
for n, (v, t) in parts.items():
    v = np.asarray(v); t = np.asarray(t); nn = normals(v, t); w = weights(v, b) if n not in ('mask', 'cap', 'hood', 'sole', 'boot') else weights(v, b, 30, 1.2)
    if n in ('cap',): w[:] = 0; w[:, B['Head']] = 1
    if n == 'hood': c = np.clip((v[:, 1] - hb[1] + .02) / .05, 0, 1)[:, None]; e = np.zeros_like(w); e[:, B['Head']] = 1; w = w * (1 - c) + e * c
    sc = {'jacket': ['jacket', 'pants', 'mask'], 'tee': ['tee', 'pants', 'mask'], 'pants': ['pants', 'boot', 'jacket'], 'hood': ['hood', 'mask', 'jacket'], 'mask': ['mask', 'jacket'], 'head': ['head', 'jacket']}.get(n, ['jacket', 'pants', n]); a = ao(v, nn, full([x for x in dict.fromkeys(sc) if x in parts]), 20 if which != 'ye' else 28)
    tv = fwd(v, w); j, ww = prune(w); save.update({n + '_v': tv, n + '_t': t, n + '_j': j, n + '_w': ww, n + '_ao': a, n + '_n': normals(tv, t), n + '_rest': v}); print(n, len(v), len(t), flush=True)
np.savez(OUT / f'{which}.npz', **save)
