"""Lamborghini Countach of 1985 with the flared arches and the wing, 2.0 x 1.07 x 4.14 m:  python countach.py <out> [far <folder of the near one>]"""
import sys, math
import numpy as np
import kit
from kit import Kit, write, srgb
from shell import *
from fit import *
import fit
FAR = len(sys.argv) > 2 and sys.argv[2] == 'far'; fit.LIGHT[0] = FAR
kit.MATS.update(trimin=('#8f7a58', .72, 0, 0, .06, .25), seat=('#a48c66', .55, 0, 0, .06, .25), jamb=('#0e0e0f', .7, 0, 0, .03, 0), paintedge=('#c9c9c9', .4, 0, 1, .03, 0), paint=('#dedede', .18, 0, 1, .015, 0), carpet=('#3a3126', .95, 0, 0, .12, .6), dash=('#1c1c1e', .75, 0, 0, .06, .3), silver=('#b3b5b7', .34, .6, 0, .03, 0))
k = Kit('countach_far' if FAR else 'countach', 300 if not FAR else 90, .5 if not FAR else .2); R = .31; ZF, ZR = -1.15, 1.35
# lines: lip, foot of the doors, widest crease, shoulder, foot of the cabin (hood crease in front), half way, centre
N = [(-2.070, [(0, .185, .03), (0, .245, .03), (0, .335), (0, .382), (0, .388, .02), (0, .390, .03), (0, .392, .035)]),
     (-2.058, [(.40, .185, .03), (.40, .245, .03), (.40, .335), (.40, .382), (.30, .390, .02), (.15, .392, .03), (0, .395, .035)]),
     (-2.030, [(.68, .185, .03), (.69, .245, .03), (.69, .335), (.685, .382), (.42, .398, .01), (.21, .401, .02), (0, .404, .02)]),
     (-1.970, [(.79, .185, .02), (.80, .245, .02), (.805, .335), (.785, .388), (.425, .420), (.21, .424), (0, .427)]),
     (-1.820, [(.82, .180), (.835, .245), (.842, .365), (.780, .438), (.440, .474), (.22, .480), (0, .483)]),
     (-1.500, [(.84, .170), (.865, .260), (.872, .440), (.772, .604), (.475, .612), (.24, .612), (0, .612)]),
     (ZF, [(.85, .160), (.885, .300), (.893, .550), (.765, .702), (.535, .728), (.27, .736), (0, .740)]),
     (-.960, [(.85, .160), (.890, .330), (.900, .550), (.766, .742), (.665, .754), (.34, .768), (0, .772)]),
     (-.700, [(.850, .160, .10), (.892, .360, .10), (.905, .565), (.795, .772, -.145), (.745, .782, -.155), (.37, .77), (0, .77)]),
     (-.350, [(.850, .160), (.893, .360), (.908, .575), (.808, .798), (.755, .808), (.38, .80), (0, .80)]),
     (.100, [(.852, .160, -.07), (.895, .360, -.07), (.914, .592, .02), (.826, .840, .10), (.770, .852, .115), (.38, .85), (0, .85)]),
     (.340, [(.858, .160), (.900, .360), (.922, .605), (.838, .866), (.768, .880), (.40, .92), (0, .92)]),
     (.600, [(.865, .165), (.905, .360), (.932, .620), (.850, .888), (.735, .903), (.42, .985), (0, .990)]),
     (ZR - .40, [(.87, .17), (.915, .36), (.940, .635), (.858, .900), (.700, .918), (.42, .980), (0, .984)]),
     (ZR, [(.87, .22), (.915, .38), (.943, .655), (.858, .902), (.670, .920), (.42, .952), (0, .956)]),
     (1.68, [(.85, .40), (.895, .48), (.930, .670), (.845, .895), (.650, .908), (.42, .922), (0, .926)]),
     (1.90, [(.79, .455, -.06), (.835, .52, -.04), (.885, .680), (.815, .882), (.640, .890), (.42, .896), (0, .898)]),
     (2.035, [(.64, .475, -.14), (.70, .54, -.11), (.765, .690, -.03), (.735, .876), (.55, .882, -.015), (.40, .884, -.02), (0, .886, -.02)]),
     (2.062, [(.36, .480, -.145), (.40, .545, -.115), (.42, .695, -.035), (.40, .874), (.28, .880, -.02), (.15, .882, -.03), (0, .884, -.035)]),
     (2.070, [(0, .480, -.145), (0, .545, -.115), (0, .695, -.035), (0, .874), (0, .880, -.02), (0, .882, -.03), (0, .884, -.035)])]
AF, AR = Arch(ZF, R, .345), Arch(ZR, R, .362); sm = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))
DUCT = [(-.12, .715), (.33, .800), (.585, .782), (.585, .592), (.33, .612)]
def duct(z, y): return poly(np.asarray(z, float), np.asarray(y, float), DUCT)
def bend(x, y, z): # the air duct sinks into the flank towards its back end
    if x > .5 and -.12 < z < .60 and .58 < y < .81:
        d = float(duct(z, y)); x -= .060 * sm((z + .12) / .45) * sm(-d / .045) if d < 0 else 0
    return x, y, z
net = Net(N, bend, flat=True); D0, D1 = 8, 10
us = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 7.5, 8, 8.5, 9, 9.4, 9.7, 10, 10.35, 10.8, 11, 11.3, 11.6, 11.90, 11.96, 12.3, 13, 14, 14.5, 15, 15.5, 16, 16.5, 17, 18, 19]
rows = [0, .5, 1, 1.5, 1.95, 2.05, 2.2, 2.35, 2.6, 2.75, 2.85, 2.95, 3.06, 3.5, 3.95, 4.0, 4.06, 5, 6]; na = 12
if FAR: us = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19]; rows = [0, 1, 2, 3, 4, 6]; na = 6
C, cut = columns(net, us, (AF, AR), na, 2.95 if not FAR else 3.0); P = surface(net, C, rows, 2.95 if not FAR else 3.0); cu = [c[0] for c in C]; near = lambda u: int(np.argmin([abs(q - u) for q in cu])); jd0, jd1 = near(D0), near(D1); id0, id1 = rows.index(1), rows.index(4); jc0, jc1 = near(7.5 if not FAR else 8), near(11.6 if not FAR else 12)
def paint(t):
    X, Y, Z = t.X, t.Y, t.Z; A = lambda d: t.aa(-d); front = Z < -1.9; cr = np.interp(Z, [-2.05, -1.82, -1.5, -1.15, -.96], [.36, .435, .47, .53, .66])
    # nose: lamps and grilles in the bumper, a black line under the hood
    t.col('#101011', A(np.maximum(box2(X, Y, .40, .83, .262, .345, .008), Z + 1.93)), .5); t.col('#d2d6d6', A(np.maximum(box2(X, Y, .415, .52, .270, .337, .008), Z + 1.9)), .08, 0, .2)
    g = A(np.maximum(box2(X, Y, .535, .815, .270, .337, .006), Z + 1.93)); t.col('#9c9fa1', g * (np.abs(np.mod(Y - .270, .0225) - .011) < .003), .25, 0, .9); t.col('#d8721a', A(np.maximum(box2(X, Y, .70, .80, .275, .332, .006), Z + 1.93)) * .0, .1)
    line(t, Y - .366, .006, where=front & (Y < .40)); [t.col('#0b0b0c', A(np.maximum(box2(X, Y, a, b, .198, .236, .008), Z + 1.96)), .8) for a, b in ((.10, .34), (.44, .70))]
    # hood: centre lid, lamps under their lids, the small lights in front of them
    line(t, X - cr + .02, where=(Z < -.99) & (Y > .4) & (Z > -2.03)); line(t, Z + 1.0 - .05 * (X / .6) ** 2, .004, where=(X < .62) & (Y > .6))
    line(t, box2(X, Z, .468, .742, -1.655, -1.415, .012), where=Y > .42)
    s = X + (Z + 1.76) * .12; l = box2(s, Z, .468, .745, -1.850, -1.725, .008); t.col('#0f0f10', A(l), .4); t.col('#d9dcdc', A(l + .008), .08, 0, .2); t.col('#dd7a1c', A(np.maximum(l + .008, s - .60)), .09, 0); t.c *= (1 - .22 * A(l + .008) * (np.sin(X * 480) * .5 + .5))[..., None]
    q = np.hypot(X, (Z + 1.965) / 1.3); t.col('#17150f', A(q - .024) * (Y > .4), .3); t.col('#c39a34', A(np.abs(q - .021) - .002) * (Y > .4), .3, 0, .7); t.col('#c39a34', A(q - .009) * (Y > .4), .3, 0, .7)
    t.col('#dd7a1c', A(box2(Z, Y, -1.715, -1.655, .355, .385, .005)) * (X > .7), .1); t.col('#8e1512', A(box2(Z, Y, 1.86, 1.92, .60, .63, .005)) * (X > .7), .1)
    # door, duct, sill
    zd = [np.interp(Y, [.16, .36, .565, .772, .782], [-.60, -.60, -.70, -.845, -.855]), np.interp(Y, [.16, .36, .592, .84, .852], [.03, .03, .12, .20, .215])]; [line(t, Z - q, .0055, where=(Y > .358) & (X > .6)) for q in zd]; line(t, Y - .360, .0055, where=(Z > -.60) & (Z < .03) & (X > .6))
    d = duct(Z, Y); t.col('#0b0b0c', A(np.maximum(d + .004, -.02 - Z)) * (X > .5), .75); t.col('#0b0b0c', np.clip((.004 - np.abs(d)) * t.d + .5, 0, 1) * (X > .5) * (Z > .28) * .6, .6)
    t.col('#101011', A(np.maximum(np.abs(Y - .335) - .006, np.abs(Z - .42) - .055)) * (X > .6), .5); t.col('#121213', A(Y - .185) * (Z > -1.7) * (Z < 1.6), .7)
    # engine lid with its slats, luggage lid
    w = A(box2(X, Z, -.355, .355, .66, 1.30, .02)) * (Y > .8); v = np.mod(Z, .062) / .062; t.c *= (1 - w * .97 * (v > .42))[..., None]; t.z -= 6 * w * (v > .42); t.r += .4 * w * (v > .42); line(t, box2(X, Z, -.40, .40, .60, 1.36, .03), where=Y > .8); line(t, box2(X, Z, -.62, .62, 1.42, 1.93, .04), where=Y > .8)
    # tail: dark panel, lamp clusters, plate recess
    T_ = (Z > 1.83) * (Y < .87)
    c = poly(X, Y, [(.455, .625), (.425, .72), (.455, .822), (.700, .822), (.752, .715), (.690, .625)]); t.col('#0e0e0f', A(c - .014) * T_, .5); a = A(c) * T_; t.col('#8d0f10', a, .1, 0); t.col('#d8721a', a * A(.635 - X), .1, 0); t.col('#cfd0cd', a * A(np.maximum(X - .535, Y - .70)), .1, 0); t.c *= (1 - .3 * a * (np.sin(Y * 700) * .5 + .5))[..., None]; [t.col('#0e0e0f', a * np.clip((.003 - np.abs(e)) * t.d + .5, 0, 1), .4) for e in (X - .535, X - .635, Y - .725)]
    t.col('#111112', A(Y - np.interp(X, [0, .5, .75], [.565, .565, .52])) * (Z > 1.78), .75)
    i = t.aa(np.minimum(np.minimum(Z - np.interp(X, [0, .36, .668, .74], [-1.042, -1.008, -.915, -.83]), .3 - Z), .735 - X)) * (Y > .70); t.col('#151517', i, .85, 0) # under the glass: the dashboard
    grain(t, .3)
UV = patch(k, 'shell', P, 'paint', None if FAR else paint, (lambda i, j: i >= id1 and jc0 <= j < jc1) if FAR else (lambda i, j: (id0 <= i < id1 and jd0 <= j < jd1) or (i >= id1 and jc0 <= j < jc1)), flip=1)
HO = np.array([.80, .70, -.84]) # the hinge sits high in front: the door swings up
xy = lambda z: (lambda p: (p[0], p[1] - .003, p[2]))(net.at(float(np.interp(z, net.N[:, 4, 2], np.arange(net.nu + 1))), 4)[0])
B = [(0, .768, -1.055), (.36, .764, -1.020), (.668, .749, -.930), (*xy(-.845)[:2], -.845), xy(.212), xy(.240), xy(.640), (.60, .915, .50), (0, .962, .46)]
T = [(0, 1.056, -.315), (.27, 1.052, -.305), (.500, 1.036, -.275), (.528, 1.026, -.245), (.545, 1.034, .312), (.544, 1.034, .340), (.525, 1.028, .395), (.47, 1.030, .38), (0, 1.048, .37)]
f = ring(B, T, .010, smooth=False)
US = [2, 3, 3.33, 3.67, 4, 5, 6, 7] if not FAR else [2, 3, 4, 6, 7]; FU, RU = [np.linspace(a, b, (6 if not FAR else 2) + 1) for a, b in ((0, 2), (7, 8))]
def wall(us, vs, key, mat='paint'): q = np.array([[f(u, v) for u in us] for v in vs]); k.grid(q, flatuv(q) + .004, k.chart(key, .9, .9, mat), 7001, flip=1)
def sw(us, vs, mat): q = np.array([[f(u, v) for u in us] for v in vs]); k.grid(q, [[(.05 + .4 * j / len(us), .1 + .05 * i) for j in range(len(us))] for i in range(len(vs))], k.swatch(mat), 7001 if mat == 'paint' else None, flip=1)
if FAR: wall(FU, (0, 1), 'wf'); wall([2, 3], (0, 1), 'wa'); wall([3, 4, 6], (0, 1), 'ws'); wall([6, 7], (0, 1), 'wc'); wall(RU, (0, 1), 'wr')
else:
    window(k, f, 0, 2, .015, .965, 6, 4, w=.016, ends=(0, 1)); window(k, f, 7, 8, .06, .93, 4, 2, w=.016, ends=(1, 0)); wall([2, 2.5, 3], (0, .33, .67, 1), 'walls'); wall([6, 7], (0, 1), 'walls')
    WS = f; sw(FU, (0, .015), 'black'); sw(FU, (.965, 1), 'paint'); sw(RU, (0, .06), 'black'); sw(RU, (.93, 1), 'black'); sw([3, 3.33, 3.67, 4], (.93, 1), 'paint') if 0 else None; sw([5, 6], (.93, 1), 'paint'); sw([4, 5], (0, 1), 'paint')
    window(k, f, 5, 6, .01, .93, 3, 3, w=.016); k.O['glass_fr'] = k.O['door_fr'] = HO; window(k, f, 3, 4, .01, .90, 6, 3, 'door_fr', 'glass_fr', HO, w=.018); k.part = 'door_fr'; F0 = f; f = lambda u, v: F0(u, v) - HO; sw([3, 3.33, 3.67, 4], (.90, 1), 'paint'); sw([3, 4], (0, .01), 'black')
    for a, b, v0, v1 in ((.335, .350, .02, .88), (.02, .98, .44, .47)): q = ringpaint(lambda u, v: f(u, v), 3, 4, (a, b), (v0, v1)); q[..., 0] += .002; k.grid(q, [[(.1, .1), (.12, .1)], [(.1, .4), (.12, .4)]], k.swatch('black'), flip=1)
    f = F0; k.part = 'body'
nx = len(FU) - 1; US7 = US; rail = [f(u, 1.) for u in US7]; roof = coons([f(u, 1.) for u in FU], [f(u, 1.) for u in np.linspace(8, 7, nx + 1)], [(0, float(np.interp(q, [0, .3, .7, 1], [1.056, 1.070, 1.068, 1.048])), -.315 + .685 * q) for q in np.linspace(0, 1, len(US7))], rail)
def roofp(t): line(t, box2(t.X, t.Z, -.30, .30, -.10, .22, .03), .004) if 0 else None; grain(t, 0)
patch(k, 'roof', roof, 'paint', None if FAR else roofp, sg=7001, flip=1)
if not FAR: k.grid(roof - (0, .025, 0), [[(.03 + .06 * j, .03 + .05 * i) for j in range(nx + 1)] for i in range(len(roof))], k.swatch('trimin')); inside(k, f, [(2, 3, 0, 1, 1), (4, 5, 0, 1, 1), (6, 7, 0, 1, 1)])
def card(t): t.col('#6f5d42', t.aa(-box2(t.Z, t.Y, -.52, .0, .40, .52, .02)), .8); t.col('#1c1c1e', t.aa(-box2(t.Z, t.Y, -.62, .10, .70, .745, .02)), .6); line(t, t.Y - .62, .006); t.col('#9a9c9e', t.aa(-box2(t.Z, t.Y, -.30, -.18, .565, .59, .01)), .3, 0, .8)
if not FAR: door(k, P, UV, 'shell', id0, id1, jd0, jd1, HO, card=card, thick=.06); k.part = 'body'
for a, c in zip((AF, AR), cut): house(k, P, C, c, a, .16, .50)
# the flared arches, a band bolted round each opening
def flare(a, xo, wid): # wid: (angle from the front, width)
    n = 7 if FAR else 16; TH = np.radians(np.linspace(wid[0][0], wid[-1][0], n + 1)); W = np.interp(TH, np.radians([w[0] for w in wid]), [w[1] for w in wid]); rw = [[], [], [], [], []]
    for th, w in zip(TH, W):
        pt = lambda r: (a.y + r * math.sin(th), a.z - r * math.cos(th)); y1, z1 = pt(a.r + w); y1 = max(y1, .165); top = float(np.interp(z1, net.N[:, 3, 2], net.N[:, 3, 1])) - .012; y1 = min(y1, top); s = net.side(min(max(z1, -1.96), 1.93), max(y1, .20), (0, 2.98))[0]; y0, z0 = pt(a.r - .004); y0 = max(y0, .165); y2, z2 = pt(a.r + w * .62); y2 = min(max(y2, .165), top - .004 + .03 * (y1 < top)); xt = xo - .05 * max(0, math.sin(th) - .55)
        for q, v in zip(rw, ((xt - .045, y0, z0), (xt, y0, z0), (xt + .002, *[u + .012 * (v_ - u) / max(.02, math.hypot(y2 - y0, z2 - z0)) for u, v_ in ((y0, y2), (z0, z2))]), (max(s + .012, xt - .022), y2, z2), (s - .006, y1, z1))): q.append(v)
    q = np.array(rw); m = k.mark(); k.grid(q, flatuv(q) + .004, k.chart('fl%d' % (a.z > 0), 2.2, .40, 'paint', None if FAR else (lambda t: (setattr(t, 'Y', t.U * 0 + .6), grain(t, 0)))))
    v = 0.
    for i in range(m, len(k.F)): P_ = k.F[i][1]; e = P_.mean(0); r = math.hypot(e[1] - a.y, e[2] - a.z); v += np.cross(P_[1] - P_[0], P_[2] - P_[0]) @ (e - (xo - .10, a.y + (e[1] - a.y) / r * (a.r + .04), a.z + (e[2] - a.z) / r * (a.r + .04)))
    if v < 0: k.F[m:] = [(q[0], q[1][::-1], q[2][::-1], *q[3:]) for q in k.F[m:]]
flare(AF, .958, [(-26, .10), (10, .085), (50, .075), (100, .085), (150, .10), (180, .125), (206, .17)]); flare(AR, 1.0, [(-26, .22), (0, .17), (35, .11), (85, .095), (130, .085), (160, .08), (174, .07)])
# chin: a lip that runs round the nose into the front arches
J = [j for j, (u, t) in enumerate(C) if u <= 4.6]; J = J if not FAR else J[::2]; base = P[0][J]; tg = np.gradient(base, axis=0); nr = np.stack([-tg[:, 2] * -1, tg[:, 2] * 0, -tg[:, 0]], 1); nr /= np.linalg.norm(nr, axis=1, keepdims=True); nr[0] = (0, 0, -1); of = np.interp(base[:, 0], [0, .5, .8, .85], [.045, .06, .085, .07])[:, None]
up = P[1 if not FAR else 0][J] + ((0, -.01, 0) if not FAR else (0, .05, 0)); o1 = base + nr * of; o1[:, 1] = .185; o2 = base + nr * (of - .004); o2[:, 1] = .160; m = k.mark(); strip(k, 'paint', up, o1); strip(k, 'paint', o1, o2); strip(k, 'black', o2, base - nr * .1 + (0, -.02, 0)); k.aim(m, (0, .21, -1.6), 1)
# air boxes behind the side windows, their slats black
def boxes():
    A_ = [(.715, .893, .43), (.745, .895, .72), (.725, .908, 1.00), (.66, .915, 1.34)]; T1 = [(.535, 1.028, .40), (.560, 1.035, .74), (.555, 1.015, 1.02), (.53, .936, 1.34)]; T2 = [(.40, 1.034, .40), (.40, 1.036, .74), (.40, 1.012, 1.02), (.40, .938, 1.34)]; T3 = [(.385, .93, .40), (.385, .96, .74), (.385, .95, 1.02), (.385, .93, 1.34)]
    m = k.mark(); s = k.new(); g = lambda a, b, mat, i0=0, i1=4: strip(k, mat, a[i0:i1], b[i0:i1], sg=None); g(A_, T1, 'black', 0, 2); g(A_, T1, 'paint', 1, 4); g(T1, T2, 'paint'); g(T2, T3, 'paint')
    k.grid([[A_[0], T3[0]], [T1[0], T2[0]]], [[(.1, .1), (.3, .1)], [(.1, .3), (.3, .3)]], k.swatch('black')); k.aim(m, (.55, .92, .80), 1)
    if not FAR:
        for i in range(7): q = (i + .5) / 7; a, b, c, d = (np.array(v) for v in (A_[0], A_[1], T1[0], T1[1])); p, r = a + (b - a) * q, c + (d - c) * q; m = k.mark(); o = np.array([.022, .006, -.012]); strip(k, 'paint' if 0 else 'black', [p, r], [p + o, r + o]); strip(k, 'black', [p + o, r + o], [p + (0, 0, .012), r + (0, 0, .012)])
boxes()
# wing: a flat boomerang on two struts, small fins at its ends
def wing():
    S = [(0, 1.70, 1.93), (.42, 1.725, 1.965), (.80, 1.80, 2.06), (.86, 1.83, 2.085)]; y = 1.065; pr = [(0, .0), (.12, .016), (.5, .020), (1, .006), (.5, -.012), (.1, -.012), (0, 0)]; pr = pr if not FAR else [(0, 0), (.3, .02), (1, .006), (.3, -.012), (0, 0)]
    m = k.mark(); G = [[(x, y + h + .02 * q, a + (b - a) * q) for q, h in pr] for x, a, b in S]; k.grid(G, [[(.02 + .06 * j, .02 + .1 * i) for j in range(len(pr))] for i in range(len(S))], k.swatch('paint'))
    for i in range(m, len(k.F)): P_ = k.F[i][1]; e = P_.mean(0); a, b = np.interp(e[0], [s[0] for s in S], [s[1] for s in S]), np.interp(e[0], [s[0] for s in S], [s[2] for s in S]); k.F[i] = k.F[i] if np.cross(P_[1] - P_[0], P_[2] - P_[0]) @ (e - (e[0], y + .008, a * .6 + b * .4)) > 0 else (k.F[i][0], P_[::-1], k.F[i][2][::-1], *k.F[i][3:])
    k.box('paint', (.016, .065, .29), (.866, y + .012, 1.955), skip='' if not FAR else 'y-', bev=0); k.box('paint', (.035, .20, .15), (.47, .97, 1.83), (.25, 0, -.12), skip='y-y+')
wing()
if not FAR:
    k.part = 'door_fr'; m = k.mark(); blob(k, 'black', np.array([.925, .875, -.60]) - HO, (.175, .105, .12), (0, .2, 0), (8, 12), pw=.8); flatten(k, m, -.57 - HO[2]); k.box('chrome', (.10, .052, .004), np.array([.925, .875, -.568]) - HO, skip='z-'); k.tube('black', [np.array(q) - HO for q in ((.775, .80, -.66), (.83, .83, -.63), (.88, .855, -.61))], .016, 6); k.part = 'body'
    for y, x in ((.385, .10), (.385, .19)): k.cyl('chrome', .038, .17, (x, y, 1.965), (math.pi / 2, 0, 0), 12); k.cyl('void', .031, .172, (x, y, 1.966), (math.pi / 2, 0, 0), 12)
    k.box('black', (.62, .17, .10), (.31, .395, 1.82), bev=.03, skip='x-')
    fl = .19; k.box('carpet', (.80, .02, 1.65), (.40, fl, -.28), skip='x-y-'); k.box('dash', (.25, .26, 1.25), (.045, fl + .12, -.12), bev=.04, skip='x-y-'); k.box('carpet', (.02, .42, .36), (.49, .39, -0.94)); k.box('carpet', (.30, .42, .02), (.64, .39, -0.772)); k.box('carpet', (.50, .52, .03), (.25, .42, -1.04), (.4, 0, 0)); k.box('trimin', (.12, .18, 1.15), (.765, .27, -.30), bev=.03, skip='y-'); k.box('dash', (.74, .14, .30), (.29, .70, -.80), (.10, 0, 0), .04, 'x-'); k.box('carpet', (.74, .70, .04), (.37, .56, .40), (.0, 0, 0), skip='x-'); k.box('dash', (.62, .02, .22), (.31, .752, -.90), skip='x-')
    k.box('void', (.80, .04, 1.42), (.40, .15, -.05), skip='x-y+'); k.box('void', (.49, .04, .72), (.245, .19, ZF), skip='x-y+'); k.box('void', (.49, .04, .76), (.245, .24, ZR), skip='x-y+'); k.box('void', (.76, .04, .42), (.38, .19, -1.72), skip='x-y+'); k.box('void', (.70, .04, .26), (.35, .40, 1.80), skip='x-y+'); [k.cyl('steel', .035, .8, (.4, R, z), (0, 0, math.pi / 2), 8, cap=False) for z in (ZF, ZR)]
else: k.box('void', (.80, .02, 1.42), (.40, .18, -.05), skip='x-y+x+z-z+'); blob(k, 'black', (.925, .875, -.60), (.17, .10, .11), n=(2, 4))
e = k.mark(); mirror(k, 0, e, {'door_fr': 'door_fl', 'glass_fr': 'glass_fl'})
if not FAR:
    k.O['door_fl'] = k.O['glass_fl'] = HO * (-1, 1, 1)
    for s in (-1, 1): seat(k, s * .375, .265, -.01, .50, .52, .60, deep=.52)
    k.box('dash', (.52, .15, .20), (-.375, .765, -.70), (.10, 0, 0), .03)
    def dial(t): q = np.hypot(t.U - .06, t.V - .06); t.fill('black'); t.col('#8d9092', t.aa(q - .055), .3, 0, .8); [t.col('#e6e6e0', np.clip((.0012 - np.abs((t.U - .06) * math.sin(a) - (t.V - .06) * math.cos(a))) * t.d + .5, 0, 1) * (q > .040) * (q < .050) * ((t.U - .06) * math.cos(a) + (t.V - .06) * math.sin(a) > 0), .5) for a in np.linspace(-.7, 3.84, 13)]; t.col('#d8481c', np.clip((.0016 - np.abs((t.U - .06) * .8 + (t.V - .06) * .6)) * t.d + .5, 0, 1) * (q < .042) * ((t.V - .06) * .8 - (t.U - .06) * .6 > -.01), .4)
    k.chart('dial', .12, .12, 'black', dial, 700); [k.disc('dial', r_, (-.375 + x, .775 + y, -.594 + y * .1), (math.pi / 2 + .10, 0, 0), 14) for x, y, r_ in ((-.10, .005, .05), (.10, .005, .05), (0, .03, .024), (0, -.03, .024), (-.20, .01, .026), (.20, .01, .026))]
    k.tube('steel', [(.0, .44, -.30), (.0, .56, -.27)], .008, 5); blob(k, 'black', (0, .58, -.265), (.042, .042, .042), n=(5, 6)); k.box('black', (.15, .05, .03), (0, .985, -.36), (.1, 0, 0), .012); k.box('steel', (.10, .006, .13), (0, .441, -.30))
    def plate(t): t.fill('white'); t.col('#1f3f7a', t.rect(.004, .004, .045, t.h - .004, .004), .35); t.text('TWN', .024, .03, .020, '#f0f0ea', 'cond'); t.text('T · 85 QV', .28, t.h / 2, .078, '#17181a', 'cond'); t.col('#17181a', 1 - t.rect(.004, .004, t.w - .004, t.h - .004, .006), .4)
    pl = k.chart('plate', .52, .11, 'white', plate, 700); k.box('white', (.50, .105, .012), (0, .655, 2.043), (.17, 0, 0), face={'z+': pl})
    wipers(k, WS, (-.50, .0), rise=.03, L=.42)
else: k.box('white', (.50, .105, .012), (0, .655, 2.043), (.17, 0, 0), skip='z-x-x+y-y+')
# ---- wheels: a deep lip and five round holes
RIM = .205
def rim(t):
    x, y = t.U - .21, t.V - .21; q = np.hypot(x, y); t.fill('silver'); t.col('#c4c6c8', t.aa(q - .176), .16, 0, .9)
    for b in np.linspace(0, 2 * math.pi, 6)[:-1]: h = np.hypot(x - .112 * math.sin(b), y - .112 * math.cos(b)); t.col('#0b0b0c', t.aa(.033 - h), .9, 0, 0); t.z += 3 * np.clip(1 - np.abs(h - .038) / .006, 0, 1); t.c *= (1 - .3 * np.clip(1 - np.abs(h - .0345) / .003, 0, 1))[..., None]; b += math.pi / 5; t.col('#4a4c4e', t.disc(.21 + .055 * math.sin(b), .21 + .055 * math.cos(b), .010), .4, 0, .6); t.col('#c0c2c4', t.disc(.21 + .055 * math.sin(b), .21 + .055 * math.cos(b), .006), .3, 0, .9)
    [t.col('#d6d8da', t.disc(.21 + .168 * math.cos(b), .21 + .168 * math.sin(b), .0035), .25, 0, .9) for b in np.linspace(0, 2 * math.pi, 31)[:-1]]; line(t, q - .160, .004); line(t, q - .033, .004); t.col('#c39a34', t.disc(.21, .21, .014), .3, 0, .7); g = np.clip(t.n(.1, 3) - .45, 0, 1) * .35; t.c = t.c * (1 - g[..., None]) + srgb('#4b4238') * g[..., None]
k.chart('rim', .42, .42, 'silver', rim if not FAR else None, 520)
def wheel(nm, w):
    k.part = 'wheel_' + nm if not FAR else 'body'; m = k.mark(); h = w / 2; tyre(k, R, w, RIM, 10 if FAR else 24); x0 = h - .006; d = .085 if nm[0] == 'r' else .038
    if FAR: turn(k, [(RIM, h - .015), (0, h - .05)], ch='rim', n=10)
    else: turn(k, [(RIM, x0), (.198, x0 + .002), (.190, x0 - .008), (.178, x0 - d), (.160, x0 - d + .002), (.080, x0 - d + .016), (.070, x0 - d + .010), (.036, x0 - d + .012), (.032, x0 - d + .034), (.026, x0 - d + .038), (0, x0 - d + .038)], ch='rim', n=24)
    return m
for nm, z, x, w in (('fr', ZF, .838, .225), ('rr', ZR, .815, .345)):
    k.O['wheel_' + nm] = (x, R, z); m = wheel(nm, w); e = k.mark()
    if FAR: k.F[m:e] = [(p, P_ + (x, R, z), U_, c_, g_) for p, P_, U_, c_, g_ in k.F[m:e]]
    k.O['wheel_' + nm[0] + 'l'] = (-x, R, z); mirror(k, m, e, {'wheel_' + nm: 'wheel_' + nm[0] + 'l'})
if __name__ == '__main__':
    OUT = sys.argv[1]; info = dict(size=[2.0, 1.07, 4.14], wheelR=R, wheelPos=[list(k.O['wheel_' + n]) for n in ('fl', 'fr', 'rl', 'rr')])
    print({p: k.tris(p) for p in dict.fromkeys(f_[0] for f_ in k.F)}, len(k.F))
    if FAR: from far import far; far(k, sys.argv[3], 'countach', OUT, 512, info=info, start=.05, reach=.3)
    else: parts = k.save(OUT, 2048); write(OUT, 'countach', parts, origin={'body': [0, 0, 0], **{a: list(b) for a, b in k.O.items() if not a.startswith('glass')}}, inBuilt=1, doorL=1.06, scissor=1, open='doors swing up about x at their origin; glass_xx moves with door_xx', **info)
