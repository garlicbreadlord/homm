"""Four-seat propeller plane, 11 m of wing, 8.2 m long: python3 plane.py <out>"""
import sys, math, numpy as np
from hull import *
k = Kit('plane', 150); k.O = {'prop': (0, 1.36, -2.52), 'wheel': (0, 0, 0), 'ail_l': (0, 0, 0), 'ail_r': (0, 0, 0), 'elev': (0, 1.62, 5.02), 'rud': (0, 0, 5.03)}
F = curve([(-2.42, .30, 1.08, 1.62), (-2.25, .42, .93, 1.70), (-1.7, .50, .82, 1.74), (-1.05, .56, .74, 1.78), (-.42, .575, .72, 2.14), (.3, .575, .72, 2.17), (1.25, .56, .76, 2.14), (2.0, .46, .88, 1.94), (3.4, .27, 1.12, 1.76), (5.0, .09, 1.38, 1.66), (5.35, .04, 1.46, 1.6)])
ROW = [0, .38, .72, 1.0, 1.28, 1.60, 1.92, 2.25, 2.52, 2.78, math.pi]; Z = [-2.42, -2.36, -2.25, -2.0, -1.7, -1.35, -1.05, -.84, -.60, -.42, -.36, 0, .40, .48, .8, 1.16, 1.25, 1.5, 1.86, 2.3, 2.85, 3.4, 4.2, 5.0, 5.35]
WIN = [(-1.05, -.42, 5, 10), (-.36, .40, 5, 8), (.48, 1.16, 5, 8), (1.25, 1.86, 7, 10)]
sk = lambda i, j, r=0: any(a - .01 < Z[j] and Z[j + 1] < b + .01 and r0 <= i < r1 for a, b, r0, r1 in WIN)
def skin(t, u, right):
    H = t.h; Y = lambda q: t.V / H; z = (lambda: (t.U - u(0)) * (-1 if right else 1))(); v = t.V / H
    line = .40 + .03 * np.clip((z + 2.4) / 7.6, 0, 1) - .10 * np.clip(-(z + 1.2) / 1.2, 0, 1); t.c[:] = srgb('#e9e8e2') * (1 + (t.n(.4, 3) - .5) * .05)[..., None]; t.p[:] = 0; t.r[:] = .3
    pt = np.clip((line - v) * H * t.d + .5, 0, 1); t.fill('paint', pt); st = np.clip((.022 - np.abs(v - line - .045)) * H * t.d + .5, 0, 1); t.fill('paint', st)
    for q in (-2.25, -1.05, -.42, .44, 1.25, 2.0, 2.7, 3.4, 4.2, 5.0): t.seam(x=u(q), w=.003); t.dots(u(q) + .025, u(q) + .025, .02, H - .02, .055, .0035)
    for q in (.24, .5, .82): t.seam(y=q * H, w=.0025, lim=(min(u(-2.2), u(4.9)), max(u(-2.2), u(4.9)))); t.dots(u(-1.0), u(4.8), q * H + .02, q * H + .02, .06, .0032)
    for a, b, r0, r1 in WIN:
        y0, y1 = ROW[r0] / math.pi * H, ROW[r1] / math.pi * H; x0, x1 = sorted((u(a), u(b))); t.col('#101417', t.rect(x0, y0, x1, y1, .06), .1, 0)
    x0, x1 = sorted((u(-.39), u(.45))); [t.seam(x=q, lim=(.3 * H, .83 * H), w=.005, depth=3) for q in (x0, x1)]; t.seam(y=.3 * H, lim=(x0, x1), w=.005, depth=3); t.col('#8d9092', t.rect(u(.33) - .06, .46 * H, u(.33) + .06, .475 * H), .3, 0, .8)
    t.text('N27HP', u(3.0), .60 * H, .30, '#22272d', 'bold', wear=.1); t.text('no step', u(1.6), .9 * H, .03, '#a02a1f'); [t.col('#1a1b1c', t.rect(min(u(-1.95), u(-1.45)), q * H, max(u(-1.95), u(-1.45)), (q + .012) * H), .8, 0) for q in np.arange(.50, .6, .024)]
    t.streaks(.10, 4); a = np.clip(1.2 - np.hypot((z + .9) / 1.6, (v - .02) / .16), 0, 1) * t.n(.08, 6) * .7; t.col('#2c2723', a, .8, None); t.dirt(-.1, .35 * H, .28)
def top(t, up): # wing: x out from the root, V back to front
    t.c[:] = srgb('#e9e8e2') * (1 + (t.n(.5, 3) - .5) * .04)[..., None]; t.p[:] = 0; t.r[:] = .3; t.fill('paint', t.rect(t.w - .75, -1, t.w + 1, 9)); t.fill('paint', t.rect(t.w - .95, -1, t.w - .87, 9))
    for x in np.arange(.3, t.w, .42): t.seam(x=x, w=.0025, depth=.8); t.dots(x + .02, x + .02, .02, t.h - .02, .06, .003)
    for y in (.42, .95, 1.3): t.dots(0, t.w, y, y, .055, .003); t.seam(y=y + .02, w=.002)
    t.seam(y=.38, w=.008, depth=6, lim=(.1, t.w - .4)); t.seam(x=2.3, w=.008, depth=6, lim=(-1, .38)); t.streaks(.06, 5)
    if up: t.col('#8d9092', t.disc(.9, t.h - .5, .04), .3, 0, .8)
def tail(t, up): t.c[:] = srgb('#e9e8e2'); t.p[:] = 0; t.r[:] = .3; t.fill('paint', t.rect(t.w - .28, -1, 9, 9)); [(t.seam(x=x, w=.0025), t.dots(x + .02, x + .02, 0, t.h, .05, .003)) for x in np.arange(.2, t.w, .3)]; t.seam(y=.42, w=.007, depth=5); t.streaks(.08)
def build(far):
    part = 'far' if far else 'body'; k.part = part
    if far: zs = [-2.42, -2.2, -1.05, -.42, 1.25, 2.3, 3.6, 5.35]; rw = [0, .7, 1.28, 1.92, 2.52, math.pi]; hull(k, 'f', oval(F, 0, 3.4, rw), zs, skin, part=part)
    else: hull(k, 'f', oval(F, 0, 3.4, ROW), Z, skin, skip=sk, glass=lambda i, j, r: True, inner=.035, inmat='tan')
    k.part = part; q = F(-2.42); n = 8 if far else 18; k.lathe('black', [(0, .02), (.33, 0)][::-1], (0, 1.36, -2.415), (-math.pi / 2, 0, 0), n) # cowl face with two mouths
    if not far:
        for s in (-1, 1): k.box('void', (.24, .13, .03), (s * .22, 1.40, -2.43), bev=.01)
        k.box('white', (.34, .08, .5), (0, .82, -2.05), (.12, 0, 0), bev=.03); k.tube('burnt', [(.14, .86, -1.75), (.15, .70, -1.6), (.15, .66, -1.35)], .035, 8)
    W = lambda s: (lambda a, t, c: (s * a, 2.12 + t, c))
    for s in (-1, 1): # wings, struts, stabilisers
        wing(k, 'w', [(.0, -.62, 1.62, .20, .02), (2.6, -.62, 1.62, .195, .06), (5.5, -.42, 1.14, .12, .13)] if not far else [(0, -.62, 1.62, .2, .02), (5.5, -.42, 1.14, .12, .13)], top, T=W(s), part=part, foil=FLAT if far else FOIL)
        wing(k, 'h', [(.03, 4.28, .98, .07, 0), (1.72, 4.55, .66, .05, 0)], tail, T=lambda a, t, c: (s * a, 1.60 + t, c), part=part, foil=FLAT)
        k.part = part; a, b = np.array((s * .52, .92, -.05)), np.array((s * 2.62, 2.10, .02)); d = b - a; yaw = math.atan2(d[1], abs(d[0])); k.box('white', (np.linalg.norm(d), .035, .12), (a + b) / 2, (0, 0, s * yaw), bev=0 if far else .012)
        k.tube('white', [(s * .4, .86, .55), (s * .85, .52, .62), (s * 1.12, .26, .64)], .04, 4 if far else 7); tyre(k, .24, .15, (s * 1.2, .24, .64), part, 8 if far else 18)
        if not far:
            k.lathe('white', [(0, -.42), (.10, -.3), (.13, -.05), (.1, .2), (0, .48)], (s * 1.2, .33, .66), (math.pi / 2, 0, 0), 12); k.box('lampred' if s < 0 else 'green', (.05, .04, .12), (s * 5.52, 2.25, -.2)); k.box('chrome', (.30, .02, .12), (s * .62, .5, .4)); k.tube('steel', [(s * 1.9, 2.05, -.4), (s * 1.9, 1.93, -.5)], .008, 4)
    wing(k, 'v', [(0, 3.75, 1.62, .08, 0), (.35, 4.25, 1.12, .08, 0), (1.32, 4.78, .74, .055, 0)], tail, T=lambda a, t, c: (t, 1.58 + a, c), part=part, foil=FLAT)
    k.part = part; k.tube('steel', [(0, 1.0, -1.95), (0, .3, -2.02)], .035, 4 if far else 8); tyre(k, .20, .14, (0, .20, -2.02), part, 8 if far else 16)
    if far: k.lathe('white', [(.15, 0), (.1, .12), (0, .22)], (0, 1.36, -2.45), (-math.pi / 2, 0, 0), 6); return
    k.box('lampred', (.05, .07, .05), (0, 2.93, 5.2)); k.box('black', (.10, .16, .03), (0, 1.02, -2.4)); k.box('lens', (.16, .09, .03), (0, 1.12, -2.44)) ; k.tube('white', [(0, 2.2, 1.7), (0, 2.5, 1.85)], .008, 4)
    # inside
    k.box('carpet', (1.02, .03, 2.7), (0, .93, .25)); [seat(k, x, z, .9, .44, 'plush', .56) for z in (.12,) for x in (-.27, .27)]; k.box('plush', (1.0, .13, .45), (0, 1.3, 1.02), bev=.04); k.box('plush', (1.0, .5, .1), (0, 1.6, 1.28), (.16, 0, 0), bev=.04)
    D = k.chart('dash', 1.04, .42, 'dash', dash); k.box('dash', (.96, .36, .16), (0, 1.50, -.90), face={'z+': D}); k.box('dash', (.90, .03, .24), (0, 1.69, -.90), (.10, 0, 0), bev=.01); k.box('dash', (.3, .5, .12), (0, 1.2, -.86))
    for x in (-.27, .27): k.cyl('steel', .012, .3, (x, 1.46, -.70), (math.pi / 2, 0, 0), 8); k.tube('black', [(x - .15, 1.56, -.55), (x - .14, 1.46, -.55), (x, 1.45, -.55), (x + .14, 1.46, -.55), (x + .15, 1.56, -.55)], .016, 7)
    k.cyl('black', .022, .05, (.02, 1.36, -.77), (math.pi / 2, 0, 0), 10); k.cyl('lampred', .02, .05, (.10, 1.36, -.77), (math.pi / 2, 0, 0), 10)
    k.part = 'prop'; k.lathe('white', [(.16, .0), (.155, .06), (.12, .18), (.05, .27), (0, .285)], (0, 0, 0), (-math.pi / 2, 0, 0), 20)
    for s in (1, -1):
        m = k.mark(); P = [[(s * r, w * math.cos(p) * e, -.06 + w * math.sin(p) * e + th * q) for r, w, p, th in ((.1, .05, 1.0, .03), (.3, .085, .8, .022), (.6, .085, .5, .014), (.88, .06, .34, .008), (.95, .02, .3, .004))] for e, q in ((-1, 0), (0, 1), (1, 0), (0, -1), (-1, 0))]; ch = k.chart('blade', 1, .3, 'darkgrey', blade); k.grid(P, [[(abs(p[0]), .06 * i) for p in r] for i, r in enumerate(P)], ch)
        c = np.array((s * .5, 0, -.06)); [None for _ in ()]
        for i in range(m, len(k.F)): f = k.F[i]; q = f[1].mean(0); o = np.array((q[0], 0, -.06)); n_ = np.cross(f[1][1] - f[1][0], f[1][2] - f[1][0]); k.F[i] = f if n_ @ (q - o) > 0 else (f[0], f[1][::-1], f[2][::-1], *f[3:])
def blade(t): t.col('#d8b02c', t.rect(.86, -1, 2, 2), .4, 0); t.scratch(60, .4)
def dash(t):
    t.fill('dash'); dials(t, [(x, y) for y in (.27, .15) for x in (.12, .235, .35)], .048); dials(t, [(.86, .28), (.95, .28), (.86, .18), (.95, .18)], .034); t.col('#0c1512', t.rect(.52, .2, .72, .33), .2, 0); t.col('#3fae6a', t.rect(.535, .245, .67, .262), .3, 0); [t.col('#8d9092', t.disc(.54 + i * .055, .15, .012), .3, 0, .8) for i in range(4)]; [t.col('#d8d4c8', t.rect(.1 + i * .035, .05, .118 + i * .035, .085), .4, 0) for i in range(8)]
def dials(t, L, r):
    for i, (x, y) in enumerate(L):
        t.col('#55585b', t.disc(x, y, r * 1.12), .4, 0, .6); t.col('#0b0c0d', t.disc(x, y, r), .2, 0); a = np.arctan2(t.V - y, t.U - x); q = np.hypot(t.U - x, t.V - y); t.col('#e9e6da', ((np.abs((a * 6 / math.pi) % 1 - .5) > .38) & (q > r * .74) & (q < r * .93)).astype(float), .4, 0)
        if i == 1: t.col('#3a78b0', ((q < r * .7) & (t.V > y)).astype(float), .3, 0); t.col('#7a5230', ((q < r * .7) & (t.V <= y)).astype(float), .3, 0)
        b = 2.2 - i * 1.1; d = np.abs((t.U - x) * math.sin(b) - (t.V - y) * math.cos(b)); w = (t.U - x) * math.cos(b) + (t.V - y) * math.sin(b); t.col('#f0ede2', ((d < .0016) & (w > 0) & (w < r * .7)).astype(float), .4, 0)
build(0); build(1); out(k, sys.argv[1], 2048, size=[1.5, 2.9, 8.2], solid=None)
