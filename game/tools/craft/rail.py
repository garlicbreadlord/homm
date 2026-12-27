"""Rail cars: python3 rail.py <out> [loco coach boxcar tanker metro]     y 0 is the top of the rail, front -z, standard gauge
  loco   diesel, 17 m, cab with a window each way        coach   22 m, seats and aisle one can walk        metro   16.4 m, three doors a side, leaves of their own (door)"""
import sys, math, numpy as np
from hull import *
MATS.update(bucketo=('#ea6a1c', .36, 0, 0, .04, .05), buckety=('#f5ad22', .36, 0, 0, .04, .05), woodp=('#7d5636', .42, 0, 0, .16, .08), beige=('#cbbfa4', .45, 0, 0, .05, .05), roll=('#101112', .4, 0, 0, .02, .02))
STOPS = ('14 St', '72 St', 'River Av', 'Canal St'); LINE = 'H'; LINEC = '#e8641b' # the metro's stations in the order of its trains, its letter and colour. The same as NAMES in src/metroplace.js
R = .46
def ends(k, key, prof, z, face, paint, mat, part, hole=None, cols=None, back=None, inner=0): # flat end wall across the whole hull. hole(x0, x1, y0, y1): open there
    P0 = prof(z); ys = [p[1] for p in P0]; W = max(p[0] for p in P0); H = ys[-1] - ys[0]; ch = k.chart(key, 2 * W, H, mat, paint); X = cols or [-1, -.5, 0, .5, 1]; k.part = part; rows = [p for p in P0]
    pt = lambda i, x: (max(-rows[i][0], min(rows[i][0], x * W)), rows[i][1], z); xs = X[::-1] if face < 0 else X; P = [[pt(i, x) for x in xs] for i in range(len(rows))]; U = [[((-p[0] if face < 0 else p[0]) + W, p[1] - ys[0]) for p in r] for r in P]
    sk = (lambda i, j: hole(min(xs[j], xs[j + 1]) * W, max(xs[j], xs[j + 1]) * W, rows[i][1], rows[i + 1][1])) if hole else None; k.grid(P, U, ch, skip=sk)
    if back:
        d = -face * .06; Q = [[(p[0], p[1], p[2] + d) for p in r] for r in P]; k.grid(Q, U, k.chart(key + 'i', 2 * W, H, back, None, 60), skip=sk, flip=1)
        if sk:
            for i in range(len(rows) - 1):
                for j in range(len(xs) - 1):
                    if sk(i, j): g = k.swatch('glassdark'); s = k.new(); q = [np.array(p) * (1, 1, 1) + (0, 0, -face * .02) for p in (P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j])]; k.part = 'glass'; k.tri(q[:3], [(.1, .1), (.2, .1), (.2, .2)], g, s); k.tri([q[0], q[2], q[3]], [(.1, .1), (.2, .2), (.1, .2)], g, s); k.part = part
def under(k, z0, z1, part, far): k.part = part; k.box('black', (.5, .3, z1 - z0), (0, .92, (z0 + z1) / 2)); 
def coupler(k, z, s): k.box('rust', (.22, .28, .5), (0, .88, z + s * .2), bev=.03); k.box('rust', (.34, .32, .2), (0, .88, z + s * .5), bev=.05); k.tube('rubber', [(.35, .8, z), (.36, .55, z + s * .25), (.2, .62, z + s * .5)], .025, 6)

def coach():
    L, W, FL, ZE = 22.0, 1.5, 1.25, 10.9; k = Kit('coach', 74); k.O = {'axle': (0, 0, 0)}; EV = [(1.44, 3.42), (1.30, 3.66), (1.0, 3.86), (.55, 3.98), (0, 4.02)]
    P0 = [(0, 1.0), (1.46, 1.0), (1.5, 1.08), (1.5, 1.6), (1.5, 2.12), (1.5, 2.95), (1.5, 3.2)] + EV; prof = lambda z: P0; WZ = [(-8.55 + i * 1.72, -7.35 + i * 1.72) for i in range(11)]; DZ = [(-10.3, -9.4), (9.6, 10.45)]
    zs = sorted({-ZE, ZE, *[round(q, 3) for w in WZ + DZ for q in w]}); win = lambda i, j, r=0: i == 4 and any(a - .01 < zs[j] and zs[j + 1] < b + .01 for a, b in WZ)
    def paint(t, u, right):
        t.fill('stainless'); H = t.h; y = lambda q: q - 1.0 + 1.46 + .06; t.V = t.V; fl = lambda a, b: t.rect(-1, y(a), 99, y(b)); a = fl(1.12, 1.98); t.z += a * np.sin(t.V * 2 * math.pi / .072) * 2.2; t.c *= (1 - .16 * a * (.5 - .5 * np.sin(t.V * 2 * math.pi / .072 + 1.2)))[..., None]; r = fl(3.5, 9); t.z += r * np.sin(t.V * 2 * math.pi / .1) * 1.5
        t.fill('paint', fl(2.06, 2.10)); t.fill('paint', fl(2.98, 3.32)); x0, x1 = sorted((u(-8.75), u(9.05))); t.col('#1b2024', t.rect(x0, y(2.12), x1, y(2.95), .08), .25, 0, 0)
        for p in np.arange(-10, 10.5, 1.72): t.seam(x=u(p + .1), w=.004); t.dots(u(p + .13), u(p + .13), y(1.1), y(3.3), .08, .005)
        for a, b in DZ: x0, x1 = sorted((u(a), u(b))); [t.seam(x=q, lim=(y(1.1), y(3.25)), w=.012, depth=5) for q in (x0, x1)]; t.seam(y=y(3.25), lim=(x0, x1), w=.012, depth=5); t.col('#1b2024', t.rect(x0 + .22, y(2.2), x1 - .22, y(2.95), .06), .2, 0, 0); t.col('#8d9092', t.rect(x1 - .12, y(2.0), x1 - .07, y(2.35)), .3, 0, .9)
        t.text('HOLLOW PINE & WESTERN', u(0), y(3.15), .22, '#efe9d8', 'cond', stretch=1.25); t.text('2204', u(-8.95), y(1.75), .2, '#22272d'); t.streaks(.2, 4); t.dirt(-.2, y(1.5), .45); t.c *= (1 - .25 * np.clip((t.V - y(3.7)) / .4, 0, 1))[..., None]
    def endp(t): t.fill('stainless'); a = t.rect(-1, .1, 99, 1.0); t.z += a * np.sin(t.V * 87) * 2; t.col('#1c1d1e', t.rect(t.w / 2 - .52, .22, t.w / 2 + .52, 2.4, .06), .7, 0, 0); t.col('#2a2d30', t.rect(t.w / 2 - .4, .3, t.w / 2 + .4, 2.3), .6, 0, 0); t.col('#10151a', t.rect(t.w / 2 - .2, 1.35, t.w / 2 + .2, 2.1, .04), .15, 0, 0); t.fill('paint', t.rect(-1, 1.98, t.w / 2 - .56, 2.32)); t.fill('paint', t.rect(t.w / 2 + .56, 1.98, 99, 2.32)); t.streaks(.25); t.dirt(-.2, .8, .5)
    for far in (0, 1):
        part = 'far' if far else 'body'
        if far: hull(k, 's', lambda z: [P0[i] for i in (0, 1, 3, 6, 8, 11)], [-ZE, ZE], paint, part=part, mat='stainless')
        else: hull(k, 's', prof, zs, paint, skip=win, glass=lambda *a: True, inner=.07, inmat='cream', mat='stainless')
        for s in (-1, 1): ends(k, 'e', prof if not far else (lambda z: [P0[i] for i in (0, 1, 3, 6, 8, 11)]), s * ZE, s, endp, 'stainless', part, back=None if far else 'cream')
        [bogie(k, s * 7.6, R, 2.6, part=part, far=far) for s in (-1, 1)]; k.part = part; k.box('darkgrey', (2.3, .5, 4.2), (0, .72, 0), bev=0 if far else .04)
    k.part = 'body'; [coupler(k, s * ZE, s) for s in (-1, 1)]; [k.box('black', (.9, 2.1, .3), (0, 2.35, s * (ZE + .14)), bev=.05) for s in (-1, 1)]; k.box('darkgrey', (1.6, .5, 1.5), (0, .72, 3.6), bev=.04); k.cyl('steel', .22, 1.6, (.6, .72, -3.4), (math.pi / 2, 0, 0), 14); k.cyl('steel', .22, 1.6, (-.6, .72, -3.4), (math.pi / 2, 0, 0), 14)
    [k.box('grey', (1.2, .22, 1.8), (0, 4.02, z), bev=.06) for z in (-6, 0, 6)]; k.box('carpet', (2.84, .05, 21.6), (0, FL - .02, 0)); k.box('rubber', (.62, .012, 21.4), (0, FL + .01, 0)); LP = k.chart('lamp', .3, 1.2, 'white', lambda t: t.col('#fffdf2', np.ones_like(t.U), .3, 0))
    [k.box('white', (.26, .05, 1.2), (0, 3.90, z), face={'y-': LP}) for z in np.arange(-9, 9.6, 1.8)]
    for s in (-1, 1): k.box('steel', (.34, .02, 17.8), (s * 1.2, 3.12, .24)); k.tube('steel', [(s * 1.02, 3.14, -8.6), (s * 1.02, 3.14, 9.1)], .014, 5); [k.box('steel', (.36, .1, .02), (s * 1.2, 3.17, z)) for z in np.arange(-8.6, 9.2, 1.72)]
    for i in range(18):
        z = -8.2 + i * .98
        for s in (-1, 1):
            m0 = k.mark(); k.box('plushblue', (.96, .15, .46), (s * .88, FL + .42, z), bev=.04); k.box('plushblue', (.96, .72, .12), (s * .88, FL + .80, z + .27), (.16, 0, 0), bev=.04); k.box('cream', (.94, .16, .125), (s * .88, FL + 1.10, z + .32), (.16, 0, 0)); k.box('steel', (.8, .34, .06), (s * .88, FL + .17, z)); k.box('black', (.05, .05, .4), (s * .38, FL + .66, z), bev=.015)
    [k.box('formica', (1.0, 2.0, .05), (s * .92, FL + 1.0, z)) for s in (-1, 1) for z in (-8.85, 9.4)]; axle(k, R); return k, dict(size=[3.0, 4.13, 22.4], base=7.6, wb=2.6, R=R, floor=FL)
def loco():
    k = Kit('loco', 82); k.O = {'axle': (0, 0, 0)}; HB = '#1c1d1e'; DK = 1.55 # deck
    def hood(L, H, long): # side of the engine room: doors, louvres
        def f(t):
            t.fill('paint'); t.col('#dccfae', t.rect(-1, H * .52, 99, H * .80), .35, 0); t.col('#22272d', t.rect(-1, H * .50, 99, H * .52), .4, 0); t.col('#22272d', t.rect(-1, H * .80, 99, H * .82), .4, 0)
            for x in np.arange(.5, L, .72): t.seam(x=x, lim=(.05, H * .9), w=.006, depth=2.5); [t.col('#3a3c3e', t.rect(x + .05, y, x + .09, y + .1), .4, 0, .7) for y in (.3, H * .7)]
            t.seam(y=H * .9, w=.005)
            if long:
                for a, b in ((.7, 2.6), (8.0, 9.9)): t.col('#17181a', t.rect(a, H * .56, b, H * .93), .7, 0); t.z -= t.rect(a, H * .56, b, H * .93) * 6 * (.5 + .5 * np.sin(t.V * 2 * math.pi / .06)); t.c += (t.rect(a, H * .56, b, H * .93) * .07 * (.5 + .5 * np.sin(t.V * 2 * math.pi / .06)))[..., None]
                t.text('HOLLOW PINE & WESTERN', L * .52, H * .66, .30, '#7a1f1a', 'bold', stretch=1.1)
            t.streaks(.35, 4); t.dirt(-.1, H * .4, .4); t.rust([(x, .1, .05) for x in np.arange(.9, L, 1.9)], .8)
        return f
    CZ0, CZ1, CW, CT = -5.15, -2.75, 1.46, 4.25; YS = [DK, 2.2, 2.72, 3.55, 3.9]
    P0 = [(0, DK), (CW - .02, DK), (CW, 2.0), (CW, 2.72), (CW, 3.55), (CW, 3.9), (1.1, 4.14), (.5, 4.24), (0, 4.26)]; prof = lambda z: P0; zs = [CZ0, -5.0, -4.05, -3.92, -2.92, CZ1]; win = lambda i, j, r=0: i == 3 and (zs[j], zs[j + 1]) in ((-5.0, -4.05), (-3.92, -2.92))
    def cab(t, u, right):
        t.fill('paint'); y = lambda q: q - DK + CW; t.col('#dccfae', t.rect(-1, y(2.05), 99, y(2.64)), .35, 0); [t.col('#22272d', t.rect(-1, y(q), 99, y(q) + .04), .4, 0) for q in (2.02, 2.64)]; t.text('1407', u((CZ0 + CZ1) / 2), y(2.35), .40, '#7a1f1a'); x0, x1 = sorted((u(-5.05), u(-2.87))); t.col('#15181a', t.rect(x0, y(2.68), x1, y(3.6), .05), .3, 0); t.streaks(.3); t.dirt(0, y(2.1), .35); t.c *= (1 - .3 * np.clip((t.V - y(4.0)) / .3, 0, 1))[..., None]
    hole = lambda x0, x1, y0, y1: y0 > 2.7 and y1 < 3.6 and (x1 < -.79 and x0 > -1.38 or x0 > .79 and x1 < 1.38 or -.72 < x0 and x1 < .72)
    X = [-1, -.93, -.55, -.48, 0, .48, .55, .93, 1]
    endp = lambda t: (t.fill('paint'), t.col('#dccfae', t.rect(-1, 2.05 - DK, 99, 2.64 - DK), .35, 0), t.streaks(.3), t.dirt(0, .6, .3))
    for far in (0, 1):
        part = 'far' if far else 'body'; k.part = part; b = 0 if far else .05
        sides = k.chart('long', 10.3, 2.15, 'paint', hood(10.3, 2.15, 1)); fr = k.chart('nose', 1.7, 2.15, 'paint', lambda t: (t.fill('paint'), [t.col(('#dccfae', '#22272d')[i % 2], np.clip((.09 - np.abs((t.V - .25 - i * .19) - np.abs(t.U - .85) * .8)) * t.d, 0, 1), .4, 0) for i in range(5)], t.streaks(.3), t.dirt(0, .8, .3))); roof = k.chart('roof', 1.7, 10.3, 'darkgrey', lambda t: (t.dirt(-1, 30, .4, '#26231f'), [t.seam(y=y, w=.01) for y in np.arange(.6, 10, .9)]))
        k.box('paint', (1.7, 2.15, 10.3), (0, DK + 1.075, 2.4), bev=0 if far else .07, face={'x+': sides, 'x-': sides, 'z+': fr, 'y+': roof}); short = k.chart('short', 2.4, 1.25, 'paint', hood(2.4, 1.25, 0)); fr2 = k.chart('nose2', 1.7, 1.25, 'paint', lambda t: (t.fill('paint'), [t.col(('#dccfae', '#22272d')[i % 2], np.clip((.09 - np.abs((t.V - .02 - i * .19) - np.abs(t.U - .85) * .8)) * t.d, 0, 1), .4, 0) for i in range(5)], t.streaks(.3)))
        k.box('paint', (1.7, 1.25, 2.4), (0, DK + .625, -6.3), bev=0 if far else .07, face={'x+': short, 'x-': short, 'z-': fr2})
        if far: hull(k, 'cab', lambda z: [P0[i] for i in (0, 1, 5, 8)], [CZ0, CZ1], cab, part=part)
        else: hull(k, 'cab', prof, zs, cab, skip=win, glass=lambda *a: True, inner=.06, inmat='green')
        if far: [ends(k, 'cabe', lambda z: [P0[i] for i in (0, 1, 5, 8)], z, f, endp, 'paint', part) for z, f in ((CZ0, -1), (CZ1, 1))]
        else: [ends(k, 'cabe', prof, z, f, endp, 'paint', part, hole=(hole if f < 0 else lambda x0, x1, y0, y1: y0 > 2.7 and y1 < 3.6 and (x1 < -.79 and x0 > -1.38 or x0 > .79 and x1 < 1.38)), cols=X, back='green') for z, f in ((CZ0, -1), (CZ1, 1))]
        k.part = part; k.box('black', (3.0, .22, 16.6), (0, DK - .11, 0), bev=0 if far else .02); [k.box('yellow', (.02, .06, 16.6), (s * 1.5, DK - .1, 0)) for s in (-1, 1)]; k.box('black', (2.7, .85, 4.6), (0, .78, .1), bev=0 if far else .15)
        for s in (-1, 1): k.box('black', (2.9, .7, .12), (0, 1.0, s * 8.32)); k.box('yellow', (2.9, .06, .13), (0, 1.33, s * 8.32)); bogie(k, s * 5.3, .5, 2.75, w=1.1, part=part, far=far)
        for z in (.2, 5.0, 6.6): k.cyl('steel', .62, .16, (0, DK + 2.23, z), n=8 if far else 20) if z > 1 else k.box('steel', (.8, .5, 1.1), (0, DK + 2.35, z), bev=0 if far else .05)
        k.box('burnt', (.3, .22, .7), (0, DK + 2.3, 2.6)); k.box('darkgrey', (.8, .2, .35), (0, 4.02 + .28, -5.0)) if not far else None
    k.part = 'body'; k.O['axle'] = (0, 0, 0)
    for s in (-1, 1): # rails along the walkways, steps, sand hatches
        for z0, z1 in ((-8.2, -5.3), (-2.6, 8.2)):
            k.tube('white', [(s * 1.42, DK + 1.0, z0), (s * 1.42, DK + 1.0, z1)], .02, 6); [k.tube('white', [(s * 1.42, DK, z), (s * 1.42, DK + 1.0, z)], .017, 5) for z in np.linspace(z0, z1, 3 if z0 < -5 else 8)]
        for z in (-8.05, 8.05): [k.box('steel', (.4, .03, .3), (s * 1.3, y, z)) for y in (.5, .85, 1.2)]; k.tube('white', [(s * 1.46, .5, z + .17), (s * 1.46, DK + .9, z + .17)], .018, 5)
    for z, s in ((-8.38, -1), (8.38, 1)):
        coupler(k, z, s); k.box('black', (2.5, .34, .10), (0, .50, z - s * .1), (s * .25, 0, 0)); [k.tube('white', [(x, DK, z - s * .15), (x, DK + 1.0, z - s * .15), (x + .5 * (1 if x < 0 else -1), DK + 1.0, z - s * .15)], .018, 5) for x in (-1.35, 1.35)]; [k.cyl('lens', .075, .06, (x, .0 + 1.75, z - s * .72 if s > 0 else -7.52), (math.pi / 2, 0, 0), 12) for x in (-.55, .55)]
    k.box('black', (.62, .3, .1), (0, 4.02, -5.2), bev=.03); [k.cyl('lens', .105, .08, (x, 4.02, -5.25), (math.pi / 2, 0, 0), 16) for x in (-.15, .15)]; k.box('black', (.62, .3, .1), (0, 3.45, 7.58), bev=.03); [k.cyl('lens', .105, .08, (x, 3.45, 7.62), (math.pi / 2, 0, 0), 16) for x in (-.15, .15)]
    for x, l in ((-.18, .5), (0, .62), (.18, .42)): k.lathe('steel', [(.03, 0), (.035, l * .6), (.09, l)], (x + .4, 4.42, -3.6), (-math.pi / 2, 0, 0), 10)
    k.cyl('steel', .012, .5, (.4, 4.35, -3.6)); k.lathe('yellow', [(.13, 0), (.11, .1), (.05, .2), (0, .22)], (-.7, 4.26, -3.2), n=12)
    k.box('carpet', (2.7, .04, 2.3), (0, DK + .03, -3.95)); seat(k, .85, -3.75, DK + .05, .52, 'black', .7); seat(k, -.85, -3.75, DK + .05, .52, 'black', .7); D = k.chart('desk', .9, .5, 'grey', desk); k.box('grey', (.9, 1.05, .42), (.85, DK + .55, -4.82), bev=.03); k.box('grey', (.9, .5, .1), (.85, DK + 1.05, -4.62), (-.6, 0, 0), face={'z+': D}); [k.tube('steel', [(x, DK + 1.12, -4.5), (x, DK + 1.2, -4.28)], .014, 6) for x in (.62, .8, .98)]; [k.lathe('black', [(0, -.03), (.03, 0), (0, .03)], (x, DK + 1.21, -4.26), n=8) for x in (.62, .8, .98)]
    axle(k, .5); return k, dict(size=[3.0, 4.6, 17.2], base=5.3, wb=2.75, R=.5, floor=DK + .05, seat=[.85, DK + .5, -3.75])
def desk(t):
    t.fill('grey')
    for x in (.14, .34, .54, .74): t.col('#55585b', t.disc(x, .33, .085), .4, 0, .6); t.col('#eceae0', t.disc(x, .33, .073), .3, 0); a = np.arctan2(t.V - .33, t.U - x); q = np.hypot(t.U - x, t.V - .33); t.col('#1c1d1e', ((np.abs((a * 6 / math.pi) % 1 - .5) > .4) & (q > .052) & (q < .068)).astype(float), .4, 0); t.col('#a02a1f', t.rect(x - .003, .33, x + .003, .385), .4, 0)
    [t.col(c, t.disc(.1 + i * .1, .12, .018), .3, 0) for i, c in enumerate(('#a3140f', '#3fae6a', '#d9801a', '#d8d4c8', '#d8d4c8', '#d8d4c8', '#d8d4c8', '#a3140f'))]
def boxcar():
    k = Kit('boxcar', 96); k.O = {'axle': (0, 0, 0)}; L, W, H, Y = 13.0, 2.9, 3.1, 1.12
    def side(t):
        t.fill('paint'); x = t.U; rib = np.clip(np.cos(x * 2 * math.pi / .62) * 3 - 1.6, 0, 1) * (np.abs(x - 6.5) > 1.35); t.z += rib * 22; t.c *= (1 - .10 * np.abs(np.gradient(rib, axis=1)) * 3)[..., None]; d = t.rect(5.2, .06, 7.8, H - .08); t.c *= (1 - .10 * d)[..., None]; t.z += d * 6; [t.seam(x=q, lim=(.06, H - .08), w=.02, depth=8) for q in (5.2, 6.5, 7.8)]
        for q in (5.7, 6.2, 6.8, 7.3): t.col('#8d8a80', t.rect(q - .02, .1, q + .02, H - .12), .5, 0, .4)
        t.text('HPW', 2.6, 2.15, .95, '#e6dfca', 'bold', wear=.7); t.text('HPW  52718', 2.6, 1.35, .26, '#e6dfca', 'cond', wear=.6); t.text('CAPY 100000   LD LMT 122300', 2.6, 1.0, .11, '#e6dfca', 'cond', wear=.6); t.text('HOLLOW PINE', 10.4, 2.3, .40, '#e6dfca', 'bold', wear=.7); t.text('& WESTERN', 10.4, 1.86, .30, '#e6dfca', 'bold', wear=.7); t.text('EVERY PINE A MILE', 10.4, 1.4, .17, '#e6dfca', 'cond', wear=.6)
        r = np.random.default_rng(4); t.rust([(r.random() * L, r.random() ** 2 * H, .06 + r.random() * .28) for _ in range(60)], .95); t.streaks(.6, 4, '#4a2a18'); t.dirt(-.2, .9, .6); t.scratch(200, .4)
    def end(t): t.fill('paint'); t.z += np.sin(t.V * 2 * math.pi / .34) * 14; t.c *= (1 - .14 * np.clip(-np.sin(t.V * 2 * math.pi / .34 + .8), 0, 1))[..., None]; r = np.random.default_rng(8); t.rust([(r.random() * W, r.random() * H, .1 + r.random() * .2) for _ in range(14)], .9); t.streaks(.5, 4, '#4a2a18'); t.dirt(-.2, 1, .5)
    def roof(t): t.fill('steel'); t.m *= .4; t.r[:] = .7; t.z += np.clip(np.cos(t.V * 2 * math.pi / 1.08) * 6 - 5, 0, 1) * 20; r = np.random.default_rng(3); t.rust([(r.random() * W, r.random() * L, .15 + r.random() * .4) for _ in range(50)], .9); t.dirt(-9, 99, .3)
    for far in (0, 1):
        part = 'far' if far else 'body'; k.part = part; s_, e_, r_ = k.chart('side', L, H, 'paint', side), k.chart('end', W, H, 'paint', end), k.chart('roof', W, L, 'steel', roof); k.box('paint', (W, H, L), (0, Y + H / 2, 0), bev=0 if far else .04, face={'x+': s_, 'x-': s_, 'z+': e_, 'z-': e_, 'y+': r_}); k.box('black', (.6, .35, L), (0, .95, 0)); [bogie(k, s * 4.6, R, 1.75, part=part, far=far, mat='rust') for s in (-1, 1)]
    k.part = 'body'
    for s in (-1, 1):
        coupler(k, s * L / 2, s); k.box('black', (W, .06, .7), (0, Y + H + .1, s * (L / 2 - .3))); [k.box('steel', (.44, .025, .025), (g * (W / 2 - .3), Y + .2 + i * .38, s * (L / 2 + .05))) for i in range(8) for g in (s,)]; [k.box('steel', (.025, .025, .44), (g * (W / 2 + .04), Y + .1 + i * .38, s * (L / 2 - .3))) for i in range(8) for g in (s,)]; k.lathe('steel', [(.24, .0), (.27, .02), (.27, .04), (.24, .05)], (-s * .8, Y + 2.2, s * (L / 2 + .1)), (math.pi / 2, 0, 0), 16)
        k.box('black', (.08, .3, 5.6), (s * 1.2, .95, 0)); [k.box('black', (2.7, .16, .12), (0, 1.0, z)) for z in (-2.5, 0, 2.5)] if s > 0 else None
    axle(k, R); return k, dict(size=[3.0, 4.3, 13.9], base=4.6, wb=1.75, R=R)
def tanker():
    k = Kit('tanker', 96); k.O = {'axle': (0, 0, 0)}; L, RR, CY = 11.6, 1.38, 2.62; F = curve([(-L / 2, .05, CY - .05, CY + .05), (-L / 2 + .06, .7, CY - .7, CY + .7), (-L / 2 + .3, 1.18, CY - 1.18, CY + 1.18), (-L / 2 + .7, RR, CY - RR, CY + RR), (0, RR, CY - RR, CY + RR), (L / 2 - .7, RR, CY - RR, CY + RR), (L / 2 - .3, 1.18, CY - 1.18, CY + 1.18), (L / 2 - .06, .7, CY - .7, CY + .7), (L / 2, .05, CY - .05, CY + .05)])
    def skin(t, u, right):
        t.fill('black'); t.r[:] = .38; H = t.h; [t.seam(x=u(q), w=.01, depth=-3) for q in (-4.9, -1.8, 1.8, 4.9)]; t.text('HPW', u(-3.3), .62 * H, .7, '#dcd8ca', 'bold', wear=.5); t.text('HPW 90614', u(-3.3), .46 * H, .24, '#dcd8ca', 'cond', wear=.5); t.text('HOLLOW PINE', u(3.2), .62 * H, .42, '#dcd8ca', 'bold', wear=.5); t.text('OIL & GAS', u(3.2), .49 * H, .32, '#dcd8ca', 'bold', wear=.5); a = np.clip((.55 - np.abs(t.U - u(0))) * 8, 0, 1) * np.clip((t.V / H - .3) * 3, 0, 1) * (.4 + .6 * t.n(.2, 6)); t.col('#0a0908', a * .8, .2); t.streaks(.5, 4, '#59483a'); t.dirt(-.3, .4 * H, .55); r = np.random.default_rng(5); t.rust([(r.random() * L, r.random() * H, .05 + r.random() * .15) for _ in range(36)], .8)
    for far in (0, 1):
        part = 'far' if far else 'body'; zs = [-L / 2, -L / 2 + .3, -L / 2 + .7, L / 2 - .7, L / 2 - .3, L / 2] if far else [-L / 2, -L / 2 + .06, -L / 2 + .16, -L / 2 + .3, -L / 2 + .48, -L / 2 + .7, -2, 2, L / 2 - .7, L / 2 - .48, L / 2 - .3, L / 2 - .16, L / 2 - .06, L / 2]; hull(k, 't', oval(F, 5 if far else 14, 2.), zs, skin, part=part, mat='black'); k.part = part; k.box('black', (.5, .3, L + 1.0), (0, .98, 0)); k.lathe('black', [(.42, 0), (.42, .3), (.36, .36), (0, .38)], (0, CY + RR - .04, 0), n=8 if far else 20); [bogie(k, s * 4.4, R, 1.75, part=part, far=far, mat='rust') for s in (-1, 1)]
    k.part = 'body'
    for s in (-1, 1):
        coupler(k, s * (L / 2 + .5), s); k.box('black', (2.7, .1, .9), (0, 1.12, s * (L / 2 + .05))); k.tube('steel', [(s * 1.32, 1.95, -L / 2 + .3), (s * 1.42, 2.2, -L / 2 + .8), (s * 1.42, 2.2, L / 2 - .8), (s * 1.32, 1.95, L / 2 - .3)], .02, 6); k.box('black', (1.9, .5, .3), (0, 1.35, s * 4.2), bev=.03); [k.tube('steel', [(s * 1.42, 1.2, x), (s * 1.42, 2.6, x), (s * .55, CY + RR + .2, x)], .02, 6) for x in (-.28, .28)]; [k.box('steel', (.02, .02, .56), (s * 1.42, 1.25 + i * .33, 0)) for i in range(5)]
        k.box('steel', (.5, .03, 1.8), (s * .62, CY + RR - .02, 0)); k.tube('steel', [(s * .9, CY + RR, -.9), (s * .9, CY + RR + .7, -.9), (s * .9, CY + RR + .7, .9), (s * .9, CY + RR, .9)], .02, 6)
    k.cyl('steel', .09, .25, (.2, CY + RR + .42, .1), n=10); axle(k, R); return k, dict(size=[3.0, 4.6, 13.5], base=4.4, wb=1.75, R=R)
def bucket(k, at, yaw, c, w=.46, free=0): # a moulded seat with raised sides, its back to the wall at the place `at`; looks to +z at yaw 0
    C = [(.035, .90, 0), (.05, .84, .3), (.075, .72, .9), (.10, .59, 1), (.135, .49, 1), (.20, .437, 1), (.30, .43, 1), (.40, .445, .8), (.455, .45, .4), (.475, .425, .1), (.475, .36, 0)]; X = [-.5, -.45, -.33, -.12, .12, .33, .45, .5]; L = [1, .92, .34, 0, 0, .34, .92, 1]; ca, sa = math.cos(yaw), math.sin(yaw); f = .03; m0 = 1.08
    ch = k.chart('bucket' + c, .46, 1.0, 'bucket' + c * 1, lambda t: (t.dirt(-.1, .3, .12), t.scratch(26, .14)), 110) if c in 'oy' else None; P, U = [], []; v = 0
    for i, (d, y, q) in enumerate(C):
        a, b = C[max(0, i - 1)], C[min(len(C) - 1, i + 1)]; tx, ty = b[0] - a[0], b[1] - a[1]; l = math.hypot(tx, ty); nx, ny = -ty / l, tx / l; v += math.hypot(d - C[i - 1][0], y - C[i - 1][1]) if i else 0; row = []
        for x, e in zip(X, L): r = .058 * e * q; r2 = (abs(x) > .47) * .02 * (i == 0); px, pz = x * (w - .006), d + nx * r; row.append((at[0] + px * ca + pz * sa, m0 + y + ny * r - r2, at[1] - px * sa + pz * ca))
        P.append(row); U.append([(.01 + (x + .5) * .44, .98 - v) for x in X])
    q = (at[0] + .62 * sa, m0 + 1.15, at[1] + .62 * ca); m = k.mark(); k.grid(P, U, ch); k.aim(m, q)
    if free: m = k.mark(); k.grid([[(p[0] - .012 * sa, p[1] - .012, p[2] - .012 * ca) for p in r] for r in P], U, ch); k.aim(m, q, away=1)
def metro():
    k = Kit('metro', 104); L, W, FL, ZE = 16.0, 1.36, 1.08, 8.0; EV = [(1.30, 3.05), (1.12, 3.26), (.8, 3.38), (.4, 3.44), (0, 3.46)]; P0 = [(0, .86), (1.30, .86), (1.36, .98), (1.36, 1.08), (1.36, 1.85), (1.36, 2.66), (1.36, 2.9)] + EV; prof = lambda z: P0
    D = [(-5.35, -3.95), (-.7, .7), (3.95, 5.35)]; WN = [(-7.35, -6.55), (-3.65, -2.4), (-2.25, -1.0), (1.0, 2.25), (2.4, 3.65), (6.55, 7.35)]; zs = sorted({-ZE, ZE, *[q for w in D + WN for q in w]}); inn = lambda j, S: any(a - .01 < zs[j] and zs[j + 1] < b + .01 for a, b in S); sk = lambda i, j, r=0: i == 4 and inn(j, WN) or i in (3, 4, 5) and i < 6 and inn(j, D) and i >= 3
    k.O = {'axle': (0, 0, 0), 'door': (0, 0, 0)}
    def paint(t, u, right):
        t.fill('stainless'); t.m *= .55; t.c *= 1.12; y = lambda q: q - .86 + 1.30 + .02; a = t.rect(-1, y(1.1), 99, y(1.72)); t.z += a * np.sin(t.V * 2 * math.pi / .06) * 1.8; t.c *= (1 - .14 * a * (.5 - .5 * np.sin(t.V * 2 * math.pi / .06 + 1.2)))[..., None]; t.fill('paint', t.rect(-1, y(1.745), 99, y(1.80))); a = t.rect(-1, y(2.74), 99, y(2.90)); t.z += a * np.sin(t.V * 2 * math.pi / .05) * 1.2
        for a, b in D: x0, x1 = sorted((u(a), u(b))); t.col('#35383a', t.rect(x0 - .05, y(1.0), x1 + .05, y(2.70)), .4, 0, .6)
        for a, b in WN: x0, x1 = sorted((u(a), u(b))); t.col('#1b2024', t.rect(x0 - .05, y(1.81), x1 + .05, y(2.7), .08), .3, 0, 0)
        for q in (-7.6, -5.6, -3.8, -.9, .9, 3.8, 5.6, 7.6): t.seam(x=u(q), w=.004); t.dots(u(q) + .03, u(q) + .03, y(.95), y(2.9), .07, .004)
        for q in (-3.02, 3.02): x = u(q); t.col('#101112', t.rect(x - .52, y(2.735), x + .52, y(2.895), .02), .25, 0, 0); t.col(LINEC, t.disc(x - .42, y(2.815), .064), .3, 0, 0); t.text(LINE, x - .42, y(2.815), .10, '#ffffff', 'cond'); t.text('LOOP LOCAL', x + .10, y(2.815), .085, '#f1efe6', 'cond', stretch=1.1)
        t.text('HARROW TRANSIT', u(6.6), y(1.93) - .62, .07, '#22272d', 'cond', stretch=1.2); t.text('4182', u(-6.95), y(1.45), .17, '#22272d'); t.text('4182', u(6.95), y(1.45), .17, '#22272d'); t.streaks(.22, 4); t.dirt(-.2, y(1.3), .4); t.scratch(80, .3)
    def endp(t):
        t.fill('stainless'); t.m *= .55; t.c *= 1.12; c = t.w / 2; a = t.rect(-1, .08, 99, .80); t.z += a * np.sin(t.V * 2 * math.pi / .06) * 1.8; t.c *= (1 - .14 * a * (.5 - .5 * np.sin(t.V * 2 * math.pi / .06 + 1.2)))[..., None]; t.fill('paint', t.rect(-1, .885, 99, .94)); t.col('#121415', t.rect(.06, .96, t.w - .06, 2.36, .16), .28, 0, 0)
        t.col(LINEC, t.disc(c - .80, 2.09, .15), .3, 0, 0); t.text(LINE, c - .80, 2.09, .25, '#ffffff', 'cond'); t.col('#050606', t.rect(c - .46, 2.0, c + 1.02, 2.2, .02), .2, 0, 0); t.text('LOOP LOCAL', c + .22, 2.1, .13, '#f3f0e4', 'cond', stretch=1.15); t.text('4182', c + .86, .52, .13, '#22272d'); t.seam(x=c - .36, lim=(.1, 2.05), w=.008, depth=4); t.seam(x=c + .36, lim=(.1, 2.05), w=.008, depth=4); t.streaks(.2); t.dirt(0, .5, .35)
    hole = lambda x0, x1, y0, y1: 1.84 < y0 and y1 < 2.67 and (-1.22 < x0 and x1 < -.44 or .44 < x1 and x0 > .43 and x1 < 1.22 or x0 > -.32 and x1 < .32); X = [-1, -.89, -.33, -.23, 0, .23, .33, .89, 1]
    def inside(t): t.fill('cream')
    for far in (0, 1):
        part = 'far' if far else 'body'; low = lambda z: [P0[i] for i in (0, 1, 2, 6, 8, 11)]
        if far: hull(k, 's', low, [-ZE, ZE], paint, part=part, mat='stainless')
        else: hull(k, 's', prof, zs, paint, skip=sk, glass=lambda i, j, r: inn(j, WN), inner=.07, inmat='beige', mat='stainless')
        for s in (-1, 1): ends(k, 'e', low if far else prof, s * ZE, s, endp, 'stainless', part, hole=None if far else hole, cols=None if far else X, back=None if far else 'woodp')
        [bogie(k, s * 5.4, .42, 2.1, part=part, far=far) for s in (-1, 1)]; k.part = part; k.box('black', (2.2, .5, 4.6), (0, .6, 0), bev=0 if far else .04)
    k.part = 'body'
    for s in (-1, 1): coupler(k, s * ZE, s); [k.cyl('lens', .085, .05, (x, 1.22, s * (ZE + .01)), (math.pi / 2, 0, 0), 16) for x in (-1.0, 1.0)]; [k.cyl('lampred', .05, .05, (x, 1.22, s * (ZE + .01)), (math.pi / 2, 0, 0), 12) for x in (-.82, .82)]; [k.box('steel', (.03, .9, .04), (x, 1.6, s * (ZE + .03))) for x in (-.42, .42)]
    [k.box('grey', (1.3, .16, 2.4), (0, 3.48, z), bev=.05) for z in (-4.2, 4.2)]; FC = k.chart('floor', 2.6, 15.8, 'grey', lambda t: (t.fill('rubber'), t.col('#8b8272', (t.n(.022, 3) > .61).astype(float) * .55, .7, 0), t.col('#5c3b30', (t.n(.03, 3, 1) > .66).astype(float) * .5, .7, 0), t.dirt(-9, 99, .2)), 90); k.box('rubber', (2.6, .05, 15.8), (0, FL - .02, 0), face={'y+': FC})
    LP = k.chart('lamp', .22, 1.5, 'white', lambda t: t.col('#fffdf2', np.ones_like(t.U), .3, 0)); [k.box('white', (.22, .05, 1.5), (x, 3.27, z), face={'y-': LP}) for x in (-.5, .5) for z in np.arange(-6.3, 6.4, 1.8)]
    AD = [k.chart(f'ad{i}', 1.2, .3, 'white', ad(i), 200) for i in range(4)]; MP = k.chart('map', 1.4, .22, 'white', linemap, 260); n = 0
    for s in (-1, 1):
        f = 'x-' if s > 0 else 'x+'
        for a, b in WN[1:5]: k.box('white', (.03, .3, 1.2), (s * 1.17, 2.95, (a + b) / 2), (0, 0, s * .45), face={f: AD[n % 4]}); n += 1
        for a, b in D: k.box('white', (.03, .22, 1.4), (s * 1.24, 2.84, (a + b) / 2), (0, 0, s * .2), face={f: MP})
        for a, b in ((-3.7, -.95), (.95, 3.7), (-7.0, -5.6), (5.6, 7.0)): # benches along the wall; in the bays with s * z > 0 the two seats next to the door look along the car instead
            pair = s * a > 0 and abs(a) < 5; e = 1 if a > 0 else -1; a1, b1 = (a, b) if not pair else (a + 1.37, b) if e > 0 else (a, b - 1.37); m = round((b1 - a1) / .46); st = (b1 - a1) / m
            [bucket(k, (s * 1.27, z), -s * math.pi / 2, 'oy'[(i + (s > 0)) % 2], st) for i in range(m) for z in [a1 + st * (i + .5)]]; k.box('beige', (.34, .36, b1 - a1 - .06), (s * 1.10, FL + .2, (a1 + b1) / 2), bev=.01)
            if pair:
                z = .97 * e; [bucket(k, (s * x, z), 0 if e > 0 else math.pi, c, .45, 1) for x, c in ((1.03, 'o'), (.57, 'y'))]; k.box('beige', (.84, .28, .30), (s * .82, FL + .23, z + e * .27), bev=.01); k.box('stainless', (.94, 1.05, .025), (s * .80, FL + .56, z - e * .03), bev=.008)
            for z in (a, b): k.tube('chrome', [(s * (.34 if pair and abs(z) < 1 else .80), FL, z), (s * (.34 if pair and abs(z) < 1 else .80), FL + 2.02, z)], .017, 7)
            for z in (a, b):
                if not (pair and abs(z) < 1): k.box('stainless', (.44, .62, .022), (s * 1.05, FL + .62, z), bev=.006)
            k.tube('chrome', [(s * .80, FL + 1.92, a - .1), (s * .80, FL + 1.92, b + .1)], .017, 7); [k.tube('chrome', [(s * .80, FL + 1.92, z), (s * .80, FL + 2.16, z)], .012, 5) for z in (a, (a + b) / 2, b)]
            [k.tube('steel', [(s * .8, FL + 1.91, z - .055), (s * .795, FL + 1.78, z - .06), (s * .795, FL + 1.74, z), (s * .795, FL + 1.78, z + .06), (s * .8, FL + 1.91, z + .055)], .009, 4, False) for z in np.arange(a + .4, b - .2, .62)]
    [k.tube('chrome', [(0, FL, z), (0, 3.4, z)], .02, 8) for z in (-4.65, 0, 4.65)]
    DC = k.chart('door', .7, 1.84, 'stainless', lambda t: (t.m.__imul__(.55), t.c.__imul__(1.12), t.col('#15191c', t.rect(.13, .82, .57, 1.52, .06), .2, 0, 0), t.fill('paint', t.rect(-1, .74, 9, .79)), t.seam(x=.695, w=.02), t.streaks(.2), t.dirt(-.1, .4, .35))); k.part = 'door' # one leaf, seen from outside on the right side; its middle at 0
    for x0, x1, y0, y1 in ((-.35, .35, 1.06, 1.88), (-.35, .35, 2.58, 2.68), (-.35, -.22, 1.88, 2.58), (.22, .35, 1.88, 2.58)): k.box('stainless', (.045, y1 - y0, x1 - x0), (0, (y0 + y1) / 2, (x0 + x1) / 2))
    k.box('paint', (.05, .05, .7), (0, 1.79, 0)); k.box('rubber', (.05, 1.6, .02), (0, 1.86, -.345)); k.box('glassdark', (.012, .72, .46), (0, 2.23, 0))
    axle(k, .42); return k, dict(size=[2.72, 3.56, 16.8], base=5.4, wb=2.1, R=.42, floor=FL, doors=[round((a + b) / 2, 3) for a, b in D], leaf=.7)
def ad(i):
    def f(t):
        bg, fg = (('#f2c230', '#1c1c1c'), ('#1f4f8f', '#ffffff'), ('#f4f1e8', '#b3201c'), ('#12805c', '#fdf6dc'))[i]; t.col(bg, np.ones_like(t.U), .4, 0); a, b = (('HURT ON THE JOB?', 'Call Feldman & Ruiz. No fee unless we win'), ('DR. KESSLER, SKIN DOCTOR', 'Clear skin, or your money back. Any stop, any day'), ('IF YOU SEE SOMETHING ODD', 'you are in Harrow. Tell us if it moves'), ('DOLLAR SLICE', 'Two slices and a soda, all night long'))[i]
        t.text(a, .60, .19, min(.1, 1.45 / len(a)), fg, 'cond'); t.text(b, .60, .08, min(.045, 1.75 / len(b)), fg, 'cond'); t.col(fg, t.rect(.02, .02, 1.18, .028) + t.rect(.02, .272, 1.18, .28), .4, 0)
    return f
def linemap(t): # black on white, dots on a thick line
    t.col('#f7f6f1', np.ones_like(t.U), .4, 0); t.col(LINEC, t.rect(.13, .066, 1.33, .086), .4, 0); t.col(LINEC, t.disc(.06, .11, .042), .4, 0); t.text(LINE, .06, .11, .068, '#ffffff', 'cond')
    for i, n in enumerate(STOPS + STOPS[:1]): x = .17 + i * .28; t.col('#111315', t.disc(x, .076, .015), .4, 0); t.text(n, x, .145, .046, '#111315', 'cond')
    t.text('Loop Local. All stops, all times.', .73, .03, .026, '#33383c', 'cond')
for n in sys.argv[2:] or ['loco', 'coach', 'boxcar', 'tanker', 'metro']: k, i = globals()[n](); out(k, sys.argv[1], 2048, solid=None, **i)
