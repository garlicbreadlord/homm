"""Shapes for aircraft and rail cars on top of the kit of tools/cars: long hulls with openings, wings, bogies, and the light version for far away.
  A light version is the part 'far' of the same kit, so near and far share one picture."""
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cars'))
import numpy as np
from kit import Kit, write, srgb, noise, MATS
MATS.update(tyre=('#1b1b1c', .88, 0, 0, .10, .3), cream=('#d9d3c0', .4, 0, 0, .05, .05), navy=('#1f3350', .36, 0, 0, .05, .05), envelope=('#c9ccce', .55, 0, 0, .05, .2), stainless=('#aeb0b0', .3, .85, 0, .07, .1), jetgrey=('#7f868b', .5, 0, 0, .06, .1), darkgrey=('#4d5357', .55, 0, 0, .06, .1),
            burnt=('#3b3532', .5, .7, 0, .2, .2), carpet=('#39424c', .95, 0, 0, .12, .6), plush=('#6b2e2a', .92, 0, 0, .12, .7), plushblue=('#2c4668', .92, 0, 0, .12, .7), formica=('#b9a888', .45, 0, 0, .06, .05), ceil=('#d6d3c9', .6, 0, 0, .04, .05), olive=('#5a5f45', .6, 0, 0, .06, .1), dash=('#25272a', .7, 0, 0, .05, .2), orange2=('#e8862a', .45, 0, 0, .05, .05))
def lerp(a, b, t): return a + (b - a) * t
def curve(pts): # through (z, value...) points, smooth, flat ends; returns f(z)
    P = np.array(pts, float); z = P[:, 0]; n = len(z); V = P[:, 1:]; h = np.diff(z); d = np.diff(V, axis=0) / h[:, None]; m = np.zeros_like(V)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1): m[i] = np.where(d[i - 1] * d[i] > 0, 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / np.where(d[i - 1] == 0, 1, d[i - 1]) + (h[i] + 2 * h[i - 1]) / np.where(d[i] == 0, 1, d[i])), 0)
    def f(q):
        q = min(max(q, z[0]), z[-1]); i = min(n - 2, max(0, int(np.searchsorted(z, q) - 1))); t = (q - z[i]) / h[i]
        return (2 * t ** 3 - 3 * t ** 2 + 1) * V[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i] + (-2 * t ** 3 + 3 * t ** 2) * V[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1]
    return f
def oval(f, n, p=2.2, rows=None): # f(z) -> half width, bottom, top (, height of the widest place); rows of the right half from keel to crown
    A = rows if rows is not None else [math.pi * i / n for i in range(n + 1)]
    def g(z):
        q = f(z); w, b, t = q[:3]; c = q[3] if len(q) > 3 else (b + t) / 2; o = []
        for a in A:
            s, co = math.sin(a), -math.cos(a); k = (abs(s) ** p + abs(co) ** p) ** (-1 / p); o.append((w * s * k, c + co * k * ((t - c) if co > 0 else (c - b))))
        return o
    return g
def hull(k, key, prof, zs, paint, mat='paint', part='body', skip=None, glass=None, inner=None, inmat='tan', dens=None, half=(1, 0), sheet=None):
    """prof(z): points (x, y) of the right half, from the bottom up. skip(i, j, right): that cell is open; glass: open cells get a pane set in by so much
    paint(t, u, right): u(z) is where a place along the hull lies in the chart, whose V runs up the skin"""
    z0, z1 = zs[0], zs[-1]; L = z1 - z0; mid = max((prof(z) for z in zs), key=lambda q: sum(math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) for i in range(1, len(q)))); vs = [0]
    for i in range(1, len(mid)): vs.append(vs[-1] + math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]))
    for right in half:
        u = (lambda z: z1 - z) if right else (lambda z: z - z0); ch = k.chart(f'{key}{"LR"[right]}', L, vs[-1], mat, (lambda t, u=u, r=right: paint(t, u, r)) if paint else None, dens); od = list(range(len(zs)))[::-1] if right else list(range(len(zs))); g = 1 if right else -1; VH = k.ch[ch]['h'] / vs[-1]
        P = [[(g * prof(zs[j])[i][0], prof(zs[j])[i][1], zs[j]) for j in od] for i in range(len(vs))]; U = [[(u(zs[j]), vs[i] * VH) for j in od] for i in range(len(vs))]
        J = lambda j: min(od[j], od[j + 1]); sk = (lambda i, j: skip(i, J(j), right)) if skip else None; k.part = part; k.grid(P, U, ch, skip=sk)
        if inner:
            c = [np.mean([p[1] for p in prof(z)]) for z in zs]
            def pin(p, z): cy = (prof(z)[0][1] + prof(z)[-1][1]) / 2; d = np.array([p[0], p[1] - cy]); l = np.hypot(*d) + 1e-9; q = d * max(0, l - inner) / l; return (g * q[0], q[1] + cy, z)
            I = [[pin(prof(zs[j])[i], zs[j]) for j in od] for i in range(len(vs))]; key2 = k.chart(key + 'in', L, vs[-1], inmat, None, 60); k.grid(I, U, key2, skip=sk, flip=1)
            if sk: # the edge of every opening
                e = k.swatch('black'); q = [(.1, .1), (.3, .1), (.3, .14), (.1, .14)]
                for i in range(len(vs) - 1):
                    for j in range(len(od) - 1):
                        if not sk(i, j): continue
                        for (a, b), (di, dj) in ((((i, j), (i, j + 1)), (-1, 0)), (((i, j + 1), (i + 1, j + 1)), (0, 1)), (((i + 1, j + 1), (i + 1, j)), (1, 0)), (((i + 1, j), (i, j)), (0, -1))):
                            ni, nj = i + di, j + dj
                            if 0 <= ni < len(vs) - 1 and 0 <= nj < len(od) - 1 and sk(ni, nj): continue
                            A, B, C, D = P[a[0]][a[1]], P[b[0]][b[1]], I[b[0]][b[1]], I[a[0]][a[1]]; m = k.mark(); s = k.new(); k.tri([A, B, C], q[:3], e, s); k.tri([A, C, D], [q[0], q[2], q[3]], e, s); k.aim(m, tuple(np.mean([P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]], 0)))
        if glass is not None and sk:
            k.part = 'glass'; m = lambda p, z: (p[0] * .985, p[1], z)
            for i in range(len(vs) - 1):
                for j in range(len(od) - 1):
                    if sk(i, j) and glass(i, J(j), right): q = [np.array(p) * (.99, 1, 1) for p in (P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j])]; s = k.new(); e = k.swatch('glassdark'); w = [(.1, .1), (.2, .1), (.2, .2), (.1, .2)]; k.tri(q[:3], w[:3], e, 9000 + right); k.tri([q[0], q[2], q[3]], [w[0], w[2], w[3]], e, 9000 + right)
    k.part = part
    return vs
FOIL = [(0, .0), (.02, .30), (.08, .62), (.2, .92), (.35, 1.), (.55, .82), (.78, .42), (1, .02)]; FLAT = [(0, 0), (.12, .8), (.4, 1), (1, .02)]
def wing(k, key, secs, paint=None, mat='paint', T=lambda s, t, c: (s, t, c), part='body', foil=FOIL, low=.55, tip=True, dens=None, both=False, sheets=None):
    """secs: (span, front, chord, thickness, rise) from root to tip, in its own frame: s out, t up, c back. T puts it in the world. Charts: key+'T' above, key+'B' below"""
    S0, S1 = secs[0][0], secs[-1][0]; c0 = min(q[1] for q in secs); c1 = max(q[1] + q[2] for q in secs); W, H = abs(S1 - S0), c1 - c0; det = np.linalg.det(np.array([np.array(T(1, 0, 0)) - np.array(T(0, 0, 0)), np.array(T(0, 1, 0)) - np.array(T(0, 0, 0)), np.array(T(0, 0, 1)) - np.array(T(0, 0, 0))])); k.part = part
    for up in (1, 0):
        ch = k.chart(key + 'BT'[up], W, H, mat, (lambda t, up=up: paint(t, up)) if paint else None, dens); P, U = [], []
        for f, h in foil[::-1]: # from the trailing edge forward
            P.append([T(s, y + th * h * (1 if up else -low) / 2 * (1.3 if up else 1), a + c * f) for s, a, c, th, y in secs]); U.append([(abs(s - S0), H - (a + c * f - c0)) for s, a, c, th, y in secs])
        k.grid(P, U, ch, flip=(det < 0) ^ (not up) ^ (S1 < S0))
    if tip:
        s, a, c, th, y = secs[-1]; m = k.mark(); q = [T(s, y + th * h * .65, a + c * f) for f, h in foil] + [T(s, y - th * h * low / 2, a + c * f) for f, h in foil[::-1]]; o = np.mean(q, 0); sg = k.new(); w = k.swatch('white' if mat == 'paint' else mat)
        for i in range(len(q) - 1): k.tri([q[i], q[i + 1], o], [(.1, .1), (.12, .1), (.11, .12)], w, sg)
        k.aim(m, tuple(np.array(T(S0, y, a + c / 2))), away=1)
def bogie(k, z, R=.46, base=2.5, gauge=1.5, w=1.06, mat='black', part='body', wheels=True, far=False): # two axles; the wheels are a part of their own ('axle')
    k.part = part
    if far: k.box('black', (gauge + .5, .55, base + .9), (0, .5, z)); return
    for s in (-1, 1):
        k.box(mat, (.13, .22, base + .5), (s * w, R + .12, z), bev=.03); k.box(mat, (.15, .3, .9), (s * w, R - .02, z), bev=.04)
        for a in (-1, 1): k.box('steel', (.17, .26, .3), (s * w, R, z + a * base / 2), bev=.04); k.cyl('steel', .075, .03, (s * (w + .1), R, z + a * base / 2), (0, 0, math.pi / 2), 10); k.box(mat, (.1, .1, .34), (s * w, R + .27, z + a * base / 2), bev=.02)
        for a in (-.22, 0, .22): k.cyl('steel', .055, .26, (s * (w + .02), R - .02, z + a), n=8)
        k.box('steel', (.06, .05, base * .55), (s * (w - .16), R * .52, z))
    k.box(mat, (2 * w, .18, .5), (0, R + .15, z), bev=.03); k.box(mat, (2 * w - .3, .12, .12), (0, R + .05, z + base / 2 + .25)); k.box(mat, (2 * w - .3, .12, .12), (0, R + .05, z - base / 2 - .25))
def axle(k, R=.46, gauge=1.5): # round the origin
    k.part = 'axle'
    for s in (-1, 1): k.lathe('steel', [(R + .025, -.075), (R + .02, -.05), (R, -.045), (R - .01, .05), (R - .06, .055), (R - .09, .03), (.14, .02), (.12, .07), (0, .07)], (s * gauge / 2, 0, 0), (0, 0, -s * math.pi / 2), 20); k.lathe('rust', [(0, -.06), (R - .05, -.06), (R + .025, -.075)], (s * gauge / 2, 0, 0), (0, 0, -s * math.pi / 2), 20)
    k.cyl('rust', .075, gauge, (0, 0, 0), (0, 0, math.pi / 2), 10)
def tyre(k, R, w, at, part='body', n=18, hub='alu'): # wheel of an aircraft about x
    k.part = part; r = (0, 0, math.pi / 2)
    k.lathe('tyre', [(R * .52, -w / 2), (R * .9, -w / 2), (R * .985, -w * .33), (R, 0), (R * .985, w * .33), (R * .9, w / 2), (R * .52, w / 2)], at, r, n); k.lathe(hub, [(R * .54, w * .42), (R * .4, w * .3), (R * .2, w * .34), (0, w * .4)], at, r, n); k.lathe(hub, [(0, -w * .4), (R * .2, -w * .34), (R * .4, -w * .3), (R * .54, -w * .42)], at, r, n)
def seat(k, x, z, y=0., w=.46, mat='plushblue', back=.62, face=-1, base='grey'): # face -1: looks forward
    k.box(mat, (w, .13, .46), (x, y + .42, z), bev=.04); k.box(mat, (w, back, .11), (x, y + .44 + back / 2, z - face * .23), (face * -.14, 0, 0), bev=.04); k.box(base, (w * .7, .35, .3), (x, y + .175, z))
def out(k, dst, px=2048, small=False, far=1.6, **info): # the light version lies aside while the shade is worked out
    k.O.setdefault('far', (900, 0, 0)); O = {a: b for a, b in k.O.items() if a != 'far'}; P = k.save(dst, px, far=far); Q = {a: b for a, b in P.items() if a != 'far'}
    write(dst, k.name, Q, origin=O, **info, **({'small': 1} if small else {})); import json; json.dump(dict(name=k.name, texture=k.name, body=P['far']), open(f'{dst}/{k.name}_far.json', 'w'), separators=(',', ':')); print('far', len(P['far']['index']) // 3)
