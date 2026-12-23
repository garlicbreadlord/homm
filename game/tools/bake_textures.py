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
def save(name, col, H, rough, bump=1., ao=.5, tint=False, aor=10, q=77, sat=1., con=.82):
    """H is a height in working pixels; col is sRGB 0..1."""
    H = np.asarray(H, np.float32)
    cav = np.clip(1 + ao * ((H - blur(H, aor)) * .16 + (H - blur(H, 2.5)) * .28), .28, 1.22)
    col = np.clip(shade(col, cav), 0, 1)
    if tint:                                  # headroom, so a white piece never clips
        col = np.clip(.72 + (col - col.mean()) * con, 0, 1); g = col.mean(-1, keepdims=True); col = g + (col - g) * sat
        for _ in range(4): col = np.clip(col * (.72 / col.mean()), 0, 1)
    dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 * bump; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 * bump
    n = np.stack([-dx, dy, np.ones_like(dx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); n = half(n)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    rough = np.clip(np.broadcast_to(rough, (S, S)), .04, 1)
    o = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, half(rough)])
    w = lambda a, f, qq: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, f), quality=qq, method=6)
    w(half(col), name + '_c.webp', q); w(o, name + '_n.webp', 68)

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
def g_forest(moss=.35, leaves=900, name='forest_floor'):
    base = noise(2.6, 2, 90) * 5; H = base + noise(1.2, 60, 500) * 1.1
    P = Pile(H); kind = []
    for _ in range(340):
        s = 3 + R.random() ** 3 * 15; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, s * (.6 + .35 * R.random()), lambda u, v, f=pebble(): (f(u, v)[0] * s * .55, f(u, v)[1]), -1); kind.append(0)
    for _ in range(leaves):
        s = 13 + R.random() * 17; f = leaf_shape(.5 + R.random() * .9, R.choice([0, 0, 3, 4])); P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, s * (.42 + .25 * R.random()), lambda u, v, f=f: ((lambda q: (q[0] * 5 + 1.5, q[1]))(f(u, v))), .4, .75); kind.append(1)
    for _ in range(420):
        s = 14 + R.random() * 26; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, 1.1, lambda u, v: (rod(u, v)[0] * 1.4 + .5, rod(u, v)[1]), .8, .8); kind.append(3)
    for _ in range(46):
        s = 25 + R.random() ** 2 * 75; w = 2 + R.random() * 3.2; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, w, lambda u, v: (rod(u, v + .8 / w * np.sin(u * 5))[0] * w * 1.3, rod(u, v)[1]), .6, .85); kind.append(2)
    kind = np.array(kind + [-1]); K = kind[P.id]; n = P.n + 1
    r1, r2 = per(P.id, n), per(P.id, n)
    soil = ramp(.5 + .2 * noise(1.6, 4, 400) , [(0, '#1d150e'), (.5, '#3a2b1d'), (1, '#594532')])
    leaf = ramp(r1, [(0, '#3d2a18'), (.35, '#574026'), (.6, '#6f5735'), (.85, '#5e3f28'), (1, '#84714c')])
    leaf = shade(leaf, .78 + .35 * r2 + .13 * noise(1.5, 20, 400)); leaf = mix(leaf, leaf * 1.35, .5 * np.exp(-(P.v / .07) ** 2))
    leaf = mix(leaf, leaf * .55, ss(.2, 1.1, noise(1.7, 12, 200)))
    stone = shade(ramp(r1, [(0, '#5b564d'), (.5, '#77726a'), (1, '#8b8272')]), .85 + .12 * noise(1.2, 40, 500))
    twig = shade(ramp(r1, [(0, '#3b2c1f'), (1, '#75614b')]), .8 + .2 * noise(1, 60, 500)); needle = ramp(r1, [(0, '#5e3f20'), (1, '#94703f')])
    c = soil
    for k, q in ((0, stone), (1, leaf), (2, twig), (3, needle)): c = np.where((K == k)[..., None], q, c)
    mm = ss(.35, 1.2, noise(2.2, 3, 70) + .35 * noise(1, 30, 300) - .02 * (P.H - blur(P.H, 30)) + moss * 2 - 1.1)
    fz = noise(.6, 90, 512); mc = ramp(.5 + .22 * fz + .12 * noise(2, 5, 60), [(0, '#141c08'), (.45, '#33451a'), (.8, '#566a29'), (1, '#7d8f3e')])
    c = mix(c, mc, mm * .92); H = P.H + mm * (fz * .8 + 1.5)
    return c, H, np.where(K == 1, .72, .9) * (1 - mm) + mm * .97
def t_forest_floor(): save('forest_floor', *g_forest(), bump=.75, ao=1., q=82)
def t_grass_ground():
    c, H, r = g_forest(.75, 260); P = Pile(H)
    for _ in range(5200):
        L = 12 + R.random() * 24; a = R.random() * 6.3; f = blade((R.random() - .5) * .8)
        P.drop(R.random() * S, R.random() * S, a, L, 1.7 + R.random() * 1.2, lambda u, v, f=f, L=L: ((lambda q: (q[0] * 5 + 2, q[1]))(f(u, v))), R.random() * 5, .8)
    n = P.n + 1; r1 = per(P.id, n); dry = per(P.id, n) > .84
    g = ramp(r1 * .8 + .1 + .1 * P.u, [(0, '#1b2a0b'), (.5, '#3c5519'), (.8, '#577428'), (1, '#7b9140')])
    d = ramp(r1, [(0, '#6d5a30'), (1, '#a6935c')]); g = np.where(dry[..., None], d, g)
    g = shade(g, .82 + .25 * np.clip(P.u, -1, 1)); c = np.where((P.id >= 0)[..., None], g, c * .8)
    save('grass_ground', c, P.H, np.where(P.id >= 0, .78, r), .6, 1.15, q=80)
def t_dirt():
    H = noise(2.4, 2, 200) * 5 + noise(1.3, 40, 500) * 1.; d1, d2, i, _ = worley(260)
    P = Pile(H)
    for _ in range(900):
        s = 2 + R.random() ** 4 * 17; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, s * (.6 + .35 * R.random()), lambda u, v, f=pebble(): (f(u, v)[0] * s * .5, f(u, v)[1]), -s * .12)
    for _ in range(120):
        s = 10 + R.random() * 26; P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, 1.2, lambda u, v: (rod(u, v)[0] * 1.5, rod(u, v)[1]), .4, .8)
    st = P.id >= 0; r1 = per(P.id, P.n + 1)
    c = ramp(.5 + .17 * noise(2, 2, 60) + .1 * noise(1, 60, 500), [(0, '#33261a'), (.5, '#594633'), (1, '#83694d')])
    damp = ss(.2, 1.4, noise(2.8, 1, 14)); c = shade(c, 1 - .38 * damp)
    sc = shade(ramp(r1, [(0, '#5a5046'), (.6, '#80766a'), (1, '#9c8c76')]), .88 + .1 * noise(1, 50, 500)); c = np.where(st[..., None], sc, c)
    save('dirt', c, P.H, np.where(st, .75, .93 - .28 * damp), .7, 1.)
def t_gravel():
    P = Pile(noise(2, 3, 100) * 3 + noise(1, 60, 500) * .8)
    for k in range(4200):
        s = 7 + R.random() ** 2.2 * 19 if k < 1900 else 3.5 + R.random() * 6; w = s * (.58 + .38 * R.random()); f = pebble(2 + R.random() * 1.3, .13)
        P.drop(R.random() * S, R.random() * S, R.random() * 6.3, s, w, lambda u, v, f=f, s=s: (f(u, v)[0] * s * .62, f(u, v)[1]), -s * .22, .75)
    n = P.n + 1; r1, r2, r3 = per(P.id, n), per(P.id, n), per(P.id, n)
    c = ramp(r1, [(0, '#4c4a48'), (.3, '#6e6b66'), (.55, '#8b8780'), (.75, '#7c6b59'), (.9, '#a49b8d'), (1, '#c4beb2')])
    vein = np.exp(-(noise(2.2, 4, 60) / .1) ** 2) * (r3 > .7); c = shade(c, .74 + .3 * r2 + .05 * noise(1.2, 40, 400) + .35 * vein)
    dirt = ramp(.5 + .2 * noise(1.4, 10, 400), [(0, '#2a231b'), (1, '#5c4f40')]); lo = ss(2.5, -4, P.H - blur(P.H, 16)); c = mix(c, dirt, np.where(P.id < 0, 1, lo * .75))
    save('gravel', c, P.H, .84 - .12 * r2 + .1 * lo, .5, .95, aor=8)
def t_asphalt():
    d1, d2, i, _ = worley(15000); st = ss(0, 1.3, (d2 - d1) - .8); tone = per(i, 15000); big = noise(2.6, 1, 14)
    stone = st * (.35 + .65 * ss(.2, .9, tone + .1 * big))
    H = noise(2.4, 2, 40) * 1.4 + stone * 1.5 + noise(1, 90, 500) * .28
    c = ramp(.5 + .16 * big + .1 * noise(1, 40, 500), [(0, '#262626'), (.5, '#3a3a39'), (1, '#525150')])
    ag = ramp(per(i, 15000), [(0, '#454443'), (.6, '#6a6864'), (.9, '#8a857b'), (1, '#aba598')]); c = mix(c, ag, stone * .62)
    e1, e2, _, _ = worley(9); wx, wy = noise(2.2, 2, 80) * 13, noise(2.2, 2, 80) * 13; e = warp(e2 - e1, wx, wy)
    act = ss(-.3, .6, noise(2.5, 1, 6)); crack = ss(4.2, 1.2, e) * act
    f1, f2, _, _ = worley(230); al = warp(f2 - f1, wx * .4, wy * .4); zone = ss(.9, 1.5, noise(3, 1, 7)); crack = np.maximum(crack, ss(2.6, .8, al) * zone * .85)
    seal = ss(15, 10, e + noise(2, 4, 60) * 2.5) * ss(.5, .9, noise(2.5, 1, 5))
    pat = ss(-2, 2, 130 - np.maximum(np.abs(X - 690 + noise(2, 2, 40) * 4), np.abs(Y - 330) * 1.5)); pat_edge = ss(6, 1, np.abs(130 - np.maximum(np.abs(X - 690), np.abs(Y - 330) * 1.5)))
    c = mix(c, c * .78, pat * .7); c = mix(c, flat('#171717'), np.clip(seal * .8 + pat_edge * .3, 0, 1)); c = mix(c, flat('#0f0e0d'), crack * .9)
    oil = ss(1.5, 2.6, noise(2.8, 2, 20)); c = shade(c, 1 - .35 * oil)
    H = H * (1 - .75 * seal) + seal * 1.2 + pat * .9 - crack * 6
    save('asphalt', c, H, .88 - .1 * stone - .32 * seal - .25 * oil, .8, .7)
def t_sidewalk():
    g = S / 2; jx = np.minimum(X % g, g - X % g); jy = np.minimum(Y % g, g - Y % g); j = np.minimum(jx, jy) + noise(1.6, 20, 200) * .8; sl = (X // g + 2 * (Y // g)).astype(int)
    joint = ss(7, 3.5, j); bev = ss(18, 6, j); tone = np.array([.96, 1.05, 1.01, .92])[sl]
    broom = noise(1., 40, 480, ax=26)
    H = noise(2.4, 2, 60) * 1.3 + broom * .42 * (j > 20) - bev * 2.2 - joint * 8 + noise(.8, 100, 500) * .3
    pits = ss(1.9, 2.6, noise(.8, 50, 260)); H -= pits * 2.2
    c = ramp(.5 + .15 * noise(2.4, 2, 50) + .07 * noise(.8, 60, 500), [(0, '#6b6862'), (.5, '#8c8880'), (1, '#aaa69c')]); c = shade(c, tone)
    e1, e2, _, _ = worley(5); cr = ss(3.4, 1., warp(e2 - e1, noise(2.2, 2, 80) * 16, noise(2.2, 2, 80) * 16)) * ss(.0, .6, noise(2.5, 1, 5))
    st = ss(.7, 2, noise(2.6, 2, 24)); c = shade(c, 1 - .25 * st); ms = joint * ss(-.4, .8, noise(1.8, 4, 60)); c = mix(c, flat('#2a2722'), np.clip(joint * .85 + cr * .85, 0, 1)); c = mix(c, flat('#38421f'), ms * .8)
    gum = np.zeros((S, S), np.float32)
    for _ in range(16): gum = np.maximum(gum, ss(1, .75, np.hypot((X - R.random() * S), (Y - R.random() * S)) / (4 + R.random() * 5)))
    c = mix(c, flat('#4a4742'), gum * .7)
    save('sidewalk', c, H - cr * 5 + ms * 3, .86 + .06 * joint, .75, .8)

# ---------- walls ----------
def paint_over(ring, fib, kn, chip, base_wood=('#5b4a38', '#8d7458', '#a99274'), grey=.3):
    """Old paint over bare wood. chip = 1 where the paint has gone."""
    w = ramp(.62 - .42 * ring + .1 * fib - .5 * kn, [(0, base_wood[0]), (.5, base_wood[1]), (1, base_wood[2])]); g = w.mean(-1, keepdims=True); return w * (1 - grey) + g * grey
def chipmask(edge, amt, ax=5, soft=.12):
    n = noise(1.9, 5, 260, ax=ax) + .45 * noise(1., 40, 400, ax=ax) + .55 * noise(3, 1, 7) + edge
    return ss(amt, amt + soft, n)
def t_clapboard():
    rows = 8; ids, ed, n, v, r = planks(rows); ring, fib, kn = boardgrain(ids, n, F=20, knots=5)
    h = S / rows; end = ed; lap = v * 9.                                   # each board stands proud at its lower edge
    butt = ss(3., 1., np.abs(end - 0) + 99 * ((v * h < 3) | (v * h > h - 3)))
    under = ss(.13, .0, v)                                              # shadowed lip just under the board above
    chip = chipmask(1.0 * ss(.86, 1, v) + .5 * under + .6 * butt, 2.15); chip = np.clip(chip + kn * .25 * (fib > 0), 0, 1)
    wood = paint_over(ring, fib, kn, chip); tone = per(ids, n, .955, 1.03)
    dirt = ss(.2, 2.2, noise(2.4, 2, 60, ax=.35)) * .5 + under * .5
    p = shade(ramp(.5 + .1 * noise(1.8, 3, 200), [(0, '#c4c2bc'), (.5, '#dad8d2'), (1, '#e6e5e1')]), tone * (1 + .018 * fib))
    p = mix(p, flat('#7d7566'), dirt * .34); pr = ss(.35, .0, np.abs(chip - .4)) * .4; p = shade(p, 1 - pr * .5)
    pts = [(x * S / 4 + 60 + R.random() * 10, (k + .86) * h) for k in range(rows) for x in range(4)]; nl, nd = nails(pts, 4); rs = rust_streak(pts, 26, 3)
    c = mix(p, wood, chip); c = mix(c, flat('#7a4a28'), rs * .5); c = mix(c, flat('#4b3527'), nl * .55); c = shade(c, 1 - .6 * ss(4.5, 0, v * h) - .5 * butt)
    H = lap + fib * .16 + ring * .15 * (1 + chip) - chip * 1.1 - butt * 3 - nl * .9 + noise(2, 6, 60) * .35
    save('clapboard', c, H, .52 + .36 * chip + .15 * dirt, .85, .55, True)
def t_shingle_wall():
    rows = 10; h = S / rows; r = np.floor(Y / h).astype(int); ids = np.zeros((S, S), int); ex = np.full((S, S), 99., np.float32); off = np.zeros((S, S), np.float32); n = 0
    for k in range(rows):
        cs = [0.]; 
        while cs[-1] < S - 60: cs.append(cs[-1] + 34 + R.random() * 62)
        c = np.array(cs[:-1]) + R.random() * 60; c %= S; c.sort(); m = r == k; xs = X[m]
        j = np.searchsorted(c, xs) % len(c); ids[m] = n + j; b = np.full(xs.shape, 99., np.float32)
        for q in c: b = np.minimum(b, np.abs((xs - q + S / 2) % S - S / 2))
        ex[m] = b; n += len(c)
    yl = Y - r * h; low = per(ids, n, -7, 4) + noise(1.5, 20, 200) * .8; v = yl / h
    past = yl > h - 6 + low; ring, fib, kn = [T(a) for a in grain(26, 3)]; oy, ox = R.integers(0, S, n)[ids], R.integers(0, S, n)[ids]
    g = lambda a: a[(Y.astype(int) + oy) % S, (X.astype(int) + ox) % S]; ring, fib = g(ring), g(fib)
    gap = ss(3.4, 1.2, ex); tone = per(ids, n, .74, 1.12); warm = per(ids, n)
    c = ramp(.6 - .28 * ring + .13 * fib, [(0, '#7d7266'), (.5, '#b8ada0'), (1, '#dad2c8')]); c = mix(c, c * np.array([1.05, .96, .86], np.float32), warm * .7); c = shade(c, tone)
    c = shade(c, 1 - .5 * ss(.8, 1, v) * ss(-.5, 1.5, noise(1.5, 10, 200)) ); shd = ss(9, 0, yl); c = shade(c, (1 - .75 * gap) * (1 - .62 * shd) * np.where(past, .32, 1))
    H = v * 9 + per(ids, n, -1.2, 1.2) + fib * .5 - ring * .5 - gap * 6 - past * 7 + per(ids, n, -.03, .03) * (X % 40)
    save('shingle_wall', c, H, .88 - .05 * ring, .8, .6, True, sat=.75)
def t_board_batten():
    n = 4; w = S / n; bid = (X // w).astype(int); xl = X - bid * w; ring, fib, kn = grain(16, 5); ring, fib, kn = T(ring), T(fib), T(kn)
    oy = (R.integers(0, S, n)[bid] + Y.astype(int)) % S; ix = X.astype(int); ring, fib, kn = ring[oy, ix], fib[oy, ix], kn[oy, ix]
    d = np.abs(xl - w / 2); bat = ss(30, 27, d); edge = ss(5, 0, np.abs(d - 29)); foot = ss(40, 29, d) * (1 - bat)
    chip = T(chipmask(0, 2.1)); chip = np.maximum(chip, ss(1.5, 1.8, T(noise(1.6, 6, 200, ax=5)) + edge * .7) * bat)
    wood = paint_over(ring, fib, kn, chip); p = shade(ramp(.5 + .1 * noise(1.8, 3, 200), [(0, '#c2c0ba'), (.5, '#d9d7d1'), (1, '#e6e5e1')]), 1 + .025 * fib + .03 * (bid % 2))
    run = T(noise(1.5, 6, 200, ax=14)); p = mix(p, flat('#75705f'), ss(.3, 2.4, run + .5 * noise(2.5, 2, 20)) * .45)
    pts = [((k + .5) * w, y) for k in range(n) for y in (128, 384, 640, 896)]; nl, _ = nails(pts, 4.5); rs = rust_streak(pts, 45, 4)
    c = mix(p, wood, chip); c = mix(c, flat('#7a4a28'), rs * .45); c = mix(c, flat('#4b3527'), nl * .6); c = shade(c, 1 - .5 * foot)
    save('board_batten', c, bat * 11 + fib * .22 + ring * .2 - chip * 1.2 - nl, .55 + .33 * chip, .8, .5, True)
def bricks(rows, cols, mort, wob=1.6, sq=5, round_=5.):
    bh, bw = S / rows, S / cols; wx, wy = noise(2, 6, 120) * wob, noise(2, 6, 120) * wob; y = Y + wy; r = np.floor(y / bh).astype(int)
    x = X + wx + (r % 2) * bw / 2; cidx = np.floor(x / bw).astype(int); ids = (r % rows) * cols + cidx % cols; n = rows * cols
    dx = np.abs((x % bw) - bw / 2); dy = np.abs((y % bh) - bh / 2); a = bw / 2 - mort - per(ids, n, 0, 1.6); b = bh / 2 - mort - per(ids, n, 0, 1.4)
    qx, qy = np.maximum(dx - a + round_, 0), np.maximum(dy - b + round_, 0); d = round_ - np.hypot(qx, qy) + np.minimum(np.maximum(dx - a, dy - b) + round_, 0) * 0
    d = np.where((qx == 0) & (qy == 0), round_ + np.minimum(a - round_ - dx, b - round_ - dy), d); return ids, n, d
def t_brick():
    ids, n, d = bricks(20, 8, 4.2); chipn = noise(1.7, 12, 260); d = d - ss(.9, 2.4, chipn) * 7 * ss(16, 0, d)
    face = ss(-.6, 2.4, d); rough = noise(1.3, 20, 500); sand = noise(.4, 150, 512)
    t = per(ids, n); hue = per(ids, n); c = ramp(t * .75 + .12 + .06 * rough, [(0, '#8d7f78'), (.3, '#b3a49b'), (.7, '#cfc1b7'), (1, '#e6dace')])
    c = shade(c, np.where(hue > .9, .62, 1)); c = mix(c, c * np.array([1.06, .95, .88], np.float32), per(ids, n) * .8)
    pits = ss(2.1, 2.7, noise(1.2, 25, 200)); eff = ss(.9, 2.2, noise(2.3, 2, 50) + .3 * rough); c = mix(c, flat('#dcd8d0'), eff * .3)
    soot = ss(.4, 2.2, noise(2.6, 1, 20)); c = shade(c, 1 - .22 * soot - .22 * pits + .025 * sand)
    m = shade(ramp(.5 + .12 * noise(1.5, 6, 200), [(0, '#a5a096'), (1, '#cdc8bd')]), .95 + .06 * sand); c = mix(m, c, face)
    H = face * 5.5 + per(ids, n, -1.2, 1.2) * face + blur(rough, 1.5) * .5 * face - pits * 1.4 * face + (1 - face) * (sand * .55 + noise(1.6, 10, 100) * .8)
    save('brick', c, H, .84 + .1 * (1 - face), .75, .42, True, q=82, sat=.95)
def t_stone():
    # coursed ashlar with split faces: three course heights, random widths
    hs = [150, 110, 190, 130, 170, 120, 154]; ys = np.cumsum([0] + hs); ids = np.zeros((S, S), int); d = np.full((S, S), 99., np.float32); n = 0
    wx, wy = noise(2, 5, 90) * 3, noise(2, 5, 90) * 3; yy, xx = (Y + wy) % S, (X + wx) % S
    for k, h in enumerate(hs):
        m = (yy >= ys[k]) & (yy < ys[k + 1]); cs = [R.random() * 90]
        while cs[-1] < S - 170 + cs[0]: cs.append(cs[-1] + 120 + R.random() * 170)
        c = np.array(cs[:-1] if S + cs[0] - cs[-1] < 90 else cs); xs = xx[m]; b = np.full(xs.shape, 999., np.float32)
        for q in c: b = np.minimum(b, np.abs((xs - q + S / 2) % S - S / 2))
        ids[m] = n + np.searchsorted(np.sort(c), xs) % len(c); y = yy[m]; e = np.minimum(b, np.minimum(y - ys[k], ys[k + 1] - y)); d[m] = e; n += len(c)
    d -= 6 + noise(1.8, 10, 200) * 1.6; face = ss(-1, 4, d); f1, f2, i, _ = worley(420); facet = blur(per(i, 420, -1, 1), 5); r = noise(1.7, 6, 300)
    tilt = per(ids, n, -.02, .02) * (X % 200) + per(ids, n, -2, 2)
    H = face * (9 + facet * 3.6 + blur(r, 1.6) * 1.9 + ss(0, 40, d) * 5) + tilt * face + (1 - face) * noise(.6, 60, 500) * .6
    c = ramp(per(ids, n) * .7 + .15 + .05 * r + .06 * facet, [(0, '#8b857b'), (.4, '#b3ada1'), (.7, '#c9c0b0'), (1, '#dbd5ca')]); c = shade(c, 1 + .05 * noise(.8, 60, 500))
    li = ss(1., 2.2, noise(2, 4, 80) + .4 * noise(1, 40, 300)); c = mix(c, flat('#8f9080'), li * .45 * face); m = shade(flat('#a09a8e'), .85 + .07 * noise(.5, 100, 512)); c = mix(m, c, face)
    save('stone', c, H, .88, .7, .4, True, sat=.85)
def t_stucco():
    a = noise(1.7, 18, 160); b = noise(1., 60, 512); tr = np.maximum(a, -.4) * 1.8; sw = noise(1.4, 10, 220, ax=3)
    e1, e2, _, _ = worley(6); cr = ss(2.6, .7, warp(e2 - e1, noise(2.1, 2, 90) * 18, noise(2.1, 2, 90) * 18)) * ss(.2, .9, noise(2.5, 1, 6))
    H = tr + b * .3 + sw * .7 - cr * 3.4; c = ramp(.55 + .1 * a + .05 * b + .1 * noise(2.6, 1, 24), [(0, '#a5a199'), (.5, '#cdcac3'), (1, '#e6e4de')])
    st = ss(.6, 2.2, T(noise(1.8, 3, 80, ax=5))); c = mix(c, flat('#8e8673'), st * .35); c = mix(c, flat('#6f685c'), cr * .8)
    save('stucco', c, H, .9, .55, .55, True, aor=6)
def t_concrete():
    n = 6; h = S / n; b = (Y // h).astype(int); yl = Y - b * h; ring, fib, kn = grain(16, 5); ox = (R.integers(0, S, n)[b] + X.astype(int)) % S; oy = Y.astype(int); ring, fib = ring[oy, ox], fib[oy, ox]
    fin = ss(3.6, 1, np.minimum(yl, h - yl) + noise(2, 6, 90)); bug = ss(2., 2.5, noise(1.2, 25, 160)); sp = noise(.8, 80, 512)
    H = R.uniform(-1, 1, n)[b] * 1.1 + ring * .55 + fib * .35 + fin * 1.7 - bug * 3.5 + noise(2.4, 2, 40) * 1.2 + sp * .2
    c = ramp(.52 + .15 * noise(2.6, 1, 40) + .045 * sp - .05 * ring + .03 * fib, [(0, '#908e89'), (.5, '#bbb9b4'), (1, '#dad8d2')]); c = shade(c, R.uniform(.94, 1.05, n)[b])
    st = ss(.5, 2.3, T(noise(1.7, 4, 120, ax=9)) + .5 * noise(2.6, 1, 8)); c = shade(c, 1 - .3 * st - .5 * bug)
    save('concrete', c, H, .84 - .08 * st, .85, .7, True)
def t_log():
    n = 6; h = S / n; b = (Y // h).astype(int); t = (Y - b * h) / h * 2 - 1; t += noise(3, 1, 5, ax=4) * .035; prof = np.sqrt(np.clip(1 - (t * .97) ** 2, 0, 1)); ring, fib, kn = grain(34, 9, wav=1.5)
    ox = (R.integers(0, S, n)[b] + X.astype(int)) % S; oy = Y.astype(int); ring, fib, kn = ring[oy, ox], fib[oy, ox], kn[oy, ox]
    chk = ss(2.0, 2.4, noise(1.5, 7, 160, ax=20) + .4 * (1 - np.abs(t))); chink = ss(.86, .95, np.abs(t))
    c = ramp(.62 - .3 * ring + .12 * fib - .5 * kn, [(0, '#5f5042'), (.45, '#94826d'), (1, '#c4b5a0')]); c = shade(c, R.uniform(.86, 1.08, n)[b] * (.55 + .45 * prof ** .5)); c = shade(c, 1 - .7 * chk)
    c = mix(c, shade(flat('#b0a898'), .8 + .08 * noise(.8, 50, 500)), chink * .85); w = ss(.4, 2, noise(2.4, 2, 40, ax=2)); g = c.mean(-1, keepdims=True); c = mix(c, np.repeat(g, 3, -1) * .95, w * .6)
    save('log', c, prof * 46 * .55 + fib * .5 - ring * .5 - chk * 4 + kn * 1.5 + chink * noise(1, 40, 400) * .8, .8, .8, .25, True, sat=.75)
def t_corrugated():
    n = 16; ph = X / S * n * 2 * np.pi; w = np.cos(ph); seam = ss(5, 1.5, np.abs(Y - 610) + noise(2, 4, 40) * .6); dents = noise(3, 1, 10) * 2.2
    pts = [((k * 2 + .0) * S / n, y) for k in range(n // 2) for y in (70, 330, 636, 850)]; nl, nd = nails(pts, 7)
    run = T(noise(1.4, 5, 200, ax=16)); below = np.zeros((S, S), np.float32) + ss(200, 0, (Y - 610) % S) * .8
    rust = ss(.95, 1.9, noise(2.1, 3, 200) * .7 + run * .5 + below - .1 * w + .9 * ss(26, 4, nd)); rs = rust_streak(pts, 110, 7); rust = np.clip(rust + rs * .75, 0, 1)
    sp = noise(1.5, 6, 90); z = shade(ramp(.5 + .1 * sp + .1 * noise(2.5, 1, 20), [(0, '#a5a8aa'), (.5, '#c6c9ca'), (1, '#dfe1e1')]), 1 + .02 * noise(1, 30, 400))
    rc = shade(ramp(.5 + .25 * noise(1.5, 10, 400), [(0, '#4f2f1f'), (.5, '#8a5433'), (1, '#b27848')]), 1.0); c = mix(z, rc, rust * .85); c = mix(c, flat('#6b6a68'), nl * .5); c = shade(c, 1 - .6 * seam * (Y > 610 - 2) - .1 * (1 - w))
    save('corrugated', c, w * 8 + dents + nl * 3.5 + rust * noise(1, 60, 500) * .5 + (Y < 610) * 1.5 * ss(610 - S / 2, 610 - S / 2 + 60, Y), .36 + .52 * rust + .05 * sp, .85, .3, True, sat=.8)
def t_barnwood():
    ws = [118, 142, 104, 156, 126, 134, 112, 132]; xs = np.cumsum([0] + ws); b = np.searchsorted(xs, X.ravel(), side='right').reshape(S, S) - 1; b = np.clip(b, 0, 7); xl = X - xs[b]; w = np.array(ws)[b]
    ring, fib, kn = [T(a) for a in grain(26, 9, wav=2.6)]; oy = (R.integers(0, S, 8)[b] + Y.astype(int)) % S; ox = (R.integers(0, S, 8)[b] + X.astype(int)) % S; ring, fib, kn = ring[oy, ox], fib[oy, ox], kn[oy, ox]
    e = np.minimum(xl, w - xl) + T(noise(2.4, 2, 60, ax=3)) * 1.4; gap = ss(5.5, 2.5, e); chk = ss(1.5, 1.95, T(noise(1.2, 5, 120, ax=26))); cup = -((xl / w * 2 - 1) ** 2) * -2.
    pts = [(xs[k] + ws[k] * f, y + R.random() * 8) for k in range(8) for f in (.25, .75) for y in (150, 660)]; nl, _ = nails(pts, 5); rs = rust_streak(pts, 90, 6)
    c = ramp(.62 - .36 * ring + .16 * fib - .4 * kn, [(0, '#6f675e'), (.45, '#aaa198'), (1, '#d5cfc7')]); c = shade(c, R.uniform(.8, 1.14, 8)[b]); br = ss(.2, 1.8, noise(2.4, 2, 30) + R.uniform(-1, 1, 8)[b]); c = mix(c, c * np.array([1.08, .92, .74], np.float32), br)
    c = shade(c, (1 - .72 * chk) * (1 - .85 * gap)); c = mix(c, flat('#5d3a24'), rs * .55); c = mix(c, flat('#33261d'), nl * .8)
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
    ids, n, ex, yl, h, j = tabs(14, 60, 120, 0); lam = per(ids, n) > .45; ex += noise(1.6, 20, 200) * .7; cut = lam & (yl > 0)
    gr = noise(.15, 220, 512); g2 = noise(.6, 60, 400); v = yl / h; top = np.where(lam, 3.4, 0) * ss(0, 4, ex)
    c = ramp(per(ids, n) * .5 + .25 + .13 * gr + .05 * g2, [(0, '#5f5d5b'), (.4, '#a19e9a'), (.8, '#c9c6c1'), (1, '#efece6')]); shd = ss(9, 1, yl + noise(1.5, 20, 200) * .8); c = shade(c, (1 - .6 * shd) * (1 - .45 * ss(4, 0, ex) * (~lam)))
    st = ss(.5, 2.4, T(noise(1.9, 2, 60, ax=5))); c = shade(c, 1 - .28 * st); ms = ss(1.7, 2.5, noise(2, 3, 90) + .5 * shd); c = mix(c, flat('#75785a'), ms * .5)
    save('roof_asphalt', c, v * 7 + top + gr * .75 + g2 * .4 + ms * 2, .93, .8, .6, True, q=86)
def t_roof_shake():
    ids, n, ex, yl, h, j = tabs(9, 38, 104, 9); v = yl / h; past = yl > h - 9 + j + noise(1.4, 16, 200) * 1.6; ring, fib, kn = [T(a) for a in grain(30, 2)]
    oy, ox = R.integers(0, S, n)[ids], R.integers(0, S, n)[ids]; g = lambda a: a[(Y.astype(int) + oy) % S, (X.astype(int) + ox) % S]; ring, fib = g(ring), g(fib); split = T(noise(1.4, 8, 160, ax=12))
    gap = ss(4.5, 1.6, ex + noise(1.6, 14, 160)); c = ramp(.58 - .28 * ring + .13 * fib + .08 * split, [(0, '#6b635a'), (.5, '#aba196'), (1, '#d8d1c7')]); c = shade(c, per(ids, n, .68, 1.16)); c = mix(c, c * np.array([1.08, .94, .8], np.float32), per(ids, n) * .8)
    shd = ss(14, 0, yl); c = shade(c, (1 - .85 * gap) * (1 - .6 * shd) * np.where(past, .28, 1)); ms = ss(1.2, 2.2, noise(1.9, 3, 120) + .6 * shd + .4 * gap); c = mix(c, shade(flat('#5e6b36'), .8 + .2 * noise(.7, 60, 500)), ms * .75)
    save('roof_shake', c, v * 14 + per(ids, n, -3, 3) + fib * .9 - ring * .8 + split * 1.1 - gap * 10 - past * 11 + ms * 3, .91, .7, .5, True, sat=.8)
def t_roof_metal():
    n = 4; w = S / n; b = (X // w).astype(int); xl = X - b * w; rib = ss(13, 7, np.abs(xl - w / 2)); mi = ss(30, 0, np.abs(np.abs(xl - w / 2) - w * .25)) * 1.4; oil = noise(3, 1, 8, ax=.5) * 1.6
    scr = noise(1.2, 20, 400, ax=.06); ch = ss(1.9, 2.3, noise(1.7, 8, 260) + rib * .5); run = T(noise(1.5, 4, 160, ax=18))
    c = shade(ramp(.5 + .1 * noise(2.2, 2, 100), [(0, '#aeadab'), (.5, '#c9c8c6'), (1, '#dddcda')]), 1 + .015 * scr); c = mix(c, flat('#7b7468'), ss(.4, 2.4, run) * .4); c = mix(c, flat('#7e4e30'), ch * .85); ft = ss(20, 11, np.abs(xl - w / 2)) * (1 - rib); c = shade(c, 1 - .35 * ft)
    save('roof_metal', c, rib * 13 + mi + oil - ch * 1.2 + scr * .06, .42 + .4 * ch + .1 * ss(.4, 2.4, run), .8, .3, True)
def t_roof_tile():
    cols, rows = 8, 6; w, h = S / cols, S / rows; r = (Y // h).astype(int); cidx = (X // w).astype(int); ids = r * cols + cidx; n = cols * rows; low = per(ids, n, -5, 5); yl = Y - r * h; xl = (X - cidx * w) / w * 2 - 1
    barrel = np.sqrt(np.clip(1 - (xl / .72) ** 2, 0, 1)); pan = np.abs(xl) > .72; arc = 20 * barrel; lip = (yl + low - arc + 14) % h; shd = ss(30, 2, lip); prof = np.where(pan, 8 * (np.abs(xl) - .72) * 1.5, barrel * 34)
    c = ramp(per(ids, n) * .6 + .2 + .07 * noise(1.6, 6, 300), [(0, '#8c7a6e'), (.4, '#bba698'), (.75, '#d2c0b1'), (1, '#e4d8ca')]); c = shade(c, 1 + .05 * noise(.7, 80, 500)); c = shade(c, (1 - .5 * shd) * np.where(pan, .55, .62 + .4 * barrel))
    li = ss(1.2, 2.3, noise(1.9, 4, 160)); c = mix(c, flat('#8c8d78'), li * .5); H = prof + lip / h * 13 + noise(1.5, 15, 300) * .6 + per(ids, n, -2, 2)
    save('roof_tile', c, H, .82, .75, .25, True, sat=.95)

# ---------- interior ----------
def t_floor_wood():
    rows = 14; ids, ed, n, v, r = planks(rows, (.4, .8)); ring, fib, kn = boardgrain(ids, n, F=17, knots=7, wav=3); gap = ss(2.8, .9, ed); h = S / rows
    c = ramp(.64 - .3 * ring + .1 * fib - .6 * kn, [(0, '#6b5745'), (.4, '#a39079'), (.75, '#bfae99'), (1, '#d3c5b2')]); c = shade(c, per(ids, n, .78, 1.12)); c = mix(c, c * np.array([1.07, .95, .82], np.float32), per(ids, n) * .8)
    wear = ss(.3, 2, noise(2.6, 1, 20)); scr = ss(2.6, 3.2, noise(1., 30, 400, ax=18))
    c = mix(c, np.repeat(c.mean(-1, keepdims=True), 3, -1) * 1.02, wear * .45); c = shade(c, (1 - .85 * gap) * (1 - .22 * ss(.8, 2.2, noise(2.3, 2, 50)))); c = shade(c, 1 + .18 * scr)
    save('floor_wood', c, -gap * 5 + ss(0, 9, ed) * 1.1 + fib * .22 - ring * .4 + per(ids, n, -.4, .4) - scr * .6, .38 + .3 * wear + .3 * gap + .07 * fib - .06 * ring, .8, .4, True, sat=.72)
def t_plaster():
    rl = noise(1.2, 30, 260); lo = noise(2.8, 1, 16); tw = noise(1.7, 6, 80, ax=2.5); e1, e2, _, _ = worley(4); cr = ss(2.2, .6, warp(e2 - e1, noise(2.1, 2, 90) * 22, noise(2.1, 2, 90) * 22)) * ss(.5, 1.1, noise(2.5, 1, 6))
    c = ramp(.55 + .1 * lo + .035 * rl, [(0, '#b4b1aa'), (.5, '#cfccc6'), (1, '#e2e0db')]); st = ss(1., 2.6, noise(2.4, 1, 30)); c = mix(c, flat('#9c917b'), st * .3); c = mix(c, flat('#77716a'), cr * .7)
    save('plaster', c, blur(rl, 1) * .26 + tw * .75 + lo * 1.6 - cr * 2.2, .84 - .035 * rl, .7, .5, True, aor=6)
def t_wallpaper():
    n = 4; w = S / n; u = (X % w) / w * 2 - 1; off = ((X // w) % 2) * .5; v = ((Y / (S / 4) + off) % 1) * 2 - 1; t = np.arctan2(v, u); rr = np.hypot(u, v * 1.0)
    pet = .36 + .17 * np.cos(6 * t); motif = ss(.03, -.03, rr - pet) * (1 - ss(.02, -.02, rr - .13)) ; ringm = ss(.035, .0, np.abs(rr - (.66 + .08 * np.cos(4 * t)))); stem = ss(.05, .02, np.abs(u - .22 * np.sin(v * np.pi))) * (np.abs(v) > .5)
    lf = np.zeros((S, S), np.float32)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a, b = (u * sx - .55), (v * sy - .55); q, p = (a + b) / 1.41, (a - b) / 1.41; lf = np.maximum(lf, ss(1.05, .9, (q / .3) ** 2 + (p / .11) ** 2) * (1 - ss(.02, .008, np.abs(p)) * .8))
    M = blur(np.clip(np.maximum.reduce([motif, ringm, stem, lf]), 0, 1), .8); fade = ss(-1.2, .8, noise(2.2, 2, 80) + .5 * noise(1, 40, 400)); M *= .55 + .45 * fade
    strip = ss(2.5, .8, np.abs((X - 3) % (S / 2) - 1)); c = shade(flat('#d6d1c6'), 1 + .012 * noise(.6, 60, 512)); c = mix(c, flat('#8a8272'), M * .85); lin = np.sin(X / S * 2 * np.pi * 64) * .5 + .5; c = shade(c, .985 + .025 * lin)
    st = ss(.9, 2.4, noise(2.5, 1, 30) + .4 * T(noise(1.6, 3, 60, ax=6))); c = mix(c, flat('#8a7350'), st * .36); c = shade(c, 1 - .35 * strip); bub = noise(2.4, 3, 40)
    save('wallpaper', c, M * .7 + bub * 1.1 - strip * 1.2 + noise(.8, 60, 500) * .15, .78 - .14 * M, .8, .6, True, sat=.9)
def tiles(n, g, chk):
    w = S / n; i, j = (X // w).astype(int), (Y // w).astype(int); ids = j * n + i; m = n * n; e = np.minimum(np.minimum(X % w, w - X % w), np.minimum(Y % w, w - Y % w)) + noise(1.8, 20, 200) * .25; f = ss(g, g + 2.5, e); bev = ss(g, g + 8, e)
    tl = per(ids, m, -.012, .012) * (X % w - w / 2) + per(ids, m, -.012, .012) * (Y % w - w / 2); e1, e2, k, _ = worley(m); cr = ss(2., .6, warp(e2 - e1, noise(2.1, 3, 80) * 9, noise(2.1, 3, 80) * 9)) * (per(ids, m) > .86) * f; return i, j, ids, m, e, f, bev, tl, cr
def t_tile_white():
    i, j, ids, m, e, f, bev, tl, cr = tiles(8, 3.2, 0); c = shade(ramp(.6 + .06 * noise(2, 3, 100), [(0, '#cdccc6'), (1, '#eceBe6'.lower())]), per(ids, m, .95, 1.03)); gr = shade(ramp(.5 + .22 * noise(2, 3, 90), [(0, '#5c564c'), (1, '#a39c8e')]), .95 + .06 * noise(.6, 80, 500))
    gm = ss(1.2, 2.3, noise(2.3, 2, 60) + ss(30, 0, e) * .7); c = mix(c, flat('#a2977e'), gm * .4); c = mix(gr, c, f); c = mix(c, flat('#4a443b'), cr * .85)
    save('tile_white', c, bev * 4.5 + tl * f - cr * 1.6 + (1 - f) * noise(.6, 60, 500) * .4 + noise(2.6, 4, 30) * .25, np.where(f > .5, .13 + .22 * gm + .02 * noise(2, 6, 90), .9), .8, .4, True)
def t_tile_checker():
    i, j, ids, m, e, f, bev, tl, cr = tiles(4, 2., 1); dk = (i + j) % 2; swirl = warp(noise(2.1, 3, 90), noise(2.4, 2, 20) * 45, noise(2.4, 2, 20) * 45)
    a = ramp(.5 + .22 * swirl, [(0, '#a9a294'), (.5, '#c6c0b2'), (1, '#dcd7ca')]); b = ramp(.45 + .2 * swirl, [(0, '#17181a'), (.6, '#28292b'), (1, '#4a4a49')]); c = np.where(dk[..., None] > 0, b, a); c = shade(c, per(ids, m, .92, 1.06))
    wear = ss(.2, 1.9, noise(2.5, 1, 30)); sc = ss(2.4, 3.1, noise(1, 30, 400, ax=14)) + ss(2.5, 3.2, T(noise(1, 30, 400, ax=14))); c = mix(c, flat('#7d776b'), wear * .2 + np.clip(sc, 0, 1) * .22); c = mix(flat('#2b2822'), c, f); c = mix(c, flat('#191714'), cr * .8)
    save('tile_checker', c, bev * 1.6 + tl * f * .7 - cr * 1.6 - sc * .3 + noise(2.6, 4, 30) * .3, np.where(f > .5, .24 + .32 * wear + .1 * np.clip(sc, 0, 1), .9), .8, .4)
def t_carpet():
    d1, d2, i, _ = worley(11000); wx = noise(2, 4, 60) * 2; t = ss(5.5, 0, d1); cl = noise(2.3, 3, 60); fz = noise(.3, 150, 512)
    c = ramp(.5 + .2 * (per(i, 11000) - .5) + .1 * fz + .1 * cl, [(0, '#8c8984'), (.5, '#bfbcb6'), (1, '#e2dfd9')]); c = shade(c, .82 + .22 * t); st = ss(1.3, 2.6, noise(2.4, 1, 24)); c = mix(c, flat('#7a6a50'), st * .35)
    save('carpet', c, blur(t, 1) * 3 + fz * .35 + cl * 1.8 + per(i, 11000, -.5, .5), .97, .7, .4, True)
def t_ceiling():
    n = 4; w = S / n; e = np.minimum(np.minimum(X % w, w - X % w), np.minimum(Y % w, w - Y % w)); ids = ((X // w) + 4 * (Y // w)).astype(int); bar = ss(8, 6.5, e); drop = ss(8, 15, e)
    hole = np.maximum(ss(1.75, 2.2, noise(1., 45, 260)), ss(2.1, 2.5, noise(1.2, 18, 90, ax=2.4))) * (1 - bar); c = shade(ramp(.6 + .08 * noise(1, 40, 500), [(0, '#c4c1b9'), (1, '#e4e2dc')]), per(ids, 16, .94, 1.03)); c = shade(c, 1 - .62 * hole)
    dd = np.hypot(X - 330, (Y - 640)) + noise(2.2, 2, 40) * 13; st = ss(95, 60, dd) * .3 + ss(9, 2, np.abs(dd - 92)) * .5; st = np.maximum(st, ss(1.7, 2.8, noise(2.6, 1, 20)) * .4); c = mix(c, flat('#93703f'), st * .75 * (1 - bar)); c = mix(c, flat('#d7d5d0'), bar); c = shade(c, 1 - .5 * ss(4, 0, np.abs(e - 9)))
    save('ceiling', c, bar * 5 + drop * 1.5 - hole * 3.2 + noise(1, 40, 500) * .4 * (1 - bar), .9 - .4 * bar, .8, .4, True)

# ---------- objects ----------
def t_wood_grain():
    ring, fib, kn = grain(19, 3, wav=3.6); pores = ss(1.7, 2.6, noise(.9, 60, 512, ax=15)); c = ramp(.64 - .34 * ring + .08 * fib - .55 * kn, [(0, '#7a614b'), (.45, '#b39c83'), (.8, '#d2bfa8'), (1, '#e3d5c2')]); c = shade(c, 1 - .24 * pores); c = mix(c, c * np.array([1.05, .95, .84], np.float32), ss(-1, 1.5, noise(2.6, 1, 20, ax=3)) * .7)
    save('wood_grain', c, -pores * .8 - ring * .35 + fib * .12, .4 + .16 * pores + .06 * ring + .05 * noise(2.2, 2, 60), .9, .45, True, sat=.8)
def t_wood_worn():
    ring, fib, kn = grain(17, 4, wav=3); rel = noise(1.7, 5, 260, ax=5) + .6 * noise(1, 30, 400, ax=7) + .5 * noise(3, 1, 6); bare = ss(.75, 1.05, rel); scr = np.zeros((S, S), np.float32)
    for a in (.25, -.4, 1.2, .8): scr = np.maximum(scr, ss(2.75, 3.25, samp(noise(.9, 40, 500, ax=20), Y + np.round(np.tan(a) * 0) + X * round(np.tan(a) * 2) , X)))
    var = ramp(.55 - .3 * ring + .07 * fib - .3 * kn, [(0, '#8a6b4e'), (.5, '#b18f6c'), (1, '#c9aa87')]); raw = ramp(.7 - .34 * ring + .14 * fib - .4 * kn, [(0, '#86735d'), (.5, '#bfae96'), (1, '#dccfba')])
    edge = ss(.3, 0, np.abs(rel - .75)); c = mix(var, raw, bare * .85); c = shade(c, 1 - .28 * edge * (1 - bare)); c = mix(c, flat('#efe5d2'), scr * .6 * (1 - bare)); gr = ss(.7, 2.2, noise(2.4, 2, 50)); c = shade(c, 1 - .25 * gr)
    rg = np.abs(np.hypot(X - 700, Y - 350) - 62); c = shade(c, 1 - .3 * ss(4.5, 1.5, rg + noise(2, 4, 60)) * ss(-1, .5, noise(2.4, 1, 8)))
    save('wood_worn', c, -bare * 1.3 - ring * (.3 + .5 * bare) + fib * (.15 + .3 * bare) - scr * 1., .34 + .46 * bare + .15 * gr + .2 * scr, .9, .6, True, sat=.8)
def t_painted_wood():
    ring, fib, kn = grain(18, 4); ch = chipmask(0, 1.35, ax=3.2, soft=.08); e1, e2, _, _ = worley(900); al = ss(2.4, .8, warp(e2 - e1, noise(2, 4, 90) * 4, noise(2, 4, 90) * 4)) * ss(.1, 1.2, noise(2.4, 2, 12)) * (1 - ch); wood = paint_over(ring, fib, kn, ch, grey=.15)
    under = ss(1.12, 1.2, noise(1.9, 5, 260, ax=3.2) * 0 + blur(ch, 3) * 2); p = shade(ramp(.55 + .1 * noise(1.8, 3, 200), [(0, '#c8c6c0'), (.5, '#dcdad4'), (1, '#e9e8e4')]), 1 + .012 * fib); gr = ss(.5, 2.3, noise(2.4, 2, 60)); p = mix(p, flat('#8a806c'), gr * .3); p = shade(p, 1 - .4 * al)
    lip = np.clip(blur(ch, 2.2) - ch, 0, 1); p = shade(p, 1 - .35 * lip); c = mix(p, wood, ch)
    save('painted_wood', c, -ch * 2.3 + lip * .6 - al * .8 + fib * (.08 + .3 * ch) - ring * .4 * ch + noise(1.6, 20, 200, ax=5) * .2, .44 + .4 * ch + .12 * gr + .1 * al, .85, .6, True)
def t_fabric():
    f = 2 * np.pi * 64 / S; wx, wy = noise(2, 4, 60) * .8, noise(2, 4, 60) * .8; a, b = np.sin((X + wx) * f), np.sin((Y + wy) * f); ov = (np.floor((X + wx) / 8) + np.floor((Y + wy) / 8)) % 2; H = np.where(ov > 0, np.abs(np.sin((X + wx) * f / 1)) * .5 + np.abs(b) * .9, np.abs(a) * .9 + np.abs(np.sin((Y + wy) * f)) * .5)
    H = np.where(ov > 0, np.sqrt(np.abs(np.sin((Y + wy) * np.pi / 8))), np.sqrt(np.abs(np.sin((X + wx) * np.pi / 8)))); th = np.where(ov > 0, noise(1, 8, 128, ax=20), T(noise(1, 8, 128, ax=20))); fz = noise(.3, 150, 512)
    c = ramp(.45 + .22 * H + .07 * th + .05 * fz, [(0, '#76736e'), (.5, '#b9b6b0'), (1, '#e6e3dd')]); c = shade(c, 1 + .035 * noise(2.6, 1, 20))
    save('fabric', c, H * 2.6 + fz * .3 + th * .3, .94, .8, .5, True, aor=5)
def t_leather():
    d1, d2, i, _ = worley(6500); e = warp(d2 - d1, noise(2, 6, 120) * 4, noise(2, 6, 120) * 4); cr = blur(ss(3.6, .2, e), .7); f1, f2, _, _ = worley(110); big = ss(3.4, .6, warp(f2 - f1, noise(2, 4, 90) * 12, noise(2, 4, 90) * 12)) * ss(.0, 1, noise(2.3, 2, 14)); wr = ss(.6, 2, noise(2.4, 2, 30))
    c = ramp(.55 + .09 * noise(2.3, 2, 60) + .04 * noise(1, 60, 500), [(0, '#8f8882'), (.5, '#bdb7b0'), (1, '#dcd7d0')]); c = shade(c, 1 - .24 * cr - .36 * big); c = mix(c, flat('#dcd2c4'), wr * .3 * (1 - cr))
    save('leather', c, -cr * 1.7 - big * 2.6 + noise(2.4, 3, 40) * 1.2, .4 + .16 * cr + .2 * wr + .15 * big, .75, .4, True, aor=6)
def t_metal_brushed():
    s = noise(.7, 10, 512, ax=60); s2 = noise(1.2, 4, 200, ax=30); sm = noise(2.4, 2, 50); d = ss(2.6, 3.2, noise(1, 20, 400, ax=9)); c = ramp(.55 + .1 * s + .06 * s2, [(0, '#a4a5a6'), (.5, '#bfc0c1'), (1, '#dadbdb')]); fp = ss(1., 2.2, sm); c = shade(c, 1 - .1 * fp + .15 * d)
    save('metal_brushed', c, s * .16 + s2 * .12 - d * .5, .27 + .035 * s + .14 * fp + .1 * d, .9, .3, True)
def t_metal_painted():
    op = noise(1.8, 30, 160) * .16; n1 = noise(1.8, 6, 260) + .6 * noise(3, 1, 8); ch = ss(2.05, 2.2, n1); hl = ss(1.7, 2.05, n1) * (1 - ch); sc = ss(2.7, 3.2, noise(.9, 30, 500, ax=22)) + ss(2.8, 3.3, T(noise(.9, 30, 500, ax=22))); sc = np.clip(sc, 0, 1); gr = ss(.6, 2.4, noise(2.4, 2, 60))
    c = shade(ramp(.55 + .08 * noise(2.2, 2, 80), [(0, '#c2c1bf'), (1, '#dedddb')]), 1.); c = mix(c, flat('#887f70'), gr * .28); c = mix(c, flat('#97633f'), hl * .55); c = mix(c, shade(flat('#6b4029'), 1 + .25 * noise(1, 50, 500)), ch); c = mix(c, flat('#a9a8a6'), sc * .5)
    save('metal_painted', c, op - ch * 1.6 + ch * noise(1, 60, 500) * .5 - sc * .4 + noise(2.8, 2, 14) * .8, .34 + .5 * ch + .2 * hl + .15 * gr + .12 * sc, .85, .5, True)
def t_rust():
    a, b = noise(1.9, 3, 300), noise(1.2, 30, 500); e = noise(2.2, 2, 120); fl = ss(.6, .75, e); pit = ss(1.4, 2.3, noise(1.3, 20, 260)); c = ramp(.5 + .2 * a + .1 * b, [(0, '#28160f'), (.3, '#54301c'), (.55, '#80481f'), (.8, '#a5652e'), (1, '#c98f4f')]); c = mix(c, shade(ramp(.5 + .2 * b, [(0, '#3a2a24'), (1, '#6b4c3c')]), 1.), fl * .7)
    run = T(noise(1.5, 5, 200, ax=12)); c = shade(c, 1 - .25 * ss(.4, 2, run) - .4 * pit); save('rust', c, a * 1.2 + b * .7 + fl * 2.2 - pit * 2.6, .9 - .15 * fl, .75, .7)
def t_plastic():
    o = noise(1.6, 60, 240); sc = np.clip(ss(2.8, 3.3, noise(.9, 40, 500, ax=16)) + ss(2.8, 3.3, T(noise(.9, 40, 500, ax=16))), 0, 1); gr = ss(.6, 2.5, noise(2.4, 2, 60)); c = shade(ramp(.6 + .05 * noise(2.4, 2, 40), [(0, '#c8c7c5'), (1, '#dad9d7')]), 1 - .1 * gr); c = mix(c, flat('#efeeec'), sc * .35)
    save('plastic', c, o * .22 - sc * .4 + noise(2.8, 2, 12) * .5, .42 + .16 * gr + .14 * sc, .9, .4, True)
def t_cardboard():
    n = 64; fl = np.sin(X / S * 2 * np.pi * n); fb = noise(1, 20, 500, ax=.12); fl2 = noise(.7, 60, 512); cr = np.zeros((S, S), np.float32); f1, f2, _, _ = worley(5); cr = ss(3, .6, warp(f2 - f1, noise(2.4, 2, 30) * 20, noise(2.4, 2, 30) * 20)) * ss(.2, 1.2, noise(2.4, 1, 6))
    c = ramp(.5 + .09 * fl2 + .06 * noise(2.2, 2, 90) + .03 * fl, [(0, '#7d6040'), (.5, '#a58259'), (1, '#c4a47a')]); st = ss(.9, 2.3, noise(2.4, 2, 40)); c = shade(c, 1 - .22 * st - .22 * cr); save('cardboard', c, fl * .6 + fb * .2 + fl2 * .2 - cr * 1.8 + noise(2.8, 2, 14) * 1.5, .9, .85, .6)
def t_broken_wood():
    f = T(noise(1.2, 3, 200, ax=20)); sp, i = f, None; H = np.zeros((S, S), np.float32); P = Pile(T(noise(2, 3, 120, ax=9)) * 5)
    for _ in range(1100):
        L = 40 + R.random() ** 2 * 190; w = 2.5 + R.random() ** 2 * 10; P.drop(R.random() * S, R.random() * S, 1.5708 + R.normal() * .07, L, w, lambda u, v, w=w: (np.clip(1 - np.abs(v) / np.clip(1.15 - np.abs(u) ** 3, .05, 1), 0, 1) * w * .8 + u * 5, ((np.abs(v) < 1.15 - np.abs(u) ** 3) & (np.abs(u) < 1)).astype(np.float32)), R.random() * 5, .85)
    r1 = per(P.id, P.n + 1); c = ramp(r1 * .7 + .15 + .07 * f, [(0, '#8a6237'), (.4, '#b78a55'), (.75, '#d6ae78'), (1, '#ecd0a0')]); fib = T(noise(.8, 20, 500, ax=26)); c = shade(c, 1 + .09 * fib); old = r1 < .12; c = np.where(old[..., None], c * .55, c)
    save('broken_wood', c, P.H + fib * .4, .9, .7, 1.1)
def t_rug():
    k = 128; px = S // k; ix, iy = (np.arange(S) // px), None; u = np.abs((np.arange(k) + .5) / k * 2 - 1); U, V = np.meshgrid(u, u); q = np.maximum(U, V); pal = np.array([rgb(h) for h in ('#5a1b19', '#1f2740', '#b59b6b', '#7c2a22', '#38432f', '#cdbb94')])
    I = np.zeros((k, k), int); d = U + V; I[(d * 9 % 1) < .5] = 3; m = (np.abs((U * 6) % 1 - .5) + np.abs((V * 6) % 1 - .5)); I[m < .22] = 2; I[m < .11] = 1; med = d; I[med < .95] = 1; I[np.abs(med - .95) < .045] = 5; I[(med < .8) & ((np.abs((U * 10) % 1 - .5) + np.abs((V * 10) % 1 - .5)) < .3)] = 3; I[med < .42] = 0; I[np.abs(med - .42) < .035] = 2; I[(med < .3)] = 4; I[med < .13] = 5
    I[q > .72] = 1; I[(q > .72) & (((U * 12 + V * 12) % 2) < .7)] = 0; b = (np.abs((U * 9) % 1 - .5) + np.abs((V * 9) % 1 - .5)); I[(q > .75) & (q < .93) & (b < .25)] = 2; I[np.abs(q - .73) < .012] = 5; I[np.abs(q - .94) < .012] = 5; I[q > .952] = 0
    wx, wy = noise(2, 3, 60) * 1.8, noise(2, 3, 60) * 1.8; iy = np.clip(((Y + wy) // px), 0, k - 1).astype(int); ixx = np.clip(((X + wx) // px), 0, k - 1).astype(int); c = pal[I[iy, ixx]].astype(np.float32); kn = np.sqrt(np.abs(np.sin((X + wx) * np.pi / px) * np.sin((Y + wy) * np.pi / px))); ab = noise(1.6, 2, 128, ax=20)
    wear = ss(.3, 2.2, noise(2.4, 1, 50)); c = shade(c, (.62 + .5 * kn) * (1 + .07 * ab + .06 * noise(.4, 120, 512))); c = mix(c, flat('#8d7f68'), wear * .34); save('rug', c, kn * 2.6 * (1 - .4 * wear) + noise(.4, 120, 512) * .4 + noise(2.6, 2, 20), .96, .8, .4, q=86)
def t_books():
    H = np.zeros((S, S), np.float32); c = np.zeros((S, S, 3), np.float32); ro = np.full((S, S), .7, np.float32); pal = ['#5b2320', '#23344a', '#2f4234', '#6b5632', '#3b2a22', '#7a6a55', '#8c7f6a', '#26262a', '#74432a', '#4a2f45', '#a3947a', '#304a50']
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
    bk = H <= 0; c[bk] = rgb('#0d0a08'); wear = ss(.9, 2.2, noise(1.6, 6, 260, ay=2)); c = np.where(bk[..., None], c, mix(c, c * .5 + .3, wear * .4)); c = shade(c, 1 + .05 * noise(1, 60, 500)); save('books', c, H, ro, .35, .22, q=88)
def t_rubber():
    n = noise(1.4, 40, 400); sc = ss(1., 2.4, noise(2.2, 2, 80)); c = ramp(.5 + .07 * n + .1 * sc, [(0, '#a8a7a5'), (1, '#cfcecc')]); w = 64; tr = np.maximum(ss(6, 3, np.abs((X + 10 * np.sin(Y / S * 2 * np.pi * 8)) % (w * 2) - w)), ss(5, 2.5, np.abs((Y + ((X // (w * 2)) % 2) * 32) % w - w / 2)) * (np.abs((X % (w * 2)) - w) > 22)); c = shade(c, 1 - .45 * tr)
    save('rubber', c, -tr * 5 + n * .5, .82 + .1 * sc, .7, .4, True)
def t_paper():
    f = noise(.8, 40, 512); a1 = noise(2.6, 1, 24); f1, f2, i, _ = worley(26); cr = warp(f2 - f1, noise(2.4, 2, 30) * 14, noise(2.4, 2, 30) * 14); pl = blur(per(i, 26, -1, 1), 8); fold = np.maximum(ss(4, .5, np.abs(X - S / 2)), ss(4, .5, np.abs(Y - S / 2))); c = ramp(.6 + .05 * f + .1 * a1, [(0, '#bdb299'), (.5, '#d8d0bc'), (1, '#ece6d8')]); c = shade(c, 1 - .1 * ss(3, 0, cr) - .16 * fold); st = ss(1.2, 2.4, noise(2.4, 1, 30)); c = mix(c, flat('#a48a5c'), st * .3)
    save('paper', c, pl * 3 + ss(6, 0, cr) * 1.2 - fold * 1.5 + f * .2, .88, .8, .4, True)

# ---------- nature ----------
def bark(cols, stretch, depth, warpk):
    q = np.stack([R.random(cols) * S, R.random(cols) * S], 1); x = X + warpk * noise(2.2, 2, 60); y = Y + warpk * noise(2.2, 2, 60)
    # plates: worley cells stretched along the trunk
    sc = stretch; A = np.concatenate([q + [dy, dx] for dy in (-S, 0, S) for dx in (-S, 0, S)]); t = cKDTree(A * [1 / sc, 1]); d, i = t.query(np.stack([y.ravel() / sc, x.ravel()], 1), k=2)
    return (d[:, 1] - d[:, 0]).reshape(S, S).astype(np.float32), (i[:, 0] % cols).reshape(S, S)
def t_bark_pine():
    e, i = bark(210, 3.6, 1, 9); e2, i2 = bark(900, 2.2, 1, 7); fur = ss(17, 1, e); pl = ss(2, 30, e); lam = np.floor(4 * (pl + .1 * noise(1.8, 6, 160, ay=2.5))) / 4; fine = T(noise(1.2, 10, 400, ax=5)); fl = ss(7, .8, e2) * (1 - fur)
    H = pl * 17 + lam * 8 + fine * 1. - fl * 3.2 + per(i, 210, -3, 3) - fur * 4; c = ramp(.52 + per(i, 210, -.18, .18) + per(i2, 900, -.12, .12) + .09 * fine + .14 * (lam - .5), [(0, '#2f251e'), (.35, '#594a3e'), (.65, '#7c6b5c'), (.88, '#98806a'), (1, '#b19f8b')])
    c = mix(c, flat('#17110d'), fur * .86); c = shade(c, 1 - .35 * fl); red = ss(.5, 1.8, noise(2.2, 3, 60)) * (1 - fur); c = mix(c, c * np.array([1.2, .88, .7], np.float32), red * .7); li = ss(1.3, 2.2, noise(1.8, 5, 200) + .4 * pl) ; c = mix(c, shade(flat('#7f8a72'), .9 + .15 * noise(.8, 60, 500)), li * .6)
    save('bark_pine', c, H, .94, .62, .75, aor=14)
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
        f1, f2, i, p = worley(n_); g = R.normal(size=(n_, 2)) * .1; dx = (X - p[i, 1] + S / 2) % S - S / 2; dy = (Y - p[i, 0] + S / 2) % S - S / 2; H += blur(((g[i, 0] * dx + g[i, 1] * dy) + R.normal(size=n_)[i] * a * .4).astype(np.float32), 2.2)
    return H + noise(2.2, 8, 200) * 1.5
def t_rock():
    H = rockH(); e1, e2, _, _ = worley(11); cr = ss(5, 1, warp(e2 - e1, noise(2.1, 2, 90) * 26, noise(2.1, 2, 90) * 26)) * ss(-.4, .6, noise(2.4, 1, 8)); m = noise(.9, 60, 500); c = ramp(.5 + .13 * noise(2.2, 2, 100) + .08 * m, [(0, '#54514c'), (.5, '#7d7972'), (1, '#a8a399')]); sp = ss(1.9, 2.7, noise(.9, 40, 260)); c = shade(c, 1 - .16 * sp)
    li = ss(1., 1.35, noise(1.9, 4, 200) + .25 * noise(1, 40, 400)); lc = ss(1.5, 1.8, noise(1.9, 5, 200)); c = mix(c, shade(flat('#9b9c8a'), .95 + .1 * m), li * .6); c = mix(c, flat('#8c7a3f'), lc * .35); c = mix(c, flat('#1f1d1a'), cr * .8); up = blur(H, 6); low = ss(2, -9, H - blur(H, 45)); mo = ss(.8, 1.5, noise(2.1, 3, 90) + low * 1.1 - .2); fz = noise(.5, 90, 512)
    c = mix(c, ramp(.5 + .24 * fz, [(0, '#1f2a10'), (.6, '#43562a'), (1, '#6e8140')]), mo * .8); save('rock', c, blur(H, 1.3) + .25 * m - cr * 9 + mo * (3 + .5 * fz), .86 + .1 * mo, .62, .34)
def t_moss():
    d1, d2, i, _ = worley(3600); d3, d4, k, _ = worley(120); cush = np.sqrt(np.clip(1 - (d3 / 82) ** 2, 0, 1)); t = ss(15, 0, d1); fz = noise(.35, 110, 512); star = noise(.9, 50, 300); H = cush * 17 + t * 5 + fz * 1.2 + star * .9 + noise(2.4, 2, 40) * 4; c = ramp(.36 + .17 * t + .1 * fz + .1 * star + .1 * (per(i, 3600) - .5) + .1 * noise(2.4, 2, 24) + .12 * (cush - .5), [(0, '#0e1506'), (.35, '#2b3b12'), (.6, '#4b621f'), (.85, '#74893a'), (1, '#a5b05a')])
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

ORDER = 'grass_ground forest_floor dirt gravel asphalt sidewalk clapboard shingle_wall board_batten brick stone stucco concrete log corrugated barnwood roof_asphalt roof_shake roof_metal roof_tile floor_wood plaster wallpaper tile_white tile_checker carpet ceiling wood_grain wood_worn painted_wood fabric leather metal_brushed metal_painted rust plastic cardboard broken_wood rug books rubber paper bark_pine bark_birch rock moss'.split()
def bake(n):
    global R
    R = np.random.default_rng(zlib.crc32(n.encode()))
    if n.startswith('leaf_'): card(n[5:], CARDS[n[5:]])
    else: globals()['t_' + n]()
    return n
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = sys.argv[1:] or ORDER + ['leaf_' + k for k in CARDS]
    from multiprocessing import Pool
    with Pool(min(4, os.cpu_count() or 1)) as p:
        for n in p.imap_unordered(bake, want): print(n, flush=True)
    print(sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB in assets/tex')
