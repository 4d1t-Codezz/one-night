# Sculpts the clothes as solid shapes (distance fields) around the body: clean hems, deliberate folds, smooth joints. Then T-pose + bone weights + contact shading.
# usage: sculpt.py ye|m|f
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from garments import *
import ctypes; k_ = ctypes.windll.kernel32; k_.GetCurrentProcess.restype = ctypes.c_void_p; k_.SetPriorityClass(ctypes.c_void_p(k_.GetCurrentProcess()), 0x4000); k_.SetProcessAffinityMask(ctypes.c_void_p(k_.GetCurrentProcess()), ctypes.c_size_t(0xFFF0000))
which = sys.argv[1]; HERO = which == 'ye'; sex, mix, mus = {'ye': ('male', {'african': 1}, .35), 'm': ('male', {'african': .4, 'caucasian': .35, 'asian': .25}, .15), 'f': ('female', {'african': .4, 'caucasian': .35, 'asian': .25}, .05)}[which]
bpy.ops.wm.read_factory_settings(use_empty=True); b = load(sex, mus, mix); V, P = b['V'], b['P']; S, SW = samples(b, 2); J = lambda n: P[B[n]]; W = lambda *n: SW[:, [B[x] for x in n]].sum(1); H = V[b['used']][:, 1].max(); q = H / 1.815
tris = np.array([x for f in b['F'] for x in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])]); old = np.load(OUT / f'{which}.npz'); VOX = .0068 if HERO else .0085
sst = lambda a, c, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (c - a), 0, 1)); gs = lambda x, m, s: np.exp(-((x - m) / s) ** 2)
def smin(a, c, k): h = np.clip(.5 + .5 * (c - a) / k, 0, 1); return c + (a - c) * h - k * h * (1 - h)
def smax(a, c, k): return -smin(-a, -c, k)
rs = np.random.default_rng(5); NG = nd.gaussian_filter(rs.random((32, 32, 32)), 1.1, mode='wrap'); NG = (NG - NG.mean()) / NG.std() * .5
def noise(p, f): return nd.map_coordinates(NG, ((p * f * .30) % 1 * 32).T, order=1, mode='grid-wrap')
def curve(x, pts): xs, ys = zip(*pts); return np.interp(x, xs, ys)
class Limb: # a bent tube: distance along it, angle round it, distance from its axis
    def __init__(s, *j, up=(0, 0, 1)): s.j = [np.array(x) for x in j]; s.L = [np.linalg.norm(s.j[i + 1] - s.j[i]) for i in range(len(j) - 1)]; s.c = np.cumsum([0] + s.L); s.up = np.array(up, float)
    def at(s, p):
        best = None
        for i in range(len(s.L)):
            a, d = s.j[i], (s.j[i + 1] - s.j[i]) / s.L[i]; u = (p - a) @ d; lo, hi = (-9 if i == 0 else 0), (9 if i == len(s.L) - 1 else s.L[i]); u = np.clip(u, lo, hi); e = p - a - u[:, None] * d; r = np.linalg.norm(e, axis=1); y = s.up - (s.up @ d) * d; y /= np.linalg.norm(y); x = np.cross(d, y); an = np.arctan2(e @ x, e @ y); t = s.c[i] + u
            if best is None: best = [r, t, an]
            else: m = r < best[0]; best = [np.where(m, n, o) for n, o in zip((r, t, an), best)]
        return best
crease = lambda x, k=1.5: (1 - np.abs(np.sin(x))) ** k
def build(f, lo, hi, vox=VOX, sm=.8):
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / vox).astype(int); out = np.empty(n, np.float32); X, Y = np.meshgrid(lo[0] + np.arange(n[0]) * vox, lo[1] + np.arange(n[1]) * vox, indexing='ij')
    for k in range(0, n[2], 12): # in slices, to keep memory small
        z = lo[2] + np.arange(k, min(k + 12, n[2])) * vox; p = np.stack([np.repeat(X[..., None], len(z), 2), np.repeat(Y[..., None], len(z), 2), np.broadcast_to(z, (*X.shape, len(z)))], -1).reshape(-1, 3); out[:, :, k:k + len(z)] = f(p).reshape(*X.shape, len(z))
    if sm: out = nd.gaussian_filter(out, sm)
    v, t, _, _ = measure.marching_cubes(out, 0); v = v * vox + lo
    if np.einsum('ij,ij->i', v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum() < 0: t = t[:, ::-1]
    # keep the pieces that matter (drops stray specks)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; e = np.vstack([t[:, :2], t[:, 1:]]); lab = cc(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v), len(v))), False)[1]; cnt = np.bincount(lab); ok = cnt[lab] > 400; t = t[ok[t].all(1)]; return clean(v, t)
def thin(v, t, n):
    if len(t) <= n: return v, t
    ob = obj('d', v, t); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = n / len(t); r = out_of(ob); bpy.data.objects.remove(ob); return r
def near(sel, r): # distance to part of the bare body, so clothes always cover it
    T = cKDTree(S[sel]); return lambda p: T.query(p, distance_upper_bound=.12, workers=3)[0].clip(0, .12) - r
hip, knee, ny = J('Hips')[1], J('LLeg')[1], J('Neck')[1]; hb = J('Head'); big = {'ye': 1, 'm': .86, 'f': .78}[which]; sx = J('LArm')[0]; chz = J('Chest')[2]; trunk = S[(W('Hips', 'Spine', 'Chest', 'LShoulder', 'RShoulder') > .6)]
def slab(y, w=.02): m = np.abs(trunk[:, 1] - y) < w; z = trunk[m]; return (np.abs(z[:, 0]).max(), z[:, 2].min(), z[:, 2].max()) if m.sum() > 5 else (.1, -.08, .08)
YS = np.linspace(hip - .12, ny, 14); SL = np.array([slab(y) for y in YS]); BX, BZ0, BZ1 = [lambda y, i=i: np.interp(y, YS, SL[:, i]) for i in range(3)]
arm = {s: Limb(J(s + 'Arm'), J(s + 'Fore'), J(s + 'Hand')) for s in 'LR'}; leg = {s: Limb(J(s + 'UpLeg'), J(s + 'Leg'), J(s + 'Foot'), up=(0, 0, 1)) for s in 'LR'}; La, Lf = arm['L'].L; Lt, Ls = leg['L'].L
def torso(p, gx, gz, minx=None, sq=2.6): # a soft box around the trunk: gx, gz give the room on each side by height
    y = p[:, 1]; X = np.minimum(BX(y), sx + .012) + gx(y); X = X if minx is None else np.maximum(X, minx(y)); z0, z1 = BZ0(y) - gz(y), BZ1(y) + gz(y); Z, c = (z1 - z0) / 2, (z1 + z0) / 2; n = (np.abs(p[:, 0] / X) ** sq + np.abs((p[:, 2] - c) / Z) ** sq) ** (1 / sq); return (n - 1) * np.minimum(X, Z), np.arctan2(p[:, 0] / X, (p[:, 2] - c) / Z)
def shoulders(p, r): # slope from neck to arm
    d = 9.
    for s in 'LR': a = J('Neck') + [0, -.062, -.014]; c = J(s + 'Arm') + [0, -.004, 0]; u = np.clip((p - a) @ (c - a) / ((c - a) @ (c - a)), 0, 1); d = np.minimum(d, np.linalg.norm(p - a - u[:, None] * (c - a), axis=1) - r * (1.02 - .1 * u))
    return d
neckT = lambda p: np.hypot(p[:, 0], p[:, 2] - (J('Neck')[2] + .02 + (p[:, 1] - ny) * .28))
parts, WT = {}, {}; blendT = {}
def torso_w(v, lowhip=0): # weights down the spine
    w = np.zeros((len(v), len(BONES))); y = v[:, 1]; a, c, d = J('Spine')[1], J('Chest')[1], ny; h = 1 - sst(a - .05, a + .07 + lowhip, y); s = sst(c - .07, c + .07, y); w[:, B['Hips']] = h; w[:, B['Chest']] = (1 - h) * s; w[:, B['Spine']] = (1 - h) * (1 - s); return w
def arm_w(v, w, dT, dA): # dT, dA: distance to trunk and to each sleeve
    for s in 'LR':
        r, t, _ = arm[s].at(v); L = arm[s].c; g = 1 / (1 + np.exp(np.clip(-(dT - dA[s]) / .020, -30, 30))); g *= v[:, 0] * (1 if s == 'L' else -1) > .02; e = sst(L[1] - .055, L[1] + .055, t); h = sst(L[2] - .015, L[2] + .03, t); f = np.zeros_like(w); f[:, B[s + 'Arm']] = 1 - e; f[:, B[s + 'Fore']] = e * (1 - h); f[:, B[s + 'Hand']] = e * h; sh = np.clip(g * (1 - g) * 2.2, 0, .45); f = f * (1 - sh[:, None]); f[:, B[s + 'Shoulder']] += sh; w = w * (1 - g)[:, None] + f * g[:, None]
    return w
def soft(v, t, w, n): # spread weights over neighbours, so joints bend like cloth
    from scipy.sparse import coo_matrix; e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v), len(v))).tocsr(); A.data[:] = 1; D = np.asarray(A.sum(1)).ravel().clip(1)
    for _ in range(n): w = .5 * w + .5 * (A @ w) / D[:, None]
    return w / w.sum(1, keepdims=True)

# ---- trousers: full leg, folds stacked over the boot
def legd(p, s, extra=0):
    r, t, an = leg[s].at(p); L = leg[s].c; R = curve(t, [(-.13, .060), (-.05, .094), (.02, .108), (.14, .106), (L[1], .096), (L[1] + .18, .094), (L[2] - .07, .088), (L[2] + .03, .075)]) * (.80 + .20 * big) + (.004 if sex == 'female' else 0); m = noise(p, 2.3)
    st = sst(L[2] - .24, L[2] - .06, t) * (1 - sst(L[2] + .0, L[2] + .03, t)); f = .020 * st * (crease(np.pi * t / .052 + .9 * np.sin(an + 1) + m * 3.2) - .45) + .013 * gs(t, L[1], .085) * (crease(np.pi * t / .050 + 1.1 * np.cos(an) + m * 2.8) - .4) * (.45 - .55 * np.cos(an)) + .009 * gs(t, .06, .10) * (crease(np.pi * t / .045 + 1.8 * np.cos(an)) - .4) * np.clip(np.cos(an), 0, 1) + .004 * np.sin(an * 5 + t * 6 + m * 3) * sst(.05, .25, t) + .003 * m
    return np.hypot(r, 0) - R - f * (.35 + .65 * big) - extra
def pants(p, hole=True):
    a, c = legd(p, 'L'), legd(p, 'R'); d = smin(a, c, .012); g, _ = torso(p, lambda y: np.full_like(y, .010), lambda y: np.full_like(y, .012), sq=2.2); g = np.maximum(g, np.maximum(hip - .05 - p[:, 1], p[:, 1] - hip - .16)); d = smin(d, g, .05); d = np.maximum(d, p[:, 1] - hip - .15); d = np.maximum(d, .062 * q - p[:, 1])
    if hole:
        for s in 'LR': r, t, _ = leg[s].at(p); d = smax(d, -np.maximum(r - .052, p[:, 1] - .16), .008)
    return d
nb = near(W('Hips', 'LUpLeg', 'RUpLeg', 'LLeg', 'RLeg') > .6, .010); f = lambda p: np.where((p[:, 1] > .2) & (p[:, 1] < hip + .12), smin(pants(p), nb(p), .02), pants(p)); v, t = build(f, (-.42, .03, -.28), (.42, hip + .2, .26)); v, t = thin(v, t, 26000 if HERO else 16000)
w = torso_w(v);
for s in 'LR':
    r, u, _ = leg[s].at(v); L = leg[s].c; o = 'R' if s == 'L' else 'L'; side = 1 / (1 + np.exp(np.clip((legd(v, s) - legd(v, o)) / .02, -30, 30))); g = sst(-.10, .13, hip + .02 - v[:, 1]) * side; k = sst(L[1] - .06, L[1] + .06, u); ft = .35 * sst(L[2] - .03, L[2] + .05, u); e = np.zeros_like(w); e[:, B[s + 'UpLeg']] = 1 - k; e[:, B[s + 'Leg']] = k * (1 - ft); e[:, B[s + 'Foot']] = k * ft; w += 0; blendT[s] = (g, e)
h_ = 1 - blendT['L'][0] - blendT['R'][0]; w = w * h_.clip(0)[:, None] + sum(g[:, None] * e for g, e in blendT.values()); parts['pants'] = (v, t); WT['pants'] = soft(v, t, w, 14)

# ---- jacket: boxy body, dropped shoulders, full sleeves, ribbed collar, cuffs and waistband
hem = hip + .035 * q
def sleeve(p, s, kind='jacket'):
    r, u, an = arm[s].at(p); L = arm[s].c; m = noise(p, 2.1)
    if kind == 'jacket':
        e = L[2] - .012; R = curve(u, [(-.17, .0), (-.10, .045), (-.04, .078), (.06, .094), (L[1] - .06, .088), (L[1] + .05, .084), (e - .075, .080), (e - .048, .060), (e - .042, .046), (e, .043)]) * (.74 + .26 * big); bag = sst(e - .20, e - .06, u) * (1 - sst(e - .062, e - .045, u)); f = .016 * bag * (crease(np.pi * u / .044 + 1.1 * np.sin(an + .6) + m * 3.4) - .42) + .015 * gs(u, L[1], .075) * (crease(np.pi * u / .047 + 1.3 * np.cos(an + 2.6) + m * 2.6) - .42) * (.6 - .4 * np.cos(an - .5)) + .008 * gs(u, .12, .09) * (crease(np.pi * u / .058 + 1.5 * np.sin(an) + m) - .4) + .003 * m
        rib = sst(e - .046, e - .041, u); f = f * (1 - rib) * big + .0016 * rib * np.cos(an * 30) * HERO; return np.maximum(r - R - f, u - e)
    e = L[0] + La * .80; R = curve(u, [(-.17, .0), (-.10, .045), (-.04, .074), (.05, .086), (e, .104 if HERO else .088)]) * (.8 + .2 * big); f = .009 * sst(.04, .18, u) * (crease(1.5 * an + 2.4 * np.sin(u * 9) + m * 1.5) - .4) + .003 * m; d = r - R - f; return np.maximum(smax(d, -np.maximum(r - R + .017, e - .05 - u), .004), u - e)
def jtrunk(p):
    y = p[:, 1]; m = noise(p, 1.9); wb = 1 - sst(hem + .046, hem + .056, y); gx = lambda y: curve(y, [(hem, .030), (hem + .05, .034), (hem + .085, .062), (hip + .30, .066), (ny - .14, .040), (ny, .0)]) * big; gz = lambda y: curve(y, [(hem, .022), (hem + .05, .026), (hem + .085, .060), (hip + .28, .048), (ny - .10, .028), (ny, .0)]) * big; d, an = torso(p, gx, gz, sq=2.5); hh = y - hem
    f = .014 * gs(hh, .10, .055) * (crease(an * 4.5 + m * 1.8 + 7 * hh) - .42) + .011 * gs(hh, .24, .14) * (crease(2.2 * an + hh * 13 * np.sign(p[:, 0]) + m * 2) - .4) * np.clip(np.abs(np.sin(an)) * 1.5, 0, 1) + .006 * gs(hh, .36, .10) * (crease(1.6 * np.abs(an) - hh * 17 + m * 1.4) - .4) + .004 * m; f = f * (1 - wb) * big + .0016 * wb * np.cos(an * 64) * HERO; d = d - f; d = np.maximum(np.maximum(d, hem - y), y - ny + .005); return smin(d, np.maximum(shoulders(p, .068 * (.8 + .2 * big)), y - ny - .02), .045)
def jacket(p):
    d = jtrunk(p)
    for s in 'LR': d = smin(d, np.where(p[:, 0] * (1 if s == 'L' else -1) > -.02, sleeve(p, s), 9), .045)
    n = neckT(p); y = p[:, 1] - ny; lean = y - (p[:, 2] - J('Neck')[2]) * -.30; c = np.maximum(np.abs(n - .082) - .011, np.maximum(-.07 - y, lean - .042 * (1 if HERO else .7))); d = smin(d, c, .014); d = smax(d, -np.maximum(n - .070, -.05 - y), .006) # neck opening
    return d
na = near(W('Spine', 'Chest', 'LShoulder', 'RShoulder', 'LArm', 'RArm') > .6, .012); fc = lambda p: np.where((p[:, 1] > hem + .06) & (p[:, 1] < ny - .05), smin(jacket(p), na(p), .02), jacket(p)); ext = abs(arm['L'].j[2][0]) + .14; ylo = min(arm['L'].j[2][1] - .14, hem - .05)
v, t = build(fc, (-ext, ylo, -.30), (ext, ny + .10, .30)); v, t = thin(v, t, 46000 if HERO else 20000); dA = {s: sleeve(v, s) for s in 'LR'}; dT = torso(v, lambda y: np.full_like(y, .045 * big), lambda y: np.full_like(y, .04 * big))[0]; w = arm_w(v, torso_w(v, .03), dT, dA); nk = sst(-.005, .03, v[:, 1] - ny)[:, None] * .5; e = np.zeros_like(w); e[:, B['Neck']] = 1; w = w * (1 - nk) + e * nk; parts['jacket'] = (v, t); WT['jacket'] = soft(v, t, w, 22)

# ---- long loose tee
th = hip - (.15 if HERO else .05) * q
def ttrunk(p):
    y = p[:, 1]; m = noise(p, 1.7); k = np.clip((ny - .16 - y) / (ny - .16 - th), 0, 1); gx = lambda y: curve(y, [(th, .058), (hip + .1, .050), (ny - .2, .028), (ny, .0)]) * big; gz = lambda y: curve(y, [(th, .062), (hip + .16, .056), (ny - .14, .022), (ny, .0)]) * big; d, an = torso(p, gx, gz, minx=lambda y: (J('LUpLeg')[0] + .150 * (.8 + .2 * big)) * (1 - sst(hip + .02, hip + .36, y)), sq=2.3); f = (.015 * k * (crease(an * 2.5 + 1.2 * np.sin(y * 5) + m * 1.6) - .4) + .008 * k * (crease(an * 4 - y * 3 + m * 2) - .4) + .007 * gs(y, hip + .32, .1) * (crease(1.8 * np.abs(an) + y * 15 + m * 1.6) - .4) + .003 * m) * big; inner = d - f + .017; d = np.maximum(d - f, th - y); d = smax(d, -np.maximum(inner, y - th - .12), .004); return smin(np.maximum(d, y - ny + .005), np.maximum(shoulders(p, .055 * (.8 + .2 * big)), y - ny + .004), .045)
def tee(p):
    d = ttrunk(p)
    for s in 'LR': d = smin(d, np.where(p[:, 0] * (1 if s == 'L' else -1) > -.02, sleeve(p, s, 'tee'), 9), .04)
    n = neckT(p); y = p[:, 1] - ny; lean = y + (p[:, 2] - J('Neck')[2]) * .62; c = np.maximum(np.abs(n - .080) - .008, np.maximum(-.07 - y, lean + .004)); d = smin(d, c, .010); return smax(smax(d, -np.maximum(n - .071, -.11 - y), .004), lean - .006, .006)
nt = near(W('Spine', 'Chest', 'LShoulder', 'RShoulder') > .6, .010); ft_ = lambda p: np.where((p[:, 1] > hip + .1) & (p[:, 1] < ny - .07), smin(tee(p), nt(p), .02), tee(p))
v, t = build(ft_, (-ext, th - .05, -.28), (ext, ny + .08, .28)); v, t = thin(v, t, 34000 if HERO else 18000); dA = {s: sleeve(v, s, 'tee') for s in 'LR'}; dT = torso(v, lambda y: np.full_like(y, .03 * big), lambda y: np.full_like(y, .035 * big))[0]; parts['tee'] = (v, t); WT['tee'] = soft(v, t, arm_w(v, torso_w(v, .04), dT, dA), 20)

# ---- head: a smooth covered head (no face), hood, hair
hd = S[W('Head') > .6]; y1, zmin, zmax = hd[:, 1].max(), hd[hd[:, 1] > hb[1] + .08][:, 2].min(), hd[:, 2].max(); top_ = hd[hd[:, 1] > hb[1] + .10]; hw = np.percentile(np.abs(top_[:, 0]), 92); zc = (zmin + np.percentile(top_[:, 2], 98)) / 2; hl = (np.percentile(top_[:, 2], 98) - zmin) / 2
def ell(p, c, r): e = (p - np.array(c)) / np.array(r); n = np.linalg.norm(e, axis=1); return (n - 1) * min(r)
def skull(p, g=0):
    cr = ell(p, (0, y1 - .098, zc), (hw + .008 + g, .103 + g, hl + .010 + g)); jaw = ell(p, (0, y1 - .172, zc + .026), (hw - .012 + g, .076 + g, hl - .012 + g)); d = smin(cr, jaw, .045); no = ell(p, (0, y1 - .138, zc + hl + .004 + g), (.015, .030, .020)); return smin(d, no, .022)
def mask(p): n = np.maximum(neckT(p) - .061, np.maximum(ny - .05 - p[:, 1], p[:, 1] - ny - .13)); m = noise(p, 3.1); wr = .005 * gs(p[:, 1], ny + .035, .04) * (crease(np.pi * p[:, 1] / .020 + m * 1.5) - .4); br = .0045 * gs(p[:, 1], y1 - .105, .012) * np.clip(p[:, 2] - zc, 0, .05) / .05; return smin(skull(p, .004), n - .004, .03) - wr - br
if HERO:
    v, t = build(mask, (-.14, ny - .06, -.16), (.14, y1 + .04, .22), .0048, 1); parts['mask'] = thin(v, t, 9000); v = parts['mask'][0]; w = np.zeros((len(v), len(BONES))); k = sst(ny + .01, ny + .10, v[:, 1]); w[:, B['Head']] = k; w[:, B['Neck']] = 1 - k; WT['mask'] = w
    def hood(p):
        m = noise(p, 2.0); y = p[:, 1]; o = ell(p, (0, y1 - .092, zc - .022), (hw + .040, .140, hl + .052)); an = np.arctan2(p[:, 0], p[:, 2] - zc); low = np.maximum(np.hypot(p[:, 0] / 1.22, p[:, 2] - zc + .012) - curve(y, [(ny - .06, .150), (ny + .03, .108), (ny + .10, .096), (y1, .09)]), np.maximum(ny - .045 - y, y - y1 + .10)); d = smin(o, low, .055) - .010 * gs(y, ny + .05, .06) * (crease(np.pi * y / .042 + .8 * np.cos(an * 2) + m * 1.4) - .4) - .004 * (crease(an * 2.5 + y * 12 + m * 2) - .4) - .003 * m
        face = np.maximum(ell(p, (0, y1 - .112, zc + .10), (hw + .016, .122, .16)), zc + .012 - p[:, 2]); inner = np.maximum(ell(p, (0, y1 - .100, zc - .012), (hw + .022, .122, hl + .032)), -(y - ny - .02)); rim_ = np.abs(face) - .010; d = smax(d, -inner, .006); d = smax(d, -face, .008); return d
    v, t = build(hood, (-.27, ny - .08, -.24), (.27, y1 + .10, .26), .0062, .9); v, t = thin(v, t, 16000); w = np.zeros((len(v), len(BONES))); k = sst(ny + .015, ny + .10, v[:, 1]); c = 1 - sst(ny - .03, ny + .03, v[:, 1]); w[:, B['Head']] = k; w[:, B['Chest']] = (1 - k) * c; w[:, B['Neck']] = (1 - k) * (1 - c); parts['hood'] = (v, t); WT['hood'] = soft(v, t, w, 10)
def hair(kind):
    def f(p):
        m = noise(p, 5.5) * .5 + noise(p, 11) * .5; line = y1 - .062 - (p[:, 2] - zc) * -.62; front = np.maximum(p[:, 2] - zc - hl * .55, 0); cut = lambda y0: np.maximum(y0 + np.clip((p[:, 2] - zc + .01) * 1.15, 0, .2) - p[:, 1], -9)
        if kind == 'short': return np.maximum(skull(p, .011) - .003 * m, cut(y1 - .115))
        if kind == 'curly': return np.maximum(skull(p, .038) - .011 * crease(m * 5), cut(y1 - .125) - .01)
        if kind == 'long': an = np.arctan2(p[:, 0], p[:, 2] - zc); b_ = np.maximum(np.hypot(p[:, 0] / 1.05, p[:, 2] - zc + .022) - curve(p[:, 1], [(ny - .16, .092), (ny, .104), (y1 - .1, .098)]), np.maximum(ny - .15 - p[:, 1], p[:, 1] - y1 + .09)); d = smin(skull(p, .020), b_, .03) - .005 * (crease(an * 6 + p[:, 1] * 5 + m) - .4); return smax(d, -np.maximum(np.maximum(np.abs(p[:, 0]) - hw - .002 + .02 * np.clip((p[:, 1] - y1 + .10) / .06, 0, 1), zc + .022 - p[:, 2]), p[:, 1] - y1 + .058), .012)
        if kind == 'bun': return smin(np.maximum(skull(p, .013) - .002 * m, cut(y1 - .135)), ell(p, (0, y1 + .012, zc - .062), (.048, .044, .048)) - .003 * m, .012)
    v, t = build(f, (-.18, ny - .2, -.24), (.18, y1 + .10, .22), .0062, .8); v, t = thin(v, t, 7000); w = np.zeros((len(v), len(BONES))); k = sst(ny - .06, ny + .05, v[:, 1]) if kind == 'long' else np.ones(len(v)); w[:, B['Head']] = k; w[:, B['Chest']] = 1 - k; return (v, t), w
for n in (['short', 'curly'] if sex == 'male' else ['long', 'bun']): parts['cap_' + n], WT['cap_' + n] = hair(n)

# ---- feet, hands and head come from the body itself
R = to_dirs(P, TPOSE); Tb, PT, fwd, inv = pose(V, b['W'], P, R)
def clean_multi(v, t): u, i = np.unique(t, return_inverse=True); return v[u], i.reshape(-1, 3)
fw = b['W'][tris].mean(1); skin = lambda m: clean_multi(V, tris[m]); has = lambda *n: fw[:, [B[x] for x in n]].sum(1); parts['hands'] = skin(has('LHand', 'RHand') + has('LFore', 'RFore') > .5); parts['head'] = skin(has('Head', 'Neck') > .35); parts['arms'] = skin(has('LArm', 'RArm', 'LFore', 'RFore', 'LHand', 'RHand') > .5); vol = lambda v, t: np.einsum('ij,ij->i', v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum(); parts.update({n: (old[n + '_rest'], old[n + '_t'] if vol(old[n + '_rest'], old[n + '_t']) > 0 else old[n + '_t'][:, ::-1]) for n in ('boot', 'sole')})
full = lambda ns: (np.vstack([parts[n][0] for n in ns]), np.vstack([parts[n][1] + o for n, o in zip(ns, np.cumsum([0] + [len(parts[n][0]) for n in ns[:-1]]))])); save = {'P': PT, 'H': H}
near_ = {'jacket': ['jacket', 'pants'], 'tee': ['tee', 'pants', 'arms'], 'pants': ['pants', 'boot', 'jacket'], 'hood': ['hood', 'mask', 'jacket'], 'mask': ['mask', 'jacket', 'hood'] if 0 else ['mask', 'jacket'], 'head': ['head', 'jacket'], 'arms': ['arms', 'tee']}
for n, (v, t) in parts.items():
    v, t = np.asarray(v, float), np.asarray(t); nn = normals(v, t); w = WT[n] if n in WT else weights(v, b) if n not in ('sole', 'boot') else weights(v, b, 30, 1.2); sc = near_.get(n, [n, 'head'] if n.startswith('cap') else ['jacket', 'pants', n]); a = ao(v, nn, full([x for x in dict.fromkeys(sc) if x in parts]), 26); tv = fwd(v, w); j, ww = prune(w); save.update({n + '_v': tv, n + '_t': t, n + '_j': j, n + '_w': ww, n + '_ao': a, n + '_n': normals(tv, t), n + '_rest': v}); print(n, len(v), len(t), flush=True)
np.savez(OUT / f'{which}2.npz', **save)
