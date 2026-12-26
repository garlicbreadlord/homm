"""What every car of this kind needs besides its shape: wheel houses, doors, windows, seats, wheels. All for the right half; shell.mirror makes the left."""
import math
import numpy as np
from kit import rot, srgb
from shell import *
LIGHT = [False] # the far version leaves things out
def blob(k, mat, at, size, r=(0, 0, 0), n=(8, 10), ch=None, pw=1., cut=None): # a ball pulled to size; cut: v range
    R = rot(r); at = np.asarray(at, float); a, b = n; P = []; v0, v1 = cut or (0, 1)
    for i in range(a + 1):
        t = math.pi * (v0 + (v1 - v0) * i / a) - math.pi / 2; P.append([R @ np.array([np.sign(q) * abs(q) ** pw * s / 2 for q, s in zip((math.cos(t) * math.cos(2 * math.pi * j / b), math.sin(t), -math.cos(t) * math.sin(2 * math.pi * j / b)), size)]) + at for j in range(b + 1)])
    k.grid(P, [[(.04 + .3 * j / b, .04 + .3 * i / a) for j in range(b + 1)] for i in range(a + 1)], k.swatch(mat) if ch is None else ch)
def house(k, P, cols, cut, a, sill, xin, step=1): # dark tunnel round the wheel, from the very edge of the opening
    o = [P[0][j] for j, (u, t) in enumerate(cols) if cut[0] - 1e-6 <= u <= cut[1] + 1e-6]; o = o[:1] + o[1:-1][::step] + o[-1:]; m = k.mark(); strip(k, 'void', [p - (.002, 0, 0) for p in o], [(xin, p[1], p[2]) for p in o]); k.aim(m, (None, a.y, a.z)); m = k.mark(); s = k.new()
    for p, q in zip(o, o[1:]): k.tri([(xin, a.y, a.z), (xin, *p[1:]), (xin, *q[1:])], [(.1, .1), (.2, .1), (.1, .2)], k.swatch('void'), s)
    k.aim(m, (9, a.y, a.z))
def flatten(k, m, z): # cut the back of a mirror off flat
    for i in range(m, len(k.F)): k.F[i][1][:, 2] = np.minimum(k.F[i][1][:, 2], z)
def ringpaint(f, u0, u1, cols, rows): return np.array([[f(u0 + (u1 - u0) * c, v) for c in cols] for v in rows])
def window(k, f, u0, u1, v0, v1, n, m, part='body', glass='glass', O=(0, 0, 0), w=.018, mat='black', depth=.012, inner=True, ends=(1, 1)): # a pane in a black frame; ends: 0 where the pane goes on across the middle of the car
    L = np.linalg.norm(f(u1, (v0 + v1) / 2) - f(u0, (v0 + v1) / 2)); H = np.linalg.norm(f((u0 + u1) / 2, v1) - f((u0 + u1) / 2, v0)); a, b = min(.2, w / L), min(.2, w / H); O = np.asarray(O, float); cen = np.array([0, .7, .1]); g = lambda c, r, d=0: (lambda p: p + d * (lambda q: q / np.linalg.norm(q))(cen - p) - O)(f(u0 + (u1 - u0) * c, v0 + (v1 - v0) * r))
    C = np.r_[0, np.linspace(a * ends[0], 1 - a * ends[1], n + 1), 1]; R = np.r_[0, np.linspace(b, 1 - b, m + 1), 1]; P = np.array([[g(c, r) for c in C] for r in R]); o = k.part; k.part = part
    k.grid(P, [[(.03 + .4 * c, .03 + .4 * r) for c in C] for r in R], k.swatch(mat), skip=lambda i, j: 0 < i < m + 1 and 0 < j < n + 1, flip=1)
    if inner: k.grid([[g(c, r, .022) for c in C] for r in R], [[(.03 + .4 * c, .03 + .4 * r) for c in C] for r in R], k.swatch('trimin'), skip=lambda i, j: 0 < i < m + 1 and 0 < j < n + 1)
    k.part = glass; k.grid([[g(c, r, depth) for c in C[1:-1]] for r in R[1:-1]], [[(.05 + .4 * c, .05 + .4 * r) for c in C[1:-1]] for r in R[1:-1]], k.swatch('glassdark'), flip=1); k.part = o
def outline(P, i0, i1, j0, j1): return [P[i0][j] for j in range(j0, j1 + 1)] + [P[i][j1] for i in range(i0 + 1, i1 + 1)] + [P[i1][j] for j in range(j1 - 1, j0 - 1, -1)] + [P[i][j0] for i in range(i1 - 1, i0 - 1, -1)]
def door(k, P, UV, key, i0, i1, j0, j1, O, trim='trimin', thick=.055, card=None): # the leaf below the window: skin, edges, inside
    O = np.asarray(O, float); Q = P[i0:i1 + 1, j0:j1 + 1]; k.part = 'door_fr'; k.grid(Q - O, UV[i0:i1 + 1, j0:j1 + 1], key, flip=1); I = Q - (thick, 0, 0); ii = [0, *range(2, i1 - i0 - 1, 2), i1 - i0]; jj = [0, *range(2, j1 - j0 - 1, 2), j1 - j0]; I = I[np.ix_(ii, jj)]
    if card is None: k.grid(I - O, [[(.03 + .4 * j / len(jj), .03 + .4 * i / len(ii)) for j in range(len(jj))] for i in range(len(ii))], k.swatch(trim))
    else: patch(k, 'card', I - O, trim, card)
    o = np.array(outline(P, i0, i1, j0, j1)); m = k.mark(); strip(k, 'paintedge', o - O, o - (thick, 0, 0) - O); c = Q.mean((0, 1)) - O; k.aim(m, c, 1)
    k.part = 'body'; m = k.mark(); strip(k, 'jamb', o - (.002, 0, 0), o - (thick + .03, 0, 0)); k.aim(m, Q.mean((0, 1)))
def seat(k, x, y, z, w=.46, back=.62, lean=.42, mat='seat', deep=.48): # cushion height y at its middle, z at the hips; one bucket
    k.box(mat, (w * .72, .10, deep), (x, y - .05, z - .13), (.10, 0, 0), .03); [k.box(mat, (w * .17, .15, deep), (x + s * w * .42, y - .035, z - .13), (.10, 0, s * -.15), .035) for s in (-1, 1)]
    up = np.array([0, math.cos(lean), math.sin(lean)]); c = np.array([x, y - .02, z + .12]); q = lambda h, dx=0, d=0: tuple(c + up * h + (dx, 0, 0) + np.array([0, -math.sin(lean), math.cos(lean)]) * d)
    k.box(mat, (w * .66, back * .94, .09), q(back * .47), (lean, 0, 0), .035); [k.box(mat, (w * .19, back * .88, .15), q(back * .46, s * w * .41, -.03), (lean, 0, 0), .04) for s in (-1, 1)]; k.box(mat, (w * .56, .19, .10), q(back + .075), (lean, 0, 0), .04)
def tyre(k, R, w, rim, n=24): # turned about x, outside is +x; tread grooves are painted
    h = w / 2; e = .02; prof = [(rim, h - .012), (rim + .012, h - .002), ((R + rim) / 2, h + .004), (R - .022, h - .006), (R - .004, h - e), (R, h - .045), (R, -h + .045), (R - .004, -h + e), (R - .022, -h + .006), (rim, -h + .01)]
    if LIGHT[0]: prof = [(rim, h - .01), (R - .01, h - .005), (R, -h)]
    L = np.r_[0, np.cumsum([math.hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(prof, prof[1:])])]
    def tread(t):
        c = L[-1] / 2; t.r += .02
        for d in (-.055, -.02, .02, .055): line(t, t.V - (L[5] + L[6]) / 2 - d, .008, 5, .75)
        for q in np.arange(0, t.w, .037): line(t, t.U - q - .5 * np.abs(t.V - (L[5] + L[6]) / 2), .005, 3, .6, (np.abs(t.V - (L[5] + L[6]) / 2) < w * .46) & (np.abs(t.V - (L[5] + L[6]) / 2) > .025))
        a = np.clip((t.V - L[1]) * 200, 0, 1) * np.clip((L[3] - t.V) * 200, 0, 1) * (np.abs(np.sin(t.U * 90)) > .3) * (np.abs(t.V - L[2]) < .012); t.z += .7 * a; t.c *= (1 + .25 * a)[..., None]; d = t.n(.08, 4) * .10; t.c = t.c * (1 - d[..., None]) + srgb('#6e675c') * d[..., None]
    k.chart('tyre%d' % (w * 1000), .667, L[-1], 'rubber', None if LIGHT[0] else tread); P = [[(y, r * math.cos(t), r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n + 1)] for r, y in prof]; m = k.mark(); k.grid(P, [[(.667 * (j * 3 / n % 1.0001), L[i]) for j in range(n + 1)] for i in range(len(prof))] if 0 else [[(.667 * j / n, L[i]) for j in range(n + 1)] for i in range(len(prof))], 'tyre%d' % (w * 1000)); s = (R + rim) / 2
    for q in range(m, len(k.F)):
        f = k.F[q]; c = f[1].mean(0); y, r = c[0], math.hypot(c[1], c[2]); d = np.array([y, c[1] * (r - s) / r, c[2] * (r - s) / r]); g = np.cross(f[1][1] - f[1][0], f[1][2] - f[1][0]) @ d
        if g < 0: k.F[q] = (f[0], f[1][::-1], f[2][::-1], *f[3:])
def turn(k, prof, mat=None, ch=None, n=24, sg=None): # (radius, x) turned about x, seen from +x; ch: chart as a disc
    P = [[(x, r * math.cos(t), -r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n + 1)] for r, x in prof]; w = k.ch[ch]['w'] / 2 if ch else 0; U = [[(w + r * math.sin(t), w + r * math.cos(t)) if ch else (.02 + .4 * j / n, .02 + .05 * i) for j, t in enumerate(np.linspace(0, 2 * math.pi, n + 1))] for i, (r, x) in enumerate(prof)]; m = k.mark(); k.grid(P, U, ch or k.swatch(mat), sg); k.aim(m, (9, 0, 0)) if ch else None; return m
def inside(k, f, segs, m=3, d=.028): # the walls as seen from the seats, where they are not glass
    for u0, u1, v0, v1, n in segs:
        C = np.linspace(u0, u1, n + 1); R = np.linspace(v0, v1, m + 1); c = np.array([0, .7, .1]); P = np.array([[f(a, b) for a in C] for b in R]); q = c - P; P = P + d * q / np.linalg.norm(q, axis=-1, keepdims=True); k.grid(P, [[(.03 + .4 * j / n, .03 + .4 * i / m) for j in range(n + 1)] for i in range(m + 1)], k.swatch('trimin'))
def wipers(k, f, xs, rise=.045, v0=.035, L=.40):  # f(u, v) = the windscreen's surface, u 0..2 from the middle to the pillar. Blades lie along its foot
    def at(x, v, off):
        U = np.linspace(0, 2, 81); P = np.array([f(u, v) for u in U]); i = int(np.argmin(np.abs(P[:, 0] - abs(x)))); p = P[i].copy(); q = np.array(f(U[i], v + .05)) - p; n = np.array([0, -q[2], q[1]]); n /= np.linalg.norm(n) + 1e-9; n = n if n[1] > 0 else -n
        p[0] = x; return p + n * off
    for x in xs:
        B = [at(x + L * t, v0 + rise * t, .012) for t in (0, .33, .67, 1)]; k.tube('black', B, .006, 4)
        k.tube('black', [at(x + .03, .0, .012), at(x + L * .3, v0 + rise * .15, .024), at(x + L * .5, v0 + rise * .5, .018)], .006, 4)
