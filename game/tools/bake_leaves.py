#!/usr/bin/env python3
"""Bakes the plant cards assets/tex/leaf_<name>.webp and the birch bark.   python3 tools/bake_leaves.py [names]
512x512 RGBA, stem at the bottom centre. Drawn leaf by leaf with the tools in bake_textures.py."""
import os, sys, zlib
import numpy as np
import bake_textures as bt
from bake_textures import S, limb, leaf, meta_add, rod, ss, noise, mix, flat, shade, ramp, X, Y
PI = np.pi

def G(*c): return [(i / (len(c) - 1), h) for i, h in enumerate(c)]
bt.LEAFPAL.update(maple=G('#22370f', '#3f5f1e', '#5f7f2c', '#93a94a'), oak=G('#1f3410', '#3a571c', '#587528', '#8a9c46'), elm=G('#263d13', '#456522', '#668630', '#9cb04f'), birch=G('#2f4a15', '#557627', '#789538', '#aebd5e'),
  plum=G('#1c0f14', '#3f1d26', '#612f36', '#8f5550'), blossom=G('#4c6a2a', '#e3b9c4', '#fbeef0'), pine=G('#1f3216', '#3c5a2b', '#6b8a48'), spruce=G('#223316', '#41572e', '#6f894e'),
  bush=G('#1c330c', '#38561c', '#56762a', '#8ba24c'), box=G('#182e0c', '#304e18', '#4c6d27', '#86a045'), ivy=G('#1b3412', '#335423', '#5d7f3c'), fern=G('#2c4c12', '#4d7424', '#84a647'),
  corn=G('#435a1e', '#6d8232', '#aaa958'), reed=G('#43521f', '#76823a', '#b7ab66'), hosta=G('#2b4d1c', '#4d7a34', '#a4bb76'), mophead=G('#59624f', '#878c82', '#b4b5ae'), hydr=G('#213a10', '#436424', '#618232', '#93a955'))
for k in bt.LEAFPAL: bt.STEM.setdefault(k, '#5d4c3a')
bt.STEM.update(plum='#3d2a28', blossom='#4a3a34', birch='#6a5a4c', reed='#7a7c40', hosta='#5e7c3a')

def rnd(): return bt.R.random()
def mapleleaf(cut=.42):
    def f(u, v):
        t = np.arctan2(v, u + .35); r = np.hypot(u + .35, v); lobe = np.zeros_like(r)
        for a, l in ((0, 1.32), (.95, 1.1), (-.95, 1.1), (1.95, .72), (-1.95, .72)):
            d = np.abs((t - a + PI) % (2 * PI) - PI); lobe = np.maximum(lobe, l * (1 - cut * np.minimum(d / .42, 1.25) ** 1.15) * (1 + .05 * np.sin(d * 34)))
        vein = np.min([np.abs((t - a + PI) % (2 * PI) - PI) for a in (0, .95, -.95, 1.95, -1.95)], 0) * r
        return -.3 * np.exp(-(vein / .035) ** 2) + .35 * r * np.cos(t * 2.5), (r < lobe).astype(np.float32)
    return f
def lamina(P, meta, x, y, a, L, W, h, tone, f): P.drop(x + np.cos(a) * L * .9, y + np.sin(a) * L * .9, a, L, W, lambda u, v: (f(u, v)[0] * 5, f(u, v)[1]), 50 + h, 0); meta_add(P, meta, tone, 1)

def ragged(gap, spiky=.5):
    """Where leaves may sit: a few long uneven fingers with real gaps between them. Gaps have to be big to survive at a distance."""
    ph = bt.R.random(6) * 2 * PI; k1, k2 = 5 + bt.R.integers(3), 9 + bt.R.integers(4); f = noise(1.5, 5, 20); f = (f - f.mean()) / f.std()
    def go(x, y):
        a = np.arctan2(y - 600, x - 512); q = np.hypot((x - 512) / 470, (y - 600) / (560 if y < 600 else 400)); rim = 1 - spiky * (.5 + .3 * np.sin(k1 * a + ph[0]) + .2 * np.sin(k2 * a + ph[1]))
        return q < rim and (f[int(np.clip(y, 0, 1023)) * S // 1024, int(np.clip(x, 0, 1023)) * S // 1024] < gap or q < .16)
    return go
def spray(P, meta, n, size, ratio, shape=None, lob=0, sharp=.9, droop=0., stemw=6, light=1., rx=475, ry=505, gap=.55):
    """A branch end seen side on: leaves on every twig, filling a ragged oval."""
    tips = []; inn = ragged(gap)
    def ok(x, y, k=1.): return ((x - 512) / rx) ** 2 + ((y - 520) / ry) ** 2 < k
    main = limb(P, meta, 512, 1022, 512 + bt.R.normal() * 30, 110, stemw, 2, bt.R.normal() * .04, 2); tips += main[6:]
    for x, y, a, t in main[3::4]:
        for s in (-1, 1):
            b = a + s * (.75 + .35 * rnd()) ; l = 420 * np.sin(PI * min(1, .28 + .72 * t)) ** .7 * (.75 + .4 * rnd()); x1, y1 = x + np.cos(b) * l, y + np.sin(b) * l + droop * l
            while l > 40 and not inn(x1, y1): l *= .88; x1, y1 = x + np.cos(b) * l, y + np.sin(b) * l + droop * l
            if l <= 40: continue
            q = limb(P, meta, x, y, x1, y1, 3.4, 1.4, s * .06, 2); tips += q
            for X_, Y_, A_, T_ in q[3::5]:
                for z in (-1, 1):
                    c = A_ + z * .8; m = l * .34 * (1.1 - T_ * .6)
                    if inn(X_ + np.cos(c) * m, Y_ + np.sin(c) * m + droop * m): tips += limb(P, meta, X_, Y_, X_ + np.cos(c) * m, Y_ + np.sin(c) * m + droop * m, 1.8, 1, 0, 2)
    tips = [p for p in tips if ok(p[0], p[1], .97)]; used = np.zeros((40, 40)); full = 2.6 * (1024 / 40) ** 2 / (size * size * 1.6 * ratio)
    for _ in range(n * 3): # thin out where leaves already lie on each other, so light comes through everywhere, not only in a few holes
        x, y, a, t = tips[bt.R.integers(len(tips))]; h = rnd() * 28; s = size * (.62 + .6 * rnd()); an = a + bt.R.choice([-1, 1]) * (.25 + rnd() * 1.25); an += (PI / 2 - an) * droop * .8 if droop else 0
        x += bt.R.normal() * size * .5; y += bt.R.normal() * size * .5; ex, ey = x + np.cos(an) * 2 * s, y + np.sin(an) * 2 * s
        if not (inn(ex, ey) or rnd() < .05) or not (10 < ex < 1014 and 10 < ey < 1014): continue
        g = (int((y + ey) / 2 * 40 / 1024), int((x + ex) / 2 * 40 / 1024))
        if used[max(0, g[0] - 1):g[0] + 2, max(0, g[1] - 1):g[1] + 2].sum() >= full * 3.4: continue
        used[g] += 1; tone = np.clip(.06 + .34 * h / 28 + .62 * rnd() ** 1.4, 0, 1); wd = .45 + .6 * rnd() # turned leaves look narrow
        if shape: lamina(P, meta, x, y, an, s * 1.1, s * 1.1 * wd, h, tone, shape)
        else: leaf(P, meta, x, y, an, s, s * ratio * wd, h, tone, lob, sharp)
    return inn

def needles(P, meta, x, y, a, L, w, lo, hi, h=0):
    P.drop(x + np.cos(a) * L, y + np.sin(a) * L, a, L, w, lambda u, v: (rod(u, v / np.clip(1.15 - u, .3, 1))[0] * 2, rod(u, v / np.clip(1.15 - u, .3, 1))[1]), 50 + h + rnd() * 16, 0); meta_add(P, meta, lo + (hi - lo) * rnd(), 3)
def b_pine(P, meta):     # white pine: soft brushes of long needles at the twig ends
    main = limb(P, meta, 512, 1022, 512, 150, 10, 3, .02, 6); ends = [(p, 1.) for p in main[-1:]]
    for i, (x, y, a, t) in enumerate(main[4::6]):
        for s in (-1, 1):
            b = a + s * (.95 - .35 * t); l = 400 * (1 - t * .62) * (.75 + .35 * rnd()); q = limb(P, meta, x, y, x + np.cos(b) * l, y + np.sin(b) * l, 4.5, 2, -s * .08, 4); ends += [(p, .85) for p in q[4::4]] + [(q[-1], 1.)]
    inn = ragged(.75, .3)
    for (x, y, a, t), k in ends:
        if not inn(x, y): continue
        for _ in range(int(52 * k)):
            d = a + bt.R.normal() * .62; L = (34 + 26 * rnd()) * k; ex, ey = x + np.cos(d) * 2 * L, y + np.sin(d) * 2 * L
            if 8 < ex < 1016 and 8 < ey < 1016: needles(P, meta, x + bt.R.normal() * 7, y + bt.R.normal() * 7, d, L, 1.9, .1, 1)
def b_spruce(P, meta):   # a flat bough: short needles all along drooping side twigs
    main = limb(P, meta, 512, 1022, 512, 60, 9, 3, .015, 6)
    def row(q, L0):
        for x, y, a, t in q:
            for _ in range(8):
                s = bt.R.choice([-1, 1]); d = a + s * (.45 + .6 * rnd()); needles(P, meta, x + bt.R.normal() * 6, y + bt.R.normal() * 6, d, L0 * (.75 + .5 * rnd()), 2.2, .1, .95)
    for x, y, a, t in main[2::6]:
        for s in (-1, 1):
            b = a + s * (1.02 - .3 * t); l = 415 * (1 - t) ** .75 * (.6 + .55 * rnd()) + 40; q = limb(P, meta, x, y, x + np.cos(b) * l, min(1005, y + np.sin(b) * l + .16 * l), 3.4, 1.5, s * .05, 4); row(q, 13)
            for X_, Y_, A_, T_ in q[4::7]:
                for z in (-1, 1): c = A_ + z * .75; m = l * .26 * (1.1 - T_ * .7); row(limb(P, meta, X_, Y_, X_ + np.cos(c) * m, min(1005, Y_ + np.sin(c) * m), 2, 1.2, 0, 4), 11)
    row(main, 16)
def b_blossom(P, meta):
    inn = spray(P, meta, 330, 22, .5, sharp=.9, gap=.8)
    def petal5(u, v):
        t = np.arctan2(v, u); r = np.hypot(u, v); return .5 - r * .5, (r < .62 + .34 * np.abs(np.cos(t * 2.5))).astype(np.float32)
    for m in meta: pass
    k = 0
    while k < 900:
        a, q = rnd() * 2 * PI, np.sqrt(rnd()); x, y = 512 + np.cos(a) * 440 * q, 500 + np.sin(a) * 455 * q
        if not inn(x, y): continue
        for _ in range(7): P.drop(x + bt.R.normal() * 22, y + bt.R.normal() * 22, rnd() * 6.3, 13 + 5 * rnd(), 13 + 4 * rnd(), lambda u, v: (petal5(u, v)[0] * 4, petal5(u, v)[1]), 74 + rnd() * 14, 0); meta_add(P, meta, .62 + .38 * rnd(), 3); k += 1
def b_mophead(P, meta): # a round head of small four-petalled florets, almost white so the bush can colour it
    def f4(u, v): t = np.arctan2(v, u); q = np.hypot(u, v); return .6 - q * .4 + .5 * (q < .16), (q < .5 + .45 * np.abs(np.cos(t * 2))).astype(np.float32)
    for k in range(230):
        q = np.sqrt((k + .5) / 230) * 440; a = k * 2.39996; x, y = 512 + np.cos(a) * q + bt.R.normal() * 12, 512 + np.sin(a) * q * .92 + bt.R.normal() * 12; s = 40 + 14 * rnd()
        P.drop(x, y, rnd() * 6.3, s, s * (.75 + .25 * rnd()), lambda u, v: (f4(u, v)[0] * 6, f4(u, v)[1]), 60 + 22 * (1 - (q / 450) ** 2) + rnd() * 12, 0); meta_add(P, meta, np.clip(.75 - .45 * (q / 450) ** 2 + .3 * rnd(), 0, 1), 3)
def b_ivy(P, meta):
    f = mapleleaf(.3)
    for k in range(9): limb(P, meta, 512 + (k - 4) * 95, 1015, 512 + (k - 4) * 100 + bt.R.normal() * 60, 60 + 120 * rnd(), 4, 2, bt.R.normal() * .08, 1)
    for _ in range(1150):
        a, q = rnd() * 2 * PI, np.sqrt(rnd()); x, y = 512 + np.sign(np.cos(a)) * abs(np.cos(a)) ** .8 * 440 * q, 520 + np.sin(a) * 440 * q; h = rnd() * 24; s = 20 + 18 * rnd(); lamina(P, meta, x, y, PI / 2 + bt.R.normal() * .5, s, s, h, .1 + .5 * h / 24 + .35 * rnd(), f)
def ribbon(P, meta, x, y, ang, L, w, bend, tone, h, kind=4, n=30):
    l = L / n
    for j in range(n):
        q = j / n; W = w * np.sin(PI * min(1, .25 + .75 * q)) ** .8 * (1 - .5 * q) + .8
        P.drop(x, y, ang, l * 1.3, W, lambda u, v: (3 - v * v, ((np.abs(v) < 1) & (np.abs(u) < 1)).astype(np.float32)), h + q * 6, 0); meta_add(P, meta, tone + .25 * q, kind); x += np.cos(ang) * l; y += np.sin(ang) * l; ang += bend / n
        if not (14 < x < 1010 and 14 < y < 1016): return
def b_reed(P, meta):
    for k in range(46):
        x = 512 + bt.R.normal() * 150; s = np.sign(x - 512 + bt.R.normal() * 90); ribbon(P, meta, np.clip(x, 90, 934), 1012, -PI / 2 + (x - 512) / 1400 + bt.R.normal() * .05, 560 + 400 * rnd(), 7 + 6 * rnd(), s * rnd() ** 2 * 1.5, .1 + .55 * rnd(), 50 + rnd() * 20)
    for k in range(7):
        x = 512 + bt.R.normal() * 120; q = limb(P, meta, x, 1012, x + bt.R.normal() * 60, 60 + 160 * rnd(), 4, 2.5, .03, 24); X_, Y_, A_, _ = q[-1]
        for _ in range(60): needles(P, meta, X_ + bt.R.normal() * 9, Y_ + rnd() * 90, A_ + bt.R.normal() * .4, 14 + 12 * rnd(), 2.4, .85, 1, 24)
def b_corn(P, meta): # one long arching blade, for a strip along v
    ribbon(P, meta, 512, 1020, -PI / 2, 1000, 330, 0, .35, 50, 4, 40)
def b_hosta(P, meta): # one broad ribbed leaf with a pale edge
    f = bt.leaf_shape(.5, 0, .75); P.drop(512, 520, -PI / 2, 495, 330, lambda u, v: (f(u, v)[0] * 9 + 1.2 * np.cos(v * 30), f(u, v)[1]), 50, 0); meta_add(P, meta, .4, 1)

CARDS = dict(maple=lambda P, m: spray(P, m, 620, 35, .9, mapleleaf()), oak=lambda P, m: spray(P, m, 760, 34, .54, lob=4, sharp=.75), elm=lambda P, m: spray(P, m, 1000, 26, .56), birch=lambda P, m: spray(P, m, 760, 25, .66, droop=.45),
  plum=lambda P, m: spray(P, m, 900, 27, .55), blossom=b_blossom, pine=b_pine, spruce=b_spruce, bush=lambda P, m: spray(P, m, 760, 32, .5), box=lambda P, m: spray(P, m, 2100, 17, .62), hydr=lambda P, m: spray(P, m, 260, 62, .62),
  ivy=b_ivy, fern=bt.b_fern, corn=b_corn, reed=b_reed, mophead=b_mophead, hosta=b_hosta)

def bark_birch():
    pe = noise(1.3, 4, 120, ax=5); base = ramp(.55 + .12 * noise(2.2, 2, 100, ax=3) + .06 * pe, [(0, '#a39b8e'), (.5, '#cfc9bd'), (1, '#e8e4db')]); lent = np.zeros((S, S), np.float32)
    wr = lambda a, c: (a - c + S / 2) % S - S / 2
    for _ in range(420):
        cx, cy, L, w = rnd() * S, rnd() * S, 6 + rnd() ** 3 * 70, 1.3 + rnd() * 2.2; lent = np.maximum(lent, ss(1.1, .6, (wr(X, cx) / L) ** 2 + (wr(Y, cy) / w) ** 2) * (.5 + .5 * rnd()))
    # old rough bark: low wide patches with a soft torn outline, darkest in the middle
    q = noise(2, 5, 200); q2 = noise(1.4, 20, 300); blk = np.zeros((S, S), np.float32)
    for _ in range(6):
        cx, cy, L = rnd() * S, rnd() * S, 46 + rnd() * 70; blk = np.maximum(blk, ss(1.25, .45, (wr(X, cx) / L) ** 2 + (wr(Y, cy) / (L * (.16 + .14 * rnd()))) ** 2 + q * .32 + q2 * .14))
    curl = ss(1.6, 1.9, noise(1.8, 4, 160, ax=3.5)); c = mix(base, shade(flat('#c09a78'), .95 + .1 * pe), curl * .6); c = mix(c, flat('#4a4038'), lent * .75); c = mix(c, shade(ramp(.5 + .25 * q2, [(0, '#1f1b18'), (1, '#5a5149')]), 1.), blk * .92)
    bt.save('bark_birch', c, pe * .6 - curl * 1.5 + lent * 1.4 + blk * (3 + 2.5 * q2), .68 + .22 * blk + .1 * curl, .8, .5)

def bake(n):
    bt.R = np.random.default_rng(zlib.crc32(n.encode()))
    bark_birch() if n == 'bark_birch' else bt.card(n, CARDS[n])
    return n
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(min(3, os.cpu_count() or 1)) as p:
        for n in p.imap_unordered(bake, sys.argv[1:] or list(CARDS) + ['bark_birch']): print(n, flush=True)
