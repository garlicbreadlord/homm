"""Fighter jet, 14 m long, 9.4 m of wing: python3 jet.py <out>"""
import sys, math, numpy as np
from hull import *
k = Kit('jet', 110); C = 1.95 # height of the middle line
F = curve([(-7.3, .03, C - .13, C - .07, C - .1), (-6.6, .22, C - .33, C + .10, C - .1), (-5.6, .40, C - .52, C + .30, C - .1), (-4.4, .54, C - .64, C + .46, C - .05), (-3.0, .62, C - .70, C + .50, C), (-1.6, .70, C - .72, C + .74, C), (.2, .74, C - .70, C + .74, C), (2.4, .70, C - .62, C + .66, C), (4.4, .60, C - .52, C + .56, C), (5.8, .50, C - .46, C + .48, C)])
ROW = [math.pi * q for q in (0, .1, .2, .3, .4, .5, .6, .68, .76, .84, .92, 1)]; Z = [-7.3, -7.1, -6.6, -6.1, -5.6, -5.0, -4.7, -4.2, -3.6, -3.0, -2.5, -2.1, -1.6, -.8, .2, 1.3, 2.4, 3.4, 4.4, 5.2, 5.8]
def cam(t, k_=1): # two greys in soft clouds, panel lines on top
    n = t.n(2.4, 11, 2); a = np.clip((n - .5) * 9 + .5, 0, 1); t.fill('jetgrey'); t.col(np.array(srgb('#59636b')), a * .95, .5, None); t.p[:] = 0; t.c *= (1 + (t.n(.3, 5) - .5) * .10)[..., None]
def skin(t, u, right):
    H = t.h; cam(t); z = np.abs(t.U - u(0)); s = (t.U - u(0)) * (-1 if right else 1)
    for i, q in enumerate(np.arange(-6.4, 5.8, .62)): t.seam(x=u(q), w=.003); t.dots(u(q) + .03, u(q) + .03, .03, H - .03, .07, .004, .6)
    for q in (.22, .45, .7, .86): t.seam(y=q * H, w=.003); t.dots(0, t.w, q * H + .03, q * H + .03, .08, .004, .6)
    t.col('#2b2f33', np.clip((-s - 6.55) * t.d, 0, 1), .5, 0); t.col('#33383c', np.clip((t.V / H - .70) * 9, 0, 1) * np.clip((-s - 4.65) * 9, 0, 1), .8, 0) # nose cone, dull patch before the pilot
    for q, y, w, h in ((-4.9, .42, .5, .28), (-1.1, .30, .7, .3), (1.6, .62, .6, .26), (3.4, .5, .7, .3)): x = u(q); [t.seam(x=x + e * w / 2, lim=(y * H - h / 2, y * H + h / 2), w=.004, depth=2) for e in (-1, 1)]; [t.seam(y=y * H + e * h / 2, lim=(x - w / 2, x + w / 2), w=.004, depth=2) for e in (-1, 1)]
    x = u(-2.75); t.col('#d8b02c', t.rect(x - .13, .55 * H - .13, x + .13, .55 * H + .13), .5, 0); t.text('DANGER', x, .55 * H + .03, .05, '#1c1d1e'); t.text('JET INTAKE', x, .55 * H - .04, .034, '#1c1d1e')
    q = u(-.2); t.col('#22303e', t.disc(q, .56 * H, .26), .5, 0); t.col('#c9ccce', t.disc(q, .56 * H, .21), .5, 0); t.col('#22303e', t.disc(q, .56 * H, .15), .5, 0); t.text('27', u(-5.35), .50 * H, .34, '#24282c'); t.text('HP-027', u(3.9), .66 * H, .17, '#24282c')
    a = np.clip((s - 4.3) / 1.5, 0, 1) * (.4 + .6 * t.n(.2, 7)); t.col('#2a2624', a * .75, .6, None, .4); t.streaks(.16, 4); t.dirt(-.1, .3 * H, .35, '#3c3833'); t.scratch(90, .35)
def top(t, up):
    cam(t); [(t.seam(x=x, w=.003), t.dots(x + .03, x + .03, .02, t.h, .07, .004, .6)) for x in np.arange(.35, t.w, .55)]; [(t.seam(y=y, w=.003), t.dots(0, t.w, y + .03, y + .03, .08, .004, .6)) for y in (1.2, 2.0, 2.8)]; t.seam(y=.62, w=.008, depth=5, lim=(.2, t.w - .5)); t.streaks(.12, 5)
    if up: q = t.w * .62; t.col('#22303e', t.disc(q, 1.55, .34), .5, 0); t.col('#c9ccce', t.disc(q, 1.55, .275), .5, 0); t.col('#22303e', t.disc(q, 1.55, .19), .5, 0)
def fin(t, up): cam(t); t.fill('paint', t.rect(t.w - .55, -1, t.w - .12, 99)); [t.seam(x=x, w=.003) for x in np.arange(.3, t.w, .5)]; t.seam(y=.6, w=.007, depth=5); t.streaks(.15)
def stab(t, up): cam(t); [t.seam(x=x, w=.003) for x in np.arange(.3, t.w, .5)]
def build(far):
    part = 'far' if far else 'body'; pit = lambda i, j, r=0: i >= 8 and -4.71 < Z[j] and Z[j + 1] < -2.09
    if far: hull(k, 'f', oval(F, 0, 2.4, [math.pi * q for q in (0, .2, .5, .76, 1)]), [-7.3, -6.6, -5.0, -3.0, -1.6, 2.4, 5.8], skin, part=part)
    else: hull(k, 'f', oval(F, 0, 2.4, ROW), Z, skin, skip=pit)
    k.part = part
    for s in (-1, 1):
        # intakes: a box that melts into the side
        x = lambda z: F(z)[0]; pr = lambda z: [(x(z) - .1, C - .52), (x(z) + .34 * min(1, max(0, (3.2 - z) / 2.6)) + .02, C - .46), (x(z) + .41 * min(1, max(0, (3.2 - z) / 2.6)) + .03, C - .28), (x(z) + .42 * min(1, max(0, (3.2 - z) / 2.6)) + .03, C - .02), (x(z) + .36 * min(1, max(0, (3.2 - z) / 2.6)) + .02, C + .20), (x(z) + .18 * min(1, max(0, (3.2 - z) / 2.6)) + .01, C + .32), (x(z) - .1, C + .36)]
        hull(k, 'i', pr, [-2.35, 3.2] if far else [-2.35, -1.6, -.6, .5, 1.7, 3.2], lambda t, u, r: (cam(t), [t.seam(x=q, w=.003) for q in np.arange(.4, t.w, .6)], t.streaks(.2)), part=part, half=(1,) if s > 0 else (0,))
        k.part = part; q = pr(-2.35); m = k.mark(); o = (s * (x(-2.35) + .12), C - .1, -2.33); sg = k.new(); [k.tri([(s * q[i][0], q[i][1], -2.33), (s * q[(i + 1) % 7][0], q[(i + 1) % 7][1], -2.33), o], [(.1, .1), (.2, .1), (.1, .2)], k.swatch('void'), sg) for i in range(7)]; k.aim(m, (o[0], o[1], -9))
        T = lambda a, t, c, s=s: (s * a, C - .02 + t, c); wing(k, 'w', [(.55, -1.6, 4.6, .16, 0), (1.3, -.2, 3.3, .14, 0), (4.6, 2.0, 1.15, .06, -.05)] if not far else [(.55, -1.4, 4.4, .16, 0), (4.6, 2.0, 1.15, .06, -.05)], top, T=T, part=part, foil=FLAT, mat='jetgrey')
        wing(k, 'h', [(.45, 4.3, 1.9, .09, -.02), (2.6, 5.7, .95, .04, -.12)], stab, T=T, part=part, foil=FLAT, mat='jetgrey')
        k.part = part; k.box('darkgrey', (.10, .14, 2.3), (s * 4.64, C - .06, 2.5), bev=0 if far else .03)
        for a, z in ((2.2, 1.6),): k.box('jetgrey', (.07, .22, 1.3), (s * a, C - .18, z), bev=0 if far else .02)
        k.tube('steel', [(s * .62, C - .5, 1.1), (s * 1.15, .48, 1.25)], .06, 4 if far else 9); tyre(k, .34, .24, (s * 1.22, .34, 1.25), part, 8 if far else 18)
        if not far: k.tube('steel', [(s * .55, C - .45, .5), (s * 1.12, .7, 1.2)], .035, 7); k.box('white', (.03, .5, .9), (s * 1.02, 1.05, 1.0), (0, 0, s * .25), bev=.01); k.box('lampred' if s < 0 else 'green', (.05, .05, .16), (s * 4.7, C - .04, 1.5))
    wing(k, 'v', [(0, 2.4, 3.2, .12, 0), (.45, 3.1, 2.5, .10, 0), (2.5, 5.0, 1.15, .05, 0)] if not far else [(0, 2.6, 3.0, .12, 0), (2.5, 5.0, 1.15, .05, 0)], fin, T=lambda a, t, c: (t, C + .5 + a, c), part=part, foil=FLAT, mat='jetgrey')
    k.part = part; n = 10 if far else 28; k.lathe('burnt', [(.50, 0), (.47, .35), (.39, .72)], (0, C, 5.72), (math.pi / 2, 0, 0), n); k.lathe('void', [(.37, .72), (.40, .3), (.0, -.5)], (0, C, 5.72), (math.pi / 2, 0, 0), n)
    k.tube('steel', [(0, C - .6, -3.9), (0, .42, -4.1)], .05, 4 if far else 9); tyre(k, .28, .2, (0, .28, -4.1), part, 8 if far else 18)
    cz = [-4.95, -4.6, -4.1, -3.5, -2.9, -2.3, -1.75]; ch = [(0, 0), (.30, .34), (.40, .55), (.42, .62), (.40, .58), (.34, .44), (.18, .24)]; A = [math.pi * i / 10 for i in range(11)]
    P = [[(w * math.cos(a), F(z)[2] - .10 + (h + .10) * math.sin(a) ** .85, z) for a in A] for z, (w, h) in zip(cz, [(max(.02, w), h) for w, h in ch])]; k.part = 'far' if far else 'glass'; m = k.mark(); g = k.swatch('glassdark'); P = P[::2] if far else P; k.grid(P, [[(.02 + .04 * j, .02 + .06 * i) for j in range(11)] for i in range(len(P))], g); k.aim(m, (0, C + .2, None), away=1)
    if far: return
    k.part = 'body'; hoop = lambda z, w, h, r: k.tube('darkgrey', [(w * math.cos(a), F(z)[2] - .10 + (h + .10) * math.sin(a) ** .85, z) for a in A], r, 6); hoop(-4.1, .405, .555, .022); hoop(-2.3, .345, .445, .02)
    # the office
    k.box('dash', (.86, .04, 2.5), (0, C - .28, -3.4)); [k.box('dash', (.10, .70, 2.6), (s * .47, C + .04, -3.4)) for s in (-1, 1)]; k.box('dash', (.9, .75, .08), (0, C + .06, -2.15)); k.box('dash', (.9, .66, .06), (0, C + .02, -4.46)); D = k.chart('dash', .8, .4, 'dash', dash, 420); k.box('dash', (.62, .36, .10), (0, C + .27, -4.24), (-.12, 0, 0), face={'z+': D}); k.box('dash', (.50, .04, .34), (0, C + .47, -4.36), (.10, 0, 0), bev=.015)
    k.box('olive', (.46, .14, .5), (0, C - .12, -3.1), bev=.04); k.box('olive', (.44, .78, .14), (0, C + .26, -2.78), (.24, 0, 0), bev=.04); k.box('black', (.34, .22, .16), (0, C + .72, -2.66), (.24, 0, 0), bev=.05); k.cyl('black', .02, .3, (0, C - .02, -3.62), (.1, 0, 0), 8); k.box('black', (.05, .12, .05), (0, C + .16, -3.63), bev=.015)
    k.part = 'glass'; k.box('glassdark', (.2, .005, .22), (0, C + .60, -4.32), (1.0, 0, 0)); k.part = 'body'; [k.tube('black', [(s * .105, C + .49, -4.24), (s * .105, C + .69, -4.38)], .006, 5) for s in (-1, 1)]; k.tube('steel', [(0, C - .08, -7.28), (0, C - .08, -7.9)], .014, 6)
    k.part = 'missile'; k.O['missile'] = (0, 0, 0); k.lathe('white', [(0, 1.35), (.04, 1.24), (.07, 1.0), (.075, .6), (.075, -1.25), (.06, -1.3)][::-1], (0, 0, 0), (-math.pi / 2, 0, 0), 14); k.lathe('void', [(0, -1.29), (.06, -1.3)], (0, 0, 0), (-math.pi / 2, 0, 0), 14); k.lathe('yellow', [(.077, .5), (.077, .56)], (0, 0, 0), (-math.pi / 2, 0, 0), 14)
    for a in range(4): r = a * math.pi / 2 + math.pi / 4; [k.box('white', (l, .012, c), (math.cos(r) * (.07 + l / 2), math.sin(r) * (.07 + l / 2), z), (0, 0, r)) for l, c, z in ((.2, .26, 1.1), (.13, .16, -.85))]
def dash(t):
    from importlib import import_module
    for x, w in ((.14, .2), (.66, .2)): t.col('#0c1512', t.rect(x - w / 2, .16, x + w / 2, .35), .15, 0); [t.col('#3fae6a', t.rect(x - w / 2 + .02, y, x + w / 2 - .05 - .03 * (i % 2), y + .006), .3, 0) for i, y in enumerate(np.arange(.19, .34, .03))]
    t.col('#0b0c0d', t.disc(.4, .26, .085), .2, 0); t.col('#3a78b0', t.disc(.4, .26, .072) * (t.V > .26), .3, 0); t.col('#7a5230', t.disc(.4, .26, .072) * (t.V <= .26), .3, 0); [t.col(c, t.rect(.06 + i * .075, .06, .1 + i * .075, .1), .3, 0) for i, c in enumerate(('#a3140f', '#d9801a', '#d8d4c8', '#d8d4c8', '#d8d4c8', '#3fae6a', '#d9801a', '#d8d4c8', '#d8d4c8'))]
build(0); build(1); out(k, sys.argv[1], 2048, size=[2.2, 3.1, 13.6], solid=None)
