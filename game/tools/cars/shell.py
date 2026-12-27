"""Car bodies as nets of points: a Net is a table of cross sections (stations along the car, lines across it) with a smooth surface through it.
The right half (x > 0) is made and mirrored; both halves share their picture, so they get twice the detail."""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator as Pc
from kit import noise, srgb
def pch(q, a, x): return Pc(q, a, axis=0)(np.clip(x, q[0], q[-1]))
class Net:
    def __init__(s, st, bend=None, flat=False): # st: [(z, [(x, y[, dz]), ...]), ...]     flat: straight between the lines, for a car with creases
        s.N = np.array([[(p[0], p[1], z + (p[2] if len(p) > 2 else 0)) for p in l] for z, l in st], float); s.flat, s.bend = flat, bend; s.nu, s.nt = s.N.shape[0] - 1, s.N.shape[1] - 1
        d = np.linalg.norm(np.diff(s.N, axis=0), axis=2).mean(1); s.qu = np.r_[0, np.cumsum(np.maximum(d, 1e-3))]; s.fu = Pc(s.qu, s.N, axis=0)
    def row(s, u): # the lines at station u (0..nu)
        i = min(int(u), s.nu - 1); q = s.qu[i] + (u - i) * (s.qu[i + 1] - s.qu[i]); return s.fu(q)
    def at(s, u, t, raw=False):
        L = s.row(u); t = np.atleast_1d(np.asarray(t, float))
        if s.flat:
            i = np.minimum(t.astype(int), s.nt - 1); f = (t - i)[:, None]; P = L[i] + (L[i + 1] - L[i]) * f
        else:
            d = np.linalg.norm(np.diff(s.N, axis=1), axis=2).mean(0); q = np.r_[0, np.cumsum(d), d.sum() + d[-1]]; L = np.vstack([L, L[-2] * (-1, 1, 1)]); i = np.minimum(t.astype(int), s.nt - 1); P = Pc(q, L, axis=0)(q[i] + (t - i) * (q[i + 1] - q[i]))
        if s.bend and not raw: P = np.array([s.bend(*p) for p in P])
        return P
    def find(s, z, y, ts=(0, 4), near=None): # u, t where the side stands at z, y
        from scipy.optimize import least_squares
        best = None; u0 = float(np.interp(z, s.N[:, 2, 2], np.arange(s.nu + 1)))
        for t0 in np.linspace(ts[0] + .2, ts[1] - .2, 4):
            r = least_squares(lambda q: (s.at(q[0], q[1], True)[0][2] - z, s.at(q[0], q[1], True)[0][1] - y), (np.clip(u0, .01, s.nu - .01), t0), bounds=((0, ts[0]), (s.nu, ts[1])))
            if best is None or r.cost < best.cost: best = r
        return best.x, best.cost ** .5
    def side(s, z, y, ts=(0, 4)): (u, t), e = s.find(z, y, ts); return s.at(u, t)[0]
class Arch:
    def __init__(s, z, y, r): s.z, s.y, s.r = z, y, r
def columns(net, us, arches, n, tS): # [(u, t0)]: where each column of the side begins; the arches get n steps
    C = []; cut = []
    for a in arches:
        q = []
        for i in range(n + 1):
            th = math.pi * i / n; (u, t), e = net.find(a.z - a.r * math.cos(th), a.y + a.r * math.sin(th), (0, tS)); q.append((u, t))
            if e > .004: print('  arch point off by', round(e, 4), a.z, i)
        q[0:0] = [(q[0][0] - .004, 0.)]; q.append((q[-1][0] + .004, 0.)); C += q; cut.append((q[0][0], q[-1][0]))
    for u in us:
        if not any(a - .03 < u < b + .03 for a, b in cut): C.append((float(u), 0.))
    return sorted(C), cut
def surface(net, cols, rows, tS): # points [row][column]; rows below tS squeeze above the arches
    return np.array([net.at(u, [t0 + t * (1 - t0 / tS) if t < tS else t for t in rows]) for u, t0 in cols]).transpose(1, 0, 2)
def flatuv(P): # lengths along the piece in both directions
    du = np.linalg.norm(np.diff(P, axis=1), axis=2); dv = np.linalg.norm(np.diff(P, axis=0), axis=2); U = np.r_[0, np.cumsum(np.maximum(np.percentile(du, 80, axis=0), .002))]; V = np.r_[0, np.cumsum(np.maximum(np.percentile(dv, 80, axis=1), .002))]
    return np.stack(np.meshgrid(U, V), -1)
def patch(k, key, P, mat='paint', paint=None, skip=None, flip=0, sg=None, dens=None, part=None): # a grid with a chart of its own; its paint function is given X, Y, Z of every spot
    P = np.asarray(P, float); UV = flatuv(P); w, h = UV[-1, -1]; UV = UV + .004; f = None
    if paint is not None: f = lambda t: (posmap(k, key, t), paint(t))
    k.chart(key, w + .008, h + .008, mat, f, dens); o = k.part; k.part = part or o; k.grid(P, UV, key, sg, skip, flip); k.part = o; return UV
def posmap(k, key, t):
    from scipy import ndimage as nd
    M = np.zeros((t.H, t.W, 3)); hit = np.zeros((t.H, t.W), bool); sx, sy = t.W / t.w, t.H / t.h
    for f in k.F:
        if f[3] != key: continue
        P = f[1] + k.O.get(f[0], (0, 0, 0))
        if P[:, 0].max() < -1e-4: continue # the left half shares the picture
        q = np.stack([f[2][:, 0] * sx - .5, (t.h - f[2][:, 1]) * sy - .5], 1); x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.ceil(q.max(0)).astype(int) + 2; x1, y1 = min(x1, t.W), min(y1, t.H); d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); a = ((q[1, 1] - q[2, 1]) * (X - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y - q[2, 1])) / d; b = ((q[2, 1] - q[0, 1]) * (X - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y - q[2, 1])) / d; c = 1 - a - b; m = np.minimum(np.minimum(a, b), c) > -.02
        S = M[y0:y1, x0:x1]; S[m] = (a[..., None] * P[0] + b[..., None] * P[1] + c[..., None] * P[2])[m]; hit[y0:y1, x0:x1] |= m
    if (~hit).any() and hit.any(): I = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); M = M[I[0], I[1]]
    t.X, t.Y, t.Z = M[..., 0], M[..., 1], M[..., 2]
def line(t, d, w=.0045, depth=1.6, dark=.94, where=None): # a gap between two panels where d (metres) passes 0
    a = np.clip((w / 2 - np.abs(d)) * t.d + .5, 0, 1); a = a if where is None else a * where; t.c *= (1 - dark * a)[..., None]; t.z -= depth * a; t.r += .3 * a
def box2(a, b, x0, x1, y0, y1, r=0): # distance outside (+) or inside (-) of a rounded rectangle
    x = np.abs(a - (x0 + x1) / 2) - (x1 - x0) / 2 + r; y = np.abs(b - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - r
def poly(a, b, pts): # the same for a polygon that turns outwards everywhere (any direction)
    p = np.asarray(pts, float); s = np.sign(np.cross(np.append(p[1] - p[0], 0), np.append(p[2] - p[1], 0))[2]); d = np.full(a.shape, -9.)
    for i in range(len(p)): e = p[(i + 1) % len(p)] - p[i]; e = e / np.hypot(*e); d = np.maximum(d, s * ((a - p[i][0]) * e[1] - (b - p[i][1]) * e[0]))
    return d
def mirror(k, a, b, parts=None): # the left half; edges stay smooth across the middle. parts: names on the left, like door_fr -> door_fl
    m = np.array([-1, 1, 1.])
    for p, P, U, ch, sg in k.F[a:b]: k.F.append(((parts or {}).get(p, p), (P * m)[::-1], U[::-1], ch, sg))
def ring(base, top, bulge=.02, smooth=True): # the walls of the cabin: P(u, v) with u along the points and v from the base to the roof
    B, T = np.asarray(base, float), np.asarray(top, float); w = np.array([-1, 1, 1.]); B, T = np.vstack([B[1] * w, B, B[-2] * w]), np.vstack([T[1] * w, T, T[-2] * w]); q = np.r_[0, np.cumsum(np.linalg.norm(np.diff((B + T) / 2, axis=0), axis=1))]; g = (Pc(q, B, axis=0), Pc(q, T, axis=0)) if smooth else None
    def f(u, v):
        i = min(int(u), len(B) - 4); w = u - i; i += 1
        if smooth: b, t = g[0](q[i] + w * (q[i + 1] - q[i])), g[1](q[i] + w * (q[i + 1] - q[i]))
        else: b, t = B[i] + (B[i + 1] - B[i]) * w, T[i] + (T[i + 1] - T[i]) * w
        p = b + (t - b) * v; c = np.array([0, .55, .15]); o = p - c; o[1] *= .4; o /= np.linalg.norm(o) + 1e-9; return p + o * bulge * 4 * v * (1 - v)
    return f
def coons(c0, c1, d0, d1): # surface between four edges, each a list of points: c0, c1 along j (at i = 0 and the end), d0, d1 along i
    c0, c1, d0, d1 = (np.asarray(q, float) for q in (c0, c1, d0, d1)); n, m = len(d0), len(c0); O = np.zeros((n, m, 3))
    for i in range(n):
        for j in range(m): a, b = i / (n - 1), j / (m - 1); b = np.array([b, b ** 2.2, b]); O[i, j] = (1 - a) * c0[j] + a * c1[j] + (1 - b) * d0[i] + b * d1[i] - ((1 - a) * (1 - b) * c0[0] + (1 - a) * b * c0[-1] + a * (1 - b) * c1[0] + a * b * c1[-1]) # round across, not a tent
    return O
def strip(k, mat, A, B, aim=None, away=0, part=None, sg=None): # a band between two rows of points, in the colour of a swatch
    A, B = np.asarray(A, float), np.asarray(B, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; L = .02 + L * min(1, .44 / max(L[-1], 1e-6)); h = min(.4, np.linalg.norm(A - B, axis=1).mean()); m = k.mark(); o = k.part; k.part = part or o; k.grid([A, B], [[(q, .03) for q in L], [(q, .03 + h) for q in L]], k.swatch(mat), sg); k.part = o
    if aim is not None: k.aim(m, aim, away)
def grain(t, dirt=.35, sill=.17, top=.5, dust=.05): # what the road leaves on the paint: dust near the ground, a few chips at the nose
    n = t.n(.3, 3); a = np.clip((top - t.Y) / (top - sill) + (n - .55) * .9, 0, 1) ** 2 * dirt; t.c = t.c * (1 - a[..., None]) + srgb('#5e564b') * a[..., None]; t.r = np.clip(t.r + .4 * a, 0, 1); b = dust * t.n(.6, 7); t.c = t.c * (1 - b[..., None]) + srgb('#8d877c') * b[..., None]; t.r += b * .4
