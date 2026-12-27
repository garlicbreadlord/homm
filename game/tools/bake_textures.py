#!/usr/bin/env python3
"""Bakes every texture of the town from height fields. Everything here is original and seamless.

Usage: python3 tools/bake_textures.py [layer ...]
Writes assets/tex/<layer>_c.webp (colour), <layer>_n.webp (R,G normal with +y up, B roughness)
and assets/tex/leaf_<name>.webp (RGBA cards, stem at the bottom centre). Needs numpy, scipy, pillow.
"""
import os, sys, zlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from scipy.spatial import cKDTree

S = 1024                      # working size, saved at half
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
Y, X = np.mgrid[0:S, 0:S].astype(np.float32)
R = np.random.default_rng(0)

# ---------- fields (all wrap around) ----------
def norm(a):
    a = a - a.mean(); return a / (a.std() + 1e-9)
def noise(beta=2., lo=1, hi=S, ax=1., ay=1.):
    """Spectral noise: power falls as f^-beta between lo and hi cycles per tile. ax>1 stretches along x."""
    fy = np.fft.fftfreq(S)[:, None] * S * (1 / ay); fx = np.fft.rfftfreq(S)[None] * S * ax
    f = np.hypot(fx, fy); f[0, 0] = 1
    amp = f ** (-beta / 2) * (f >= lo * .7) * np.exp(-(f / hi) ** 2); amp[0, 0] = 0
    return norm(np.fft.irfft2(np.fft.rfft2(R.standard_normal((S, S))) * amp, s=(S, S))).astype(np.float32)
def blur(a, s): return gaussian_filter(a, s, mode='wrap')
def samp(a, y, x): return map_coordinates(a, [y, x], order=1, mode='grid-wrap')
def warp(a, dx, dy): return samp(a, Y + dy, X + dx)
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t):
    if np.ndim(a) == 3 or np.ndim(b) == 3 or np.ndim(a) == 1 or np.ndim(b) == 1: t = np.asarray(t)[..., None]
    return a * (1 - t) + b * t
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def flat(h): return np.broadcast_to(rgb(h), (S, S, 3)).astype(np.float32).copy()
def shade(c, f): return c * np.asarray(f)[..., None]
def ramp(t, stops):
    t = np.clip(t, 0, 1); xs = [s[0] for s in stops]; cs = np.array([rgb(s[1]) for s in stops])
    return np.stack([np.interp(t, xs, cs[:, i]) for i in range(3)], -1).astype(np.float32)
def worley(n, jit=None):
    p = R.random((n, 2)) * S if jit is None else jit
    d, i = cKDTree(p, boxsize=S).query(np.stack([Y.ravel(), X.ravel()], 1) % S, k=2)
    return d[:, 0].reshape(S, S).astype(np.float32), d[:, 1].reshape(S, S).astype(np.float32), i[:, 0].reshape(S, S), p

class Pile:
    """Drops small shapes on a surface, highest on top, wrapping at the edges."""
    def __init__(s, H, wrap=True):
        s.H = H.copy(); s.wrap = wrap; s.id = np.full((S, S), -1, np.int32)
        s.u = np.zeros((S, S), np.float32); s.v = s.u.copy(); s.a = s.u.copy(); s.n = 0
    def drop(s, cx, cy, ang, L, W, fn, lift=0., ride=.5):
        r = int(np.hypot(L, W)) + 2; x0, y0 = int(cx), int(cy)
        yy, xx = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32); yy -= cy - y0; xx -= cx - x0
        c, q = np.cos(ang), np.sin(ang); u = (xx * c + yy * q) / L; v = (-xx * q + yy * c) / W
        iy, ix = np.arange(y0 - r, y0 + r + 1), np.arange(x0 - r, x0 + r + 1)
        if not s.wrap:
            ky, kx = (iy >= 0) & (iy < S), (ix >= 0) & (ix < S)
            if not ky.any() or not kx.any(): return
            iy, ix, u, v = iy[ky], ix[kx], u[ky][:, kx], v[ky][:, kx]
        g = np.ix_(iy % S, ix % S); h, m = fn(u, v); base = s.H[g]
        if not (m > 0).any(): return
        top = h + lift + ride * base[m > 0].mean() + (1 - ride) * base
        k = (m > 0) & (top > base)
        for arr, val in ((s.H, top), (s.u, u), (s.v, v), (s.a, m)):
            t = arr[g]; t[k] = val[k]; arr[g] = t
        t = s.id[g]; t[k] = s.n; s.id[g] = t; s.n += 1

def pebble(p=2.4, e=.12, seed=None):
    a = R.random(4) * 6.28; k = R.random(4) * e
    def f(u, v):
        t = np.arctan2(v, u); r = (np.abs(u) ** p + np.abs(v) ** p) ** (1 / p)
        r = r * (1 + k[0] * np.sin(2 * t + a[0]) + k[1] * np.sin(3 * t + a[1]) + k[2] * np.sin(5 * t + a[2]))
        return np.sqrt(np.clip(1 - r * r, 0, 1)), (r < 1).astype(np.float32)
    return f
def leaf_shape(curl=.5, lobes=0, sharp=1.):
    k = R.random() * 6.28
    def f(u, v):
        w = np.clip(1 - np.abs(u) ** 1.7, 0, 1) ** sharp * (1 - .25 * u)
        if lobes: w = w * (.62 + .38 * np.abs(np.sin((u + 1) * lobes * 1.57)))
        m = (np.abs(v) < w) & (np.abs(u) < 1)
        h = curl * (v * v * .8 + .35 * np.sin(u * 2.5 + k)) - .12 * np.exp(-(v / .05) ** 2) + .05 * np.sin((u * 1.0 + np.abs(v) * .9) * 26)
        return h, m.astype(np.float32)
    return f
def rod(u, v):
    return np.sqrt(np.clip(1 - v * v, 0, 1)), ((np.abs(v) < 1) & (np.abs(u) < 1)).astype(np.float32)
def blade(bend):
    def f(u, v):
        vv = v - bend * (u * u) * 6; w = np.clip(1 - ((u + 1) / 2) ** 2, 0, 1)
        return .6 * (1 - np.abs(vv) / np.maximum(w, .01)) * .6 + .3 * u, ((np.abs(vv) < w) & (np.abs(u) < 1)).astype(np.float32)
    return f

# ---------- output ----------
def half(a): return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
def flatten(c, k=.85):
    """Takes out variation wider than about a sixth of the tile, which is what the eye picks up as repeats. The macro map puts it back."""
    s = c.reshape(64, 16, 64, 16, 3).mean((1, 3)); s = gaussian_filter(s, (9, 9, 0), mode='wrap'); s = np.dstack([samp(s[..., i], (Y - 7.5) / 16, (X - 7.5) / 16) for i in range(3)])
    return c - (s - c.mean((0, 1))) * k
def save(name, col, H, rough, bump=1., ao=.5, tint=False, aor=10, q=80, sat=1., con=.82, flat_=.85):
    """H is a height in working pixels; col is sRGB 0..1."""
    H = np.asarray(H, np.float32)
    cav = np.clip(1 + ao * ((H - blur(H, aor)) * .16 + (H - blur(H, 2.5)) * .28), .28, 1.22)
    col = np.clip(flatten(shade(col, cav), flat_), 0, 1)
    if tint:                                  # headroom, so a white piece never clips
        col = np.clip(.72 + (col - col.mean()) * con, 0, 1); g = col.mean(-1, keepdims=True); col = g + (col - g) * sat
        for _ in range(4): col = np.clip(col * (.72 / col.mean()), 0, 1)
    dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 * bump; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 * bump
    n = np.stack([-dx, dy, np.ones_like(dx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); n = half(n)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    rough = np.clip(np.broadcast_to(rough, (S, S)), .04, 1)
    o = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, half(rough)])
    w = lambda a, f, qq: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, f), quality=qq, method=6)
    w(half(col), name + '_c.webp', q); w(o, name + '_n.webp', 74)

# ---------- wood ----------
def grain(F=22, knots=4, wav=2.2, fine=1.):
    """Long-grain board running along x. Returns ring 0..1 (1 = dark late wood), fibre noise, knot mask."""
    ph = Y / S * F + wav * noise(3.2, 1, 12, ax=5) + .35 * noise(2, 4, 60, ax=9)
    kn = np.zeros((S, S), np.float32)
    for _ in range(knots):
        cx, cy, r = R.random() * S, R.random() * S, 9 + R.random() * 15
        dx = (X - cx + S / 2) % S - S / 2; dy = (Y - cy + S / 2) % S - S / 2
        d = np.hypot(dx / 1.5, dy) / r
        ph += (2.6 + R.random() * 1.6) * np.exp(-(dx / (r * 5)) ** 2 - (dy / (r * 2.1)) ** 2) * np.sign(R.random() - .5)
        ph += 3.0 * np.exp(-d * d * .8); kn = np.maximum(kn, ss(1.25, .7, d))
    f = ph % 1.; ring = ss(0, .75, f) * ss(1., .9, f)
    fib = noise(1.0, 20, 480, ax=34) * .6 + noise(1.4, 6, 160, ax=16) * .4
    return ring, fib * fine, kn
def planks(rows, lens=(.5, 1.), gap=2.2, stagger=True):
    """Horizontal boards. Returns id, distance to board edge (px), x and y offsets that pick each board's piece of grain."""
    h = S / rows; r = np.floor(Y / h).astype(int); yl = Y - r * h
    ids = np.zeros((S, S), np.int32); ed = np.minimum(yl, h - yl); n = 0; ex = np.full((S, S), 1e3, np.float32)
    for k in range(rows):
        cuts = [0.] if not stagger else [R.random() * S]
        if stagger and lens[0] < 1:
            cuts = [cuts[0], cuts[0] + S * (.35 + .3 * R.random())]
        m = r == k; xs = X[m]; best = np.full(xs.shape, 1e3, np.float32); idd = np.zeros(xs.shape, int)
        if stagger:
            c = np.sort(np.array(cuts) % S)
            idd = np.searchsorted(c, xs) % len(c)
            for q in c: best = np.minimum(best, np.abs((xs - q + S / 2) % S - S / 2))
        ids[m] = n + idd; ex[m] = best; n += len(cuts)
    return ids, np.minimum(ed, ex), n, yl / h, r
def per(ids, n, lo=0., hi=1.): return (lo + (hi - lo) * R.random(n))[ids].astype(np.float32)
def boardgrain(ids, n, **k):
    ring, fib, kn = grain(**k); oy = R.integers(0, S, n)[ids]; ox = R.integers(0, S, n)[ids]
    yy = (Y.astype(int) + oy) % S; xx = (X.astype(int) + ox) % S
    return ring[yy, xx], fib[yy, xx], kn[yy, xx]
def nails(pts, r=4.5):
    d = np.full((S, S), 1e3, np.float32)
    for x, y in pts: d = np.minimum(d, np.hypot((X - x + S / 2) % S - S / 2, (Y - y + S / 2) % S - S / 2))
    return ss(r, r - 1.6, d), d
def rust_streak(pts, L=60, w=5):
    a = np.zeros((S, S), np.float32)
    for x, y in pts:
        dx = (X - x + S / 2) % S - S / 2; dy = (Y - y) % S; l = L * (.5 + R.random())
        a = np.maximum(a, np.exp(-(dx / w) ** 2) * np.exp(-dy / l) * (dy < S * .4) * (.4 + .6 * R.random()))
    return a
T = lambda a: np.swapaxes(a, 0, 1)

# ---------- ground ----------
def g_forest(moss=.35, leaves=900, name='forest_floor', green=.92):
    base = noise(2.6, 2, 90) * 5; H = base + noise(1.2, 60, 500) * 1.1
    P = Pile(H); kind = []
    for _ in range(300):
        s = 3 + R.random() ** 3 * 10; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, s * (.6 + .35 * R.random()), lambda u, v, f=pebble(): (f(u, v)[0] * s * .55, f(u, v)[1]), -1); kind.append(0)
    for _ in range(leaves):
        s = 12 + R.random() * 16; f = leaf_shape(.5 + R.random() * .9, R.choice([0, 0, 3, 4])); P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, s * (.42 + .25 * R.random()), lambda u, v, f=f: ((lambda q: (q[0] * 5 + 1.5, q[1]))(f(u, v))), .4, .75); kind.append(1)
    for _ in range(520):
        s = 14 + R.random() * 26; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, 1.1, lambda u, v: (rod(u, v)[0] * 1.4 + .5, rod(u, v)[1]), .8, .8); kind.append(3)
    for _ in range(46):
        s = 25 + R.random() ** 2 * 60; w = 2 + R.random() * 2.6; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, w, lambda u, v: (rod(u, v + .8 / w * np.sin(u * 5))[0] * w * 1.3, rod(u, v)[1]), .6, .85); kind.append(2)
    kind = np.array(kind + [-1]); K = kind[P.id]; n = P.n + 1
    r1, r2 = per(P.id, n), per(P.id, n)
    soil = ramp(.5 + .2 * noise(1.6, 4, 400), [(0, '#352a1e'), (.5, '#55432f'), (1, '#7a654a')])
    leaf = ramp(r1, [(0, '#5c4227'), (.35, '#7b5d38'), (.6, '#977847'), (.85, '#85583a'), (1, '#b09a68')])
    leaf = shade(leaf, .84 + .26 * r2 + .08 * noise(1.5, 20, 400)); leaf = mix(leaf, leaf * 1.25, .5 * np.exp(-(P.v / .07) ** 2))
    leaf = mix(leaf, leaf * .68, ss(.4, 1.4, noise(1.7, 12, 200)))
    stone = shade(ramp(r1, [(0, '#77726a'), (.5, '#928c82'), (1, '#a69d8c')]), .9 + .08 * noise(1.2, 40, 500))
    twig = shade(ramp(r1, [(0, '#5a4633'), (1, '#8f7a60')]), .85 + .14 * noise(1, 60, 500)); needle = ramp(r1, [(0, '#7d5830'), (1, '#b18a52')])
    c = soil
    for k, q in ((0, stone), (1, leaf), (2, twig), (3, needle)): c = np.where((K == k)[..., None], q, c)
    mm = ss(.35, 1.2, noise(2.2, 5, 70) + .35 * noise(1, 30, 300) - .02 * (P.H - blur(P.H, 30)) + moss * 2 - 1.1)
    fz = noise(.6, 90, 512); mc = ramp(.5 + .22 * fz + .12 * noise(2, 5, 60), [(0, '#2a3812'), (.45, '#4d6326'), (.8, '#728636'), (1, '#98a850')])
    c = mix(c, mc, mm * green); H = P.H + mm * (fz * .8 + 1.5)
    return c, H, np.where(K == 1, .72, .9) * (1 - mm) + mm * .95
def t_forest_floor(): save('forest_floor', *g_forest(.22), bump=.6, ao=.7, q=80)
def t_litter(): save('litter', *g_forest(-.25, 2600), bump=.6, ao=.75, q=78)
def t_grass_ground():
    # a mown lawn: short dense blades with a little clover, thatch and soil showing between
    H = noise(2.2, 5, 90) * 2.5 + noise(1, 60, 500); P = Pile(H); kind = []
    for k in range(17000):
        cl = k > 16850; L = (5 + R.random() * 3) if cl else 9 + R.random() * 15; a = R.random() * 6.3
        if cl: P.drop(R.random() * S, R.random() * S, a, L, L * .85, lambda u, v: (.5 * (1 - u * u - v * v) * 3 + 6, (u * u + v * v < 1).astype(np.float32)), R.random() * 4, .9)
        else: P.drop(R.random() * S, R.random() * S, a, L, 1.35 + R.random() * .9, lambda u, v, f=blade((R.random() - .5) * .9): ((lambda q: (q[0] * 4 + 1.5, q[1]))(f(u, v))), R.random() * 5 * (k / 17000), .55)
        kind.append(cl)
    n = P.n + 1; kind = np.array(kind + [False])[P.id]; r1 = per(P.id, n); r3 = per(P.id, n)
    g = ramp(r1 * .75 + .1 + .12 * P.u, [(0, '#4c6a28'), (.4, '#5f7e32'), (.75, '#738f40'), (1, '#90a657')]); d = ramp(r1, [(0, '#93834e'), (1, '#c0ae78')])
    g = np.where((r3 > .93)[..., None], d, g); g = np.where(kind[..., None], ramp(.5 + r1 * .5 - .3 * np.exp(-(np.hypot(P.u, P.v) - .55) ** 2 * 30), [(0, '#4a7030'), (1, '#6d9446')]), g)
    g = shade(g, .9 + .14 * np.clip(P.u, -1, 1)); soil = ramp(.5 + .2 * noise(1.4, 8, 400), [(0, '#4b4a26'), (1, '#726c3c')]); c = np.where((P.id >= 0)[..., None], g, soil)
    dep = ss(-6, 4, P.H - blur(P.H, 9)); c = shade(c, .78 + .25 * dep)
    save('grass_ground', c, P.H, .82, .4, .16, q=76, flat_=1.)
def t_dirt():
    H = noise(2.2, 4, 200) * 4 + noise(1.5, 40, 500) * .45; P = Pile(H)
    for _ in range(1500):
        s = 1.6 + R.random() ** 4 * 11; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, s * (.6 + .35 * R.random()), lambda u, v, f=pebble(): (f(u, v)[0] * s * .5, f(u, v)[1]), -s * .12)
    st = P.id >= 0; r1 = per(P.id, P.n + 1)
    c = ramp(.5 + .13 * noise(2, 5, 60) + .05 * noise(1, 60, 500), [(0, '#77654f'), (.5, '#8f7c64'), (1, '#a99680')]); damp = ss(.5, 1.6, noise(2.4, 4, 24)); c = shade(c, 1 - .14 * damp)
    sc = shade(ramp(r1, [(0, '#857a6c'), (.6, '#a39889'), (1, '#beae96')]), .92 + .07 * noise(1, 50, 500)); c = np.where(st[..., None], sc, c)
    save('dirt', c, P.H, np.where(st, .8, .95 - .1 * damp), .7, .35)
def t_gravel():
    P = Pile(noise(2, 3, 100) * 3 + noise(1, 60, 500) * .8)
    for k in range(6200):
        s = 6 + R.random() ** 2.2 * 12 if k < 2600 else 3.5 + R.random() * 5; w = s * (.58 + .38 * R.random()); f = pebble(2 + R.random() * 1.3, .13)
        P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, w, lambda u, v, f=f, s=s: (f(u, v)[0] * s * .62, f(u, v)[1]), -s * .22, .75)
    n = P.n + 1; r1, r2, r3 = per(P.id, n), per(P.id, n), per(P.id, n)
    c = ramp(r1, [(0, '#7c7974'), (.3, '#97938c'), (.55, '#aca69c'), (.75, '#a08e78'), (.9, '#bdb3a4'), (1, '#d3ccbe')])
    vein = np.exp(-(noise(2.2, 4, 60) / .1) ** 2) * (r3 > .75); c = shade(c, .86 + .2 * r2 + .04 * noise(1.2, 40, 400) + .16 * vein)
    dirt = ramp(.5 + .2 * noise(1.4, 10, 400), [(0, '#5d5142'), (1, '#8d7e68')]); lo = ss(2.5, -4, P.H - blur(P.H, 16)); c = mix(c, dirt, np.where(P.id < 0, 1, lo * .7))
    save('gravel', c, P.H, .86 - .08 * r2 + .08 * lo, .5, .7, aor=8)
def t_asphalt():
    # sun-bleached: the binder has worn off the top of the stones; hairline cracks, two of them sealed
    N = 21000; d1, d2, i, _ = worley(N); st = ss(0, 1.3, (d2 - d1) - .7); tone = per(i, N); stone = st * ss(.12, .75, tone + .05 * noise(2, 6, 40))
    H = noise(2.2, 5, 60) * .8 + stone * 1.3 * (.5 + .5 * tone) + noise(1, 90, 500) * .3
    c = ramp(.5 + .1 * noise(1, 40, 500) + .06 * noise(1.8, 6, 60), [(0, '#4b4a49'), (.5, '#5d5c5a'), (1, '#737170')]); ag = ramp(per(i, N), [(0, '#676561'), (.5, '#827f79'), (.8, '#97907f'), (.93, '#aaa498'), (1, '#c6c0b4')]); c = mix(c, ag, stone * .6)
    e1, e2, _, _ = worley(5); wx, wy = noise(2.1, 3, 90) * 15, noise(2.1, 3, 90) * 15; e = warp(e2 - e1, wx, wy); crack = ss(2.6, .8, e) * ss(-.2, .7, noise(2.2, 2, 8)); seal = ss(8, 5.5, e + noise(2, 6, 80) * 1.6) * ss(.55, .85, noise(2.2, 2, 6))
    c = mix(c, flat('#3f3e3d'), np.clip(seal * .16, 0, 1)); c = mix(c, flat('#45433f'), crack * (1 - seal) * .28)
    save('asphalt', c, H * (1 - .3 * seal) + seal * .3 - crack * (1 - seal) * 1.4, .9 - .06 * stone - .2 * seal, .7, .35, q=80)
def t_road_paint():
    d1, d2, i, _ = worley(9000); st = ss(0, 1.5, d2 - d1); hi = st * per(i, 9000); wear = ss(1.25, 1.6, noise(1.6, 8, 260) + .7 * hi); c = shade(cleanpaint(.55, .03, .02), 1 - .05 * (1 - st)); c = mix(c, flat('#8b8984'), wear * .8); e1, e2, _, _ = worley(30); c = shade(c, 1 - .25 * ss(2, .7, warp(e2 - e1, noise(2, 4, 90) * 10, noise(2, 4, 90) * 10))); save('road_paint', c, hi * 1.1 - wear * .8, .62 + .25 * wear, .8, .3, True, con=.95)
def t_sidewalk():
    g = S / 2; jx = np.minimum(X % g, g - X % g); jy = np.minimum(Y % g, g - Y % g); j = np.minimum(jx, jy) + noise(1.6, 20, 200) * .5; sl = (X // g + 2 * (Y // g)).astype(int)
    joint = ss(4, 2, j); bev = ss(12, 4, j); trowel = ss(30, 27, j); tone = np.array([.985, 1.015, 1.005, .99])[sl]; broom = noise(.9, 50, 512, ax=30); sand = noise(.4, 120, 512)
    pits = ss(2.2, 2.9, noise(.8, 60, 260)); H = broom * .2 * (1 - trowel) - bev * 1.5 - joint * 4 + sand * .3 - pits * 1.4
    c = ramp(.55 + .06 * noise(1.7, 6, 80) + .06 * sand + .025 * broom * (1 - trowel), [(0, '#9b968c'), (.5, '#b7b2a8'), (1, '#d2cec4')]); c = shade(c, tone); c = shade(c, 1 - .1 * pits)
    c = mix(c, flat('#7d766a'), joint * .7); c = mix(c, flat('#6c7748'), joint * ss(.5, 1.4, noise(1.8, 5, 60)) * .7); c = shade(c, 1 - .05 * ss(40, 4, j))
    save('sidewalk', c, H, .88 + .05 * joint, .75, .15, q=82)

# ---------- walls ----------
def paint_over(ring, fib, kn, chip, base_wood=('#5b4a38', '#8d7458', '#a99274'), grey=.3):
    """Old paint over bare wood. chip = 1 where the paint has gone."""
    w = ramp(.62 - .42 * ring + .1 * fib - .5 * kn, [(0, base_wood[0]), (.5, base_wood[1]), (1, base_wood[2])]); g = w.mean(-1, keepdims=True); return w * (1 - grey) + g * grey
def chipmask(edge, amt, ax=5, soft=.12):
    n = noise(1.9, 5, 260, ax=ax) + .45 * noise(1., 40, 400, ax=ax) + .55 * noise(3, 1, 7) + edge
    return ss(amt, amt + soft, n)
def cleanpaint(lo=.5, a=.03, b=.03, ax=1.):
    return ramp(lo + a * noise(1.6, 6, 120, ax=ax) + b * noise(.8, 60, 512), [(0, '#cfcdc8'), (.5, '#dbd9d5'), (1, '#e7e6e3')])
def t_clapboard():
    rows = 10; ids, ed, n, v, r = planks(rows); ring, fib, kn = boardgrain(ids, n, F=20, knots=3); h = S / rows; yy = v * h
    butt = ss(1.7, .5, np.abs(ed) + 99 * ((yy < 3) | (yy > h - 3))) * np.isin(ids, (1, 5, 8, 12, 17)); under = ss(10, 0, yy); low = ss(.8, 1, v); brush = noise(.9, 40, 512, ax=30)
    c = shade(cleanpaint(), per(ids, n, .982, 1.012) * (1 + .007 * fib + .006 * brush - .006 * ring)); w = low * ss(.4, 2., noise(1.7, 5, 200, ax=3)); c = mix(c, flat('#b9b1a2'), w * .3 + under * .14)
    pts = [((x + .5) * S / 4 + R.normal() * 5, (k + .84) * h) for k in range(rows) for x in range(4)]; nl, _ = nails(pts, 3.6); c = shade(c, (1 - .6 * ss(2.8, .2, yy)) * (1 - .26 * ss(12, 0, yy)) * (1 - .22 * butt) * (1 - .05 * nl))
    save('clapboard', c, v * 7.5 + fib * .1 + ring * .08 + brush * .06 - butt * 2 - nl * .4, .54 + .08 * w + .03 * brush, .9, .15, True, con=1.)
def t_vinyl():
    rows = 16; h = S / rows; r = (Y // h).astype(int); yy = Y - r * h; v = yy / h; pair = r % 2; emb = noise(1.3, 10, 300, ax=16); lock = ss(2.6, .4, yy) * np.where(pair == 0, 1, .55); x0 = R.random(rows // 2) * S; e = np.abs((X - x0[r // 2] + S / 2) % S - S / 2)
    seam = ss(1.8, .6, e); c = shade(cleanpaint(.5, .012, .008), (1 + .006 * emb) * (1 - .55 * lock) * (1 - .22 * ss(9, 0, yy)) * (1 - .14 * seam))
    save('vinyl', c, v * np.where(pair == 0, 6, 5) + (1 - np.cos(v * np.pi)) * .8 + emb * .07 + (e < 1e3) * ss(-1, 1, (X - x0[r // 2] + S / 2) % S - S / 2) * .8 * ss(60, 40, e), .46 + .02 * emb, .9, .12, True, con=1.)
def t_shingle_wall():
    rows = 12; h = S / rows; r = np.floor(Y / h).astype(int); ids = np.zeros((S, S), int); ex = np.full((S, S), 99., np.float32); n = 0
    for k in range(rows):
        cs = [0.]
        while cs[-1] < S - 60: cs.append(cs[-1] + 34 + R.random() * 62)
        c = np.array(cs[:-1]) + R.random() * 60; c %= S; c.sort(); m = r == k; xs = X[m]; j = np.searchsorted(c, xs) % len(c); ids[m] = n + j; b = np.full(xs.shape, 99., np.float32)
        for q in c: b = np.minimum(b, np.abs((xs - q + S / 2) % S - S / 2))
        ex[m] = b; n += len(c)
    yl = Y - r * h; low = per(ids, n, -2.5, 1.5) + noise(1.5, 20, 200) * .4; v = yl / h; past = yl > h - 3 + low; ring, fib, kn = [T(a) for a in grain(26, 1)]; oy, ox = R.integers(0, S, n)[ids], R.integers(0, S, n)[ids]
    g = lambda a: a[(Y.astype(int) + oy) % S, (X.astype(int) + ox) % S]; ring, fib = g(ring), g(fib); gap = ss(2.6, 1., ex)
    c = ramp(.6 - .1 * ring + .06 * fib, [(0, '#aaa297'), (.5, '#c4bcb1'), (1, '#ded7cd')]); c = shade(c, per(ids, n, .9, 1.06)); c = mix(c, c * np.array([1.04, .98, .9], np.float32), per(ids, n) * .6)
    shd = ss(9, 0, yl); c = shade(c, (1 - .62 * gap) * (1 - .4 * shd) * np.where(past, .5, 1))
    save('shingle_wall', c, v * 8 + per(ids, n, -.8, .8) + fib * .35 - ring * .25 - gap * 5 - past * 5, .8, .8, .3, True, sat=.7, con=.95)
def t_board_batten():
    n = 4; w = S / n; bid = (X // w).astype(int); xl = X - bid * w; ring, fib, kn = [T(a) for a in grain(16, 3)]; oy = (R.integers(0, S, n)[bid] + Y.astype(int)) % S; ix = X.astype(int); ring, fib = ring[oy, ix], fib[oy, ix]
    d = np.abs(xl - w / 2); bat = ss(30, 27.5, d); foot = ss(38, 29, d) * (1 - bat); brush = T(noise(.9, 40, 512, ax=30)); pts = [((k + .5) * w, y) for k in range(n) for y in (128, 384, 640, 896)]; nl, _ = nails(pts, 4)
    c = shade(cleanpaint(), (1 + .008 * fib + .006 * brush + .006 * (bid % 2)) * (1 - .3 * foot) * (1 - .08 * nl)); save('board_batten', c, bat * 11 + fib * .12 + ring * .1 + brush * .06 - nl * .5, .54 + .03 * brush, .8, .2, True, con=1.)
def bricks(rows, cols, mort, wob=1.6, sq=5, round_=5.):
    bh, bw = S / rows, S / cols; wx, wy = noise(2, 6, 120) * wob, noise(2, 6, 120) * wob; y = Y + wy; r = np.floor(y / bh).astype(int)
    x = X + wx + (r % 2) * bw / 2; cidx = np.floor(x / bw).astype(int); ids = (r % rows) * cols + cidx % cols; n = rows * cols
    dx = np.abs((x % bw) - bw / 2); dy = np.abs((y % bh) - bh / 2); a = bw / 2 - mort - per(ids, n, 0, 1.6); b = bh / 2 - mort - per(ids, n, 0, 1.4)
    qx, qy = np.maximum(dx - a + round_, 0), np.maximum(dy - b + round_, 0); d = round_ - np.hypot(qx, qy) + np.minimum(np.maximum(dx - a, dy - b) + round_, 0) * 0
    d = np.where((qx == 0) & (qy == 0), round_ + np.minimum(a - round_ - dx, b - round_ - dy), d); return ids, n, d
def t_brick():
    ids, n, d = bricks(20, 8, 2.9, wob=.9, round_=4.); chipn = noise(1.7, 12, 260); d = d - ss(1.3, 2.6, chipn) * 4 * ss(12, 0, d); face = ss(-.4, 1.8, d); rough = noise(1.3, 24, 500); sand = noise(.4, 150, 512)
    t = per(ids, n); hue = per(ids, n); c = ramp(np.clip(t * .7 + .15 + .05 * rough, 0, 1), [(0, '#9c8a80'), (.35, '#b6a398'), (.7, '#c9b7ab'), (1, '#dccdc0')]); c = shade(c, 1 - .16 * ss(.8, .95, hue)); c = mix(c, c * np.array([1.09, .94, .84], np.float32), per(ids, n) * .75); c = mix(c, c * np.array([.95, 1., 1.06], np.float32), ss(.7, 1, per(ids, n)) * .7)
    pits = ss(2.2, 2.8, noise(1.2, 30, 220)); streak = ss(.4, 1.6, noise(1.4, 14, 160, ax=3) + per(ids, n, -.6, .6)); c = shade(c, 1 - .16 * pits - .08 * streak + .02 * sand); m = shade(ramp(.5 + .1 * noise(1.5, 8, 200), [(0, '#9d9d9d'), (1, '#b6b6b6')]), .97 + .04 * sand); c = mix(c, c * np.array([1.05, .985, .93], np.float32), 1.); c = mix(m, c, face)
    save('brick', c, face * 4.6 + per(ids, n, -.7, .7) * face + blur(rough, 1.5) * .35 * face - pits * 1. * face + (1 - face) * (sand * .4 + noise(1.6, 10, 100) * .5), .86 + .06 * (1 - face), .75, .28, True, q=82, sat=.85, con=1.)
def t_cinder():
    ids, n, d = bricks(8, 4, 4.5, wob=.5, round_=4.); face = ss(-1.2, 2.5, d); po = noise(1.1, 40, 300); pore = ss(1.5, 2.3, po); sand = noise(.5, 100, 512); c = shade(cleanpaint(.5, .03, .02), per(ids, n, .985, 1.012) * (1 - .1 * (1 - face)) * (1 - .09 * pore) + .008 * sand); save('cinder', c, face * 3.2 - pore * 1.3 * face + sand * .3 + per(ids, n, -.3, .3) * face, .62 + .1 * pore, .75, .25, True, con=1.)
def t_stone():
    hs = [150, 110, 190, 130, 170, 120, 154]; ys = np.cumsum([0] + hs); ids = np.zeros((S, S), int); d = np.full((S, S), 99., np.float32); n = 0
    wx, wy = noise(2, 5, 90) * 3, noise(2, 5, 90) * 3; yy, xx = (Y + wy) % S, (X + wx) % S
    for k, h in enumerate(hs):
        m = (yy >= ys[k]) & (yy < ys[k + 1]); cs = [R.random() * 90]
        while cs[-1] < S - 170 + cs[0]: cs.append(cs[-1] + 120 + R.random() * 170)
        c = np.array(cs[:-1] if S + cs[0] - cs[-1] < 90 else cs); xs = xx[m]; b = np.full(xs.shape, 999., np.float32)
        for q in c: b = np.minimum(b, np.abs((xs - q + S / 2) % S - S / 2))
        ids[m] = n + np.searchsorted(np.sort(c), xs) % len(c); y = yy[m]; e = np.minimum(b, np.minimum(y - ys[k], ys[k + 1] - y)); d[m] = e; n += len(c)
    d -= 5 + noise(1.8, 10, 200) * 1.4; face = ss(-1, 4, d); f1, f2, i, _ = worley(420); facet = blur(per(i, 420, -1, 1), 5); r = noise(1.7, 6, 300); tilt = per(ids, n, -.02, .02) * (X % 200) + per(ids, n, -2, 2)
    H = face * (8 + facet * 2.8 + blur(r, 1.6) * 1.6 + ss(0, 40, d) * 4) + tilt * face + (1 - face) * noise(.6, 60, 500) * .5
    c = ramp(per(ids, n) * .6 + .2 + .05 * r + .04 * facet, [(0, '#a79f92'), (.4, '#bcb4a6'), (.7, '#cdc3b2'), (1, '#dcd5c9')]); c = shade(c, 1 + .035 * noise(.8, 60, 500)); m = shade(flat('#b8b1a4'), .95 + .04 * noise(.5, 100, 512)); c = mix(m, c, face); save('stone', c, H, .88, .65, .22, True, sat=.7)
def t_stucco():
    # sand finish floated by hand: short overlapping arcs from the trowel
    P = Pile(np.zeros((S, S), np.float32))
    for _ in range(420):
        L = 60 + R.random() * 90; W = 24 + R.random() * 30; k = R.random() * .5 - .25
        P.drop(R.random() * S, R.random() * S, R.random() * 6.3, L, W, lambda u, v, k=k: (1.4 * ss(.75, 1., np.abs(v + k * u * u)) + .5 * u, ss(1., .97, np.maximum(np.abs(u), np.abs(v + k * u * u)))), .1, .97)
    tr = blur(P.H - blur(P.H, 30), 1.3); sand = noise(.6, 90, 512); mid = noise(1.4, 16, 160); c = shade(cleanpaint(.5, .05, .0), 1 + .018 * sand + .012 * tr + .008 * mid); save('stucco', c, tr * .8 + sand * .34 + mid * .5, .9, .7, .25, True, aor=6, con=1.)
def t_concrete():
    bug = ss(2.35, 2.8, noise(1.2, 30, 170)); sp = noise(.7, 80, 512); cl = noise(1.9, 5, 80); H = noise(2, 6, 60) * .8 + sp * .3 - bug * 2.4; c = ramp(.52 + .09 * cl + .04 * sp, [(0, '#a3a09a'), (.5, '#bfbdb7'), (1, '#dad8d2')]); c = shade(c, 1 - .22 * bug); save('concrete', c, H, .86, .7, .3, True, con=.95)
def t_log():
    n = 6; h = S / n; b = (Y // h).astype(int); t = (Y - b * h) / h * 2 - 1; t += noise(3, 1, 5, ax=4) * .035; prof = np.sqrt(np.clip(1 - (t * .97) ** 2, 0, 1)); ring, fib, kn = grain(34, 9, wav=1.5)
    ox = (R.integers(0, S, n)[b] + X.astype(int)) % S; oy = Y.astype(int); ring, fib, kn = ring[oy, ox], fib[oy, ox], kn[oy, ox]
    chk = ss(2.0, 2.4, noise(1.5, 7, 160, ax=20) + .4 * (1 - np.abs(t))); chink = ss(.86, .95, np.abs(t))
    c = ramp(.62 - .3 * ring + .12 * fib - .5 * kn, [(0, '#5f5042'), (.45, '#94826d'), (1, '#c4b5a0')]); c = shade(c, R.uniform(.86, 1.08, n)[b] * (.55 + .45 * prof ** .5)); c = shade(c, 1 - .45 * chk)
    c = mix(c, shade(flat('#c4bcab'), .8 + .08 * noise(.8, 50, 500)), chink * .85); w = ss(.4, 2, noise(2.4, 2, 40, ax=2)); g = c.mean(-1, keepdims=True); c = mix(c, np.repeat(g, 3, -1) * .98, w * .25)
    save('log', c, prof * 46 * .55 + fib * .5 - ring * .5 - chk * 4 + kn * 1.5 + chink * noise(1, 40, 400) * .8, .8, .8, .25, True, sat=.5)
def t_corrugated():
    n = 16; w = np.cos(X / S * n * 2 * np.pi); seam = ss(4, 1.2, np.abs(Y - 610) + noise(2, 4, 40) * .4); pts = [((k * 2) * S / n, y) for k in range(n // 2) for y in (70, 330, 636, 850)]; nl, nd = nails(pts, 6); run = T(noise(1.4, 6, 200, ax=16)); rs = rust_streak(pts, 50, 4)
    sp = noise(1.5, 8, 90); z = shade(ramp(.5 + .07 * sp + .04 * run, [(0, '#b9bcbd'), (.5, '#cccfd0'), (1, '#e0e2e2')]), 1.); c = mix(z, flat('#9a6a48'), rs * .3 + .35 * ss(12, 5, nd) * (1 - nl)); c = mix(c, flat('#8b8a88'), nl * .5); c = shade(c, 1 - .4 * seam * (Y > 608) - .06 * (1 - w))
    save('corrugated', c, w * 8 + noise(2.4, 4, 14) * .8 + nl * 3.5 + (Y < 610) * 1.5 * ss(98, 158, Y), .38 + .05 * sp + .3 * rs, .85, .2, True, sat=.8, con=.95)
def t_barnwood():
    ws = [118, 142, 104, 156, 126, 134, 112, 132]; xs = np.cumsum([0] + ws); b = np.searchsorted(xs, X.ravel(), side='right').reshape(S, S) - 1; b = np.clip(b, 0, 7); xl = X - xs[b]; w = np.array(ws)[b]
    ring, fib, kn = [T(a) for a in grain(26, 3, wav=2.6)]; oy = (R.integers(0, S, 8)[b] + Y.astype(int)) % S; ox = (R.integers(0, S, 8)[b] + X.astype(int)) % S; ring, fib, kn = ring[oy, ox], fib[oy, ox], kn[oy, ox]
    e = np.minimum(xl, w - xl) + T(noise(2.4, 2, 60, ax=3)) * 1.4; gap = ss(5.5, 2.5, e); chk = ss(1.5, 1.95, T(noise(1.2, 5, 120, ax=26))); cup = -((xl / w * 2 - 1) ** 2) * -2.
    pts = [(xs[k] + ws[k] * f, y + R.random() * 8) for k in range(8) for f in (.25, .75) for y in (150, 660)]; nl, _ = nails(pts, 5); rs = rust_streak(pts, 90, 6)
    c = ramp(.62 - .36 * ring + .16 * fib - .4 * kn, [(0, '#6f675e'), (.45, '#aaa198'), (1, '#d5cfc7')]); c = shade(c, R.uniform(.8, 1.14, 8)[b]); br = ss(.2, 1.8, noise(2.4, 2, 30) + R.uniform(-1, 1, 8)[b]); c = mix(c, c * np.array([1.08, .92, .74], np.float32), br)
    c = shade(c, (1 - .5 * chk) * (1 - .72 * gap)); c = mix(c, flat('#7d5a40'), rs * .25); c = mix(c, flat('#33261d'), nl * .8)
    save('barnwood', c, cup + fib * 1.1 - ring * 1.7 - chk * 5 - gap * 11 - nl * 1.2 + kn * 1.6 + R.uniform(-1.5, 1.5, 8)[b], .88, .75, .6, True, sat=.7)

# ---------- roofs ----------
def tabs(rows, wmin, wmax, jitter):
    h = S / rows; r = (Y // h).astype(int); yl = Y - r * h; ids = np.zeros((S, S), int); ex = np.full((S, S), 99., np.float32); n = 0
    for k in range(rows):
        cs = [R.random() * wmax]; s0 = cs[0]
        while cs[-1] + wmin < S + s0 - wmin * .6: cs.append(cs[-1] + wmin + R.random() * (wmax - wmin))
        c = np.sort(np.array(cs) % S); m = r == k; xs = X[m]; ids[m] = n + np.searchsorted(c, xs) % len(c); b = np.full(xs.shape, 99., np.float32)
        for q in c: b = np.minimum(b, np.abs((xs - q + S / 2) % S - S / 2))
        ex[m] = b; n += len(c)
    return ids, n, ex, yl, h, per(ids, n, -jitter, jitter)
def t_roof_asphalt():
    ids, n, ex, yl, h, j = tabs(14, 60, 120, 0); lam = per(ids, n) > .45; ex += noise(1.6, 20, 200) * .7; gr = noise(.1, 230, 512); g2 = noise(.6, 60, 400); v = yl / h; top = np.where(lam, 3.2, 0) * ss(0, 4, ex); d1, d2, gi, _ = worley(42000); a = per(gi, 42000)
    blend = per(ids, n) * .42 + .29 + .1 * noise(1.6, 8, 60); c = ramp(np.clip(blend + (a - .5) * .95, 0, 1), [(0, '#8c8a88'), (.35, '#a8a29b'), (.6, '#b5aea6'), (.85, '#c8c3bc'), (1, '#e2dfdb')]); c = np.where((a > .82)[..., None], c * np.array([1.07, .97, .87], np.float32), c); c = np.where((a < .16)[..., None], c * np.array([.95, .99, 1.05], np.float32), c)
    shd = ss(7, .5, yl + noise(1.5, 20, 200) * .7); c = shade(c, (1 - .5 * shd) * (1 - .3 * ss(3.4, 0, ex)) * np.where(lam, 1.02, .93)); save('roof_asphalt', c, v * 6 + top + gr * .45 + (a - .5) * 1.2 + g2 * .25, .94, .8, .25, True, q=84, con=.95)
def t_roof_shake():
    ids, n, ex, yl, h, j = tabs(9, 38, 104, 6); v = yl / h; past = yl > h - 6 + j + noise(1.4, 16, 200) * 1.2; ring, fib, kn = [T(a) for a in grain(30, 1)]; oy, ox = R.integers(0, S, n)[ids], R.integers(0, S, n)[ids]; g = lambda a: a[(Y.astype(int) + oy) % S, (X.astype(int) + ox) % S]; ring, fib = g(ring), g(fib); split = T(noise(1.4, 8, 160, ax=12)); gap = ss(3.6, 1.4, ex + noise(1.6, 14, 160) * .6)
    c = ramp(.6 - .2 * ring + .1 * fib + .06 * split, [(0, '#8d8479'), (.5, '#b8aea2'), (1, '#dbd4ca')]); c = shade(c, per(ids, n, .84, 1.1)); c = mix(c, c * np.array([1.08, .94, .8], np.float32), per(ids, n) * .8); shd = ss(12, 0, yl); c = shade(c, (1 - .7 * gap) * (1 - .45 * shd) * np.where(past, .42, 1))
    save('roof_shake', c, v * 13 + per(ids, n, -2, 2) + fib * .7 - ring * .6 + split * .9 - gap * 8 - past * 8, .9, .7, .35, True, sat=.5, con=.92)
def t_slate():
    rows, cols = 10, 8; h, w = S / rows, S / cols; r = (Y // h).astype(int); x = X + (r % 2) * w / 2; cx = (x // w).astype(int) % cols; ids = r * cols + cx; n = rows * cols; ex = np.minimum(x % w, w - x % w) + noise(1.7, 10, 200) * .7; yl = Y - r * h; low = yl > h - 3 + per(ids, n, -1.5, 1.5) + noise(1.6, 12, 200) * .8
    lay = warp(noise(2.3, 5, 120), per(ids, n) * 500, per(ids, n) * 500); cl = np.floor(lay * 1.5) / 1.5; c = ramp(per(ids, n) * .55 + .22 + .06 * lay, [(0, '#9a9ba0'), (.5, '#b7b7b9'), (1, '#d3d1cd')]); hu = per(ids, n); c = mix(c, c * np.array([.98, 1., 1.025], np.float32), ss(.4, 1, hu)); c = mix(c, c * np.array([1.025, .985, .975], np.float32), ss(.25, 0, hu)); gap = ss(2.6, 1., ex)
    c = shade(c, (1 - .6 * gap) * (1 - .42 * ss(10, 0, yl)) * np.where(low, .5, 1)); save('slate', c, yl / h * 7 + cl * .9 + blur(lay, 3) * .5 + per(ids, n, -.8, .8) - gap * 5 - low * 5, .6 + .05 * lay, .75, .25, True, sat=.95)
def t_roof_metal():
    n = 4; w = S / n; b = (X // w).astype(int); xl = X - b * w; rib = ss(12, 7, np.abs(xl - w / 2)); mi = ss(30, 0, np.abs(np.abs(xl - w / 2) - w * .25)) * 1.2; ft = ss(18, 11, np.abs(xl - w / 2)) * (1 - rib); c = shade(cleanpaint(.5, .02, .012), 1 - .25 * ft + .004 * T(noise(1.5, 6, 160, ax=18))); save('roof_metal', c, rib * 13 + mi + noise(2.6, 3, 10, ax=.5) * .9, .4 + .03 * noise(2, 5, 60), .8, .15, True, con=1.)
def t_roof_tile():
    cols, rows = 8, 6; w, h = S / cols, S / rows; r = (Y // h).astype(int); cidx = (X // w).astype(int); ids = r * cols + cidx; n = cols * rows; low = per(ids, n, -4, 4); yl = Y - r * h; xl = (X - cidx * w) / w * 2 - 1; barrel = np.sqrt(np.clip(1 - (xl / .72) ** 2, 0, 1)); pan = np.abs(xl) > .72; lip = (yl + low - 20 * barrel + 14) % h; shd = ss(26, 2, lip); prof = np.where(pan, 8 * (np.abs(xl) - .72) * 1.5, barrel * 34)
    c = ramp(per(ids, n) * .6 + .2 + .06 * noise(1.6, 6, 300), [(0, '#a5907f'), (.4, '#bfa997'), (.75, '#d2bfaf'), (1, '#e4d6c8')]); c = shade(c, 1 + .035 * noise(.7, 80, 500)); c = shade(c, (1 - .36 * shd) * np.where(pan, .66, .76 + .26 * barrel)); save('roof_tile', c, prof + lip / h * 12 + noise(1.5, 15, 300) * .5 + per(ids, n, -1.5, 1.5), .8, .75, .18, True, sat=.6)

def t_thatch():
    # straw laid in thick courses: long stalks down the slope, bundles, ragged ends where a course stops
    a = T(noise(1.0, 10, 512, ax=20)); b = T(noise(1.4, 6, 200, ax=8)); w = T(noise(2.2, 3, 26, ax=3)); rows = 2; h = S / rows; end = T(noise(1.1, 12, 300, ax=4)) * 16 + noise(2., 3, 12) * 14; yl = (Y + end) % h; r = ((Y + end) // h).astype(int) % rows
    shd = ss(60, 0, yl); dark = ss(1.0, 2.2, T(noise(1., 16, 400, ax=16))); c = ramp(.52 + .15 * a + .09 * b + .06 * w, [(0, '#6f5a38'), (.4, '#a98d58'), (.7, '#cdb27a'), (1, '#e6d3a2')])
    c = shade(c, (1 - .34 * shd) * (1 - .34 * dark) * np.array([.97, 1.03])[r]); c = mix(c, c * np.array([.9, .95, .98], np.float32), ss(.3, 1.6, noise(2.2, 2, 14))); save('thatch', c, yl / h * 9 + a * 1.9 + b * 2.4 + w * 1.6 - dark * 3 - shd * 4, .95, .9, .45, True, sat=.55, con=.95)
def t_tatami():
    # woven rush, one mat wide with its cloth border left to the building
    n = 64; w = S / n; x = X % w; rib = np.sin(np.pi * x / w); wv = np.sin(Y / S * 2 * np.pi * 96 + (X // w) * np.pi); f = noise(1.2, 20, 400, ay=12); c = ramp(.55 + .1 * f + .06 * per((X // w).astype(int), n, -1, 1), [(0, '#a8a070'), (.5, '#c4bc88'), (1, '#dcd6a8')])
    c = shade(c, .84 + .16 * rib); save('tatami', c, rib * 2.4 + wv * .35 + f * .2, .85, .8, .3, True, sat=.6, con=1.)

def t_cedar():
    rows = 11; ids, ed, n, v, r = planks(rows); ring, fib, kn = boardgrain(ids, n, F=24, knots=5, wav=2.6); h = S / rows; yy = v * h; gr = ss(5, 2, np.minimum(yy, h - yy)); butt = ss(1.5, .4, ed + 99 * ((yy < 4) | (yy > h - 4)))
    c = ramp(.62 - .24 * ring + .08 * fib - .3 * kn, [(0, '#8d6a50'), (.45, '#bb9574'), (.8, '#d3b08e'), (1, '#e4c8a8')]); c = shade(c, per(ids, n, .86, 1.09)); c = mix(c, c * np.array([1.06, .94, .84], np.float32), per(ids, n) * .7); c = shade(c, (1 - .5 * gr) * (1 - .6 * butt)); save('cedar', c, -gr * 6 + fib * .18 - ring * .3 - butt * 2, .5 + .06 * ring, .8, .3, True, sat=.45, con=.95)
# ---------- interior ----------
def t_floor_wood():
    rows = 20; h = S / rows; ids, ed, n, v, r = planks(rows, (.4, .8)); g1 = boardgrain(ids, n, F=9, knots=0, wav=3.6); g2 = boardgrain(ids, n, F=26, knots=0, wav=1.2); q = per(ids, n) > .55; ring, fib, _ = [np.where(q, a, b) for a, b in zip(g1, g2)]; pore = ss(1.3, 2.3, noise(.9, 50, 512, ax=22) + .5 * ring); gap = ss(1.9, .5, ed)
    c = ramp(.62 - .17 * ring + .05 * fib, [(0, '#a5835f'), (.45, '#c39f78'), (.75, '#d3b28b'), (1, '#e3c8a4')]); c = shade(c, per(ids, n, .9, 1.07)); c = mix(c, c * np.array([1.05, .96, .86], np.float32), per(ids, n) * .8); c = shade(c, (1 - .17 * pore) * (1 - .42 * gap)); save('floor_wood', c, -gap * 3.4 + ss(0, 6, ed) * .7 - ring * .1 - pore * .22 + per(ids, n, -.2, .2), .34 + .05 * pore + .03 * noise(1.8, 6, 80) + .3 * gap, .8, .25, True, sat=.5, con=1.)
def t_plaster():
    rl = blur(noise(.9, 40, 300), .8); rl = norm(rl); c = shade(cleanpaint(.5, .012, .0), 1 + .006 * rl); save('plaster', c, rl * .15 + noise(2.2, 5, 40) * .25, .88, .8, .12, True, aor=6, con=1.)
def t_ceiling_tile():
    n = 4; w = S / n; e = np.minimum(np.minimum(X % w, w - X % w), np.minimum(Y % w, w - Y % w)); bar = ss(8, 6.5, e); drop = ss(8, 15, e); hole = np.maximum(ss(1.9, 2.4, noise(.9, 60, 320)), .6 * ss(2.4, 2.9, noise(1.1, 30, 120, ax=2))) * (1 - bar); c = shade(cleanpaint(.5, .01, .02), 1 - .22 * hole); c = mix(c, flat('#e6e5e1'), bar); c = shade(c, 1 - .28 * ss(4, 0, np.abs(e - 9))); save('ceiling_tile', c, bar * 5 + drop * 1.5 - hole * 2.4 + noise(1, 40, 500) * .3 * (1 - bar), .92 - .4 * bar, .8, .25, True, con=1.)
def t_wallpaper():
    n = 4; w = S / n; u = (X % w) / w * 2 - 1; off = ((X // w) % 2) * .5; v = ((Y / (S / 4) + off) % 1) * 2 - 1; t = np.arctan2(v, u); rr = np.hypot(u, v); pet = .36 + .17 * np.cos(6 * t); motif = ss(.03, -.03, rr - pet) * (1 - ss(.02, -.02, rr - .13)); ringm = ss(.035, .0, np.abs(rr - (.66 + .08 * np.cos(4 * t)))); stem = ss(.05, .02, np.abs(u - .22 * np.sin(v * np.pi))) * (np.abs(v) > .5); lf = np.zeros((S, S), np.float32)
    for sx in (-1, 1):
        for sy in (-1, 1): a, b = (u * sx - .55), (v * sy - .55); q, p = (a + b) / 1.41, (a - b) / 1.41; lf = np.maximum(lf, ss(1.05, .9, (q / .3) ** 2 + (p / .11) ** 2) * (1 - ss(.02, .008, np.abs(p)) * .8))
    M = blur(np.clip(np.maximum.reduce([motif, ringm, stem, lf]), 0, 1), .8); lin = np.sin(X / S * 2 * np.pi * 64) * .5 + .5; c = shade(flat('#d9d5cc'), 1 + .008 * noise(.6, 60, 512)); c = mix(c, flat('#aba494'), M * .75); c = shade(c, .99 + .018 * lin); c = shade(c, 1 - .12 * ss(2, .6, np.abs((X - 3) % (S / 2) - 1))); save('wallpaper', c, M * .6 + noise(.8, 60, 500) * .12 + lin * .15, .8 - .14 * M, .8, .2, True, sat=.95, con=1.)
def tiles(n, g, chk):
    w = S / n; i, j = (X // w).astype(int), (Y // w).astype(int); ids = j * n + i; m = n * n; e = np.minimum(np.minimum(X % w, w - X % w), np.minimum(Y % w, w - Y % w)) + noise(1.8, 20, 200) * .25; f = ss(g, g + 2.5, e); bev = ss(g, g + 8, e)
    tl = per(ids, m, -.012, .012) * (X % w - w / 2) + per(ids, m, -.012, .012) * (Y % w - w / 2); e1, e2, k, _ = worley(m); cr = ss(2., .6, warp(e2 - e1, noise(2.1, 3, 80) * 9, noise(2.1, 3, 80) * 9)) * (per(ids, m) > .86) * f; return i, j, ids, m, e, f, bev, tl, cr
def t_tile_white():
    i, j, ids, m, e, f, bev, tl, cr = tiles(8, 2., 0); c = shade(ramp(.6 + .04 * noise(2, 5, 100), [(0, '#d6d5d1'), (1, '#e8e7e3')]), per(ids, m, .985, 1.01)); c = mix(shade(flat('#bcb8ae'), .97 + .03 * noise(.6, 80, 500)), c, f); save('tile_white', c, bev * 2.4 + tl * f * .5 + (1 - f) * noise(.6, 60, 500) * .3 + noise(2.2, 5, 30) * .16, np.where(f > .5, .14 + .015 * noise(2, 6, 90), .88), .8, .22, True, con=1.)
def t_tile_checker():
    i, j, ids, m, e, f, bev, tl, cr = tiles(4, 1.8, 1); dk = (i + j) % 2; swirl = warp(noise(2, 5, 90), noise(2.2, 3, 20) * 45, noise(2.2, 3, 20) * 45); a = ramp(.5 + .16 * swirl, [(0, '#cbc6ba'), (.5, '#dcd8ce'), (1, '#eae7e0')]); b = ramp(.45 + .16 * swirl, [(0, '#26272a'), (.6, '#36373a'), (1, '#565656')]); c = np.where(dk[..., None] > 0, b, a); c = shade(c, per(ids, m, .97, 1.03)); wear = ss(.3, 1.9, noise(2, 4, 50)); c = mix(flat('#5f5b52'), c, f); save('tile_checker', c, bev * 1.2 + tl * f * .4 + noise(2.2, 5, 30) * .18, np.where(f > .5, .22 + .1 * wear, .88), .8, .2)
def t_carpet():
    # cut pile: short twisted tufts leaning every way, tone set by the lean
    tuft = noise(.6, 55, 230); fz = noise(.2, 180, 512); ln = noise(1.6, 8, 50); hi = ss(-1.6, 1.8, tuft + .35 * fz); c = ramp(.5 + .3 * (hi - .5) + .06 * fz + .05 * ln, [(0, '#acaaa4'), (.5, '#c0bdb7'), (1, '#dedbd5')]); save('carpet', c, tuft * .75 + fz * .25 + ln * .9, .97, .7, .15, True, con=.85)
def t_ceiling(): c = shade(cleanpaint(.5, .008, .006), 1.); save('ceiling', c, norm(blur(noise(.8, 60, 400), .8)) * .22 + noise(2.2, 5, 30) * .2, .93, .8, .1, True, con=1.)

# ---------- objects ----------
def t_wood_grain():
    ring, fib, kn = grain(17, 0, wav=3.6); pores = ss(1.7, 2.6, noise(.9, 60, 512, ax=15)); c = ramp(.64 - .26 * ring + .06 * fib, [(0, '#92755a'), (.45, '#ba9d7f'), (.8, '#d2b796'), (1, '#e2ceb0')]); c = shade(c, 1 - .17 * pores); save('wood_grain', c, -pores * .5 - ring * .18 + fib * .08, .35 + .1 * pores + .04 * ring, .9, .3, True, sat=.45, con=.95)
def t_wood_worn():
    ring, fib, kn = grain(17, 4, wav=3); rel = noise(1.7, 5, 260, ax=5) + .6 * noise(1, 30, 400, ax=7) + .5 * noise(3, 1, 6); bare = ss(1.35, 1.7, rel); scr = np.zeros((S, S), np.float32)
    for a in (.25, -.4, 1.2, .8): scr = np.maximum(scr, ss(2.75, 3.25, samp(noise(.9, 40, 500, ax=20), Y + np.round(np.tan(a) * 0) + X * round(np.tan(a) * 2) , X)))
    var = ramp(.55 - .3 * ring + .07 * fib - .3 * kn, [(0, '#8a6b4e'), (.5, '#b18f6c'), (1, '#c9aa87')]); raw = ramp(.7 - .34 * ring + .14 * fib - .4 * kn, [(0, '#86735d'), (.5, '#bfae96'), (1, '#dccfba')])
    edge = ss(.3, 0, np.abs(rel - 1.35)); c = mix(var, raw, bare * .85); c = shade(c, 1 - .28 * edge * (1 - bare)); c = mix(c, flat('#efe5d2'), scr * .6 * (1 - bare)); gr = ss(.7, 2.2, noise(2.4, 2, 50)); c = shade(c, 1 - .1 * gr)
    rg = np.abs(np.hypot(X - 700, Y - 350) - 62); c = shade(c, 1 - .0 * rg)
    save('wood_worn', c, -bare * 1.3 - ring * (.3 + .5 * bare) + fib * (.15 + .3 * bare) - scr * 1., .34 + .46 * bare + .15 * gr + .2 * scr, .9, .6, True, sat=.5)
def t_butcher():
    rows = 24; ids, ed, n, v, r = planks(rows, (.4, .8)); ring, fib, _ = boardgrain(ids, n, F=16, knots=0, wav=2.4); gap = ss(1.1, .2, ed); pores = ss(1.7, 2.6, noise(.9, 60, 512, ax=15)); c = ramp(.62 - .16 * ring + .05 * fib, [(0, '#a47e56'), (.5, '#c7a175'), (1, '#e2c49a')]); c = shade(c, per(ids, n, .84, 1.1)); c = mix(c, c * np.array([1.06, .94, .82], np.float32), per(ids, n) * .8); c = shade(c, (1 - .1 * pores) * (1 - .28 * gap)); save('butcher', c, -gap * .5 - pores * .2, .4 + .05 * pores, .8, .2, True, sat=.5, con=1.)
def t_painted_wood():
    ring, fib, kn = grain(18, 0); br = noise(.9, 30, 512, ax=34); br2 = noise(1.3, 10, 160, ax=22); c = shade(cleanpaint(.5, .012, .008, 4), 1 + .004 * br + .003 * br2); save('painted_wood', c, br * .055 + br2 * .08 + ring * .05 + noise(1.6, 20, 160, ax=3) * .1, .46 + .025 * br, .85, .15, True, con=1.)
def t_painted_worn():
    ring, fib, kn = grain(18, 3); rel = noise(1.9, 6, 260, ax=3.2) + .45 * noise(1., 40, 400, ax=3.2) + .35 * noise(2.2, 4, 20); ch = ss(1.55, 1.63, rel); e1, e2, _, _ = worley(900); al = ss(2.2, .8, warp(e2 - e1, noise(2, 4, 90) * 4, noise(2, 4, 90) * 4)) * ss(.6, 1.6, noise(2, 4, 20)) * (1 - ch); wood = paint_over(ring, fib, kn, ch, ('#7a6650', '#a88d6e', '#c4b08e'), .25)
    p = shade(cleanpaint(.5, .04, .01, 3), 1 + .012 * fib); p = mix(p, flat('#a2977f'), ss(.6, 2.3, noise(2, 4, 60)) * .22); p = shade(p, 1 - .22 * al); lip = np.clip(blur(ch, 2.2) - ch, 0, 1); p = shade(p, 1 - .25 * lip); c = mix(p, wood, ch); save('painted_worn', c, -ch * 1.8 + lip * .5 - al * .6 + fib * (.08 + .25 * ch), .56 + .3 * ch, .85, .4, True, con=.95)
def t_fabric():
    f = 2 * np.pi * 64 / S; wx, wy = noise(2, 4, 60) * .8, noise(2, 4, 60) * .8; a, b = np.sin((X + wx) * f), np.sin((Y + wy) * f); ov = (np.floor((X + wx) / 8) + np.floor((Y + wy) / 8)) % 2; H = np.where(ov > 0, np.abs(np.sin((X + wx) * f / 1)) * .5 + np.abs(b) * .9, np.abs(a) * .9 + np.abs(np.sin((Y + wy) * f)) * .5)
    H = np.where(ov > 0, np.sqrt(np.abs(np.sin((Y + wy) * np.pi / 8))), np.sqrt(np.abs(np.sin((X + wx) * np.pi / 8)))); th = np.where(ov > 0, noise(1, 8, 128, ax=20), T(noise(1, 8, 128, ax=20))); fz = noise(.3, 150, 512)
    c = ramp(.45 + .22 * H + .07 * th + .05 * fz, [(0, '#94918b'), (.5, '#bfbcb6'), (1, '#e4e1db')]); c = shade(c, 1 + .035 * noise(2.6, 1, 20))
    save('fabric', c, H * 2.2 + fz * .3 + th * .3, .94, .8, .25, True, aor=5)
def t_linen():
    p = 6.4; wx, wy = noise(2, 6, 60) * 1.2, noise(2, 6, 60) * 1.2; i, j = np.floor((X + wx) / p), np.floor((Y + wy) / p); ov = (i + j) % 2; a = np.abs(np.sin((X + wx) * np.pi / p)); b = np.abs(np.sin((Y + wy) * np.pi / p)); H = np.where(ov > 0, np.sqrt(b), np.sqrt(a)); sl = np.where(ov > 0, noise(1, 6, 200, ax=30), T(noise(1, 6, 200, ax=30))); c = ramp(.5 + .16 * (H - .6) + .06 * sl, [(0, '#a9a59d'), (.5, '#c9c5bd'), (1, '#e6e3dc')]); save('linen', c, H * 1.6 + sl * .35 + noise(2.2, 4, 20) * .6, .95, .8, .25, True, aor=5, con=1.)
def t_leather():
    d1, d2, i, _ = worley(8000); a = blur(ss(3.4, .3, warp(d2 - d1, noise(2, 6, 120) * 3, noise(2, 6, 120) * 3)), 1.1); soft = noise(2, 5, 40); c = shade(ramp(.55 + .05 * noise(1.8, 6, 80), [(0, '#b3ada7'), (.5, '#c5c0ba'), (1, '#dad6d1')]), 1 - .09 * a); wr = ss(.6, 2.2, noise(2, 5, 40)); save('leather', c, -a * 1.9 + soft * .7, .42 + .06 * a + .08 * wr, .75, .25, True, aor=6, con=1.)
def t_metal_brushed():
    s = noise(.7, 10, 512, ax=60); s2 = noise(1.2, 6, 200, ax=30); c = ramp(.55 + .05 * s + .03 * s2, [(0, '#b2b3b4'), (.5, '#c3c4c5'), (1, '#d8d9d9')]); save('metal_brushed', c, s * .12 + s2 * .07, .32 + .025 * s, .9, .15, True, con=1.)
def t_stainless():
    s = noise(.4, 30, 512, ax=90); fp = ss(.9, 2.2, noise(1.9, 5, 40)); c = shade(flat('#c6c7c8'), 1 + .012 * s - .02 * fp); save('stainless', c, s * .07 + noise(2.4, 3, 12) * .35, .25 + .02 * s + .06 * fp, .9, .1, True, con=1.)
def t_metal_painted():
    op = noise(1.8, 40, 200) * .14; n1 = noise(1.8, 6, 260) + .4 * noise(2.2, 4, 20); ch = ss(3.6, 3.8, n1) * .5; gr = ss(.6, 2.4, noise(2, 5, 60)); c = mix(cleanpaint(.5, .015, .006), flat('#a39a8a'), gr * .1); c = mix(c, flat('#8a5e42'), ch * .8); save('metal_painted', c, op - ch * 1.2 + noise(2.4, 4, 14) * .4, .38 + .4 * ch + .06 * gr, .85, .2, True, con=1.)
def t_rust():
    a, b = noise(1.9, 3, 300), noise(1.2, 30, 500); e = noise(2.2, 2, 120); fl = ss(.6, .75, e); pit = ss(1.4, 2.3, noise(1.3, 20, 260)); c = ramp(.5 + .2 * a + .1 * b, [(0, '#28160f'), (.3, '#54301c'), (.55, '#80481f'), (.8, '#a5652e'), (1, '#c98f4f')]); c = mix(c, shade(ramp(.5 + .2 * b, [(0, '#3a2a24'), (1, '#6b4c3c')]), 1.), fl * .7)
    run = T(noise(1.5, 5, 200, ax=12)); c = shade(c, 1 - .25 * ss(.4, 2, run) - .4 * pit); save('rust', c, a * 1.2 + b * .7 + fl * 2.2 - pit * 2.6, .9 - .15 * fl, .75, .7)
def t_plastic():
    o = noise(1.6, 60, 240); gr = ss(.6, 2.5, noise(2, 5, 60)); c = cleanpaint(.5, .008, .004); save('plastic', c, o * .18 + noise(2.4, 4, 12) * .3, .4 + .05 * gr, .9, .1, True, con=1.)
def t_cardboard():
    n = 64; fl = np.sin(X / S * 2 * np.pi * n); fb = noise(1, 20, 500, ax=.12); fl2 = noise(.7, 60, 512); cr = np.zeros((S, S), np.float32); f1, f2, _, _ = worley(5); cr = ss(3, .6, warp(f2 - f1, noise(2.4, 2, 30) * 20, noise(2.4, 2, 30) * 20)) * ss(.2, 1.2, noise(2.4, 1, 6))
    c = ramp(.5 + .09 * fl2 + .06 * noise(2.2, 2, 90) + .01 * fl, [(0, '#9c7a52'), (.5, '#bd976a'), (1, '#d6b48a')]); st = ss(.9, 2.3, noise(2.4, 2, 40)); c = shade(c, 1 - .06 * st - .1 * cr); save('cardboard', c, fl * .06 + fb * .2 + fl2 * .2 - cr * 1. + noise(2.2, 4, 14) * .8, .9, .85, .3)
def t_broken_wood():
    f = T(noise(1.2, 3, 200, ax=20)); sp, i = f, None; H = np.zeros((S, S), np.float32); P = Pile(T(noise(2, 3, 120, ax=9)) * 5)
    for _ in range(1100):
        L = 40 + R.random() ** 2 * 190; w = 2.5 + R.random() ** 2 * 10; P.drop(R.random() * S, R.random() * S, 1.5708 + R.normal() * .07, L, w, lambda u, v, w=w: (np.clip(1 - np.abs(v) / np.clip(1.15 - np.abs(u) ** 3, .05, 1), 0, 1) * w * .8 + u * 5, ((np.abs(v) < 1.15 - np.abs(u) ** 3) & (np.abs(u) < 1)).astype(np.float32)), R.random() * 5, .85)
    r1 = per(P.id, P.n + 1); c = ramp(r1 * .7 + .15 + .07 * f, [(0, '#8a6237'), (.4, '#b78a55'), (.75, '#d6ae78'), (1, '#ecd0a0')]); fib = T(noise(.8, 20, 500, ax=26)); c = shade(c, 1 + .09 * fib); old = r1 < .12; c = np.where(old[..., None], c * .55, c)
    save('broken_wood', c, P.H + fib * .4, .9, .7, 1.1)
def t_rug():
    k = 128; px = S // k; ix, iy = (np.arange(S) // px), None; u = np.abs((np.arange(k) + .5) / k * 2 - 1); U, V = np.meshgrid(u, u); q = np.maximum(U, V); pal = np.array([rgb(h) for h in ('#8f3b34', '#324468', '#cfb685', '#a94f41', '#5e7354', '#e4d7b6')])
    I = np.zeros((k, k), int); d = U + V; I[(d * 9 % 1) < .5] = 3; m = (np.abs((U * 6) % 1 - .5) + np.abs((V * 6) % 1 - .5)); I[m < .22] = 2; I[m < .11] = 1; med = d; I[med < .95] = 1; I[np.abs(med - .95) < .045] = 5; I[(med < .8) & ((np.abs((U * 10) % 1 - .5) + np.abs((V * 10) % 1 - .5)) < .3)] = 3; I[med < .42] = 0; I[np.abs(med - .42) < .035] = 2; I[(med < .3)] = 4; I[med < .13] = 5
    I[q > .72] = 1; I[(q > .72) & (((U * 12 + V * 12) % 2) < .7)] = 0; b = (np.abs((U * 9) % 1 - .5) + np.abs((V * 9) % 1 - .5)); I[(q > .75) & (q < .93) & (b < .25)] = 2; I[np.abs(q - .73) < .012] = 5; I[np.abs(q - .94) < .012] = 5; I[q > .952] = 0
    wx, wy = noise(2, 3, 60) * 1.8, noise(2, 3, 60) * 1.8; iy = np.clip(((Y + wy) // px), 0, k - 1).astype(int); ixx = np.clip(((X + wx) // px), 0, k - 1).astype(int); c = pal[I[iy, ixx]].astype(np.float32); kn = np.sqrt(np.abs(np.sin((X + wx) * np.pi / px) * np.sin((Y + wy) * np.pi / px))); ab = noise(1.6, 2, 128, ax=20)
    wear = ss(.3, 2.2, noise(2.4, 1, 50)); c = shade(c, (.76 + .32 * kn) * (1 + .07 * ab + .06 * noise(.4, 120, 512))); c = mix(c, flat('#8d7f68'), wear * .12); save('rug', c, kn * 2.6 * (1 - .4 * wear) + noise(.4, 120, 512) * .4 + noise(2.6, 2, 20), .96, .8, .4, q=86)
def t_books():
    H = np.zeros((S, S), np.float32); c = np.zeros((S, S, 3), np.float32); ro = np.full((S, S), .7, np.float32); pal = ['#8a3a32', '#35557a', '#46684f', '#a88a4e', '#5b4336', '#b3a184', '#d2c6ac', '#3c3d44', '#b0683c', '#6d4a68', '#e0d6c0', '#467480']
    for sh in range(2):
        y0 = sh * S // 2; x = 0
        while x < S:
            w = int(20 + R.random() * 34); w = S - x if S - x - w < 20 else w; hh = int(S / 2 * (.66 + .26 * R.random())); top = y0 + S // 2 - hh - 6; g = np.s_[top:y0 + S // 2 - 6, x:x + w]; X1 = (np.arange(w) + .5) / w * 2 - 1; t = np.linspace(0, 1, hh)[:, None]; col = rgb(pal[R.integers(12)]) * (.75 + .5 * R.random())
            a = np.broadcast_to(col, (hh, w, 3)).copy(); gold = rgb('#b8975a') if R.random() < .6 else rgb('#d8d0be'); st = R.integers(4)
            bands = np.zeros((hh, 1)); 
            for f in ([.1, .13, .85, .88] if st == 0 else [.08, .3, .7, .92] if st == 1 else [.05, .95] if st == 2 else []): bands = np.maximum(bands, np.abs(t - f) < .006 + .004 * (st == 1))
            a = a * (1 - bands[..., None] * .8) + gold * bands[..., None] * .8
            if st in (0, 3): lab = ((t > .2) & (t < .42)); a = np.where(lab[..., None], a * .35 + rgb('#1c1612') * .2, a)
            # squiggles that read as a title running down the spine, not real letters
            tt = (t > .24) & (t < .24 + .3 * (.5 + R.random())); ink = (R.random((hh // 5 + 1, 1)).repeat(5, 0)[:hh] > .3) & tt & (np.abs(X1)[None] < .3 + .1 * R.random()) & (R.random((hh // 2 + 1, w // 3 + 1)).repeat(2, 0).repeat(3, 1)[:hh, :w] > .42); a = np.where(ink[..., None], a * .3 + gold * .7, a)
            c[g] = a; H[g] = 14 + np.sqrt(np.clip(1 - (X1 * .96) ** 2, 0, 1)) * w * .3 + (bands * 1.5) - R.random() * 5; ro[g] = .45 + .4 * R.random(); x += w
        c[y0 + S // 2 - 6:y0 + S // 2] = rgb('#3a2a1c'); H[y0 + S // 2 - 6:y0 + S // 2] = 26
    bk = H <= 0; c[bk] = rgb('#2a221b'); wear = ss(.9, 2.2, noise(1.6, 6, 260, ay=2)); c = np.where(bk[..., None], c, mix(c, c * .5 + .3, wear * .12)); c = shade(c, 1 + .03 * noise(1, 60, 500)); save('books', c, H, ro, .35, .22, q=88)
def t_rubber():
    n = noise(1.4, 40, 400); sc = ss(1., 2.4, noise(2.2, 2, 80)); c = ramp(.5 + .07 * n + .1 * sc, [(0, '#a8a7a5'), (1, '#cfcecc')]); w = 64; tr = np.maximum(ss(6, 3, np.abs((X + 10 * np.sin(Y / S * 2 * np.pi * 8)) % (w * 2) - w)), ss(5, 2.5, np.abs((Y + ((X // (w * 2)) % 2) * 32) % w - w / 2)) * (np.abs((X % (w * 2)) - w) > 22)); c = shade(c, 1 - .45 * tr)
    save('rubber', c, -tr * 5 + n * .5, .82 + .1 * sc, .7, .4, True)
def t_paper():
    f = noise(.8, 40, 512); c = shade(cleanpaint(.5, .02, .02), 1 + .005 * f); save('paper', c, f * .16 + noise(2.2, 4, 20) * .8, .9, .8, .15, True, con=1.)

def t_marble():
    wx, wy = noise(3, 1, 12) * 46 + noise(2, 8, 80) * 5, noise(3, 1, 12) * 46 + noise(2, 8, 80) * 5; v = np.zeros((S, S), np.float32)
    for k, l, w, a in ((1, 1, 9, .75), (2, 1, 4, .5), (3, 2, 2.6, .35), (1, 3, 2.2, .25)):
        q = np.hypot(k, l); d = np.abs(((X + wx * (1 + .2 * k)) * k + (Y + wy) * l) % S - S / 2) / q; f = ss(-.6, 1.1, noise(2.2, 2, 10)); v = np.maximum(v, a * f * (np.exp(-d / w) + .35 * np.exp(-d / (w * 7))))
    cl = noise(2.4, 3, 40); c = ramp(.68 + .06 * cl, [(0, '#c4c5c7'), (.5, '#dededd'), (1, '#efeeec')]); c = mix(c, flat('#8b8f95'), v * .75); save('marble', c, noise(2.4, 4, 20) * .1, .12 + .03 * v, .8, .0, True, con=1., flat_=.4)
def t_granite():
    c = flat('#b7b3ae')
    for N_, p, cols in ((9000, .55, ('#d9d5cf', '#c9beb2')), (16000, .32, ('#8f8b87', '#a59a90')), (26000, .2, ('#5b5a5b', '#77726e')), (30000, .06, ('#f3f1ee', '#e6e2dc'))): d1, d2, i, _ = worley(N_); a = per(i, N_); k = ss(0, 1.2, d2 - d1) * (a < p); c = mix(c, ramp(per(i, N_), [(0, cols[0]), (1, cols[1])]), k * .9)
    save('granite', c, noise(2.4, 5, 30) * .08, .16, .8, 0., True, con=.8)
def t_wicker():
    n = 16; w = S / n; i, j = np.floor(X / w), np.floor(Y / w); ov = (i + j) % 2; a, b = (X % w) / w * 2 - 1, (Y % w) / w * 2 - 1; al, ac = np.where(ov > 0, a, b), np.where(ov > 0, b, a); st = np.abs((ac * 1.5 + 1.5) % 1 * 2 - 1); H = np.cos(al * 1.45) * 6 + np.sqrt(np.clip(1 - st ** 2, 0, 1)) * 4; idd = (np.where(ov > 0, j * 3 + np.floor(ac * 1.5 + 1.5), 60 + i * 3 + np.floor(ac * 1.5 + 1.5))).astype(int) % 120
    c = ramp(.5 + per(idd, 120, -.15, .15) + .06 * noise(1, 20, 400), [(0, '#a58a69'), (.5, '#c6ad8b'), (1, '#e0ccae')]); c = shade(c, .5 + .5 * ss(0, 8, H)); save('wicker', c, H, .62, .8, .3, True, sat=.5, con=.9)
# ---------- nature ----------
def bark(cols, stretch, depth, warpk):
    q = np.stack([R.random(cols) * S, R.random(cols) * S], 1); x = X + warpk * noise(2.2, 2, 60); y = Y + warpk * noise(2.2, 2, 60)
    # plates: worley cells stretched along the trunk
    sc = stretch; A = np.concatenate([q + [dy, dx] for dy in (-S, 0, S) for dx in (-S, 0, S)]); t = cKDTree(A * [1 / sc, 1]); d, i = t.query(np.stack([y.ravel() / sc, x.ravel()], 1), k=2)
    return (d[:, 1] - d[:, 0]).reshape(S, S).astype(np.float32), (i[:, 0] % cols).reshape(S, S)
def t_bark_pine():
    e, i = bark(210, 3.6, 1, 9); e2, i2 = bark(900, 2.2, 1, 7); fur = ss(17, 1, e); pl = ss(2, 30, e); lam = np.floor(4 * (pl + .1 * noise(1.8, 6, 160, ay=2.5))) / 4; fine = T(noise(1.2, 10, 400, ax=5)); fl = ss(7, .8, e2) * (1 - fur)
    H = pl * 17 + lam * 8 + fine * 1. - fl * 3.2 + per(i, 210, -3, 3) - fur * 4; c = ramp(.52 + per(i, 210, -.18, .18) + per(i2, 900, -.12, .12) + .09 * fine + .14 * (lam - .5), [(0, '#4a3c31'), (.35, '#6d5c4d'), (.65, '#8f7d6c'), (.88, '#a68f78'), (1, '#bfae99')])
    c = mix(c, flat('#4a3b2f'), fur * .7); c = shade(c, 1 - .35 * fl); red = ss(.5, 1.8, noise(2.2, 3, 60)) * (1 - fur); c = mix(c, c * np.array([1.2, .88, .7], np.float32), red * .35); li = ss(1.3, 2.2, noise(1.8, 5, 200) + .4 * pl) ; c = mix(c, shade(flat('#7f8a72'), .9 + .15 * noise(.8, 60, 500)), li * .6)
    save('bark_pine', c, H, .94, .6, .32, aor=14)
def t_bark_birch():
    pe = noise(1.3, 4, 120, ax=5); base = ramp(.55 + .1 * noise(2.2, 2, 100, ax=3) + .05 * pe, [(0, '#a79e90'), (.5, '#cbc4b7'), (1, '#e3ded4')]); lent = np.zeros((S, S), np.float32)
    for _ in range(330):
        cx, cy, L, w = R.random() * S, R.random() * S, 9 + R.random() ** 2.5 * 90, 1.6 + R.random() * 2.6; dx = (X - cx + S / 2) % S - S / 2; dy = (Y - cy + S / 2) % S - S / 2; lent = np.maximum(lent, ss(1.1, .7, (dx / L) ** 2 + (dy / w) ** 2))
    blk = np.zeros((S, S), np.float32); q = noise(1.8, 8, 200)
    for _ in range(9):
        cx, cy, L = R.random() * S, R.random() * S, 40 + R.random() * 80; dx = (X - cx + S / 2) % S - S / 2; dy = (Y - cy + S / 2) % S - S / 2; dy2 = dy - .5 * np.abs(dx); blk = np.maximum(blk, ss(1.2, .8, (dx / L) ** 2 + (dy2 / (L * .3)) ** 2 + q * .25))
    curl = ss(1.5, 1.75, noise(1.8, 4, 160, ax=3.5)); c = mix(base, shade(flat('#b98a66'), .9 + .1 * pe), curl * .75); c = mix(c, flat('#3b322b'), lent * .8); c = mix(c, shade(flat('#211d1a'), 1 + .4 * noise(1, 40, 400)), blk * .95)
    save('bark_birch', c, pe * .6 - curl * 1.8 + lent * 1.5 + blk * (3 + 2.5 * noise(1.3, 20, 300)), .66 + .25 * blk + .1 * curl, .8, .5)
def rockH():
    H = noise(3, 2, 160) * 9
    for n_, a in ((14, 15), (60, 6)):
        f1, f2, i, p = worley(n_); g = R.normal(size=(n_, 2)) * .1; dx = (X - p[i, 1] + S / 2) % S - S / 2; dy = (Y - p[i, 0] + S / 2) % S - S / 2; H += blur(((g[i, 0] * dx + g[i, 1] * dy) + R.normal(size=n_)[i] * a * .25).astype(np.float32), 5)
    return H + noise(2.2, 8, 200) * 1.5
def t_rock():
    H = rockH(); e1, e2, _, _ = worley(11); cr = ss(5, 1, warp(e2 - e1, noise(2.1, 2, 90) * 26, noise(2.1, 2, 90) * 26)) * ss(-.4, .6, noise(2.4, 1, 8)); m = noise(.9, 60, 500); c = ramp(.5 + .13 * noise(2.2, 2, 100) + .08 * m, [(0, '#77736c'), (.5, '#9a958b'), (1, '#bdb7ab')]); sp = ss(1.9, 2.7, noise(.9, 40, 260)); c = shade(c, 1 - .16 * sp)
    li = ss(1., 1.35, noise(1.9, 4, 200) + .25 * noise(1, 40, 400)); lc = ss(1.5, 1.8, noise(1.9, 5, 200)); c = mix(c, shade(flat('#9b9c8a'), .95 + .1 * m), li * .6); c = mix(c, flat('#8c7a3f'), lc * .35); c = mix(c, flat('#69645b'), cr * .55); up = blur(H, 6); low = ss(2, -9, H - blur(H, 45)); mo = ss(.8, 1.5, noise(2.1, 3, 90) + low * 1.1 - .2); fz = noise(.5, 90, 512)
    c = mix(c, ramp(.5 + .24 * fz, [(0, '#48542c'), (.6, '#6a7846'), (1, '#8d9860')]), mo * .55); save('rock', c, blur(H, 3) + .3 * m + noise(1.8, 10, 200) * .9 - cr * 3.5 + mo * (1.5 + .5 * fz), .86 + .1 * mo, .6, .16)
def t_moss():
    d1, d2, i, _ = worley(3600); d3, d4, k, _ = worley(120); cush = np.sqrt(np.clip(1 - (d3 / 82) ** 2, 0, 1)); t = ss(15, 0, d1); fz = noise(.35, 110, 512); star = noise(.9, 50, 300); H = cush * 17 + t * 5 + fz * 1.2 + star * .9 + noise(2.4, 2, 40) * 4; c = ramp(.36 + .17 * t + .1 * fz + .1 * star + .1 * (per(i, 3600) - .5) + .1 * noise(2.4, 2, 24) + .12 * (cush - .5), [(0, '#26330f'), (.35, '#435a1d'), (.6, '#62802c'), (.85, '#89a046'), (1, '#b4c068')])
    dr = ss(1., 2.4, noise(2.2, 2, 60)); c = mix(c, c * np.array([1.5, 1.05, .8], np.float32), dr * .6); P = Pile(H)
    for _ in range(150):
        s = 12 + R.random() * 26; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, 1.2, lambda u, v: (rod(u, v)[0] * 1.6, rod(u, v)[1]), .5, .9)
    c = np.where((P.id >= 0)[..., None], shade(ramp(per(P.id, P.n + 1), [(0, '#4a3218'), (1, '#93713f')]), 1.), c); save('moss', c, P.H, .97, .55, .9, q=80)

# ---------- leaf cards ----------
def card(name, build):
    P = Pile(np.full((S, S), -50., np.float32), wrap=False); meta = []; build(P, meta); r = np.array([m[0] for m in meta] + [0.]); kind = np.array([m[1] for m in meta] + [0])[P.id]; tone = r[P.id]; a = (P.id >= 0).astype(np.float32); u, v = P.u, P.v
    pal = LEAFPAL[name]; c = ramp(tone + .06 * noise(1.6, 6, 200), pal); vein = np.exp(-(v / .06) ** 2); side = np.abs(np.sin((u - np.abs(v) * .7) * 22)) ** 14
    c = np.where((kind == 1)[..., None], shade(c, .88 + .3 * vein + .12 * side - .14 * np.abs(v) + .07 * np.sign(v)), c); c = np.where((kind == 2)[..., None], shade(flat(STEM[name]), .75 + .45 * np.sqrt(np.clip(1 - v * v, 0, 1)) + .08 * noise(1, 30, 400)), c); c = np.where((kind == 3)[..., None], shade(c, .8 + .3 * np.sqrt(np.clip(1 - v * v, 0, 1)) + .12 * u), c)
    H = np.where(a > 0, P.H, 0); occ = blur(np.maximum(P.H, -12), 9) - np.maximum(P.H, -12); c = shade(c, np.where(kind == 4, 1, np.clip(1.05 - .045 * occ, .45, 1.15))); sick = ss(1.5, 2.6, noise(1.9, 6, 160)); c = mix(c, flat('#6f5a2a'), sick * .4)
    c = np.where((kind == 4)[..., None], shade(c, .82 + .35 * np.exp(-(v / .09) ** 2) + .1 * np.sin(v * 40) * .5 - .2 * np.abs(v)), c)
    al = half(a); w = half(a); pm = np.dstack([half(c[..., k] * a) for k in range(3)]); sm = pm.copy(); ww = w.copy(); out = np.where(w[..., None] > .02, pm / np.maximum(w, .02)[..., None], 0); have = w > .02
    _, ind = distance_transform_edt(~have, return_indices=True); out = out[ind[0], ind[1]]
    al = np.clip((al - .5) * 1.25 + .5, 0, 1); al[:2] = 0; al[:, :2] = 0; al[:, -2:] = 0
    Image.fromarray((np.dstack([np.clip(out, 0, 1), al]) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(OUT, f'leaf_{name}.webp'), quality=82, alpha_quality=90, method=6, exact=True)
LEAFPAL = dict(pine=[(0, '#16240f'), (.5, '#2c4420'), (1, '#4d6a33')], oak=[(0, '#22330f'), (.5, '#3f5a1d'), (1, '#6b8434')], fern=[(0, '#24400f'), (.5, '#40661f'), (1, '#6f9438')], bush=[(0, '#1c3010'), (.5, '#355221'), (1, '#5f7f38')], ivy=[(0, '#15280f'), (.5, '#2b4a1e'), (1, '#4e7034')], corn=[(0, '#3e4f1c'), (.5, '#66772f'), (1, '#a39a55')])
STEM = dict(pine='#5a4431', oak='#5d4c3a', fern='#5c6a2c', bush='#5a4834', ivy='#6a5038', corn='#7d8743')
def limb(P, meta, x0, y0, x1, y1, w0, w1, bow=0., h=0.):
    """A stem from A to B made of short overlapping rods; returns sample points with directions."""
    n = max(3, int(np.hypot(x1 - x0, y1 - y0) / 14)); t = np.linspace(0, 1, n + 1); nx, ny = -(y1 - y0), (x1 - x0); k = bow * 4 * t * (1 - t); xs, ys = x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k; out = []
    for i in range(n):
        a = np.arctan2(ys[i + 1] - ys[i], xs[i + 1] - xs[i]); L = np.hypot(ys[i + 1] - ys[i], xs[i + 1] - xs[i]); w = w0 + (w1 - w0) * t[i]; P.drop((xs[i] + xs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2, a, L * .62, w, lambda u, v: (rod(u, v)[0] * w, rod(u, v)[1]), 50 + h, 0); meta_add(P, meta, .5, 2); out.append((xs[i], ys[i], a, t[i]))
    return out
def meta_add(P, meta, tone, kind):
    while len(meta) < P.n: meta.append((tone, kind))
def leaf(P, meta, x, y, a, L, W, h, tone, lob=0, sharp=1.):
    f = leaf_shape(.35 + .5 * R.random(), lob, sharp); P.drop(x + np.cos(a) * L, y + np.sin(a) * L, a, L, W, lambda u, v: (f(u, v)[0] * 5, f(u, v)[1]), 50 + h, 0); meta_add(P, meta, tone, 1)
def b_pine(P, meta):
    def twig(x0, y0, x1, y1, w, dens):
        for x, y, a, t in limb(P, meta, x0, y0, x1, y1, w, 1.6, R.normal() * .05, 4):
            for _ in range(dens):
                s = R.choice([-1, 1]); an = a + s * (.55 + R.random() * .75); L = (20 + R.random() * 17) * (1 - .3 * t); xx, yy = x + R.normal() * 5, y + R.normal() * 5
                P.drop(xx + np.cos(an) * L, yy + np.sin(an) * L, an, L, 2.0, lambda u, v: (rod(u, v / np.clip(1.15 - u, .3, 1))[0] * 2, rod(u, v / np.clip(1.15 - u, .3, 1))[1]), 50 + R.random() * 13, 0); meta_add(P, meta, .15 + .8 * R.random(), 3)
    main = limb(P, meta, 512, 1023, 512, 90, 11, 3, .02, 8)
    for x, y, a, t in main[4::8]:
        for s in (-1, 1): L = 430 * (1 - t) ** .8 * (.7 + .4 * R.random()) + 45; an = -np.pi / 2 + s * (1.05 - .3 * t + R.normal() * .1); twig(x, y + R.normal() * 14, x + np.cos(an) * L, y + np.sin(an) * L, 4, 6)
    twig(512, 300, 512, 60, 3, 6)
def b_broad(P, meta, n, size, lob, sharp, ratio, spread, stems):
    tips = []
    for k in range(stems):
        an = -np.pi / 2 + (k - (stems - 1) / 2) * spread / max(stems - 1, 1) * 2 + R.normal() * .06; L = 700 + R.random() * 200; pts = limb(P, meta, 512, 1020, np.clip(512 + np.cos(an) * L, 90, 934), 1020 + np.sin(an) * L, 8, 2.5, R.normal() * .08, 2); tips += pts[4:]
        for x, y, a, t in pts[5::4]:
            for s in (-1, 1): b = a + s * (.6 + .4 * R.random()); l = (1 - t) * 260 + 90; tips += limb(P, meta, x, y, np.clip(x + np.cos(b) * l, 80, 944), np.clip(y + np.sin(b) * l, 70, 1010), 3.5, 1.5, R.normal() * .1, 3)
    tips = [p for p in tips if 70 < p[0] < 954 and 60 < p[1]]
    for _ in range(n):
        x, y, a, t = tips[R.integers(len(tips))]; h = R.random() * 26; s = size * (.65 + .6 * R.random()); an = a + R.choice([-1, 1]) * (.3 + R.random() * 1.1)
        ex, ey = x + np.cos(an) * 2.1 * s, y + np.sin(an) * 2.1 * s
        if not (12 < ex < 1012 and 12 < ey < 1010): continue
        leaf(P, meta, x, y, an, s, s * ratio * (.8 + .35 * R.random()), h, .12 + .5 * h / 26 + .35 * R.random(), lob, sharp)
def b_fern(P, meta):
    for x, y, a, t in limb(P, meta, 512, 1022, 512, 30, 7, 1.6, .02, 14)[4::4]:
        env = np.sin(np.pi * min(1, .16 + .84 * t)) ** .75 * (1 - .25 * t); L = 440 * env
        if L < 14: continue
        for s in (-1, 1):
            an = a + s * (1.22 - .35 * t); tip = (x + np.cos(an) * L, y + np.sin(an) * L); y1 = tip[1] + L * .05; pts = limb(P, meta, x, y, tip[0], y1, 2.2, 1.1, s * .04, 10); m = max(5, int(L / 21))
            for j in range(m):
                q = (j + .5) / m; xx, yy = x + (tip[0] - x) * q, y + (y1 - y) * q + 0
                l = 23 * (1 - q) ** .6 * (.5 + .5 * env) + 4
                for z in (-1, 1): leaf(P, meta, xx, yy, an + z * 1.12, l, l * .46, 4 + R.random() * 6, .3 + .3 * t + .35 * R.random(), 0, .7)
def b_ivy(P, meta):
    def ivyleaf(u, v):
        t = np.arctan2(v, u); r = np.hypot(u, v); lim = .62 + .3 * np.abs(np.cos(t * 2.5)) ** 1.5 - .35 * ss(2.5, 3.14, np.abs(t)); vv = np.minimum(np.abs(np.sin(t * 2.5)) * r, 1); return -.35 * np.exp(-(vv / .05) ** 2) + .4 * r * r, (r < lim).astype(np.float32)
    pts = []
    for k in range(7): x = 512 + (k - 3) * 135 + R.normal() * 20; pts += limb(P, meta, 512 + (k - 3) * 50, 1020, x, 60 + R.random() * 160, 5, 2, R.normal() * .09, 1)
    for _ in range(640):
        x, y, a, t = pts[R.integers(len(pts))]; s = 24 + R.random() * 28; h = R.random() * 22; x, y = np.clip(x + R.normal() * 34, 62, 962), np.clip(y + R.normal() * 24, 62, 962); P.drop(x, y, np.pi / 2 + R.normal() * .6, s, s, lambda u, v: (ivyleaf(u, v)[0] * 5, ivyleaf(u, v)[1]), 50 + h, 0); meta_add(P, meta, .12 + .5 * h / 22 + .3 * R.random(), 1)
def b_corn(P, meta):
    st = limb(P, meta, 512, 1023, 516, 130, 15, 6, .01, 8)
    for k, i in enumerate(range(3, len(st) - 4, 5)):
        x, y, a, t = st[i]; s = 1 if k % 2 else -1; L = 430 - 120 * t; n = 34
        for j in range(n):
            q = j / n; ang = -np.pi / 2 + s * (.45 + 2.0 * q ** 1.5); 
            if j == 0: px, py = x, y
            w = 25 * np.sin(np.pi * min(1, .22 + .78 * q)) ** .7 * (1 - q * .45) + 1; l = L / n; P.drop(px, py, ang, l * 1.3, w, lambda u, v: (3 + u * .1 - v * v, ((np.abs(v) < 1) & (np.abs(u) < 1)).astype(np.float32)), 55 + k * 1.5 + q * 4, 0); meta_add(P, meta, .3 + .45 * q + .15 * (k % 3) / 2, 4); px += np.cos(ang) * l; py += np.sin(ang) * l
            if not (20 < px < 1004): break
    for _ in range(70): a = -np.pi / 2 + R.normal() * .38; L = 45 + R.random() * 40; P.drop(516 + np.cos(a) * L, 145 + np.sin(a) * L, a, L, 3, lambda u, v: (rod(u, v)[0] * 2, rod(u, v)[1]), 58, 0); meta_add(P, meta, .9, 3)
CARDS = dict(pine=b_pine, oak=lambda P, m: b_broad(P, m, 760, 34, 4, .75, .52, .55, 5), fern=b_fern, bush=lambda P, m: b_broad(P, m, 1200, 25, 0, .9, .46, .66, 7), ivy=b_ivy, corn=b_corn)

def bake_macro():
    """macro.webp: R broad patches, G medium patches, B fine mottling, each centred on 0.5. Sample at 20-60 m per tile."""
    a = [np.clip(.5 + .17 * f, 0, 1) for f in (noise(2.4, 1, 10), noise(2., 4, 40), noise(1.4, 16, 200))]; Image.fromarray((half(np.dstack(a)) * 255).astype(np.uint8)).save(os.path.join(OUT, 'macro.webp'), quality=85, method=6)
ORDER = 'grass_ground forest_floor dirt gravel asphalt sidewalk clapboard shingle_wall board_batten brick stone stucco concrete log corrugated barnwood roof_asphalt roof_shake roof_metal roof_tile floor_wood plaster wallpaper tile_white tile_checker carpet ceiling wood_grain wood_worn painted_wood fabric leather metal_brushed metal_painted rust plastic cardboard broken_wood rug books rubber paper bark_pine bark_birch rock moss painted_worn ceiling_tile vinyl slate cedar cinder marble granite butcher stainless wicker linen road_paint litter'.split()
def bake(n):
    global R
    R = np.random.default_rng(zlib.crc32(n.encode()))
    if n == 'macro': bake_macro()
    elif n.startswith('leaf_'): card(n[5:], CARDS[n[5:]])
    else: globals()['t_' + n]()
    return n
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or ORDER + ['macro'] + ['leaf_' + k for k in CARDS]
    from multiprocessing import Pool
    with Pool(min(4, os.cpu_count() or 1)) as p:
        for n in p.imap_unordered(bake, want): print(n, flush=True)
    print(sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB in assets/tex')
