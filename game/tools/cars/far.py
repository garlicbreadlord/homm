"""A light version seen from afar: its picture is taken off the near model by rays.  far(kit, near folder, near name, out, size)"""
import json, math, numpy as np
from PIL import Image
from scipy import ndimage as nd
GLASS = np.array([.0045, .0062, .0070]); lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
def far(k, D, near, out, size=512, reach=.35, info=None, plain=False, start=.16, gap=0): # gap: what lies deeper than this darkens # plain: swatches keep their own colour instead of the near model's
    import bpy
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    m = json.load(open(f'{D}/{near}.json')); O = m.get('origin', {}); Ps, Us, Xs, G, Cs = [], [], [], [], []; n = 0
    for nm, p in m.items():
        if not (isinstance(p, dict) and 'index' in p): continue
        P = np.array(p['position']).reshape(-1, 3) + (O.get(nm.replace('glass_', 'door_'), (0, 0, 0)) if nm != 'glass' else (0, 0, 0)); X = np.array(p['index']).reshape(-1, 3); Ps.append(P); Us.append(np.array(p['uv']).reshape(-1, 2)); Xs.append(X + n); G += [nm.startswith('glass')] * len(X); Cs.append(np.array(p['color']).reshape(-1, 3)[:, 0]); n += len(P)
    P, U, X, A = np.concatenate(Ps), np.concatenate(Us), np.concatenate(Xs), np.concatenate(Cs); tree = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(map(int, t)) for t in X], epsilon=0.); rd = lambda q: np.asarray(Image.open(f'{D}/{near}_{q}.webp').convert('RGB')) / 255.; c0, n0, m0 = lin(rd('c')), rd('n'), rd('m'); bl = lambda a: nd.uniform_filter(a, (3, 3, 1)); c0, m0 = bl(c0), bl(m0); w0 = c0.shape[0]
    parts = k.save(out, size, png=False); p = parts['body']; fP, fN, fU, fX = (np.array(p[q]).reshape(-1, s) for q, s in (('position', 3), ('normal', 3), ('uv', 2), ('index', 3))); s = 2; W = size * s; C = np.zeros((W, W, 3)); R = np.zeros((W, W)); M = np.zeros((W, W, 2)); hit = np.zeros((W, W), bool); miss = 0; T = np.stack([fU[:, 0] * W - .5, (1 - fU[:, 1]) * W - .5], 1)
    c1, n1, m1 = lin(np.asarray(Image.open(f'{out}/{k.name}_c.webp').convert('RGB')) / 255.), np.asarray(Image.open(f'{out}/{k.name}_n.webp').convert('RGB')) / 255., np.asarray(Image.open(f'{out}/{k.name}_m.webp').convert('RGB')) / 255.; own = [plain and g[3][0] == '~' for g in k.F]
    for ti, t in enumerate(fX):
        q = T[t]; x0, y0 = np.maximum(np.floor(q.min(0) - .5).astype(int), 0); x1, y1 = np.minimum(np.ceil(q.max(0) + .5).astype(int), W - 1); d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9: continue
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                a = ((q[1, 1] - q[2, 1]) * (x - q[2, 0]) + (q[2, 0] - q[1, 0]) * (y - q[2, 1])) / d; b = ((q[2, 1] - q[0, 1]) * (x - q[2, 0]) + (q[0, 0] - q[2, 0]) * (y - q[2, 1])) / d; e = 1 - a - b
                if min(a, b, e) < -.03 or hit[y, x]: continue
                if own[ti]: hit[y, x] = 1; C[y, x] = c1[y // s, x // s] * .8; R[y, x] = n1[y // s, x // s, 2]; M[y, x] = m1[y // s, x // s, :2]; continue
                v = a * fP[t[0]] + b * fP[t[1]] + e * fP[t[2]]; f = np.cross(fP[t[1]] - fP[t[0]], fP[t[2]] - fP[t[0]]); f /= np.linalg.norm(f) + 1e-12; h = tree.ray_cast(Vector(v + f * start), Vector(-f), reach + start)
                if h[0] is None: h = tree.find_nearest(Vector(v), .4)
                hit[y, x] = 1
                if h[0] is None: miss += 1; hit[y, x] = 0; continue
                i = h[2]
                if G[i]: C[y, x] = GLASS; R[y, x] = .08; continue
                j = X[i]; o = P[j[0]]; e1, e2, e3 = P[j[1]] - o, P[j[2]] - o, np.array(h[0]) - o; d00, d01, d11, d20, d21 = e1 @ e1, e1 @ e2, e2 @ e2, e3 @ e1, e3 @ e2; de = d00 * d11 - d01 * d01
                if abs(de) < 1e-16: bb = (1, 0, 0)
                else: q1 = (d11 * d20 - d01 * d21) / de; q2 = (d00 * d21 - d01 * d20) / de; bb = (1 - q1 - q2, q1, q2)
                u = sum(bb[z] * U[j[z]] for z in range(3)); ao = sum(bb[z] * A[j[z]] for z in range(3)); iy = min(w0 - 1, max(0, int((1 - u[1]) * w0))); ix = min(w0 - 1, max(0, int(u[0] * w0))); C[y, x] = c0[iy, ix] * (.35 + .65 * ao) / (1 + (max(0, h[3] - start) / gap) ** 2 if gap else 1); r = n0.shape[0] / w0; R[y, x] = n0[int(iy * r), int(ix * r), 2]; r = m0.shape[0] / w0; M[y, x] = m0[int(iy * r), int(ix * r), :2]
    I = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); sm = lambda a: a[I[0], I[1]].reshape(size, s, size, s, -1).mean((1, 3)); im = lambda a, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{k.name}_{q}.webp', quality=92, method=6); im(srgb(sm(C)), 'c'); im(np.dstack([np.full((size, size, 2), .5), sm(R)]), 'n'); im(np.dstack([sm(M), np.zeros((size, size))]), 'm'); print(k.name, 'missed', miss, 'of', int(hit.sum()))
    from kit import write
    write(out, k.name, dict(body=p), **(info or {}))
