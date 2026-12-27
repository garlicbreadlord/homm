"""Passenger jet for about eighty, 29 m long, 27 m of wing: python3 airliner.py <out>"""
import sys, math, numpy as np
from hull import *
k = Kit('airliner', 66); C, R = 3.15, 1.62
F = curve([(-14.4, .05, C - .58, C - .46, C - .5), (-14.0, .52, C - 1.02, C + .02, C - .45), (-13.2, .98, C - 1.34, C + .66, C - .3), (-12.2, 1.32, C - 1.52, C + 1.28, C - .1), (-10.8, 1.58, C - 1.6, C + 1.58, C), (-9.5, R, C - R, C + R, C), (6.0, R, C - R, C + R, C), (9.5, 1.36, C - 1.05, C + 1.60, C + .1), (12.4, .78, C - .1, C + 1.45, C + .6), (14.4, .20, C + .75, C + 1.2, C + .95)])
ROW = [math.pi * q for q in (0, .1, .2, .3, .4, .5, .575, .65, .72, .8, .9, 1)]; Z = [-14.4, -14.25, -14.0, -13.6, -13.2, -12.85, -12.5, -12.2, -11.8, -11.3, -10.8, -9.5, -6.5, -3, 0, 3, 6, 7.8, 9.5, 11, 12.4, 13.4, 14.4]
wind = lambda i, j, r=0: (6 <= i < 9 and -13.21 < Z[j] and Z[j + 1] < -12.49) or (6 <= i < 8 and -12.51 < Z[j] and Z[j + 1] < -11.79)
DOORS = [(-10.6, .85), (8.3, .78)]
def skin(t, u, right):
    H = t.h; s = (t.U - u(0)) * (-1 if right else 1); v = t.V / H; t.c[:] = srgb('#eceae4') * (1 + (t.n(1.5, 3) - .5) * .03)[..., None]; t.p[:] = 0; t.r[:] = .26
    t.col('#b9bcbd', np.clip((.17 - v) * H * t.d, 0, 1), .4, 0); w = .50 - .16 * np.clip((s - 5) / 8, 0, 1) ** 2; t.fill('paint', np.clip((.045 - np.abs(v - .33 + .02 * np.sin(s * .16))) * H * t.d, 0, 1)); t.fill('paint', np.clip((s - 8.6 - (1 - v) * 4.2) * t.d, 0, 1)); q = np.abs(s - 8.2 - (1 - v) * 4.2); t.fill('paint', np.clip((.12 - q) * t.d, 0, 1))
    for q in np.arange(-13, 13.5, 1.02): t.seam(x=u(q), w=.004, depth=.8)
    for q in (.2, .42, .62, .82): t.seam(y=q * H, w=.004, depth=.8)
    y = .553 * H
    for q in np.arange(-9.6, 7.6, .52):
        x = u(q); t.col('#c4c6c6', t.rect(x - .15, y - .20, x + .15, y + .20, .11), .3, 0); t.col('#12181d', t.rect(x - .115, y - .165, x + .115, y + .165, .09), .08, 0)
    for q, w in DOORS: x = u(q); a = t.rect(x - w / 2 - .03, .40 * H, x + w / 2 + .03, .40 * H + 1.86, .14) - t.rect(x - w / 2, .40 * H + .03, x + w / 2, .40 * H + 1.83, .12); t.col('#6e7274', np.clip(a, 0, 1), .4, 0); t.z -= a * 3; t.col('#12181d', t.disc(x, y + .1, .09), .1, 0)
    t.text('PINE AIR', u(-6.2), .70 * H, .92, '#26323c', 'bold'); t.text('N880PA', u(6.6), .43 * H, .3, '#26323c'); y0, y1 = ROW[6] / math.pi * H, ROW[10] / math.pi * H
    for a, b, h0, h1 in ((-13.2, -12.5, y0, ROW[9] / math.pi * H), (-12.5, -11.8, y0, ROW[8] / math.pi * H)): x0, x1 = sorted((u(a), u(b))); t.col('#10151a', t.rect(x0 + .03, h0, x1 - .03, h1, .08), .08, 0)
    t.streaks(.08, 4); t.dirt(-.2, .22 * H, .3, '#4d463e')
def top(t, up): t.fill('grey'); t.c = t.c * .55 + srgb('#b4b7b9') * .45; [t.seam(x=x, w=.004) for x in np.arange(.5, t.w, .9)]; [t.seam(y=y, w=.008, depth=5, lim=a) for y, a in ((.85, (.4, 6.5)), (.7, (7, t.w - .8)))]; t.fill('steel', t.rect(-1, t.h - .001, .1, 99)); t.streaks(.12, 5); up and t.text('NO STEP', 3, 1.2, .12, '#a02a1f')
def fin(t, up): t.fill('paint'); t.seam(y=1.1, w=.01, depth=5); [t.seam(x=x, w=.004) for x in np.arange(.6, t.w, .8)]
def stab(t, up): t.fill('grey'); t.c = t.c * .5 + srgb('#c4c6c6') * .5; t.seam(y=.6, w=.008, depth=5)
def eng(t): t.c[:] = srgb('#e4e3dd'); t.p[:] = 0; t.r[:] = .28; t.fill('paint', t.rect(-1, .45, 99, 1.2)); [t.seam(y=y, w=.005) for y in (.42, 1.25, 2.3)]; t.streaks(.1)
def build(far):
    part = 'far' if far else 'body'
    if far: hull(k, 'f', oval(F, 0, 2., [math.pi * q for q in (0, .16, .33, .5, .65, .8, 1)]), [-14.4, -14.0, -13.2, -12.2, -9.5, 6, 9.5, 12.4, 14.4], skin, part=part)
    else: hull(k, 'f', oval(F, 0, 2., [q for q in ROW]), Z, skin, skip=wind, glass=lambda *a: True, inner=.06, inmat='tan')
    for s in (-1, 1):
        T = lambda a, t, c, s=s: (s * a, C - 1.12 + t + a * .085, c); wing(k, 'w', [(.9, -3.6, 6.0, .62, 0), (4.6, -.9, 3.4, .36, 0), (13.2, 3.5, 1.35, .12, 0)], top, T=T, part=part, foil=FLAT if far else FOIL, mat='grey')
        wing(k, 'h', [(.4, 10.9, 2.7, .22, 0), (4.8, 13.1, 1.2, .08, .3)], stab, T=lambda a, t, c, s=s: (s * a, C + .95 + t, c), part=part, foil=FLAT, mat='grey')
        wing(k, 'l', [(0, 3.7, 1.0, .06, 0), (1.3, 4.5, .5, .03, 0)], fin, T=lambda a, t, c, s=s: (s * (13.2 + a * .15) + t, C + .02 + a, c), part=part, foil=FLAT)
        k.part = part; n = 10 if far else 26; E = k.chart('eng', 2.0, 3.0, 'white', eng); at = (s * 4.4, 1.72, -1.7); ro = (-math.pi / 2, 0, 0); pr = [(.62, -1.75), (.78, -.9), (.82, .3), (.80, .95), (.74, 1.22)]; m = k.mark()
        P = [[(at[0] + r * math.cos(a), at[1] + r * math.sin(a), at[2] - y) for a in np.linspace(0, 2 * math.pi, n + 1)] for r, y in pr]; k.grid(P, [[(2.0 * j / n, y + 1.75) for j in range(n + 1)] for r, y in pr], E); k.aim(m, (at[0], at[1], None), away=1)
        k.lathe('chrome', [(.74, 1.22), (.69, 1.30), (.64, 1.2)], at, ro, n); k.lathe('black', [(.64, 1.2), (.62, .6)], at, ro, n); k.lathe('darkgrey', [(.62, .6), (.2, .6)], at, ro, n); k.lathe('white', [(.2, .6), (.12, .85), (0, .98)], at, ro, n); k.lathe('burnt', [(0, -2.3), (.2, -2.0), (.42, -1.7), (.62, -1.75)], at, ro, n); k.box('white', (.18, .42, 2.0), (at[0], 2.42, -.45), bev=0 if far else .05)
        if not far:
            for i in range(18): a = i * math.pi / 9; k.box('steel', (.36, .02, .13), (at[0] + math.cos(a) * .42, at[1] + math.sin(a) * .42, at[2] - .64), (.6, 0, a))
        for z, x, h in ((1.4, 2.4, .52),): k.tube('steel', [(s * x, C - 1.1, z), (s * x, h, z)], .1, 4 if far else 9); [tyre(k, .5, .34, (s * x + e * .3, .5, z), part, 9 if far else 18) for e in (-1, 1)]
        k.box('lampred' if s < 0 else 'green', (.08, .07, .3), (s * 13.2, C + .08, 3.7))
    wing(k, 'v', [(0, 8.6, 5.0, .3, 0), (1.0, 10.1, 3.9, .28, 0), (5.2, 13.1, 1.9, .13, 0)] if not far else [(0, 9, 4.8, .3, 0), (5.2, 13.1, 1.9, .13, 0)], fin, T=lambda a, t, c: (t, C + 1.35 + a, c), part=part, foil=FLAT if far else FOIL)
    k.part = part; k.box('steel', (3.0, .95, 5.6), (0, C - 1.35, .1), bev=.3) if 0 else hull(k, 'belly', oval(curve([(-3.9, .5, C - 1.6, C - 1.3), (-2.8, 1.35, C - 1.92, C - .8), (1.8, 1.35, C - 1.92, C - .8), (3.6, .5, C - 1.6, C - 1.3)]), 0, 2.6, [math.pi * q for q in (0, .25, .5)]), [-3.9, -2.8, 1.8, 3.6], None, mat='grey', part=part)
    k.tube('steel', [(0, C - 1.5, -10.9), (0, .4, -11.0)], .08, 4 if far else 9); [tyre(k, .38, .22, (e * .18, .38, -11.0), part, 9 if far else 18) for e in (-1, 1)]
    if far: return
    k.box('white', (.05, .7, 1.5), (.62, C - 1.75, -10.8), bev=.02); k.box('white', (.05, .7, 1.5), (-.62, C - 1.75, -10.8), bev=.02); k.box('lampred', (.12, .12, .16), (0, C + R + .05, -1), bev=.04); k.tube('white', [(0, C + R, -5), (0, C + R + .3, -4.8)], .03, 5)
    # flight deck
    k.box('carpet', (2.3, .05, 3.0), (0, C - .82, -11.6)); k.box('tan', (2.4, 1.9, .06), (0, C + .05, -10.4)); D = k.chart('dash', 2.0, .55, 'dash', dash); k.box('dash', (1.6, .52, .26), (0, C - .12, -12.92), (-.2, 0, 0), face={'z+': D}); k.box('dash', (1.3, .05, .3), (0, C + .17, -12.98), bev=.02); k.box('dash', (.5, .5, 1.1), (0, C - .55, -12.35), bev=.03); k.box('dash', (.8, .08, .9), (0, C + 1.18, -11.2))
    for x in (-.62, .62): seat(k, x, -11.75, C - .8, .56, 'plushblue', .82); k.cyl('black', .03, .5, (x, C - .5, -12.55), (.3, 0, 0), 8); k.tube('black', [(x - .18, C - .10, -12.45), (x - .16, C - .26, -12.48), (x + .16, C - .26, -12.48), (x + .18, C - .10, -12.45)], .022, 7)
    for i in (-.07, .07): k.box('steel', (.03, .2, .04), (i, C - .22, -12.5), (.3, 0, 0)); k.box('white', (.07, .05, .06), (i, C - .12, -12.46), bev=.01)
def dash(t):
    for x in (.2, .52, .85, 1.15, 1.48, 1.8): t.col('#0a0f12', t.rect(x - .14, .2, x + .14, .47, .01), .12, 0)
    for x in (.2, 1.8): t.col('#3a78b0', t.rect(x - .1, .34, x + .1, .45), .3, 0); t.col('#7a5230', t.rect(x - .1, .23, x + .1, .34), .3, 0); t.col('#f0ede2', t.rect(x - .06, .337, x + .06, .343), .3, 0)
    for x in (.52, 1.48): t.col('#48b070', np.clip((.004 - np.abs(np.hypot(t.U - x, t.V - .25) - .16)) * t.d + .5, 0, 1) * (t.V > .25), .3, 0); t.col('#c050b0', t.rect(x - .003, .25, x + .003, .42), .3, 0)
    for x in (.85, 1.15): [t.col('#48b070' if i % 2 else '#d9b030', t.rect(x - .1, y, x - .02 + .03 * (i % 3), y + .012), .3, 0) for i, y in enumerate(np.arange(.23, .45, .035))]
    for i in range(16): t.col('#d8d4c8', t.disc(.2 + i * .107, .1, .018), .4, 0)
build(0); build(1); out(k, sys.argv[1], 2048, size=[3.3, 8.2, 28.8], solid=None)
