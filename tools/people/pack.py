# Packs the performer, the crowd bodies at three detail levels and all motion into public/people.bin + people.json
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from garments import *; import json, clips
bpy.ops.wm.read_factory_settings(use_empty=True); ROOT = pathlib.Path(__file__).resolve().parents[2]; D = {w: np.load(OUT / f'{w}2.npz') for w in ('ye', 'm', 'f')}
buf = bytearray(); meta = {'bones': BONES, 'parent': PARENT, 'bodies': {}, 'clips': {}, 'crowd': {}}
def put(a, ty):
    a = np.ascontiguousarray(a, ty)
    while len(buf) % 4: buf.append(0)
    o = len(buf); buf.extend(a.tobytes()); return [o, int(a.size), ty]
def mesh(v, n, t, j, w, a, part=None):
    m = dict(p=put(v, 'f4'), n=put(np.round(n * 127), 'i1'), i=put(t, 'u4' if len(v) > 65535 else 'u2'), j=put(j, 'u1'), w=put(np.round(w * 255), 'u1'), a=put(np.round(np.clip(a, 0, 1) * 255), 'u1'))
    if part is not None: m['part'] = put(part, 'u1')
    return m
Y = D['ye']; meta['bodies']['ye'] = {'joints': Y['P'].round(5).tolist(), 'height': float(Y['H']), 'parts': {n: mesh(*[Y[f'{n}_{k}'] for k in 'vntjwa'[:0] or ('v', 'n', 't', 'j', 'w', 'ao')]) for n in ('jacket', 'tee', 'pants', 'boot', 'sole', 'mask', 'hood', 'hands', 'arms')}}
PART = {'arms': 0, 'hands': 0, 'head': 0, 'tee': 1, 'jacket': 1, 'pants': 2, 'cap_short': 3, 'cap_curly': 3, 'cap_long': 3, 'cap_bun': 3, 'boot': 4, 'sole': 5, 'hood': 1, 'mask': 6}
def lod(d, names, target):
    V = np.vstack([d[n + '_v'] for n in names]); o = np.cumsum([0] + [len(d[n + '_v']) for n in names[:-1]]); T = np.vstack([d[n + '_t'] + k for n, k in zip(names, o)]); id_ = np.concatenate([np.full(len(d[n + '_v']), PART[n]) for n in names]); J = np.vstack([d[n + '_j'] for n in names]); W = np.vstack([d[n + '_w'] for n in names]); A = np.concatenate([d[n + '_ao'] for n in names]); share = {'head': .16, 'arms': .16, 'hands': .10, 'tee': .24, 'jacket': .30, 'pants': .26, 'cap_short': .06, 'cap_curly': .12, 'cap_long': .12, 'cap_bun': .10, 'boot': .06, 'sole': .03}; tot = sum(share[n] for n in names); vs, ts = [], []; k = 0; src = []
    for n in names:
        ob = obj(n, d[n + '_v'], d[n + '_t']); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, target * share[n] / tot / len(d[n + '_t'])); v, t = out_of(ob); bpy.data.objects.remove(ob); sel = np.nonzero(id_ == PART[n])[0]; sel = np.arange(o[names.index(n)], o[names.index(n)] + len(d[n + '_v'])); i = sel[cKDTree(V[sel]).query(v)[1]]; vs.append(v); ts.append(t + k); k += len(v); src.append(i)
    v, t, s = np.vstack(vs), np.vstack(ts), np.concatenate(src); return mesh(v, normals(v, t), t, J[s], W[s], A[s], id_[s]), len(t)
combos = {'mTee': ('m', ['tee', 'pants', 'boot', 'sole', 'head', 'cap_short', 'arms']), 'mCoat': ('m', ['jacket', 'pants', 'boot', 'sole', 'head', 'cap_curly', 'hands']), 'fTee': ('f', ['tee', 'pants', 'boot', 'sole', 'head', 'cap_long', 'arms']), 'fCoat': ('f', ['jacket', 'pants', 'boot', 'sole', 'head', 'cap_bun', 'hands'])}
for k, (w, names) in combos.items(): L = [lod(D[w], names, n) for n in (14000, 1500, 420, 130)]; meta['crowd'][k] = {'joints': D[w]['P'].round(5).tolist(), 'lod': [x[0] for x in L]}; print(k, [x[1] for x in L])
for n, c in clips.build(Y['P']).items(): meta['clips'][n] = {'n': len(c['q']), 'q': put(np.round(c['q'] * 32767), 'i2'), 'r': put(c['r'], 'f4'), 'speed': round(c['speed'], 3)}
(ROOT / 'public').mkdir(exist_ok=True); (ROOT / 'public/people.bin').write_bytes(buf); (ROOT / 'public/people.json').write_text(json.dumps(meta, separators=(',', ':'))); print(len(buf) / 1e6, 'MB')
