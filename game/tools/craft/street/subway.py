"""Subway entrance, 2.5 x 5 m, stairs 2 m down to a closed gate; you walk in from -z: python subway.py <out>"""
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'cars'))
import numpy as np
from kit import Kit, write, srgb
k = Kit('subway', 230); W, Z0, Z1, D = .98, -2.20, 2.20, 2.0; N = 12; RUN = .27; ZS = Z0 + .10; ZL = ZS + N * RUN # half width inside, front and back of the hole, depth; the stairs start at ZS and end at ZL
RISE = D / N; edge = lambda z: 0 if z < ZS else -min(D, RISE * math.ceil((z - ZS) / RUN + 1e-6))
def tiles(L, back=0): # white tiles with a mosaic band, y 0 is the bottom of the pit
    def f(t):
        t.fill('white'); t.c *= srgb('#d8d6c8') / .83; n = t.n(.08, 3); t.c *= (.93 + .12 * n)[..., None]; t.r[:] = .22; a, b = .15, .075; r = np.floor(t.V / b); x = np.abs(((t.U + (r % 2) * a / 2) / a) % 1 - .5) * a; y = np.abs((t.V / b) % 1 - .5) * b; g = np.clip(1.5 - (a / 2 - x) / .003, 0, 1); g = np.maximum(g, np.clip(1.5 - (b / 2 - y) / .003, 0, 1)); t.c *= (1 - .5 * g)[..., None]; t.r += .5 * g; t.z -= .8 * g
        q = 1.575; t.col('#20594b', t.rect(-1, q - .11, 99, q + .11), .25); t.col('#c9a44c', t.rect(-1, q - .10, 99, q - .085) + t.rect(-1, q + .085, 99, q + .10), .3); m = np.maximum(np.abs((t.U / .025) % 1 - .5), np.abs((t.V / .025) % 1 - .5)) > .44; band = np.abs(t.V - q) < .11; t.c *= (1 - .3 * (m & band))[..., None]
        t.text('SUBWAY', t.w * (.5 if back else .30), q, .10, '#e8dfc0', 'serif', stretch=.9)
        if not back: s = np.floor((t.U - .1) / RUN); fy = D - np.clip((t.U - (ZS - Z0)) / RUN, 0, N) * RISE; t.c *= (1 - .45 * np.clip(1 - (t.V - fy) / .35, 0, 1))[..., None]
        miss = (np.random.default_rng(t.seed).random((60, 60)) > .985)[(r % 60).astype(int), (np.floor((t.U + (r % 2) * a / 2) / a) % 60).astype(int)] & (np.abs(t.V - q) > .13); t.col('#8b8576', miss * 1., .9); t.streaks(.45, 6); t.dirt(-.6, 1.4, .5); t.col('#5b5a4d', np.clip(1 - (t.h - t.V) / .16, 0, 1) * .5, .8)
    return f
def step(t): t.fill('concrete'); t.col('#c79a22', t.rect(-1, .245, 99, .262), .6); t.col('#2a2a29', t.rect(-1, .215, 99, .243), .85); t.c *= (1 - .35 * np.exp(-((t.U - t.w / 2) / .5) ** 2) * t.n(.2, 2))[..., None]; t.dirt(-.1, .15, .45)
def riser(t): t.fill('concrete'); t.c *= .8; t.streaks(.4); t.dirt(-.02, .12, .5)
# the pit: walls, back, stairs, landing
for s in (-1, 1):
    ch = k.chart('wall%d' % s, Z1 - Z0, D, 'white', tiles(Z1 - Z0), 210); u = (lambda z: Z1 - z) if s < 0 else (lambda z: z - Z0); q = [Z0, Z1][::1 if s > 0 else -1]; m = k.mark(); k.grid([[(s * W, y, z) for z in q] for y in (-D, 0)], [[(z - Z0, y + D) if s > 0 else (Z1 - z, y + D) for z in q] for y in (-D, 0)], ch); k.aim(m, (0, -1, 0))
k.chart('step', 2 * W, RUN, 'concrete', step, 210); k.chart('riser', 2 * W, RISE, 'concrete', riser, 150)
for i in range(N):
    y = -RISE * (i + 1); z = ZS + RUN * i; k.grid([[(-W, y, z), (W, y, z)], [(-W, y + RISE, z), (W, y + RISE, z)]], [[(0, 0), (2 * W, 0)], [(0, RISE), (2 * W, RISE)]], 'riser', flip=0)
    k.grid([[(-W, y, z), (W, y, z)], [(-W, y, z + RUN), (W, y, z + RUN)]] , [[(0, 0), (2 * W, 0)], [(0, RUN), (2 * W, RUN)]], 'step', flip=1)
m = k.mark(); k.sheet((-W, 0, Z0), (1, 0, 0), (0, 0, 1), 2 * W, ZS - Z0, k.swatch('concrete'), (.05, .05, .45, .1)); k.aim(m, (0, 9, 0))
def floor(t): t.fill('concrete'); t.c *= .62; [t.seam(x=a) for a in np.arange(.3, 2, .3)]; [t.seam(y=a) for a in np.arange(.3, 2, .3)]; r = np.random.default_rng(4); [t.col(c, t.rect(x, y, x + .05 + .05 * r.random(), y + .04 + .06 * r.random(), .004), .8) for c, x, y in [(('#c9c2ad', '#9a3c2e', '#d8d4c6', '#3e5f7a')[i % 4], r.random() * 1.8, .7 + .4 * r.random()) for i in range(14)]]; t.dirt(-9, 9, .3)
k.chart('floor', 2 * W, Z1 - ZL + .0, 'concrete', floor, 180); m = k.mark(); k.grid([[(-W, -D, ZL), (W, -D, ZL)], [(-W, -D, Z1), (W, -D, Z1)]], [[(0, 0), (2 * W, 0)], [(0, Z1 - ZL), (2 * W, Z1 - ZL)]], 'floor'); k.aim(m, (0, 9, 0))
# the end wall with the gate: a doorway, dark behind a folding grille
k.chart('end', 2 * W, D, 'white', tiles(2 * W, 1), 210); G = .78; gh = 1.42; m = k.mark(); xs, ys = [-W, -G, G, W], [-D, -D + gh, 0]
k.grid([[(x, y, Z1) for x in xs] for y in ys], [[(W - x, y + D) for x in xs] for y in ys], 'end', skip=lambda i, j: i == 0 and j == 1); k.aim(m, (0, -1, 0))
def dark(t): t.fill('void'); g = np.clip((t.V - .1) / t.h, 0, 1); t.c = srgb('#1c1d1a') * (.35 + .65 * (1 - g))[..., None]; t.col('#6b6a58', t.rect(.2, .95, t.w - .2, .98) * .5, .8); t.col('#c9c49a', t.rect(t.w / 2 - .25, 1.18, t.w / 2 + .25, 1.21), .5)
k.chart('dark', 2 * G, gh, 'void', dark, 120); m = k.mark(); k.grid([[(-G, -D, Z1 + .22), (G, -D, Z1 + .22)], [(-G, -D + gh, Z1 + .22), (G, -D + gh, Z1 + .22)]], [[(0, 0), (2 * G, 0)], [(0, gh), (2 * G, gh)]], 'dark'); k.aim(m, (0, -1, 0))
m = k.mark()
for s in (-1, 1): k.sheet((s * G, -D, Z1), (0, 0, 1), (0, 1, 0), .22, gh, k.swatch('steel'), (.05, .05, .15, .45))
k.sheet((-G, -D + gh, Z1), (1, 0, 0), (0, 0, 1), 2 * G, .22, k.swatch('steel'), (.05, .05, .45, .15)); k.sheet((-G, -D, Z1), (1, 0, 0), (0, 0, 1), 2 * G, .22, k.swatch('concrete'), (.05, .05, .45, .15)); k.aim(m, (0, -D + gh / 2, None))
for i in range(13): x = -G + .06 + i * (2 * G - .12) / 12; k.box('steel', (.018, gh, .018), (x, -D + gh / 2, Z1 + .08), skip='y-y+')
for j in range(4): k.box('steel', (2 * G, .025, .012), (0, -D + .18 + j * .36, Z1 + .068), skip='x-x+')
def sign(t): t.fill('white'); t.col('#a02a1f', t.rect(.015, .015, t.w - .015, t.h - .015, .01), .35); t.text('CLOSED', t.w / 2, t.h * .66, .075, '#f2ecd8'); t.text('NO SERVICE AT THIS TIME', t.w / 2, t.h * .27, .026, '#f2ecd8', 'cond'); t.dirt(-.1, .1, .3)
k.box('white', (.46, .24, .01), (0, -.95, Z1 + .05), skip='z+', face={'z-': k.chart('closed', .46, .24, 'white', sign, 420)}); k.box('amber', (.3, .05, .08), (0, -.18, Z1 - .04)) # a lamp over the door
# rails down the stairs
for s in (-1, 1): k.tube('steel', [(s * (W - .07), .55 + .0, ZS - .12), (s * (W - .07), .55 - .0, ZS), (s * (W - .07), -D + .80, ZL), (s * (W - .07), -D + .80, ZL + .25)], .02, 6); [k.tube('steel', [(s * (W - .07), .55 - q * (D - .25) / (N * RUN), ZS + q), (s * W, .50 - q * (D - .25) / (N * RUN), ZS + q)], .012, 4, False) for q in (.75, 1.6, 2.5)]
# kerb
kb = .16; O = W + .10
for s in (-1, 1): k.box('concrete', (.22, kb, Z1 - Z0 + .24), (s * O, kb / 2, .0 + .02), bev=.02, skip='y-')
k.box('concrete', (2 * W + .42, kb, .22), (0, kb / 2, Z1 + .11), bev=.02, skip='y-')
m = k.mark(); [k.sheet((s * W, 0, Z0), (0, 0, 1), (0, 1, 0), Z1 - Z0, .14, k.swatch('concrete'), (.02, .02, .48, .06)) for s in (-1, 1)]; k.aim(m, (0, .1, None)) if 0 else k.F.__delitem__(slice(m, None))
# railing on three sides
RT, RB = 1.06, .26
def rail(a, b): # a, b: ends on the plan
    a, b = np.array(a), np.array(b); L = np.linalg.norm(b - a); yaw = math.atan2(b[0] - a[0], b[1] - a[1]); c = (a + b) / 2; k.box('green', (.05, .045, L), (c[0], RT, c[1]), (0, yaw, 0), .012); k.box('green', (.03, .03, L), (c[0], RT - .13, c[1]), (0, yaw, 0), skip='z-z+'); k.box('green', (.03, .03, L), (c[0], RB, c[1]), (0, yaw, 0), skip='z-z+'); n = round(L / .125)
    for i in range(1, n): p = a + (b - a) * i / n; k.box('green', (.016, RT - RB, .016), (p[0], (RT + RB) / 2, p[1]), (0, yaw, 0), skip='y-y+')
zf, zb = Z0 + .02, Z1 + .11
for s in (-1, 1): rail((s * O, zf), (s * O, zb))
rail((-O, zb), (O, zb))
for s in (-1, 1):
    for z in (zf, (zf + zb) / 2, zb): k.box('green', (.075, RT + .06 - kb, .075), (s * O, (RT + .06 + kb) / 2, z), bev=.012, skip='y-'); (k.lathe('green', [(.02, 0), (.05, .03), (.05, .06), (0, .10)], (s * O, RT + .06, z), n=8) if z != zf else None)
# the two lamps at the way in, with the sign between them
for s in (-1, 1):
    k.lathe('green', [(.075, 0), (.06, .10), (.036, .16), (.032, 1.42), (.05, 1.46), (.03, 1.50), (.09, 1.56), (.10, 1.60)], (s * O, kb + .90, zf), n=10); y = kb + 2.62; C = lambda a, b, r, n: [(r * math.sin(q), .03 - r * math.cos(q)) for q in np.linspace(a, b, n)]; k.lathe('lens', C(.5, math.pi / 2, .19, 6), (s * O, y, zf), n=18); k.lathe('green', C(math.pi / 2, math.pi, .19, 7), (s * O, y, zf), n=18); k.lathe('green', [(.196, .015), (.2, .03), (.196, .045)], (s * O, y, zf), n=18) # a globe, its upper half green: this way in is always open
def sg(t):
    t.fill('white'); t.col('#111315', t.rect(-1, -1, 9, 9), .3); t.col('#f4f3ee', t.rect(-1, t.h - .045, 9, t.h - .033), .35); t.text('Subway', t.w * .5, t.h * .60, .19, '#f4f3ee', 'cond') # the name of the station hangs below it: metro.js, one for each entrance
    t.streaks(.25); t.scratch(20, .4); t.rust([(.03, .02, .04), (t.w - .06, .03, .05)], .7)
k.chart('sign', 2 * O - .10, .42, 'white', sg, 330); k.box('green', (2 * O - .10, .42, .05), (0, 2.18, zf), face={'z-': 'sign', 'z+': 'sign'}); [k.box('green', (.06, .05, .05), (s * (O - .05), y, zf)) for s in (-1, 1) for y in (2.04, 2.32)]
# a map case on the back rail
def mp(t): t.fill('white'); t.c *= srgb('#dfe6e0') / .82; t.col('#a9c4d2', t.aa(.10 + .04 * np.sin(t.V * 9) - np.abs(t.U - t.w * .34)), .3); [t.col(c, t.aa(.008 - np.abs(t.V - (y + s * (t.U - t.w / 2) + .05 * np.sin(t.U * 7 + y * 9)))), .3) for c, y, s in (('#a8322a', .35, .5), ('#2d6a4f', .5, -.3), ('#2b5a9a', .62, .1), ('#d59a1e', .25, .9))]; t.text('Harrow Subway', t.w / 2, t.h - .05, .05, '#111315', 'cond'); e = 1 - t.rect(.015, .015, t.w - .015, t.h - .015); t.col('#7d8083', e, .4, 0, .8)
k.box('steel', (.62, .74, .05), (.45, .68, zb + .07), bev=0, face={'z+': k.chart('map', .62, .74, 'white', mp, 330)})
if __name__ == '__main__': parts = k.save(sys.argv[1], 2048); write(sys.argv[1], k.name, parts, size=[2.5, 2.97, 4.7], hole=[-W, W, Z0, Z1, D])
