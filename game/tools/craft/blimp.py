"""Blimp, 39 m long, 13 m high, with a cabin for eight: python3 blimp.py <out>"""
import sys, math, numpy as np
from hull import *
k = Kit('blimp', 46); C, R = 8.35, 5.3; k.O = {'prop': (0, 0, 0)}
F = curve([(-19.5, .06, C - .06, C + .06), (-19.1, 1.05, C - 1.05, C + 1.05), (-18, 2.35, C - 2.35, C + 2.35), (-15.5, 3.95, C - 3.95, C + 3.95), (-11.5, 5.0, C - 5.0, C + 5.0), (-6.5, R, C - R, C + R), (0, 5.2, C - 5.2, C + 5.2), (7, 4.35, C - 4.35, C + 4.35), (13, 2.85, C - 2.85, C + 2.85), (17.5, 1.25, C - 1.25, C + 1.25), (19.5, .06, C - .06, C + .06)])
def skin(t, u, right):
    H = t.h; v = t.V / H; s = (t.U - u(0)) * (-1 if right else 1); t.fill('envelope'); t.r[:] = .42
    fade = np.clip((s + 19.5) / 39, 0, 1); t.fill('paint', np.clip((.10 - np.abs(v - .46 - .06 * np.sin(fade * 5))) * H * t.d, 0, 1) * np.clip((-s - 8.5) * t.d + (v - .4) * 60, 0, 1)); t.fill('paint', np.clip((s - 9.4 - np.abs(v - .5) * 9) * t.d, 0, 1)); t.col('#26323c', np.clip((.16 - np.abs(s - 9.0 - np.abs(v - .5) * 9)) * t.d, 0, 1), .5, 0)
    for i in range(1, 12): q = i / 12 * H; a = np.clip(1 - np.abs(t.V - q) / .05, 0, 1); t.c *= (1 - .10 * a)[..., None]; t.z -= a * 2 # gores
    for q in np.arange(-18, 19, 3.0): a = np.clip(1 - np.abs(t.U - u(q)) / .03, 0, 1); t.c *= (1 - .08 * a)[..., None]
    t.z += (t.n(2.2, 7, 2) - .5) * 60; t.text('SKYLARK', u(-1.2), .555 * H, 3.3, '#26323c', 'bold'); t.text('SEE HOLLOW PINE FROM ABOVE', u(-1.2), .418 * H, .84, '#26323c', 'cond'); t.streaks(.05, 4, cell=.2); t.dirt(-1, .2 * H, .12)
def fin(t, up): t.fill('paint'); [t.seam(x=x, w=.02) for x in np.arange(.8, t.w, 1.0)]; t.seam(y=1.3, w=.04, depth=6); t.col('#e9e8e2', t.rect(t.w - .9, -1, t.w - .55, 99), .4, 0)
GY = .62; G = curve([(-4.6, .10, GY + .55, GY + 1.0), (-4.3, .62, GY + .26, GY + 1.6), (-3.5, 1.0, GY + .02, GY + 2.25), (-2.4, 1.12, GY, GY + 2.5), (2.2, 1.12, GY, GY + 2.5), (3.4, .85, GY + .35, GY + 2.35), (4.2, .25, GY + 1.2, GY + 2.2)])
GR = [math.pi * q for q in (0, .16, .30, .42, .52, .62, .74, .86, 1)]; GZ = [-4.6, -4.45, -4.3, -4.0, -3.5, -3.42, -2.45, -2.3, -1.35, -1.2, -.25, -.1, .85, 1.0, 1.95, 2.2, 3.4, 4.2]
gl = lambda i, j, r=0: (3 <= i < 6 and (GZ[j], GZ[j + 1]) in ((-3.42, -2.45), (-2.3, -1.35), (-1.2, -.25), (-.1, .85), (1.0, 1.95))) or (3 <= i < 8 and -4.46 < GZ[j] and GZ[j + 1] < -3.49)
def cab(t, u, right):
    H = t.h; t.c[:] = srgb('#e4e3dd'); t.p[:] = 0; t.r[:] = .3; t.fill('paint', t.rect(-1, -1, 99, .30 * H)); t.col('#26323c', t.rect(-1, .31 * H, 99, .325 * H), .4, 0); x0, x1 = sorted((u(-4.4), u(2.05))); t.col('#15191c', t.rect(x0, .405 * H, x1, .635 * H, .1), .3, 0); [t.seam(x=u(q), w=.005) for q in (-3.46, -2.37, -1.27, -.17, .92, 2.1)]; t.dirt(-.1, .3 * H, .35); t.streaks(.12)
    if right: [t.seam(x=u(q), lim=(.12 * H, .75 * H), w=.012, depth=5) for q in (.86, 1.99)]; t.col('#8d9092', t.rect(u(1.1) - .07, .37 * H, u(1.1) + .07, .385 * H), .3, 0, .8)
def build(far):
    part = 'far' if far else 'body'; n = 6 if far else 16; zs = [-19.5, -19.1, -18, -15.5, -11.5, -6.5, 0, 7, 13, 17.5, 19.5]
    if not far: zs = sorted({*zs, -19.35, -18.6, -17, -13.6, -9, -3.2, 3.5, 10, 15.4, 18.6})
    hull(k, 'e', oval(F, n, 2.), zs, skin, part=part, mat='envelope')
    if far: hull(k, 'c', oval(G, 0, 3., [math.pi * q for q in (0, .3, .52, .74, 1)]), [-4.6, -4.3, -3.5, 2.2, 4.2], cab, part=part)
    else: hull(k, 'c', oval(G, 0, 3., GR), GZ, cab, skip=gl, glass=lambda *a: True, inner=.05, inmat='tan')
    for a in (0, 1, 2, 3): # tail
        r = math.pi / 2 * a + math.pi / 4; ca, sa = math.cos(r), math.sin(r); T = lambda s, t, c, ca=ca, sa=sa: (ca * s - sa * t, C + sa * s + ca * t, c); wing(k, 'v', [(2.0, 10.2, 6.6, .30, 0), (3.4, 11.4, 5.6, .28, 0), (6.2, 13.6, 3.4, .16, 0)] if not far else [(2.0, 10.2, 6.6, .30, 0), (6.2, 13.6, 3.4, .16, 0)], fin, T=T, part=part, foil=FLAT)
    k.part = part
    for s in (-1, 1): # engines on arms, props behind
        k.box('white', (.9, .14, .5), (s * 1.45, GY + 1.3, 2.0), bev=0 if far else .04); m = 6 if far else 16; k.lathe('white', [(0, -.95), (.22, -.85), (.34, -.4), (.34, .4), (.18, .8)][::1], (s * 2.05, GY + 1.35, 2.0), (math.pi / 2, 0, 0), m); k.lathe('black', [(.18, .8), (0, .9)], (s * 2.05, GY + 1.35, 2.0), (math.pi / 2, 0, 0), m)
        if not far: k.box('void', (.3, .12, .04), (s * 2.05, GY + 1.35, 1.12)); k.tube('burnt', [(s * 2.2, GY + 1.1, 2.0), (s * 2.32, GY + .9, 2.3)], .04, 7)
    k.tube('steel', [(0, GY + .1, .4), (0, .28, .4)], .06, 4 if far else 8); tyre(k, .28, .2, (0, .28, .4), part, 8 if far else 18)
    if far: return
    for i in range(12): a = i * math.pi / 6; k.tube('steel', [(math.cos(a) * r, C + math.sin(a) * r, z) for r, z in ((.1, -19.6), (1.08, -19.14), (2.4, -18.02), (3.2, -16.9))], .03, 5) # battens at the nose
    k.lathe('steel', [(.3, 0), (.2, .14), (0, .22)], (0, C, -19.5), (-math.pi / 2, 0, 0), 14); k.box('lens', (.2, .12, .05), (0, GY + .45, -4.42)); k.box('lampred', (.18, .12, .3), (0, C - R - .02, -6.5), bev=.03)
    for s in (-1, 1): [k.tube('steel', [(s * .9, GY + 2.3, z), (s * 1.9, C - 4.75, z + e)], .02, 5) for z, e in ((-3, -.6), (0, 0), (3, .5))]
    k.box('carpet', (1.9, .04, 6.2), (0, GY + .2, -.7)); [seat(k, x, z, GY + .2, .5, 'plushblue', .62) for z in (-1.7, -.6, .5) for x in (-.62, .62)]; [seat(k, x, -2.95, GY + .2, .52, 'plush', .7) for x in (-.5, .5)]
    D = k.chart('dash', 1.5, .4, 'dash', dash, 420); k.box('dash', (1.4, .4, .16), (0, GY + .92, -3.85), (-.25, 0, 0), face={'z+': D}); k.box('dash', (.3, .7, .5), (0, GY + .5, -3.5), bev=.03); k.tube('wood', [(-.5 + .24 * math.cos(a), GY + .95 + .24 * math.sin(a), -3.42) for a in np.linspace(0, 2 * math.pi, 19)], .02, 7); k.box('wood', (.46, .03, .02), (-.5, GY + .95, -3.42)); k.box('wood', (.03, .46, .02), (-.5, GY + .95, -3.42)); k.cyl('steel', .02, .35, (-.5, GY + .95, -3.6), (math.pi / 2, 0, 0), 8)
    k.part = 'prop'; k.lathe('white', [(.13, -.1), (.12, .1), (.05, .24), (0, .26)], (0, 0, 0), (math.pi / 2, 0, 0), 14)
    for i in range(3): a = i * math.pi * 2 / 3; k.box('darkgrey', (.74, .025, .13), (.46 * math.cos(a), .46 * math.sin(a), .05), (.5, 0, a), bev=.01); k.box('yellow', (.12, .027, .12), (.86 * math.cos(a), .86 * math.sin(a), .05), (.5, 0, a))
def dash(t):
    for x in (.18, .36, .54, .95, 1.13, 1.31): t.col('#55585b', t.disc(x, .25, .075), .4, 0, .6); t.col('#0b0c0d', t.disc(x, .25, .066), .2, 0); a = np.arctan2(t.V - .25, t.U - x); q = np.hypot(t.U - x, t.V - .25); t.col('#e9e6da', ((np.abs((a * 6 / math.pi) % 1 - .5) > .38) & (q > .05) & (q < .062)).astype(float), .4, 0); t.col('#e8862a', t.rect(x - .003, .25, x + .003, .3), .4, 0)
    [t.col('#d8d4c8', t.rect(.12 + i * .1, .06, .15 + i * .1, .11), .4, 0) for i in range(13)]
build(0); build(1); out(k, sys.argv[1], 2048, far=3, size=[2.3, 13.7, 39.0], solid=None)
