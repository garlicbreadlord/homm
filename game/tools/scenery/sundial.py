# Two stone sundials for the Shadow Realm: python make.py <out dir>   (needs bpy, numpy)
# y up, metres, origin on the ground at the middle of the dial. Writes sundial{,_far}.json and sundial_fallen{,_far}.json
import json, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = sys.argv[1]
A = np.array
TILE = 2.0                                                   # metres one picture covers


def rx(a): a = np.radians(a); c, s = np.cos(a), np.sin(a); return A([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): a = np.radians(a); c, s = np.cos(a), np.sin(a); return A([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): a = np.radians(a); c, s = np.cos(a), np.sin(a); return A([[c, -s, 0], [s, c, 0], [0, 0, 1]])


class Shape:
    """Loose polygons; every part keeps its own picture offset so that the tiling does not line up."""
    def __init__(s, seed): s.F = []; s.r = np.random.default_rng(seed)
    def add(s, V, F, M=None, t=(0, 0, 0)):
        V = A(V, float); L = V.copy()
        if M is not None: V = V @ M.T
        V = V + A(t); o = s.r.random(2) * 5
        for f in F: s.F.append((V[list(f)], L[list(f)], o))


def loft(rings, cap0=True, cap1=True):
    """Rings of equal size, wound counter-clockwise seen from the far end."""
    n = len(rings[0]); V = np.concatenate(rings); F = []
    for i in range(len(rings) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    if cap0: F.append(tuple(range(n))[::-1])
    if cap1: F.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return V, F


def slab(H, w, t, rows, rng, chip=.03, cham=.07, far=False, jag=0, y0=0):
    """An upright blade: w(y), t(y) full width and thickness. Corners are cut off and chipped."""
    R = []
    for i, y in enumerate(np.linspace(y0, H, rows)):
        a, b = w(y) / 2, t(y) / 2
        if far: p = [(a, -b), (-a, -b), (-a, b), (a, b)]
        else:
            c = cham * (1 + rng.random(4) * 1.2 + (rng.random(4) < .22) * rng.random(4) * 2.2)
            d = np.minimum(c * .8, b * .8)
            p = [(a - c[0], -b), (-a + c[1], -b), (-a, -b + d[1]), (-a, b - d[2]), (-a + c[2], b), (a - c[3], b), (a, b - d[3]), (a, -b + d[0])]
        q = A([(x, y, z) for x, z in p], float)
        if not far:
            q[:, [0, 2]] += rng.normal(0, chip * .35, (len(q), 2))
            if 0 < i < rows - 1: q[:, 1] += rng.normal(0, chip, len(q))
        if jag and i == rows - 1: q[:, 1] += (q[:, 0] / a) * jag + rng.normal(0, jag * .5, len(q))
        R.append(q)
    return R


def lathe(prof, n, rng=None, wob=0):
    R = []
    for r, y in prof:
        a = np.arange(n) / n * 2 * np.pi; k = r + (rng.normal(0, wob, n) if rng is not None and r > 1 else 0)
        R.append(np.stack([np.sin(a) * k, np.full(n, y), np.cos(a) * k], 1))
    return loft(R)


def tobj(V, F):
    m = bpy.data.meshes.new('m'); m.from_pydata([tuple(v) for v in V], [], [tuple(map(int, f)) for f in F]); m.validate()
    b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); b.free()
    o = bpy.data.objects.new('m', m); bpy.context.scene.collection.objects.link(o); return o


def cut(V, F, lines, w, y0, y1):
    """Splits a solid along jagged lines (lists of (x, z)); returns the pieces as (V, F)."""
    o = tobj(V, F)
    for L in lines:
        L = A(L, float); d = np.gradient(L, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.stack([-d[:, 1], d[:, 0]], 1)
        k = w * (1 + .5 * np.sin(np.arange(len(L)) * 2.3))[:, None]; p, q = L + s * k, L - s * k; n = len(L); P = []
        for y, g in ((y0, .35), (y1, 1.)):
            c = (p + q) / 2; P += [(x, y, z) for x, z in c + (p - c) * g] + [(x, y, z) for x, z in c + (q - c) * g]
        G = []
        for i in range(n - 1):
            a, b, c, e = i, i + 1, n + i + 1, n + i; G += [(a, b, c, e), tuple(2 * n + j for j in (e, c, b, a)), (a, 2 * n + a, 2 * n + b, b), (e, c, 2 * n + c, 2 * n + e)]
        G += [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1)]
        k = tobj(P, G); m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = k
        g = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(g)); o.modifiers.clear(); o.data = me; bpy.data.objects.remove(k)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.004)
    b.verts.ensure_lookup_table(); seen = set(); out = []
    for v in b.verts:
        if v in seen: continue
        st = [v]; seen.add(v); C = []
        while st:
            u = st.pop(); C.append(u)
            for e in u.link_edges:
                x = e.other_vert(u)
                if x not in seen: seen.add(x); st.append(x)
        ix = {u: i for i, u in enumerate(C)}; fs = {f for u in C for f in u.link_faces}
        out.append((A([tuple(u.co) for u in C]), [tuple(ix[u] for u in f.verts) for f in fs]))
    b.free(); return out


def bar(p, q, w, h):
    """A worn raised stroke on the plane y=0 from p to q (x, z), narrower on top."""
    p, q = A(p, float), A(q, float); d = q - p; d /= np.linalg.norm(d); s = A([-d[1], d[0]]); V = []
    for k, y, e in ((w, -.02, 0), (w * .62, h, w * .3)):
        for a, b in ((p + d * e, 1), (p + d * e, -1), (q - d * e, -1), (q - d * e, 1)): x = a + s * b * k / 2; V.append((x[0], y, x[1]))
    return V, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def orient(V, F):
    """Turns the faces of a convex part outward."""
    V = A(V); c = V.mean(0); G = []
    for f in F:
        p = V[list(f)]; n = sum(np.cross(p[i] - p[0], p[i + 1] - p[0]) for i in range(1, len(p) - 1)); G.append(f if n @ (p.mean(0) - c) > 0 else f[::-1])
    return V, G


def numeral(t, size):
    """Strokes of a Roman numeral, centred, read from the middle of the dial. [((x,z),(x,z))...]"""
    W = {'I': .30, 'V': .62, 'X': .66}; S = []; x = 0
    for c in t:
        w = W[c]
        if c == 'I': S.append(((x + w / 2, 0), (x + w / 2, 1)))
        if c == 'V': S += [((x + .08, 1), (x + w / 2, 0)), ((x + w - .08, 1), (x + w / 2, .04))]
        if c == 'X': S += [((x + .06, 0), (x + w - .06, 1)), ((x + .06, 1), (x + w - .06, 0))]
        x += w
    return [tuple(((px - x / 2) * size, (pz - .5) * size) for px, pz in s) for s in S]


def marks(S, R, T, top, size, names, rng, h=.045):
    for i, t in enumerate(names):
        a = i / len(names) * 360
        for p, q in numeral(t, size):
            k = rng.random()
            if k < .06: continue                             # worn away
            if k < .2: q = tuple(A(p) + (A(q) - A(p)) * .6)
            V, F = orient(*bar(p, q, size * .17, h * (.6 + .5 * rng.random())))
            V = V * A([1, 1, 1]) + A([0, top, R]); S.add(V, F, T[0] @ ry(a), T[1])
        V, F = orient(*bar((0, R - size * 2.35), (0, R - size * 1.4), size * .13, h * .8)); V = V + A([0, top, 0]); S.add(V, F, T[0] @ ry(a + 180 / len(names)), T[1])


def rock(S, p, r, rng, fl=.6):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=1); V = A([tuple(v.co) for v in b.verts]); F = [tuple(v.index for v in f.verts) for f in b.faces]; b.free()
    F = [f for f in F]; V = V * (1 + rng.normal(0, .16, (len(V), 1))) * A([1, fl, .8]) * r; S.add(*orient(V, F), ry(rng.random() * 360), p)


def finish(S, name, far=False):
    P, L, O = [], [], []
    for V, l, o in S.F:
        # best diagonal fan for quads, plain ear clipping by Blender for the rest
        n = len(V)
        if n == 3: T = [(0, 1, 2)]
        elif n == 4: T = [(0, 1, 2), (0, 2, 3)] if np.linalg.norm(V[0] - V[2]) <= np.linalg.norm(V[1] - V[3]) else [(0, 1, 3), (1, 2, 3)]
        else:
            from mathutils.geometry import tessellate_polygon
            T = tessellate_polygon([[Vector(v) for v in V]]); nn = sum(np.cross(V[i], V[(i + 1) % n]) for i in range(n))
            T = [t if np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]]) @ nn > 0 else t[::-1] for t in T]
        for t in T:
            if np.linalg.norm(np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])) < 1e-6: continue
            P.append(V[list(t)]); L.append(l[list(t)]); O.append(o)
    P, L, O = A(P), A(L), A(O); fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ar = np.linalg.norm(fn, axis=1, keepdims=True); fu = fn / ar
    key = {}
    for i, t in enumerate(P):
        for c in range(3): key.setdefault(tuple(np.round(t[c], 3)), []).append(i)
    tree = BVHTree.FromPolygons([tuple(v) for v in P.reshape(-1, 3)], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(P))])
    g = np.random.default_rng(3); D = g.normal(size=(96, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); ao = {}
    ln = np.cross(L[:, 1] - L[:, 0], L[:, 2] - L[:, 0]); V = {}; pos, nor, uv, col, idx = [], [], [], [], []
    for i in range(len(P)):
        ax = np.abs(ln[i]).argmax(); u, v = ((2, 1), (0, 2), (0, 1))[ax]
        for c in range(3):
            p = P[i, c]; k = tuple(np.round(p, 3)); n = sum(fn[j] for j in key[k] if fu[j] @ fu[i] > (.4 if far else .8)); n = n / np.linalg.norm(n)
            t = A([L[i, c, u], L[i, c, v]]) / TILE + O[i]; q = (k, tuple(np.round(n, 2)), tuple(np.round(t, 3)))
            if q not in V:
                V[q] = len(pos); hit = tot = 0
                a = p + n * .02
                for d in D:
                    w = d @ n
                    if w < 0: d = d - 2 * w * n; w = -w
                    tot += w; r = tree.ray_cast(Vector(a), Vector(d), 1.6)
                    dg = a[1] / -d[1] if d[1] < 0 else 9
                    if r[0] is not None: hit += w * (1 - r[3] / 1.6) ** .7
                    elif dg < 1.6: hit += w * .55 * (1 - max(dg, 0) / 1.6)
                pos.append(p); nor.append(n); uv.append(t); col.append((float(np.clip(1 - .95 * hit / tot, .25, 1)), 0, 0))
            idx.append(V[q])
    pos, uv = A(pos), A(uv); uv -= np.floor(uv.min(0))
    j = dict(title=name, name=name + ('_far' if far else ''), texture='sundial', body=dict(position=np.round(pos, 4).ravel().tolist(), normal=np.round(nor, 4).ravel().tolist(), uv=np.round(uv, 5).ravel().tolist(), color=np.round(col, 3).ravel().tolist(), index=idx), **INFO[name])
    json.dump(j, open(f'{OUT}/{j["name"]}.json', 'w'), separators=(',', ':')); print(j['name'], len(idx) // 3, 'triangles', len(pos), 'points', pos.min(0).round(2), pos.max(0).round(2))


INFO = {
    'sundial': dict(h=9.2, r=3.05, blade=dict(foot=[0, .36, -1.0], width=[1.55, 1.0], thick=[.46, .27], length=9.2, tilt=20), dial=dict(r=3.0, top=.42, tilt=[2.2, 0, -1.6])),
    'sundial_fallen': dict(h=2.7, r=1.55, blade=dict(foot=[0, .2, -.45], width=[.95, .90], thick=[.30, .27], length=2.45, tilt=18), dial=dict(r=1.5, top=.30, tilt=[7, 0, 5]), lying=dict(foot=[2.05, .15, -.55], width=.87, thick=.25, length=2.0, yaw=24))}

for far in (False, True):
    # ---------------------------------------------------------------- the tall one
    g = np.random.default_rng(5); S = Shape(1); T = (rx(2.2) @ rz(-1.6), (0, 0, 0)); I = INFO['sundial']; B = I['blade']
    if far:
        S.add(*lathe([(3.0, -.5), (3.0, .36), (2.6, .40)], 16), *T)
    else:
        prof = [(3.05, -.55), (3.03, .30), (2.93, .42), (2.10, .42), (2.04, .35), (1.98, .42), (1.30, .42), (1.22, .54), (0.0001, .56)]
        V, F = lathe(prof[:-1], 30, g, .018)
        jag = lambda a, b, n, s: [tuple(A(a) + (A(b) - A(a)) * t + g.normal(0, s, 2) * (0 < t < 1)) for t in np.linspace(0, 1, n)]
        pcs = cut(V, F, [jag((-3.6, 1.1), (3.6, .55), 7, .17), jag((.75, .72), (1.7, 3.7), 4, .12), jag((-1.2, .75), (-2.6, -3.2), 5, .14)], .028, -.9, 1.1)
        for k, (V, F) in enumerate(pcs):
            c = V.mean(0); q = c / max(np.linalg.norm(c), .1); m = rz(-q[0] * 1.3) @ rx(q[2] * 1.3) if len(pcs) > 1 and np.hypot(c[0], c[2]) > .9 else np.eye(3)
            S.add((V - c) @ m.T + c + A([q[0] * .035, -.02 * (k % 2), q[2] * .035]), F, *T)
        marks(S, 2.52, T, .425, .46, ['XII', 'IV', 'II', 'IX', 'VI', 'XIII', 'V', 'V', 'X', 'I', 'VII', 'III'], g)
        S.add(*loft(slab(.98, lambda y: 2.05 - .35 * (y > .7), lambda y: .98 - .30 * (y > .7), 3, g, .02, .05, y0=.3)), T[0], (0, 0, -.93))
    w = lambda y: 1.55 + (1.0 - 1.55) * np.clip(y / 9.2, 0, 1); t = lambda y: .46 + (.27 - .46) * np.clip(y / 9.2, 0, 1)
    R = slab(9.2, w, t, 4 if far else 11, g, .035, .06, far, 0 if far else .13); S.add(*loft(R), rx(20), (0, .36, -1.0))
    if not far:
        for p, r in (((2.75, .02, 2.05), .26), ((-3.35, .02, .9), .2), ((3.35, .0, -.6), .15)): rock(S, p, r, g)
    finish(S, 'sundial', far)

    # ---------------------------------------------------------------- the fallen one
    g = np.random.default_rng(11); S = Shape(2); T = (rx(7) @ rz(5), (0, .02, 0)); B = INFO['sundial_fallen']['blade']
    if far: S.add(*lathe([(1.5, -.5), (1.5, .25), (1.3, .29)], 12), *T)
    else:
        V, F = lathe([(1.53, -.5), (1.52, .20), (1.45, .29), (1.00, .29), (.96, .245), (.92, .29), (.62, .29), (.57, .36)], 28, g, .01)
        jag = lambda a, b, n, s: [tuple(A(a) + (A(b) - A(a)) * t + g.normal(0, s, 2) * (0 < t < 1)) for t in np.linspace(0, 1, n)]
        pcs = cut(V, F, [jag((-1.9, .1), (1.9, .62), 6, .1), jag((.2, .5), (-.5, 1.9), 4, .07)], .02, -.9, .9)
        for k, (V, F) in enumerate(pcs):
            c = V.mean(0); q = c / max(np.linalg.norm(c), .1); m = rx(q[2] * 3.2) @ rz(-q[0] * 3.2) if np.hypot(c[0], c[2]) > .5 else np.eye(3)
            S.add((V - c) @ m.T + c + A([q[0] * .05, 0, q[2] * .05]), F, *T)
        marks(S, 1.24, T, .292, .25, ['VI', 'I', 'XI', 'IV', 'IV', 'X', 'II', 'XII', 'III', 'V', 'IX', 'VII'], g, .03)
        S.add(*loft(slab(.62, lambda y: 1.24 - .2 * (y > .45), lambda y: .6 - .16 * (y > .45), 3, g, .012, .03, y0=.15)), T[0], (0, 0, -.42))
    f = lambda a, b: (lambda y: a + (b - a) * np.clip(y / 4.6, 0, 1))
    S.add(*loft(slab(2.45, f(.95, .86), f(.30, .24), 2 if far else 6, g, .025, .04, far, 0 if far else .22)), rx(18), (0, .2, -.45))
    # the rest lies with its broken end toward the stump, its tip half off
    M = ry(24) @ rz(-3) @ rx(90)
    S.add(*loft(slab(2.0, f(.90, .84), f(.27, .24), 2 if far else 6, g, .025, .04, far, 0 if far else .12)), M, (2.05, .15, -.55))
    if not far:
        S.add(*loft(slab(.8, f(.84, .74), f(.24, .2), 3, g, .03, .05, jag=.1)), ry(47) @ rz(6) @ rx(86), (3.1, .1, 1.62))
        for p, r in (((.75, .03, -1.75), .17), ((1.65, .02, -1.0), .13), ((-1.75, .0, .7), .15)): rock(S, p, r, g)
    finish(S, 'sundial_fallen', far)
