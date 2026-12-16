# Cuts oversized clothes from a soft shell around the body, drapes them with Blender's cloth solver, then puts them back in a T-pose with bone weights.
import sys, os, numpy as np, bpy, bmesh, pathlib, time
sys.path.insert(0, os.path.dirname(__file__)); from body import *
from scipy.spatial import cKDTree; from scipy import ndimage as nd; from skimage import measure
OUT = pathlib.Path(__file__).resolve().parents[2] / 'raw' / 'parts'; OUT.mkdir(exist_ok=True)
B = {n: i for i, n in enumerate(BONES)}
def samples(b, sub=3):
    P, W = [], []
    for f in b['F']:
        for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]]) if len(f) == 4 else ([f],):
            v, w = b['V'][t], b['W'][t]
            for i in range(sub):
                for j in range(sub - i): a, c = (i + .33) / sub, (j + .33) / sub; k = np.array([1 - a - c, a, c]); P.append(k @ v); W.append(k @ w)
    return np.array(P), np.array(W)
def shell(pts, rad, vox=.012, smooth=1.2, close=0, keep=None, fill_xy=False):
    lo, hi = pts.min(0) - .12, pts.max(0) + .12; n = np.ceil((hi - lo) / vox).astype(int); g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * vox for i in range(3)], indexing='ij'), -1)
    d, i = cKDTree(pts).query(g.reshape(-1, 3), k=6, distance_upper_bound=.16, workers=3); r = np.where(i < len(rad), np.append(rad, 0)[np.minimum(i, len(rad))], 0); o = ((d - r).min(1) < 0).reshape(n)
    if close: o = nd.binary_closing(o, iterations=close)
    o = nd.binary_fill_holes(o)
    if fill_xy:
        for k in range(o.shape[1]): o[:, k] = nd.binary_fill_holes(nd.binary_closing(o[:, k], iterations=6))
    f = nd.gaussian_filter(nd.distance_transform_edt(~o) - nd.distance_transform_edt(o), smooth)
    v, t, _, _ = measure.marching_cubes(f, 0); v = v * vox + lo; t = t[:, ::-1]
    if keep is not None: v, t = clip(v, t, keep(v).astype(float))
    return clean(v, t)
def clip(v, t, f):
    """cuts the surface exactly where f crosses zero, so hems and collars have clean edges"""
    v = list(map(tuple, v)); new = {}; out = []
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: u = f[a] / (f[a] - f[b]); new[k] = len(v); v.append(tuple(np.array(v[a]) * (1 - u) + np.array(v[b]) * u))
        return new[k]
    pos = f > 0; n = pos[t].sum(1); out = t[n == 3].tolist()
    for a, b, c in t[(n == 1) | (n == 2)]:
        q = []
        for i, j in ((a, b), (b, c), (c, a)):
            if pos[i]: q.append(i)
            if pos[i] != pos[j]: q.append(mid(i, j))
        out += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
    return np.array(v), np.array(out, int)
def clean(v, t):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(v); e = np.vstack([t[:, :2], t[:, 1:]]); _, c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); m = np.bincount(c[t[:, 0]]).argmax(); t = t[c[t[:, 0]] == m]
    u, i = np.unique(t, return_inverse=True); return v[u], i.reshape(-1, 3)
def obj(name, v, f):
    m = bpy.data.meshes.new(name); m.from_pydata(v.tolist(), [], [list(map(int, x)) for x in f]); m.update(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); return o
def out_of(o, mods=True):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg) if mods else o; m = e.to_mesh(); m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t); e.to_mesh_clear(); return v.reshape(-1, 3), t.reshape(-1, 3)
def remesh(v, t, size):
    """even triangles, so the cloth folds the same everywhere"""
    o = obj('r', v, t); bpy.context.view_layer.objects.active = o; bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(4):
        L = [e for e in bm.edges if e.calc_length() > size * 1.4]; bmesh.ops.subdivide_edges(bm, edges=L, cuts=1); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        S = [e for e in bm.edges if e.calc_length() < size * .55 and not e.is_boundary]; bmesh.ops.collapse(bm, edges=S, uvs=False); bmesh.ops.beautify_fill(bm, faces=bm.faces[:], edges=[e for e in bm.edges if not e.is_boundary]); bmesh.ops.smooth_vert(bm, verts=[x for x in bm.verts if not x.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(o.data); bm.free(); r = out_of(o, False); bpy.data.objects.remove(o); return clean(*r)
def drape(name, v, t, body, pin, frames=45, grow=.08, bend=2, stiff=12, mass=.35, gap=.006, pinw=1, others=()):
    t0 = time.time(); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); cols = [obj('body', *body)] + [obj('c', *q) for q in others]
    for c in cols: c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = gap; c.collision.cloth_friction = 12
    o = obj(name, v, t); g = o.vertex_groups.new(name='pin'); w = pin(v)
    for i in np.nonzero(w > .01)[0]: g.add([int(i)], float(w[i]) * pinw, 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 12; s.bending_damping = .6; s.air_damping = 2.5; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.shrink_min = -grow
    m.collision_settings.distance_min = gap; m.collision_settings.collision_quality = 4; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    r = out_of(o); L = np.linalg.norm(r[0] - v, axis=1)
    for q in [o] + cols: bpy.data.objects.remove(q)
    print(f'{name}: {len(v)} points, moved mean {L.mean():.3f} max {L.max():.3f}, {time.time()-t0:.0f}s', flush=True); return r
def rim(v, t, th=.012, smooth=1):
    o = obj('r', v, t); 
    if smooth: m = o.modifiers.new('s', 'CORRECTIVE_SMOOTH') if 0 else o.modifiers.new('s', 'SMOOTH'); m.factor = .35; m.iterations = smooth
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = th; m.offset = -1; m.use_rim_only = True; r = out_of(o); bpy.data.objects.remove(o); return r
def normals(v, t):
    n = np.zeros_like(v); c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def weights(v, b, k=14, pw=2.):
    u = np.nonzero(b['used'])[0]; d, i = cKDTree(b['V'][u]).query(v, k=k, workers=3); w = 1 / (d + .01) ** pw; w /= w.sum(1, keepdims=True); return np.einsum('vk,vkb->vb', w, b['W'][u][i])
def prune(W):
    W = W.copy(); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return o.astype(np.uint8), w
def ao(v, n, scene, rays=28, far=.5):
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    tr = BVHTree.FromPolygons(scene[0].tolist(), scene[1].tolist()); rs = np.random.default_rng(1).normal(size=(rays, 3)); rs /= np.linalg.norm(rs, axis=1, keepdims=True); o = np.zeros(len(v))
    for i in range(len(v)):
        p = Vector((v[i] + n[i] * .004).tolist()); s = 0; W = 0
        for r in rs:
            d = r + n[i] * 1.02; l = np.linalg.norm(d); d = d / l; W += 1; h = tr.ray_cast(p, Vector(d.tolist()), far); s += 1 if h[0] is None else min(1, (h[3] / far) ** .6)
        o[i] = s / W
    return o
