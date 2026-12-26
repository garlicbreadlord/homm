"""Porsche 911 (964) with the wide body and the tray wing, 1.775 x 1.31 x 4.25 m:  python p964.py <out> [far <folder of the near one>]"""
import sys, math
import numpy as np
import kit
from kit import Kit, write, srgb
from shell import *
from fit import *
import fit
FAR = len(sys.argv) > 2 and sys.argv[2] == 'far'; fit.LIGHT[0] = FAR
kit.MATS.update(trimin=('#26262a', .78, 0, 0, .06, .3), seat=('#2b2a2c', .6, 0, 0, .06, .25), jamb=('#0e0e0f', .7, 0, 0, .03, 0), paintedge=('#c9c9c9', .4, 0, 1, .03, 0), paint=('#dedede', .20, 0, 1, .015, 0), carpet=('#1d1d20', .95, 0, 0, .12, .6), tan=('#8d7657', .7, 0, 0, .05, .2), silver=('#a9abad', .30, .75, 0, .03, 0))
k = Kit('p964_far' if FAR else 'p964', 300 if not FAR else 90, .5 if not FAR else .2); R = .318; ZF, ZR = -1.255, 1.017
# lines: lip, low, middle, high, crown, foot of the cabin, half way, centre
N = [(-2.125, [(0, .215, .05), (0, .26, .01), (0, .34), (0, .42), (0, .468, .01), (0, .478, .02), (0, .482, .025), (0, .484, .03)]),
     (-2.112, [(.30, .213, .05), (.31, .26, .01), (.31, .34), (.31, .42), (.30, .468, .01), (.20, .478, .02), (.10, .482, .03), (0, .486, .03)]),
     (-2.068, [(.54, .211, .05), (.56, .26, .01), (.565, .34), (.56, .42), (.545, .468, .01), (.38, .480, .02), (.2, .486, .02), (0, .489, .025)]),
     (-1.985, [(.69, .208, .04), (.715, .26, .01), (.72, .34), (.715, .42), (.69, .468), (.42, .49, .01), (.22, .502, .01), (0, .506, .01)]),
     (-1.90, [(.745, .205, .02), (.775, .26), (.783, .34), (.778, .42), (.70, .52), (.42, .538), (.22, .546), (0, .550)]),
     (-1.80, [(.765, .20), (.800, .26), (.810, .34), (.805, .46), (.69, .642), (.42, .588), (.22, .592), (0, .598)]),
     (-1.66, [(.78, .19), (.822, .26), (.835, .37), (.828, .55), (.685, .728), (.42, .640), (.22, .650), (0, .657)]),
     (-1.45, [(.80, .18), (.838, .27), (.853, .42), (.845, .635), (.685, .764), (.43, .708), (.22, .722), (0, .730)]),
     (ZF, [(.80, .175), (.842, .28), (.858, .45), (.848, .67), (.688, .786), (.45, .765), (.23, .784), (0, .792)]),
     (-1.05, [(.79, .172), (.832, .28), (.848, .47), (.835, .69), (.693, .804), (.48, .813), (.24, .836), (0, .846)]),
     (-.865, [(.775, .17), (.812, .24), (.830, .48), (.816, .70), (.706, .820), (.53, .848), (.27, .878), (0, .890)]),
     (-.70, [(.772, .17), (.808, .24), (.824, .48), (.812, .71), (.722, .836), (.60, .872), (.30, .902), (0, .912)]),
     (-.42, [(.772, .17), (.808, .24), (.824, .48), (.812, .72), (.738, .852), (.682, .888), (.34, .908), (0, .915)]),
     (0, [(.772, .17), (.810, .24), (.828, .48), (.817, .73), (.752, .866), (.705, .896), (.35, .905), (0, .910)]),
     (.40, [(.775, .17, -.10), (.815, .24, -.08), (.838, .48, -.03), (.828, .735), (.764, .872, .03), (.712, .902, .05), (.35, .905), (0, .910)]),
     (.62, [(.79, .175), (.838, .25), (.862, .46), (.850, .755), (.776, .878), (.710, .908), (.35, .915), (0, .920)]),
     (ZR - .12, [(.81, .18), (.865, .27), (.884, .47), (.874, .775), (.782, .882), (.680, .916), (.35, .955), (0, .965)]),
     (ZR + .10, [(.81, .19), (.868, .28), (.8875, .48), (.876, .765), (.778, .872), (.640, .918), (.34, .972), (0, .985)]),
     (1.35, [(.80, .20), (.860, .28), (.880, .48), (.868, .73), (.765, .832), (.600, .885), (.32, .935), (0, .945)]),
     (1.58, [(.785, .215), (.838, .29), (.858, .45), (.846, .65), (.742, .762), (.570, .820), (.30, .862), (0, .872)]),
     (1.78, [(.75, .225), (.800, .29), (.820, .42), (.808, .56), (.708, .672), (.540, .728), (.29, .765), (0, .775)]),
     (1.93, [(.69, .235), (.738, .29), (.758, .38), (.745, .47), (.655, .575), (.500, .622), (.27, .652), (0, .660)]),
     (2.035, [(.58, .24, -.03), (.62, .29), (.638, .37), (.630, .445), (.590, .475, -.02), (.45, .535, -.02), (.24, .56, -.02), (0, .568, -.02)]),
     (2.098, [(.36, .245, -.05), (.38, .29), (.392, .37), (.386, .442), (.37, .468, -.02), (.25, .474, -.045), (.13, .476, -.055), (0, .477, -.06)]),
     (2.125, [(0, .245, -.05), (0, .29), (0, .37), (0, .442), (0, .466, -.02), (0, .468, -.03), (0, .470, -.05), (0, .471, -.06)])]
AF, AR = Arch(ZF, R, .362), Arch(ZR, R, .372); sm = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))
def bend(x, y, z): # the lips of the wheel openings stand out a little
    for a, h in ((AF, .016), (AR, .020)):
        d = math.hypot(z - a.z, max(y - a.y, 0)) - a.r
        if -.03 < d < .10 and x > .5 and y < .82: x += h * sm(1 - max(d, 0) / .10) * sm((.82 - y) / .1)
    if -1.95 < z < -1.2 and y > .5: # the front wing runs forward into the headlamp
        r = .125 * (1 - .45 * sm((z + 1.75) / .5)); q = r * r - (x - .603) ** 2
        if q > 0: h = float(np.interp(z, [-1.87, -1.80, -1.66, -1.45, -1.2], [.655, .708, .752, .772, .790])) - r + math.sqrt(q); d = (h - y) / .02; y = y + .02 * math.log1p(math.exp(min(30, d))) * sm(q / (r * r) * 3) * sm((z + 1.95) / .10)
    return x, y, z
net = Net(N, bend); D0, D1 = 10, 14 # the door runs from station 10 to 14
us = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.35, 4.7, 5, 5.35, 5.7, 6, 6.6, 7, 8, 9, 9.6, 10, 11, 12, 13, 14, 14.5, 15, 16, 17, 18, 18.5, 19, 19.5, 20, 20.5, 21, 21.5, 22, 22.5, 23, 23.5, 24]; rows = [0, .5, 1, 1.5, 2, 2.5, 3, 3.33, 3.67, 4, 4.2, 4.4, 4.67, 5, 5.5, 6, 6.5, 7]; na = 12
if FAR: us = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 12, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24]; rows = [0, 1, 2, 3, 4, 5, 7]; na = 6
C, cut = columns(net, us, (AF, AR), na, 3.0); P = surface(net, C, rows, 3.0); cu = [c[0] for c in C]; near = lambda u: int(np.argmin([abs(q - u) for q in cu])); jd0, jd1 = near(D0), near(D1); id0, id1 = rows.index(1), rows.index(5); jc0, jc1 = near(11.6), near(16)
HL = np.array([.603, .600, -1.868]); tilt = .50 # headlamp
def paint(t):
    X, Y, Z = t.X, t.Y, t.Z; F, B = Z < -1.55, Z > 1.45
    line(t, np.abs(X) - np.interp(Z, [-2.0, -1.9, -1.6, -1.2, -.8], [.30, .36, .45, .53, .60]), where=(Z < -.80) & (Z > -2.02) & (Y > .5)); line(t, Z + .80 - .10 * (X / .6) ** 2, where=(X < .60) & (Y > .6)) # front lid
    t.col('#0d0d0e', np.clip((.007 - np.abs(Y - .474 - .03 * np.clip(1.4 - np.abs(Z + 2.0) * 9, 0, 0))) * t.d + .5, 0, 1) * (((Z < -1.64) | (Z > 1.42)) & (X > -1) & ((Z < -1.99) | (X > .62) | (Z > 1.9))), .6) # rubber between bumper and body
    line(t, Z + 1.64, where=(Y < .48) & (Z < -1.5)); line(t, Z - 1.42, where=(Y < .48) & (Z > 1))
    # lamps in the bumper: amber round the corner, clear further in
    a = t.aa(-np.maximum(np.abs(Y - .385) - .038, np.maximum(.425 - X, (X - .60)))) * F; b = t.aa(-np.maximum(np.abs(Y - .385) - .038, np.maximum(.61 - X, -1.80 + .0 - (-Z) if 0 else Z + 1.80))) * F
    for m, c in ((a, '#cfd2d0'), (b, '#d8721a')): t.col('#0c0c0d', np.clip(m * 1., 0, 1), .5); 
    e = t.aa(-np.maximum(np.abs(Y - .385) - .046, np.maximum(.417 - X, Z + 1.79))) * F; t.col('#0c0c0d', e, .5); t.col('#c9cdcd', a, .08, 0, .25); t.col('#e0761a', b, .10, 0); q = (np.sin(X * 520) * .5 + .5) * (a + b * .5); t.c *= (1 - .22 * q)[..., None]
    t.col('#0b0b0c', t.aa(-box2(X, Y, -.36, .36, .232, .262, .012)) * (Z < -1.98), .8); t.col('#0b0b0c', t.aa(-box2(X, Y, .43, .60, .225, .275, .015)) * (Z < -1.9), .8)
    # the band across the tail
    band = t.aa(-np.maximum(np.abs(Y - .522) - .036, 1.86 - Z)) * (X < 2); t.col('#101011', t.aa(-np.maximum(np.abs(Y - .522) - .044, 1.845 - Z)), .5); t.col('#8e0f10', band, .10, 0); t.col('#c0560f', band * t.aa(-np.maximum(.655 - X, X - .72)), .10, 0); t.col('#b9b3ae', band * t.aa(-np.maximum(.40 - X, X - .47)), .12, 0); t.c *= (1 - .25 * band * (np.sin(Y * 900) * .5 + .5))[..., None]
    [t.col('#101011', band * np.clip((.003 - np.abs(X - q)) * t.d + .5, 0, 1), .4) for q in (.40, .47, .655)]
    line(t, box2(X, Z, -.52, .52, 1.22, 1.88, .10), where=(Y > .55) & (Z > 1.1)) # engine lid
    s = 2.4 * (Z - 1.255) ; [t.col('#0e0e0f', t.aa(-box2(X, Z, -.40, .40, 1.30 + i * .028, 1.312 + i * .028, .004)) * (Y > .75), .7) for i in range(4)]
    t.col('#101011', t.aa(-box2(X, Y, .30, .56, .245, .275, .01)) * (Z > 1.95), .7); t.col('#7d0f0f', t.aa(-box2(X, Y, .42, .56, .335, .365, .006)) * (Z > 1.95), .15)
    line(t, Y - .235, .005, where=(Z > -.90) & (Z < .66) & (X > .6)); t.col('#121213', t.aa(.192 - Y) * (np.abs(Z) < 1.3), .7) # sill
    zd = [np.interp(Y, [.17, .24, .48, .735, .872, .902], [q + d for d in s_]) for q, s_ in ((-.865, [0] * 6), (.40, [-.10, -.08, -.03, 0, .03, .05]))]; [line(t, Z - q, .0055, where=(Y > .238) & (X > .6)) for q in zd]
    t.col('#e07a18', t.aa(-box2(Z, Y, -.93, -.875, .655, .685, .006)) * (X > .7), .12)
    c = np.hypot(X / 1.0, (Z + 1.80) / 1.25); t.col('#b08a2e', t.aa(.024 - c) * (Y > .5) * (Z < -1.7), .3, 0, .6); t.col('#5a1a14', t.aa(.010 - c) * (Y > .5) * (Z < -1.7), .3) # the badge, without its arms
    line(t, np.hypot(X - .845, 0 * X), 0, where=X > 9); w = np.hypot(Z - .72, Y - .74); line(t, w - .075, .004, where=(X > .8) & 0 == 1)
    for a_ in (AF, AR): d = np.hypot(Z - a_.z, np.maximum(Y - a_.y, 0)) - a_.r; t.c *= (1 - .5 * np.clip(1 - np.abs(d) / .006, 0, 1) * (X > .5))[..., None]
    i = t.aa(np.minimum(np.minimum(Z - np.interp(X, [0, .34, .625, .69], [-.745, -.70, -.555, -.45]), np.interp(X, [0, .28, .52, .66], [1.285, 1.255, 1.155, 1.0]) - Z), .675 - X)) * (Y > .86); t.col('#151517', i, .85, 0) # what lies under the glass is dashboard and shelf
    grain(t)
skip = lambda i, j: (id0 <= i < id1 and jd0 <= j < jd1) or (i >= id1 and jc0 <= j < jc1)
UV = patch(k, 'shell', P, 'paint', None if FAR else paint, (lambda i, j: i >= id1 and jc0 <= j < jc1) if FAR else skip, flip=1)
PU = P[:, ::-1]; HO = np.array([.80, 0, -.855]) # the hinge
def flipdoor():
    a = k.mark(); door(k, P, UV, 'shell', id0, id1, jd0, jd1, HO, card=card)
def card(t): t.col('#1a1a1d', t.aa(-box2(t.Z, t.Y, -.6, .3, .30, .42, .02)), .8); t.col('#38383c', t.aa(-box2(t.Z, t.Y, -.55, .25, .60, .655, .02)), .55); line(t, t.Y - .72, .006); t.col('#9a9c9e', t.aa(-box2(t.Z, t.Y, -.42, -.30, .665, .69, .01)), .3, 0, .8)
# ---- the cabin
xy = lambda z: (lambda p: (p[0], p[1] - .003, p[2]))(net.at(float(np.interp(z, net.N[:, 5, 2], np.arange(net.nu + 1))), 5)[0])
B = [(0, .899, -.76), (.34, .890, -.715), (.625, .868, -.575), (*xy(-.47)[:2], -.47), xy(.40 + .05), xy(.505), xy(1.02), (.52, .935, 1.17), (.28, .962, 1.27), (0, .970, 1.30)]
T = [(0, 1.272, -.20), (.30, 1.260, -.175), (.505, 1.232, -.105), (.556, 1.216, -.045), (.580, 1.228, .39), (.578, 1.226, .445), (.540, 1.190, .75), (.455, 1.192, .72), (.26, 1.236, .665), (0, 1.248, .645)]
f = ring(B, T, .022)
US = [2, 2.5, 3, 3.25, 3.5, 3.75, 4, 5, 5.25, 5.5, 5.75, 6, 6.33, 6.67, 7] if not FAR else [2, 3, 4, 6, 7]
def wall(us, vs, key='walls', mat='paint'): q = np.array([[f(u, v) for u in us] for v in vs]); k.grid(q, flatuv(q) + .004, k.chart(key, .8, .8, mat), 7001, flip=1)
def sw(us, vs, mat): q = np.array([[f(u, v) for u in us] for v in vs]); k.grid(q, [[(.05 + .4 * j / len(us), .1 + .05 * i) for j in range(len(us))] for i in range(len(vs))], k.swatch(mat), 7001 if mat == 'paint' else None, flip=1)
FU, RU = [np.linspace(a, b, (6 if not FAR else 2) + 1) for a, b in ((0, 2), (7, 9))]
if FAR: wall(FU, (0, 1), 'wf'); wall([2, 3], (0, 1), 'wa'); wall([3, 4, 6], (0, 1), 'ws'); wall([6, 7], (0, 1), 'wc'); wall(RU, (0, 1), 'wr')
else:
    window(k, f, 0, 2, .02, .965, 6, 4, w=.020, ends=(0, 1)); window(k, f, 7, 9, .04, .95, 6, 3, w=.020, ends=(1, 0)); wall([2, 2.5, 3], (0, .33, .67, 1)); wall([6, 6.33, 6.67, 7], (0, .25, .5, .75, 1))
    WS = f; sw(FU, (0, .02), 'black'); sw(FU, (.965, 1), 'paint'); sw(RU, (0, .04), 'black'); sw(RU, (.95, 1), 'paint'); sw(US[2:12], (.955, 1), 'paint'); sw([3, 3.5, 4, 5, 5.5, 6], (0, .015), 'black'); sw([4, 5], (.015, .955), 'black')
    window(k, f, 5, 6, .015, .955, 4, 3, w=.018); window(k, f, 3, 4, .015, .955, 4, 3, 'door_fr', 'glass_fr', HO, w=.020); k.O['glass_fr'] = k.O['door_fr'] = HO
    q = ringpaint(f, 3, 4, (.11, .13), (.03, .93)); q = q - HO; k.part = 'door_fr'; k.grid(q, [[(.1, .1), (.12, .1)], [(.1, .4), (.12, .4)]], k.swatch('black'), flip=1); k.part = 'body'
# roof
nx = len(FU) - 1
from scipy.interpolate import PchipInterpolator
ms = PchipInterpolator([-.20, -.06, .12, .32, .50, .645], [1.272, 1.297, 1.310, 1.302, 1.278, 1.248]); rail = [f(u, 1.) for u in US]; L_ = np.array([p[2] for p in rail]); mid = [(0, float(ms(z)), z) for z in -.20 + .845 * np.clip((np.maximum.accumulate(L_) - L_[0]) / (L_[-1] - L_[0]) if 0 else np.linspace(0, 1, len(US)), 0, 1)]
roof = coons([f(u, 1.) for u in FU], [f(u, 1.) for u in RU[::-1]], mid, rail); patch(k, 'roof', roof, 'paint', None if FAR else (lambda t: grain(t, 0)), sg=7001, flip=1)
if not FAR: k.grid(roof[::2, ::1] - (0, .03, 0), [[(.03 + .06 * j, .03 + .05 * i) for j in range(nx + 1)] for i in range(len(roof[::2]))], k.swatch('tan'))
if not FAR:
    inside(k, f, [(2, 3, 0, 1, 1), (4, 5, 0, 1, 1), (6, 7, 0, 1, 2)]); flipdoor(); k.part = 'body'
for a, c in zip((AF, AR), cut): house(k, P, C, c, a, .175, .50)
# headlamps: a painted barrel, a rim, a domed glass
def lens(t):
    q = np.hypot(t.U - .11, t.V - .11); t.col('#dfe3e4', np.ones_like(q), .06, 0, .35); t.c *= (.62 + .38 * np.clip(q / .085, 0, 1) ** 1.5)[..., None]; line(t, np.mod(t.U + .004, .012) - .006, .0018, .5, .28, q < .092); t.col('#f4f6f6', t.disc(.11, .135, .030) * .8, .05); t.col('#b7babb', t.aa(q - .094), .2, 0, .9)
def lathe2(prof, mat, ch=None, n=20): k.lathe(mat, prof, HL, (-math.pi / 2 + tilt, 0, 0), n if not FAR else 8, ch=ch)
lathe2([(.128, -.30), (.126, -.05), (.123, .0), (.116, .012), (.108, .010)], 'paint'); k.chart('lens', .22, .22, 'lens', None if FAR else lens, 900); lathe2([(.108, .010), (.103, .014)], 'chrome'); lathe2([(.103, .012), (.075, .028), (.04, .036), (0, .038)], None, 'lens')
# wing: a tray on a skirt
def tray(): 
    o = [(0, 1.36), (.40, 1.36), (.56, 1.42), (.615, 1.58), (.632, 1.80), (.63, 1.97), (.54, 2.055), (.30, 2.10), (0, 2.115)]; o = o if not FAR else o[::2]; top = lambda x, z: .905 + .035 * sm((z - 1.75) / .35) - .0 * x; dn = lambda x, z: net.at(float(np.interp(z, net.N[:, 7, 2], np.arange(net.nu + 1))), 5 + 2 * (1 - min(1, x / max(.05, net.at(float(np.interp(z, net.N[:, 5, 2], np.arange(net.nu + 1))), 5)[0][0]))))[0][1] - .02
    c = lambda s, dy, lip=0: [(x * s, top(x, z) + dy, 1.74 + (z - 1.74) * s) for x, z in o]; m = k.mark()
    strip(k, 'rubber', c(.95, -.055), c(1, -.03)); strip(k, 'rubber', c(1, -.03), c(1.0, .008)); k.aim(m, (0, .87, 1.74), 1); m = k.mark(); strip(k, 'rubber', c(1.0, .008), c(.93, .010)); strip(k, 'rubber', c(.93, .010), c(.90, -.016)); k.aim(m, (0, 9, 1.74)); m = k.mark(); mid = [(0, top(0, z) - .016, 1.74 + (z - 1.74) * .90) for x, z in o]; strip(k, 'paint', c(.90, -.016), mid); k.aim(m, (0, 9, 1.74))
    foot = [(x * .90, max(.60, dn(x * .90, min(1.95, 1.72 + (z - 1.74) * .64))), min(1.95, 1.72 + (z - 1.74) * .64)) for x, z in o]; m = k.mark(); strip(k, 'paint', foot, c(.95, -.055)); k.aim(m, (0, .85, 1.7), 1)
    if not FAR: [k.box('black', (.36, .006, .012), (.18, .892, z), skip='x-y-') for z in np.arange(1.46, 1.74, .028)]
tray()
if not FAR:
    # mirror, handle, wipers, plates, pipes
    k.part = 'door_fr'; m = k.mark(); blob(k, 'paint', np.array([.905, .945, -.44]) - HO, (.205, .125, .13), (0, .15, 0), (8, 12), pw=.8); flatten(k, m, -.405 - HO[2]); k.box('chrome', (.118, .066, .004), np.array([.905, .945, -.403]) - HO, skip='z-'); k.tube('paint', [np.array(q) - HO for q in ((.725, .885, -.42), (.80, .905, -.43), (.86, .93, -.44))], .024, 6); k.box('black', (.03, .024, .13), np.array([.822, .752, .27]) - HO, (0, 0, .3), .008); k.box('paint', (.012, .05, .16), np.array([.826, .745, .27]) - HO, (0, 0, .15), .005); k.part = 'body'
    k.cyl('chrome', .036, .16, (.47, .235, 2.03), (math.pi / 2, 0, 0), 12); k.cyl('void', .030, .162, (.47, .235, 2.032), (math.pi / 2, 0, 0), 12)
    k.box('black', (.07, .06, .05), (.30, .40, 2.115), (0, 0, 0), .015)
    # floor, tunnel, back seats, dash (right half)
    fl = .20; k.box('carpet', (.76, .02, 1.75), (.38, fl, -.15), skip='x-y-'); k.box('carpet', (.17, .24, 1.35), (.045, fl + .10, -.10), bev=.03, skip='x-y-'); k.box('carpet', (.02, .46, .34), (.49, .43, -1.03)); k.box('carpet', (.30, .46, .02), (.64, .43, -0.882)); k.box('carpet', (.50, .50, .03), (.25, .42, -1.0), (.35, 0, 0)); k.box('trimin', (.05, .16, 1.25), (.765, .24, -.23), skip='y-')
    k.box('seat', (.36, .10, .34), (.33, .50, .66), (.1, 0, 0), .03); k.box('seat', (.40, .36, .08), (.33, .70, .88), (.35, 0, 0), .03); k.box('carpet', (.50, .03, .44), (.25, .89, 1.02), skip='x-'); k.box('carpet', (.62, .32, .46), (.33, .33, .74), skip='x-y-')
    k.box('trimin', (.715, .15, .26), (.3075, .81, -.58), (.12, 0, 0), .04, 'x-'); k.box('trimin', (.72, .10, .16), (.32, .69, -.50), (0, 0, 0), .03, 'x-'); k.box('black', (.17, .30, .08), (.045, .56, -.56), (-.2, 0, 0), .02, 'x-'); k.box('carpet', (.60, .02, .20), (.30, .885, -.60), skip='x-')
    k.box('void', (.75, .04, 1.45), (.375, .165, -.12), skip='x-y+'); k.box('void', (.49, .04, .74), (.245, .19, ZF), skip='x-y+'); k.box('void', (.49, .04, .76), (.245, .2, ZR), skip='x-y+'); k.box('void', (.66, .04, .52), (.33, .215, 1.66), skip='x-y+'); k.box('void', (.66, .04, .30), (.33, .20, -1.80), skip='x-y+'); k.cyl('steel', .035, .8, (.4, R, ZF), (0, 0, math.pi / 2), 8, cap=False); k.cyl('steel', .04, .8, (.4, R, ZR), (0, 0, math.pi / 2), 8, cap=False)
else: k.box('void', (.75, .02, 1.45), (.375, .19, -.12), skip='x-y+x+z-z+'); blob(k, 'paint', (.90, .945, -.43), (.19, .125, .13), n=(2, 4))
e = k.mark(); mirror(k, 0, e, {'door_fr': 'door_fl', 'glass_fr': 'glass_fl'})
if not FAR:
    k.O['door_fl'] = k.O['glass_fl'] = HO * (-1, 1, 1)
    for s in (-1, 1): seat(k, s * .355, .455, .06, .47, .56, .36)
    # the driver's instruments: five dials under one hood
    k.box('trimin', (.60, .12, .13), (-.36, .895, -.50), (.18, 0, 0), .05)
    def dial(t): q = np.hypot(t.U - .06, t.V - .06); t.fill('black'); t.col('#8d9092', t.aa(q - .055), .3, 0, .8); [t.col('#e6e6e0', np.clip((.0012 - np.abs((t.U - .06) * math.sin(a) - (t.V - .06) * math.cos(a))) * t.d + .5, 0, 1) * (q > .040) * (q < .050) * ((t.U - .06) * math.cos(a) + (t.V - .06) * math.sin(a) > 0), .5) for a in np.linspace(-.7, 3.84, 13)]; t.col('#d8481c', np.clip((.0016 - np.abs((t.U - .06) * .8 + (t.V - .06) * .6)) * t.d + .5, 0, 1) * (q < .042) * ((t.V - .06) * .8 - (t.U - .06) * .6 > -.01), .4)
    k.chart('dial', .12, .12, 'black', dial, 700); [k.disc('dial', r_, (-.36 + x, .888, -.431), (math.pi / 2 + .12, 0, 0), 14) for x, r_ in ((-.235, .036), (-.125, .045), (0, .056), (.125, .045), (.235, .036))]
    k.tube('black', [(.0, .32, -.18), (.0, .47, -.12)], .009, 5); blob(k, 'black', (0, .49, -.115), (.045, .055, .045), n=(5, 6)); k.box('black', (.16, .055, .03), (0, 1.185, -.14), (.1, 0, 0), .012)
    def plate(t): t.fill('white'); t.col('#1f3f7a', t.rect(.004, .004, .045, t.h - .004, .004), .35); t.text('TWN', .024, .03, .020, '#f0f0ea', 'cond'); t.text('T · 964 H', .28, t.h / 2, .078, '#17181a', 'cond'); t.col('#17181a', 1 - t.rect(.004, .004, t.w - .004, t.h - .004, .006), .4)
    pl = k.chart('plate', .52, .11, 'white', plate, 700); k.box('white', (.52, .11, .012), (0, .345, -2.132), face={'z-': pl}); k.box('white', (.52, .11, .012), (0, .385, 2.132), face={'z+': pl})
    wipers(k, WS, (-.52, -.02), L=.42)
else: k.box('white', (.52, .11, .012), (0, .345, -2.132), skip='z+x-x+y-y+'); k.box('white', (.52, .11, .012), (0, .385, 2.132), skip='z-x-x+y-y+')
# ---- wheels: five broad spokes in a polished lip
RIM = .234
def rim(t):
    x, y = t.U - .24, t.V - .24; q = np.hypot(x, y); a = np.arctan2(x, y); s = np.mod(a / (2 * math.pi / 5) + .5, 1) - .5; t.fill('silver'); t.col('#c4c6c8', t.aa(q - .200), .14, 0, .95)
    w = np.interp(q, [.0, .07, .10, .15, .185, .20], [0, 0, .20, .275, .30, .27]); d = (np.abs(s) - (.5 - w)) * q * 1.25; hol = t.aa(np.minimum(np.minimum(d, .186 - q), q - .078)); t.col('#0c0c0d', hol, .85, 0, 0); e = np.clip(1 - np.abs(np.minimum(np.minimum(d, .186 - q), q - .078)) / .006, 0, 1); t.z -= 5 * np.clip(np.minimum(np.minimum(d, .186 - q), q - .078) / .008, 0, 1); t.c *= (1 - .15 * e)[..., None]
    [t.col('#d6d8da', t.disc(.24 + .191 * math.cos(b), .24 + .191 * math.sin(b), .0035), .25, 0, .9) for b in np.linspace(0, 2 * math.pi, 41)[:-1]]; [(t.col('#3b3d3f', t.disc(.24 + .062 * math.sin(b + math.pi / 5 * 0), .24 + .062 * math.cos(b), .0105), .5, 0, .5), t.col('#aeb0b2', t.disc(.24 + .062 * math.sin(b), .24 + .062 * math.cos(b), .006), .3, 0, .8)) for b in np.linspace(0, 2 * math.pi, 6)[:-1]]
    t.col('#8f9193', t.disc(.24, .24, .033), .35, 0, .6); line(t, q - .034, .003); line(t, q - .197, .004); t.col('#2a2b2d', t.disc(.24, .24, .012), .4, 0, .2); g = np.clip(t.n(.1, 3) - .45, 0, 1) * .35; t.c = t.c * (1 - g[..., None]) + srgb('#4b4238') * g[..., None]
k.chart('rim', .48, .48, 'silver', rim if not FAR else None, 520)
def wheel(nm, w):
    k.part = 'wheel_' + nm if not FAR else 'body'; m = k.mark(); n = 10 if FAR else 25; h = w / 2; tyre(k, R, w, RIM, 10 if FAR else 24)
    if FAR: turn(k, [(RIM, h - .015), (0, h - .035)], ch='rim', n=10); return m
    lipd = .05 if nm[0] == 'r' else .028; x0 = h - .006; turn(k, [(RIM, x0), (.226, x0 + .002), (.214, x0 - .008), (.200, x0 - lipd)], ch='rim', n=n)
    # the face: spokes stand, the openings between them lie deep
    N5 = 40; T_ = np.linspace(0, 2 * math.pi, N5 + 1); rr = [.200, .187, .182, .150, .110, .083, .076, .034, .0]
    def hx(r, th):
        s = (th / (2 * math.pi / 5) + .5) % 1 - .5; w_ = np.interp(r, [.0, .07, .10, .15, .185, .20], [0, 0, .20, .275, .30, .27]); op = abs(s) > .5 - w_ + .015 and .079 < r < .186; dome = -.012 * (r / .2) ** 2 * 0 + np.interp(r, [0, .034, .08, .2], [.010, .008, .0, -.002]); return x0 - lipd + dome - (.055 if op else 0)
    G = [[(hx(r, t), r * math.cos(t), -r * math.sin(t)) for t in T_] for r in rr]; m2 = k.mark(); k.grid(G, [[(.24 + r * math.sin(t), .24 + r * math.cos(t)) for t in T_] for r in rr], 'rim'); k.aim(m2, (9, 0, 0)); return m
for nm, z, x, w in (('fr', ZF, .752, .205), ('rr', ZR, .742, .265)):
    k.O['wheel_' + nm] = (x, R, z); m = wheel(nm, w); e = k.mark()
    if FAR: k.F[m:e] = [(p, P_ + (x, R, z), U_, c_, g_) for p, P_, U_, c_, g_ in k.F[m:e]]
    k.O['wheel_' + nm[0] + 'l'] = (-x, R, z); mirror(k, m, e, {'wheel_' + nm: 'wheel_' + nm[0] + 'l'})
if __name__ == '__main__':
    OUT = sys.argv[1]; info = dict(size=[1.775, 1.31, 4.25], wheelR=R, wheelPos=[list(k.O['wheel_' + n]) for n in ('fl', 'fr', 'rl', 'rr')])
    print({p: k.tris(p) for p in dict.fromkeys(f_[0] for f_ in k.F)}, len(k.F))
    if FAR: from far import far; far(k, sys.argv[3], 'p964', OUT, 512, info=info, start=.05, reach=.3)
    else: parts = k.save(OUT, 2048); write(OUT, 'p964', parts, origin={'body': [0, 0, 0], **{a: list(b) for a, b in k.O.items() if not a.startswith('glass')}}, inBuilt=1, doorL=1.27, open='doors swing about y at their origin; glass_xx moves with door_xx', **info)
