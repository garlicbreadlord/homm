"""Builds a hard-surface model from code: shapes in metres, one picture for all of it, shade from rays, in the game's car or street form.
  k = Kit('bus'); k.box('steel', size, at) ...; k.save(out, size=2048)      front is -z, y up, x to the right
Every material is a swatch in the picture (small things share it); big sheets get a chart of their own, painted by a function of (u, v) in metres."""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
rng = np.random.default_rng(7)
def rot(r):
    x, y, z = r; c, s = math.cos, math.sin
    return np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]]) @ np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]) @ np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]])
def noise(h, w, cell, seed=0, oct=3):
    r = np.random.default_rng(seed); o = np.zeros((h, w)); a = 1; t = 0
    for i in range(oct):
        c = max(1.5, cell / 2 ** i); g = r.random((int(h / c) + 4, int(w / c) + 4)); y, x = np.mgrid[0:h, 0:w] / c; o += a * nd.map_coordinates(g, [y + 1, x + 1], order=1, mode='nearest'); t += a; a *= .55
    return o / t
def srgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.
# name: colour, roughness, metal, paint, spread of the noise, height noise
MATS = dict(rubber=('#1b1b1c', .86, 0, 0, .10, .2), black=('#202123', .55, 0, 0, .06, .1), void=('#0b0b0c', .95, 0, 0, .02, 0), steel=('#7d8083', .45, .85, 0, .12, .1), alu=('#a9acad', .34, .9, 0, .08, .05), chrome=('#c9cbcc', .16, 1, 0, .04, 0),
            floor=('#4a4b4c', .8, 0, 0, .12, .5), white=('#d3d2cc', .42, 0, 0, .05, .05), grey=('#8e9090', .6, 0, 0, .06, .1), tan=('#b7ab93', .6, 0, 0, .05, .1), seat=('#2f4a63', .82, 0, 0, .10, .6), shell=('#5a5d60', .5, 0, 0, .05, .1), paint=('#dcdcdc', .34, 0, 1, .05, .03),
            rust=('#6b3d24', .9, .1, 0, .30, .8), wood=('#8a6b48', .78, 0, 0, .16, .8), yellow=('#d79a16', .45, 0, 0, .06, .05), red=('#8f1d18', .4, 0, 0, .06, .05), concrete=('#8d8a84', .9, 0, 0, .12, .8), glassdark=('#101518', .08, 0, 0, .03, 0), amber=('#d9801a', .25, 0, 0, .05, 0), lampred=('#a3140f', .22, 0, 0, .05, 0), lens=('#c9cdc9', .15, .3, 0, .10, .2), green=('#27483a', .45, 0, 0, .07, .05), blue=('#27476d', .42, 0, 0, .06, .05), orange=('#c8561d', .45, 0, 0, .06, .05), brick=('#7d4634', .9, 0, 0, .1, .5))
FONT = {'bold': '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 'cond': '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf', 'mono': '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf', 'serif': '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'}
class Tex:
    """What a chart is painted on: c colour (srgb), r roughness, m metal, p paint, h height in mm. U, V are metres; V grows upwards."""
    def __init__(s, w, h, d, mat, seed):
        s.w, s.h, s.d = w, h, d; W, H = max(2, round(w * d)), max(2, round(h * d)); s.W, s.H = W, H
        s.U, V = np.meshgrid((np.arange(W) + .5) / W * w, (np.arange(H) + .5) / H * h); s.V = h - V; s.seed = seed; s.c = np.zeros((H, W, 3)); s.r = np.zeros((H, W)); s.m = np.zeros((H, W)); s.p = np.zeros((H, W)); s.z = np.zeros((H, W)); s.fill(mat)
    def n(s, cell, k=0, oct=3): return noise(s.H, s.W, cell * s.d, s.seed * 31 + k, oct)
    def fill(s, mat, a=None):
        c, r, m, p, q, hz = MATS[mat]; n = s.n(.25, 1) - .5; f = noise(s.H, s.W, 2.5, s.seed + 5, 2) - .5; col = srgb(c) * (1 + (n * 1.1 + f * .5) * q)[..., None]; a = np.ones((s.H, s.W)) if a is None else a; b = a[..., None]
        s.c = s.c * (1 - b) + col * b; s.r = s.r * (1 - a) + (r + n * .12) * a; s.m = s.m * (1 - a) + m * a; s.p = s.p * (1 - a) + p * a; s.z = s.z + f * hz * .15 * a
    def col(s, c, a, r=None, p=0, m=None):
        c = srgb(c) if isinstance(c, str) else np.asarray(c); s.c = s.c * (1 - a[..., None]) + c * a[..., None]
        if r is not None: s.r = s.r * (1 - a) + r * a
        if p is not None: q = a if p else a ** 4; s.p = s.p * (1 - q) + p * q # the edge keeps the car's colour: half black, half white paint would shine
        if m is not None: s.m = s.m * (1 - a) + m * a
    def aa(s, d): return np.clip(d * s.d + .5, 0, 1)
    def rect(s, x0, y0, x1, y1, r=0):
        x = np.abs(s.U - (x0 + x1) / 2) - (x1 - x0) / 2 + r; y = np.abs(s.V - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return s.aa(r - np.hypot(np.maximum(x, 0), np.maximum(y, 0)) - np.minimum(np.maximum(x, y), 0))
    def disc(s, x, y, r): return s.aa(r - np.hypot(s.U - x, s.V - y))
    def seam(s, x=None, y=None, w=.004, depth=1.5, lim=(-9, 99)):
        q = s.U if x is not None else s.V; o = s.V if x is not None else s.U; d = np.abs(q - (x if x is not None else y)); w = max(w, .6 / s.d); a = np.clip(1.5 - d / w, 0, 1) * ((o > lim[0]) & (o < lim[1])); s.c *= (1 - .55 * a)[..., None]; s.z -= depth * a; s.r += .2 * a
    def dots(s, x0, x1, y0, y1, step, r=.006, up=1.2):
        L = max(abs(x1 - x0), abs(y1 - y0)); n = max(1, round(L / step))
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n; j0, j1 = int((x - 3 * r) * s.d), int((x + 3 * r) * s.d) + 2; t = s.h - y; i0, i1 = int((t - 3 * r) * s.d), int((t + 3 * r) * s.d) + 2
            if i0 < 0 or j0 < 0: continue
            q = np.hypot(s.U[i0:i1, j0:j1] - x, s.V[i0:i1, j0:j1] - y); s.z[i0:i1, j0:j1] += up * np.clip(1.4 - q / r, 0, 1); s.c[i0:i1, j0:j1] *= (1 - .25 * np.clip(1 - np.abs(q / r - 1.3) * 1.5, 0, 1))[..., None]
    def text(s, t, x, y, size, c='#e8e6df', font='bold', anchor='mm', r=None, mirror=0, wear=0, p=0, stretch=1):
        k = 3; f = ImageFont.truetype(FONT[font], max(6, int(size * s.d * k * 1.38))); im = Image.new('L', (int(s.W * k / stretch), s.H * k)); ImageDraw.Draw(im).text((x * s.d * k / stretch, (s.h - y) * s.d * k), t, font=f, fill=255, anchor=anchor); im = im.resize((s.W, s.H), Image.BOX); a = np.asarray(im) / 255.
        if wear: a = a * np.clip(1.2 - wear * (s.n(.03, 9) > .62), 0, 1)
        s.col(c, a, r, p)
    def dirt(s, y0, y1, k=.6, c='#5b5145', seed=3): # climbs from y0 up to y1
        n = s.n(.35, seed); a = np.clip((y1 - s.V) / (y1 - y0) + (n - .5) * 1.1, 0, 1) ** 1.6 * k; s.c = s.c * (1 - a[..., None]) + srgb(c) * a[..., None]; s.r = s.r * (1 - a) + .85 * a; s.m *= 1 - a
    def streaks(s, k=.25, seed=4, c='#4a4238', cell=.05): # rain marks that run down
        w = nd.gaussian_filter1d(np.random.default_rng(s.seed + seed).random((max(2, s.H // 60 + 2), s.W)), max(1, cell * s.d * .3), axis=1); w = (w - w.min()) / (np.ptp(w) + 1e-6); w = nd.zoom(w, (s.H / w.shape[0], 1), order=1)[:s.H, :s.W]; a = np.clip((w - .6) * 2.6, 0, 1) * k * (.4 + .6 * s.n(.4, seed + 1)); s.c = s.c * (1 - a[..., None]) + srgb(c) * a[..., None]; s.r += .25 * a
    def scratch(s, n, k=.5, c='#8b8a86', lmax=.35):
        im = Image.new('L', (s.W, s.H)); d = ImageDraw.Draw(im); r = np.random.default_rng(s.seed + 77)
        for _ in range(n): x, y = r.random() * s.W, r.random() * s.H; a = r.normal(0, .25); L = r.random() ** 2 * lmax * s.d; d.line([x, y, x + L * math.cos(a), y + L * math.sin(a)], fill=int(90 + 160 * r.random()), width=1)
        a = np.asarray(im) / 255. * k; s.c = s.c * (1 - a[..., None]) + srgb(c) * a[..., None]; s.r += .15 * a; s.p *= 1 - a
    def rust(s, spots, k=1.): # (x, y, radius)
        n = s.n(.05, 21, 4)
        for x, y, r in spots: a = np.clip((1 - np.hypot(s.U - x, (s.V - y) * np.where(s.V < y, .55, 1.3)) / r) * 1.7 + (n - .55) * 3, 0, 1) * (np.hypot(s.U - x, s.V - y) < r * 2.4) * k; s.c = s.c * (1 - a[..., None]) + (srgb('#5e3017') * (.7 + .8 * n)[..., None]) * a[..., None]; s.r = s.r * (1 - a) + .92 * a; s.p *= 1 - a; s.m *= 1 - a; s.z -= .3 * a
class Kit:
    def __init__(s, name, dens=180, sw=.5):
        s.name, s.dens, s.sw = name, dens, sw; s.F = []; s.ch = {}; s.part = 'body'; s.sg = 0; s.O = {}
    def chart(s, key, w, h, mat, paint=None, dens=None):
        if key not in s.ch: s.ch[key] = dict(w=w, h=h, mat=mat, paint=paint, d=dens or s.dens)
        return key
    def swatch(s, mat): return s.chart('~' + mat, s.sw, s.sw, mat, None, 150)
    def tri(s, P, U, ch, sg): s.F.append((s.part, np.asarray(P, float), np.asarray(U, float), ch, sg))
    def new(s): s.sg += 1; return s.sg
    def grid(s, P, U, ch, sg=None, skip=None, flip=0): # P[i][j]: j to the right, i up, seen from outside
        P = np.asarray(P, float); U = np.asarray(U, float); sg = s.new() if sg is None else sg
        for i in range(P.shape[0] - 1):
            for j in range(P.shape[1] - 1):
                if skip and skip(i, j): continue
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                if flip: q = q[::-1]
                a = [P[t] for t in q]; u = [U[t] for t in q]
                for t in ((0, 1, 2), (0, 2, 3)):
                    if np.linalg.norm(np.cross(a[t[1]] - a[t[0]], a[t[2]] - a[t[0]])) > 1e-9: s.tri([a[x] for x in t], [u[x] for x in t], ch, sg)
    def sheet(s, p, eu, ev, w, h, ch, uv=None, nu=1, nv=1, sg=None): # flat piece from corner p along unit vectors
        p, eu, ev = (np.asarray(q, float) for q in (p, eu, ev)); x0, y0, x1, y1 = uv or (0, 0, w, h); s.grid([[p + eu * w * j / nu + ev * h * i / nv for j in range(nu + 1)] for i in range(nv + 1)], [[(x0 + (x1 - x0) * j / nu, y0 + (y1 - y0) * i / nv) for j in range(nu + 1)] for i in range(nv + 1)], ch, sg)
    def fit(s, w, h, seed): # a place on a swatch, a little different for each piece
        k = min(1, (s.sw - .02) / max(w, h, 1e-6)); r = np.random.default_rng(abs(seed)); a, b = w * k, h * k; x = .01 + r.random() * (s.sw - .02 - a); y = .01 + r.random() * (s.sw - .02 - b); return x, y, x + a, y + b
    def box(s, mat, size, at=(0, 0, 0), r=(0, 0, 0), bev=0., skip='', face=None): # face={'x+': chart key}: that side shows a chart of its own
        h = np.asarray(size, float) / 2; R = rot(r); at = np.asarray(at, float); b = min(bev, h.min() * .98); sw = s.swatch(mat); sg = s.new(); T = lambda p: R @ np.asarray(p, float) + at; seed = len(s.F)
        for a in range(3):
            for g in (-1, 1):
                nm = 'xyz'[a] + '-+'[g > 0]
                if nm in skip: continue
                u, v = [(2, 1), (0, 2), (0, 1)][a]; e = np.zeros(3); e[a] = g; eu = np.zeros(3); ev = np.zeros(3); eu[u] = 1; ev[v] = 1
                if np.dot(np.cross(eu, ev), e) < 0: eu = -eu
                hu, hv = h[u] - b, h[v] - b; c = e * h[a]; fc = (face or {}).get(nm); x0, y0, x1, y1 = (0, 0, s.ch[fc]['w'], s.ch[fc]['h']) if fc else s.fit(2 * hu, 2 * hv, seed + a * 2 + g)
                s.grid([[T(c - eu * hu - ev * hv), T(c + eu * hu - ev * hv)], [T(c - eu * hu + ev * hv), T(c + eu * hu + ev * hv)]], [[(x0, y0), (x1, y0)], [(x0, y1), (x1, y1)]], fc or sw, sg)
        if b > 0:
            for a in range(3): # the edges along axis a
                u, v = (a + 1) % 3, (a + 2) % 3
                for gu in (-1, 1):
                    for gv in (-1, 1):
                        A = np.zeros(3); A[u] = gu * h[u]; A[v] = gv * (h[v] - b); B = np.zeros(3); B[u] = gu * (h[u] - b); B[v] = gv * h[v]; e = np.zeros(3); e[a] = h[a] - b
                        if any(('xyz'[q] + '-+'[g > 0]) in skip for q, g in ((u, gu), (v, gv))): continue
                        q = [A - e, A + e, B + e, B - e]; n = np.cross(q[1] - q[0], q[2] - q[0]); q = q if n @ (A + B) > 0 else q[::-1]; x0, y0, x1, y1 = s.fit(2 * (h[a] - b), b * 1.4, seed + a); q = [T(p) for p in q]; uv = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; s.tri(q[:3], uv[:3], sw, sg); s.tri([q[0], q[2], q[3]], [uv[0], uv[2], uv[3]], sw, sg)
            for i in range(8):
                g = np.array([1 if i >> k & 1 else -1 for k in range(3)]); q = []
                if any(('xyz'[k] + '-+'[int(g[k] > 0)]) in skip for k in range(3)): continue
                for k in range(3): p = g * (h - b); p[k] = g[k] * h[k]; q.append(p)
                if np.cross(q[1] - q[0], q[2] - q[0]) @ g < 0: q = q[::-1]
                s.tri([T(p) for p in q], [(.1, .1), (.11, .1), (.1, .11)], sw, sg)
    def lathe(s, mat, prof, at=(0, 0, 0), r=(0, 0, 0), n=16, ch=None, caps=False, arc=(0, 1)): # prof: (radius, y) upwards; turned about y. ch: chart as a disc seen from above
        R = rot(r); at = np.asarray(at, float); key = ch or s.swatch(mat); P = []; U = []; L = 0
        for i, (a, y) in enumerate(prof):
            if i: L += math.hypot(a - prof[i - 1][0], y - prof[i - 1][1])
            A = [2 * math.pi * (arc[0] + (arc[1] - arc[0]) * j / n) for j in range(n + 1)]; P.append([R @ np.array([a * math.cos(t), y, -a * math.sin(t)]) + at for t in A])
            if ch: w = s.ch[ch]['w'] / 2; U.append([(w + a * math.cos(t), w + a * math.sin(t)) for t in A])
            else: U.append([(.02 + (s.sw - .04) * j / n, .02 + min(L, s.sw - .04)) for j in range(n + 1)])
        s.grid(P, U, key)
    def cyl(s, mat, rad, h, at=(0, 0, 0), r=(0, 0, 0), n=12, r2=None, cap=True): # stands on y, centred
        r2 = rad if r2 is None else r2; s.lathe(mat, [(rad, -h / 2), (r2, h / 2)], at, r, n)
        if cap: s.lathe(mat, [(r2, h / 2), (0, h / 2)], at, r, n); s.lathe(mat, [(0, -h / 2), (rad, -h / 2)], at, r, n)
    def disc(s, ch, rad, at, r=(0, 0, 0), n=16): s.lathe(None, [(rad, 0), (0, 0)], at, r, n, ch=ch)
    def tube(s, mat, pts, rad, n=6, cap=True):
        pts = np.asarray(pts, float); P = []; U = []; ref = None; L = 0
        for i, p in enumerate(pts):
            t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); ref = (np.array([0, 1, 0.]) if abs(t[1]) < .9 else np.array([1, 0, 0.])) if ref is None else ref; a = np.cross(ref, t); a /= np.linalg.norm(a); b = np.cross(t, a); ref = b; L += np.linalg.norm(p - pts[i - 1]) if i else 0
            P.append([p + rad * (a * math.cos(-w) + b * math.sin(-w)) for w in np.linspace(0, 2 * math.pi, n + 1)][::-1]); U.append([(.02 + .1 * j / n, .02 + (L % 1e9) * min(1, (s.sw - .04) / max(np.linalg.norm(np.diff(pts, axis=0), axis=1).sum(), 1e-6))) for j in range(n + 1)])
        s.grid(P, U, s.swatch(mat))
        if cap:
            for q, g in ((P[0], 0), (P[-1], 1)):
                c = np.mean(q[:-1], 0)
                sg = s.new()
                for j in range(n): t = [q[j], q[j + 1], c] if g else [q[j + 1], q[j], c]; s.tri(t, [(.1, .1), (.12, .1), (.11, .12)], s.swatch(mat), sg)
    def mark(s): return len(s.F)
    def aim(s, m, P, away=0): # every face since mark m looks at point P (or at its own z along a line, when P's z is None)
        for i in range(m, len(s.F)):
            f = s.F[i]; c = f[1].mean(0); q = np.array([c[a] if P[a] is None else P[a] for a in range(3)], float); d = np.cross(f[1][1] - f[1][0], f[1][2] - f[1][0]) @ (q - c)
            if (d < 0) != bool(away): s.F[i] = (f[0], f[1][::-1], f[2][::-1], *f[3:])
    def copy(s, a, b, move=(0, 0, 0), turn=None, mirror=False, part=None): # the faces a..b again, somewhere else
        T = np.eye(3) if turn is None else rot(turn); m = np.array([-1, 1, 1.]) if mirror else np.ones(3); mp = {}
        for p, P, U, ch, sg in s.F[a:b]:
            if sg not in mp: mp[sg] = s.new()
            Q = (P * m) @ T.T + np.asarray(move, float); s.F.append((part or p, Q[::-1] if mirror else Q, U[::-1] if mirror else U, ch, mp[sg]))
    def tris(s, part=None): return sum(1 for f in s.F if part is None or f[0] == part)
    # ---- out
    def pack(s, size):
        g = 4
        def go(k):
            it = sorted(s.ch.items(), key=lambda q: -min(q[1]['h'], q[1]['w'] if 0 else 1e9) * q[1]['d']); x = y = g; row = 0; o = {}; q0 = getattr(s, 'keep', 0); sky = [(0, q0, q0), (q0, 0, size - q0)] if q0 else [(0, 0, size)] # keep: the upper left corner stays free for another model's picture
            for key, c in it:
                w, h = max(2, round(c['w'] * c['d'] * k)) + g, max(2, round(c['h'] * c['d'] * k)) + g; best = None
                for i in range(len(sky)): # skyline packing
                    X = sky[i][0]
                    if X + w > size: continue
                    Y = max(q[1] for q in sky if q[0] < X + w and q[0] + q[2] > X)
                    if Y + h <= size and (best is None or Y + h < best[0]): best = (Y + h, X, Y)
                if best is None: return None
                _, X, Y = best; o[key] = (X + g // 2, Y + g // 2, w - g, h - g); n = []
                for a, b, c_ in sky:
                    if a < X: n.append((a, b, min(c_, X - a)))
                    if a + c_ > X + w: q = max(a, X + w); n.append((q, b, a + c_ - q))
                n.append((X, Y + h, w)); sky = sorted(n)
            return o
        lo, hi, best = .02, 6, None
        for _ in range(22):
            k = (lo + hi) / 2; o = go(k)
            if o: best, lo = (o, k), k
            else: hi = k
        s.k = best[1]; return best[0]
    def ao(s, P, N, tree, n=40, far=1.6):
        from mathutils import Vector
        i = np.arange(n) + .5; ph = i * 2.399963; z = np.sqrt(1 - i / n); q = np.sqrt(i / n); D = np.stack([np.cos(ph) * q, np.sin(ph) * q, z], 1); out = np.ones(len(P))
        for a, (p, m) in enumerate(zip(P, N)):
            t = np.cross(m, [1, 0, 0] if abs(m[0]) < .8 else [0, 1, 0]); t /= np.linalg.norm(t) + 1e-9; W = D[:, :1] * t + D[:, 1:2] * np.cross(m, t) + D[:, 2:] * m; o = Vector(p + m * .012); c = 0.
            for d in W:
                h = tree.ray_cast(o, Vector(d), far)[3]
                if h is not None: c += 1 - (h / far) ** .7 * .9
                elif d[1] < 0 and p[1] / -d[1] < far: c += .7 * (1 - p[1] / -d[1] / far)
            out[a] = 1 - c / n
        return out
    def save(s, out, size=2048, far=1.6, png=False, aotex=True):
        import bpy
        from mathutils.bvhtree import BVHTree
        os.makedirs(out, exist_ok=True); at = s.pack(size); used = {f[3] for f in s.F}; print(s.name, 'faces', len(s.F), 'charts', len(at), 'scale %.2f' % s.k)
        V = np.concatenate([f[1] for f in s.F if not f[0].startswith('glass')]); O = np.concatenate([np.repeat([s.O.get(f[0], (0, 0, 0))], 3, 0) for f in s.F if not f[0].startswith('glass')]); tree = BVHTree.FromPolygons([tuple(p) for p in V + O], [(i, i + 1, i + 2) for i in range(0, len(V), 3)])
        C = np.zeros((size, size, 3)); R = np.ones((size, size)) * .6; M = np.zeros((size, size, 2)); Z = np.zeros((size, size)); mask = np.zeros((size, size), bool); NX = np.zeros((size, size, 2))
        for i, (key, (x, y, w, h)) in enumerate(at.items()):
            c = s.ch[key]; t = Tex(c['w'], c['h'], 1, 'void', 0); d = w / c['w']; t = Tex.__new__(Tex); t.w, t.h, t.d = c['w'], c['h'], d; t.W, t.H = w, h; t.U, v = np.meshgrid((np.arange(w) + .5) / w * t.w, (np.arange(h) + .5) / h * t.h); t.V = t.h - v; t.seed = i + 3; t.c = np.zeros((h, w, 3)); t.r = np.zeros((h, w)); t.m = np.zeros((h, w)); t.p = np.zeros((h, w)); t.z = np.zeros((h, w)); t.fill(c['mat'])
            if c['paint']: c['paint'](t)
            sl = np.s_[y:y + h, x:x + w]; C[sl] = np.clip(t.c, 0, 1); R[sl] = np.clip(t.r, .04, 1); M[sl] = np.stack([t.p, t.m], -1).clip(0, 1); mask[sl] = 1; gy, gx = np.gradient(t.z / 1000 * d) if min(w, h) > 2 else (t.z * 0, t.z * 0); NX[sl] = np.stack([-gx, gy], -1)
        # each face: weld and smooth
        parts = {}; big = {k for k, c in s.ch.items() if not k.startswith('~')}
        for nm in dict.fromkeys(f[0] for f in s.F):
            fs = [f for f in s.F if f[0] == nm]; P = np.array([f[1] for f in fs]); fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); un = fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-15); g = {}
            for i, f in enumerate(fs):
                for j in range(3): g.setdefault((f[4], *np.round(P[i, j] * 2e4).astype(int)), []).append(i)
            seen = {}; pos = []; nor = []; uv = []; idx = []
            for i, f in enumerate(fs):
                x, y, w, h = at[f[3]]; c = s.ch[f[3]]
                for j in range(3):
                    q = g[(f[4], *np.round(P[i, j] * 2e4).astype(int))]; m = sum((fn[a] for a in q if un[a] @ un[i] > .62), np.zeros(3)); m = m / (np.linalg.norm(m) + 1e-15); u = ((x + np.clip(f[2][j][0] / c['w'], 0, 1) * w) / size, 1 - (y + (1 - np.clip(f[2][j][1] / c['h'], 0, 1)) * h) / size)
                    k = (*np.round(P[i, j] * 2e4).astype(int), *np.round(m * 60).astype(int), round(u[0] * 8192), round(u[1] * 8192))
                    if k not in seen: seen[k] = len(pos); pos.append(P[i, j]); nor.append(m); uv.append(u)
                    idx.append(seen[k])
            pos, nor = np.array(pos), np.array(nor); a = np.ones(len(pos)) if nm.startswith('glass') else s.ao(pos + np.array(s.O.get(nm, (0, 0, 0))), nor, tree, far=far).clip(.22, 1); parts[nm] = dict(position=pos.round(5).ravel().tolist(), normal=nor.round(4).ravel().tolist(), uv=np.array(uv).round(6).ravel().tolist(), color=np.stack([a, a * 0, a * 0], 1).round(3).ravel().tolist(), index=idx); print('  %-9s %5d triangles %5d points' % (nm, len(idx) // 3, len(pos)))
        I = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True); q = lambda a: a[I[0], I[1]]; C, R, M, NX = q(C), q(R), q(M), q(NX); l = np.sqrt(1 + (NX ** 2).sum(-1)); n = NX / l[..., None] * .5 + .5; im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); e = 'png' if png else 'webp'; o = {} if png else dict(quality=93, method=5)
        im(C).save(f'{out}/{s.name}_c.{e}', **o); im(np.dstack([n, R])).save(f'{out}/{s.name}_n.{e}', **o); im(np.dstack([M, M[..., 0] * 0])).save(f'{out}/{s.name}_m.{e}', **o); return parts
def write(out, name, parts, **info): json.dump(dict(**info, name=name, texture=name, **parts), open(f'{out}/{name}.json', 'w'), separators=(',', ':')); print(name, sum(len(p['index']) for p in parts.values()) // 3, 'triangles in all')
