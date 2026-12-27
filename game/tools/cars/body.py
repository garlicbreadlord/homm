"""One builder for cars that are described by a table (bmw.py, ipace.py, miata.py). The right half is made and mirrored.
A car is a dict; see bmw.py for what goes in it. Lines of a cross section: lip, low, middle, high, crown, foot of the cabin, half way, centre."""
import sys, math
import numpy as np
from scipy.interpolate import PchipInterpolator
import kit
from kit import Kit, write, srgb
from shell import *
from fit import *
import fit
kit.MATS.update(trimin=('#26262a', .78, 0, 0, .06, .3), seat=('#2b2a2c', .6, 0, 0, .06, .25), jamb=('#0e0e0f', .7, 0, 0, .03, 0), paintedge=('#c9c9c9', .4, 0, 1, .03, 0), paint=('#dedede', .20, 0, 1, .015, 0), carpet=('#1d1d20', .95, 0, 0, .12, .6), tan=('#8d7657', .7, 0, 0, .05, .2), grey=('#8b8a86', .8, 0, 0, .05, .2), silver=('#a9abad', .30, .75, 0, .03, 0), cloth=('#17171a', .92, 0, 0, .10, .5), lampred=('#7d0f0f', .12, 0, 0, .01, 0), lampwhite=('#cfd3d4', .10, 0, 0, .01, 0), lampamber=('#c8620f', .12, 0, 0, .01, 0))
sm = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))
def fascia(xs, plan, mid, end, rear=0): # stations across the nose or the tail. plan: [(x, z)] seen from above; mid, end: six (height, how far back) at the middle and at the corner
    X0 = max(xs); pz = lambda x: float(PchipInterpolator(*zip(*plan))(x)); s = -1 if rear else 1; O = []
    for x in xs:
        a = (x / X0) ** 2; L = [(m[0] + (e[0] - m[0]) * a, m[1] + (e[1] - m[1]) * a) for m, e in zip(mid, end)]; z = pz(x); l = [(x * (1 - .06 * (i == 0)), y, s * d) for i, (y, d) in enumerate(L)]
        yh = lambda q: mid[5][0] + (end[5][0] - mid[5][0]) * (q / X0) ** 2; dh = lambda q: mid[5][1] + (end[5][1] - mid[5][1]) * (q / X0) ** 2
        O.append((z, l + [(x * .5, yh(x * .5), pz(x * .5) - z + s * dh(x * .5)), (0, mid[5][0], pz(0) - z + s * mid[5][1])]))
    return O[::-1] if rear else O
def face(net, x, y, rear=0): # the point of the nose (or the tail) in front of x, y
    U = np.linspace(net.nu - 5, net.nu, 81) if rear else np.linspace(0, 5, 81); t = np.linspace(0, 5, 101); Q = np.array([net.at(u, t) for u in U]).reshape(-1, 3); return Q[np.argmin((Q[:, 0] - x) ** 2 + (Q[:, 1] - y) ** 2)]
def lamp(c, x, y, r, tilt=0., rear=0, ring='chrome', glass='lens', out=.004, back=.03, dome=1.): # a round lamp: rim and domed glass
    k = c['k']; p = face(c['net'], x, y, rear); at = (x, y, p[2]); R_ = (math.pi / 2 - tilt if rear else -math.pi / 2 + tilt, 0, 0); n = 18 if not c['FAR'] else 8
    if 'lens' not in k.ch and glass == 'lens': k.chart('lens', .22, .22, 'lens', None if c['FAR'] else lenspaint, 900)
    k.lathe(ring, [(r + .006, -back), (r + .006, out), (r - .003, out + .002)], at, R_, n); q = r / .1 * dome
    if glass == 'lens': k.lathe(None, [(r - .003, out), (r * .72, out + .010 * q), (r * .38, out + .016 * q), (0, out + .018 * q)], at, R_, n, ch='lens')
    else: k.lathe(glass, [(r - .003, out), (r * .72, out + .010 * q), (0, out + .014 * q)], at, R_, n)
def lenspaint(t):
    q = np.hypot(t.U - .11, t.V - .11); t.col('#dfe3e4', np.ones_like(q), .06, 0, .35); t.c *= (.62 + .38 * np.clip(q / .085, 0, 1) ** 1.5)[..., None]; line(t, np.mod(t.U + .004, .012) - .006, .0018, .5, .28, q < .092); t.c *= (.72 + .40 * np.clip((t.V - .03) / .15, 0, 1))[..., None]; t.col('#6d7274', t.aa(.022 - q) * .7, .1, 0, .5); t.col('#8b8f91', t.aa(q - .092), .2, 0, .8)
def kidney(c, x0, x1, y0, y1, mat='chrome', rad=.007, slope=0., r=.016): # a chrome frame on the nose; slope: how the sides lean
    k = c['k']; q = [(x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1 + slope, y1 - r), (x1 + slope - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r)]; P = [face(c['net'], x, y) - (0, 0, .004) for x, y in q]; P = [np.array([a[0], a[1], p[2]]) for a, p in zip(q, P)]; k.tube(mat, P + P[:2], rad, 4, cap=False)
def way(t, a, b, pts, w=.0045, where=None, **q): # a gap along a broken line through pts, in the two coordinates a and b
    d = np.full(a.shape, 9.)
    for p, r in zip(pts, pts[1:]):
        p, r = np.array(p, float), np.array(r, float); e = r - p; f = np.clip(((a - p[0]) * e[0] + (b - p[1]) * e[1]) / max(e @ e, 1e-9), 0, 1); d = np.minimum(d, np.hypot(a - p[0] - f * e[0], b - p[1] - f * e[1]))
    line(t, d, w, where=where, **q)
def lit(t, m, c, rough=.1, met=0, rib=0, axis=None): # a lamp glass: colour with fine ribs
    t.col(c, m, rough, 0, met)
    if rib: t.c *= (1 - .22 * m * (np.sin((t.X if axis is None else axis) * rib) * .5 + .5))[..., None]
def rimpaint(D):
    def f(t):
        x, y = t.U - .24, t.V - .24; q = np.hypot(x, y); a = np.arctan2(x, y); t.fill('silver'); t.col(D.get('rimc', '#b4b6b8'), np.ones_like(q), D.get('rimr', .28), 0, .75); r1 = D['rim']; t.col('#c6c8ca', t.aa(q - r1 + .020) * D.get('lip', 1), .14, 0, .95); h = D['hole'](q, a); m = t.aa(h); t.col('#0c0c0d', m, .85, 0, 0); t.z -= 5 * np.clip(h / .008, 0, 1); t.c *= (1 - .3 * np.clip(1 - np.abs(h) / .004, 0, 1) * (1 - m))[..., None]
        nb = D.get('bolts', 5); [(t.col('#3b3d3f', t.disc(.24 + .054 * math.sin(b), .24 + .054 * math.cos(b), .010), .5, 0, .5), t.col('#a0a2a4', t.disc(.24 + .054 * math.sin(b), .24 + .054 * math.cos(b), .006), .3, 0, .8)) for b in np.linspace(0, 2 * math.pi, nb + 1)[:-1]]
        t.col('#8f9193', t.disc(.24, .24, .030), .35, 0, .6); line(t, q - .031, .003); line(t, q - r1 + .020, .003); t.col('#1f2022', t.disc(.24, .24, .022), .4, 0, .2); g = np.clip(t.n(.1, 3) - .45, 0, 1) * .3; t.c = t.c * (1 - g[..., None]) + srgb('#4b4238') * g[..., None]
    return f
def dialpaint(t):
    q = np.hypot(t.U - .06, t.V - .06); t.fill('black'); t.col('#8d9092', t.aa(q - .056), .3, 0, .8); [t.col('#e6e6e0', np.clip((.0012 - np.abs((t.U - .06) * math.sin(a) - (t.V - .06) * math.cos(a))) * t.d + .5, 0, 1) * (q > .042) * (q < .052) * ((t.U - .06) * math.cos(a) + (t.V - .06) * math.sin(a) > 0), .5) for a in np.linspace(-.7, 3.84, 13)]; t.col('#d8481c', np.clip((.0016 - np.abs((t.U - .06) * .8 + (t.V - .06) * .6)) * t.d + .5, 0, 1) * (q < .042) * ((t.V - .06) * .8 - (t.U - .06) * .6 > -.01), .4)
def build(D, OUT, FAR=False, near=None):
    fit.LIGHT[0] = FAR; nm = D['name']; k = Kit(nm + '_far' if FAR else nm, 300 if not FAR else 90, .5 if not FAR else .2); R, ZF, ZR = D['R'], D['ZF'], D['ZR']; W2 = D['size'][0] / 2; N = D['st']; AF, AR = Arch(ZF, R, D['arch'][0]), Arch(ZR, R, D['arch'][1]); own = D.get('bend')
    def bend(x, y, z):
        for a, h in ((AF, D['lipout'][0]), (AR, D['lipout'][1])):
            d = math.hypot(z - a.z, max(y - a.y, 0)) - a.r
            if -.03 < d < .10 and x > .5: x += h * sm(1 - max(d, 0) / .10) * sm((a.y + a.r + .16 - y) / .1)
        return own(x, y, z) if own else (x, y, z)
    net = Net(N, bend); zs = net.N[:, 2, 2]; S = lambda z: int(np.argmin(np.abs(zs - z))); tS = D.get('tS', 3.0); open_ = D.get('open')
    # columns: every station, halves where they lie far apart
    us = []
    for i in range(net.nu + 1):
        us.append(i)
        if i < net.nu and not FAR:
            d = np.linalg.norm(net.N[i + 1] - net.N[i], axis=1).max(); n = 3 if d > .42 else 2 if d > .09 else 1; us += [i + j / n for j in range(1, n)]
    rows = D.get('rows', [0, .5, 1, 1.5, 2, 2.5, 3, 3.33, 3.67, 4, 4.33, 4.67, 5, 5.5, 6, 6.5, 7]); na = 12
    if FAR: rows = [0, 1, 2, 3, 4, 5, 7]; na = 6
    C, cut = columns(net, us, (AF, AR), na, tS); P = surface(net, C, rows, tS); cu = np.array([c[0] for c in C]); uz = lambda z: float(np.interp(z, zs, np.arange(net.nu + 1))); near_ = lambda z: int(np.argmin(np.abs(cu - uz(z)))); id0, id1 = rows.index(1), rows.index(5)
    ds = [(near_(a), near_(b)) for a, b in D['doors']]; jc0, jc1 = near_(D['hole_'][0]), near_(D['hole_'][1]); names = ['fr', 'rr']; mids = {a: b for n in names[:len(ds)] for a, b in ((f'door_{n}', f'door_{n[0]}l'), (f'glass_{n}', f'glass_{n[0]}l'))}
    HO = [np.array([P[id0 + 3][a][0] - .03, 0, P[id0 + 3][a][2]]) for a, b in ds]; k.O.update({f'{q}_{n}': o for n, o in zip(names, HO) for q in ('door', 'glass')})
    def paint(t):
        X, Y, Z = t.X, t.Y, t.Z; D['paint'](t, net)
        for a, b in ds: o = [(p[2], p[1]) for p in outline(P, id0, id1, a, b)]; n = b - a; way(t, Z, Y, o[n:n + id1 - id0 + 1] if 0 else o + o[:1], .006, where=(X > W2 * .72) & (Y < P[id1][a:b + 1, 1].max() - .012))
        for a_ in (AF, AR): d = np.hypot(Z - a_.z, np.maximum(Y - a_.y, 0)) - a_.r; t.c *= (1 - .5 * np.clip(1 - np.abs(d) / .006, 0, 1) * (X > .5))[..., None]
        q = np.array(B, float); f0 = np.interp(X, q[:4, 0], q[:4, 2]); f1 = np.interp(X, q[6:, 0][::-1], q[6:, 2][::-1]) if not open_ else q[6, 2]; t.col('#151517', t.aa(np.minimum(np.minimum(Z - f0 - .015, f1 - .015 - .07 * sm((X - .42) / .14) - Z), np.interp(Z, q[3:7, 2], q[3:7, 0]) - .02 - X)) * (Y > q[:, 1].min() - .06), .85, 0); grain(t, D.get('dirt', .35))
    xy = lambda z: (lambda p: (p[0], p[1] - .003, p[2]))(net.at(float(np.interp(z, net.N[:, 5, 2], np.arange(net.nu + 1))), 5)[0]); B, T = [xy(b) if isinstance(b, (int, float)) else b for b in D['base']], D['top']
    skip = lambda i, j: (id0 <= i < id1 and any(a <= j < b for a, b in ds)) or (i >= id1 and jc0 <= j < jc1); UV = patch(k, 'shell', P, 'paint', None if FAR else paint, (lambda i, j: i >= id1 and jc0 <= j < jc1) if FAR else skip, flip=1)
    # the cabin
    f = ring(B, T, D.get('bulge', .022)); nseg = len(B) - 1; A = D.get('aim', 0)
    def wall(us, vs, key='walls', mat='paint'): q = np.array([[f(u, v) for u in us] for v in vs]); k.grid(q, flatuv(q) + .004, k.chart(key, .9, .9, mat), 7001, flip=1)
    def sw(us, vs, mat): q = np.array([[f(u, v) for u in us] for v in vs]); k.grid(q, [[(.05 + .4 * j / len(us), .1 + .05 * i) for j in range(len(us))] for i in range(len(vs))], k.swatch(mat), 7001 if mat == 'paint' else None, flip=1)
    n6 = 6 if not FAR else 2; FU = np.linspace(0, 2, n6 + 1); RU = np.linspace(7, 9, n6 + 1); four = len(ds) > 1; edge = D.get('header', 'paint')
    if open_: # a roadster: the windscreen in its frame, the edge of the side windows, and what is behind the seats
        if FAR: wall(FU, (0, 1), 'wf'); wall([2, 3], (0, 1), 'wa')
        else:
            window(k, f, 0, 2, .02, .95, 6, 4, w=.018, ends=(0, 1)); wall([2, 2.5, 3], (0, .33, .67, 1), mat=edge); sw(FU, (0, .02), 'black'); sw(FU, (.95, 1), edge); inside(k, f, [(0, 2, .94, 1.0, 5), (2, 3, 0, 1, 1)], d=.030); m = k.mark(); top = [f(u, 1.) for u in [*FU, 2.5, 3]]; c = np.array([0, .7, .1]); strip(k, edge, top, [p + .030 * (c - p) / np.linalg.norm(c - p) for p in top]); k.aim(m, (0, 9, -.3)); m = k.mark(); e = [f(3, v) for v in (0, .33, .67, 1)]; strip(k, edge, e, [p + .030 * (c - p) / np.linalg.norm(c - p) for p in e]); k.aim(m, (.6, .9, 9))
    elif FAR: wall(FU, (0, 1), 'wf'); wall([2, 3], (0, 1), 'wa'); wall([3, 4, 6], (0, 1), 'ws'); wall([6, 7], (0, 1), 'wc'); wall(RU, (0, 1), 'wr')
    else:
        window(k, f, 0, 2, .02, .965, 6, 4, w=.020, ends=(0, 1)); window(k, f, 7, 9, .04, .95, 6, 3, w=.020, ends=(1, 0)); wall([2, 2.5, 3], (0, .33, .67, 1)); wall([6, 6.33, 6.67, 7], (0, .25, .5, .75, 1)); SU = [2, 2.5, 3, 3.25, 3.5, 3.75, 4, 5, 5.25, 5.5, 5.75, 6, 6.33, 6.67, 7]; sw(FU, (0, .02), 'black'); sw(FU, (.965, 1), 'paint'); sw(RU, (0, .04), 'black'); sw(RU, (.95, 1), 'paint'); sw(SU, (.955, 1), 'paint'); sw([3, 3.5, 4, 5, 5.5, 6], (0, .015), 'black'); sw([4, 4.5, 5], (.015, .25, .5, .75, .955), 'black')
        for u0, u1, i in ((3, 4, 0), (5, 6, 1)):
            if i < len(ds): window(k, f, u0, u1, .015, .955, 4, 3, 'door_' + names[i], 'glass_' + names[i], HO[i], w=.020)
            else: window(k, f, u0, u1, .015, .955, 4, 3, w=.018)
        for g in D.get('onglass', []): # bars and corners on the panes: (door, u0, u1, [(c, v)...], colour)
            i, u0, u1, q, mat = g; O = HO[i] if i < len(ds) else np.zeros(3); k.part = 'door_' + names[i] if i < len(ds) else 'body'; pts = []
            for c, v in q: p = f(u0 + (u1 - u0) * c, v); o = p - (0, .7, .1); o[1] *= .3; pts.append(p + .004 * o / np.linalg.norm(o) - O)
            m = k.mark(); k.grid([[pts[0], pts[1]], [pts[3], pts[2]]], [[(.1, .1), (.2, .1)], [(.1, .2), (.2, .2)]], k.swatch(mat)); k.aim(m, (-O[0], .9, .1 - O[2]), 1); k.part = 'body'
    if not open_:
        US = [2, 2.5, 3, 3.25, 3.5, 3.75, 4, 5, 5.25, 5.5, 5.75, 6, 6.33, 6.67, 7] if not FAR else [2, 3, 4, 6, 7]; ms = PchipInterpolator(*zip(*D['roof'])); z0, z1 = D['roof'][0][0], D['roof'][-1][0]; rail = [f(u, 1.) for u in US]; mid = [(0, float(ms(z)), z) for z in np.linspace(z0, z1, len(US))]; mid[0] = tuple(f(0, 1.)); mid[-1] = tuple(f(9, 1.)); roof = coons([f(u, 1.) for u in FU], [f(u, 1.) for u in RU[::-1]], mid, rail); patch(k, 'roof', roof, 'paint', None if FAR else (lambda t: (D['roofpaint'](t) if 'roofpaint' in D else 0, grain(t, 0))), sg=7001, flip=1)
        if not FAR: k.grid(roof[::2, ::1] - (0, .03, 0), [[(.03 + .06 * j, .03 + .05 * i) for j in range(len(FU))] for i in range(len(roof[::2]))], k.swatch(D.get('lining', 'grey'))); inside(k, f, [(2, 3, 0, 1, 1), (4, 5, 0, 1, 1), (6, 7, 0, 1, 2)])
    if not FAR:
        cab = lambda t: (t.col(D.get('cardc', '#1a1a1d'), t.aa(-box2(t.Z, t.Y, *[(lambda a, b: (a + .08, b - .10))(t.Z.min(), t.Z.max())][0], .30, .44, .02)), .8), t.col('#3c3c40', t.aa(-box2(t.Z, t.Y, *[(lambda a, b: (a + .12, b - .14))(t.Z.min(), t.Z.max())][0], .60, .655, .02)), .55), line(t, t.Y - .72, .006), t.col('#9a9c9e', t.aa(-box2(t.Z, t.Y, *[(lambda a, b: (a + .20, a + .32))(t.Z.min(), t.Z.max())][0], .675, .70, .01)), .3, 0, .8))
        for i, (a, b) in enumerate(ds):
            n0 = k.mark(); O = HO[i]; door(k, P, UV, 'shell', id0, id1, a, b, O, card=None if i else cab)
            if i: k.F[n0:] = [('door_rr' if q[0] == 'door_fr' else q[0], *q[1:]) for q in k.F[n0:]]
            if open_: # frameless glass, wound down but for its edge
                y = P[id1][a:b + 1] - O; w0, w1 = 2, b - a - 1; k.part = 'glass_fr'; e = np.array([y[j] + (-.030, -.01, 0) for j in range(w0, w1 + 1)]); m = k.mark(); k.grid([e, e + (-.010, .045, 0)], [[(.05 + .4 * j / len(e), .05) for j in range(len(e))], [(.05 + .4 * j / len(e), .1) for j in range(len(e))]], k.swatch('glassdark'), flip=1); m = k.mark(); I = np.array([y[j] for j in range(b - a + 1)]); k.part = 'door_fr'; strip(k, 'black', I + (0, .001, 0), I + (-.058, .004, 0)); k.aim(m, (0, 9, .4))
            else: m = k.mark(); I = np.array([P[id1][j] - O for j in range(a, b + 1) if P[id1][j][2] > B[3][2] - .06]); k.part = 'door_' + names[i]; strip(k, 'black', I + (.001, -.012, 0), I + (-.02, .010, 0)); k.aim(m, I.mean(0) + (.5, .5, 0))
        k.part = 'body'
    for a, c in zip((AF, AR), cut): house(k, P, C, c, a, D.get('sill', .19), .50)
    ctx = dict(k=k, net=net, P=P, f=f, FAR=FAR, HO=HO, D=D, R=R); D['outside'](ctx)
    y0, L0, L1 = D.get('floor', .21), D['size'][2] * -.5 + .12, D['size'][2] * .5 - .12
    if not FAR:
        # mirrors and handles
        mx, my, mz = D['mirror']; O = HO[0]; k.part = 'door_fr'; m = k.mark(); mc = D.get('mirrorc', 'paint'); blob(k, mc, np.array([mx, my, mz]) - O, D.get('mirrors', (.20, .125, .13)), (0, .15, 0), (8, 12), pw=.72); flatten(k, m, mz + .035 - O[2]); k.box('chrome', (.125, .07, .004), np.array([mx, my, mz + .037]) - O, skip='z-'); k.tube(mc, [np.array(q) - O for q in ((mx - .16, my - .055, mz + .02), (mx - .10, my - .04, mz + .01), (mx - .04, my - .01, mz))], .022, 6)
        for i, (y, z) in enumerate(D['handles']): x = net.side(z, y, (1, 5))[0]; k.part = 'door_' + names[i]; O = HO[i]; k.box(D.get('handlec', 'black'), (.022, .030, .15), np.array([x + .004, y, z]) - O, (0, 0, .1), .007)
        k.part = 'body'; inner(k, D)
    else:
        k.box('void', (.75, .02, 1.6), (.375, y0 - .01, 0), skip='x-y+x+z-z+'); mx, my, mz = D['mirror']; blob(k, D.get('mirrorc', 'paint'), (mx, my, mz), D.get('mirrors', (.20, .125, .13)), n=(2, 4))
    e = k.mark(); mirror(k, 0, e, mids)
    if not FAR:
        for n, o in zip(names, HO): k.O[f'door_{n[0]}l'] = k.O[f'glass_{n[0]}l'] = o * (-1, 1, 1)
        driver(k, D); D.get('whole', lambda c: 0)(ctx)
        if not open_: wipers(k, f, D.get('wipers', (-.56, -.04)), L=D.get('wiperL', .48))
        else: wipers(k, f, (-.50, -.02), L=.42)
        tag = D['plate']
        def plate(t): t.fill('white'); t.col('#1f3f7a', t.rect(.004, .004, .045, t.h - .004, .004), .35); t.text('TWN', .024, .03, .020, '#f0f0ea', 'cond'); t.text(tag[0], .28, t.h / 2, .078, '#17181a', 'cond'); t.col('#17181a', 1 - t.rect(.004, .004, t.w - .004, t.h - .004, .006), .4)
        pl = k.chart('plate', .52, .11, 'white', plate, 700)
        if tag[1]: k.box('white', (.52, .11, .012), tag[1], face={'z-': pl})
        k.box('white', (.52, .11, .012), tag[2], face={'z+': pl})
    else:
        D.get('whole', lambda c: 0)(ctx)
        if D['plate'][1]: k.box('white', (.52, .11, .012), D['plate'][1], skip='z+x-x+y-y+')
        k.box('white', (.52, .11, .012), D['plate'][2], skip='z-x-x+y-y+')
    # wheels
    k.chart('rim', .48, .48, 'silver', rimpaint(D) if not FAR else None, 520); RIM = D['rim']
    for wn, z, x, w in (('fr', ZF, D['track'][0], D['tw'][0]), ('rr', ZR, D['track'][1], D['tw'][1])):
        k.O['wheel_' + wn] = (x, R, z); k.part = 'wheel_' + wn if not FAR else 'body'; m = k.mark(); h = w / 2; tyre(k, R, w, RIM + .010, 10 if FAR else 24); rs = D.get('rimrows', [0, .034, .075, .11, .15, RIM - .035, RIM - .025])
        if FAR: turn(k, [(RIM + .010, h - .015), (0, h - .035)], ch='rim', n=10)
        else:
            dish = D.get('dish', .02); x0 = h - .006; turn(k, [(RIM + .010, x0), (RIM + .002, x0 + .002), (RIM - .010, x0 - .006), (RIM - .020, x0 - dish)], ch='rim', n=24); T_ = np.linspace(0, 2 * math.pi, D.get('rimn', 40) + 1); rr = [RIM - .020, *rs[::-1]]; hx = lambda r, th: x0 - dish + np.interp(r, [0, .034, .08, RIM], [.010, .008, .0, -.002]) - (D.get('deep', .05) if D['hole'](np.array(r), np.array(th)) > .003 else 0)
            G = [[(hx(r, t), r * math.cos(t), -r * math.sin(t)) for t in T_] for r in rr]; m2 = k.mark(); k.grid(G, [[(.24 + r * math.sin(t), .24 + r * math.cos(t)) for t in T_] for r in rr], 'rim'); k.aim(m2, (9, 0, 0))
        e = k.mark()
        if FAR: k.F[m:e] = [(p, P_ + (x, R, z), U_, c_, g_) for p, P_, U_, c_, g_ in k.F[m:e]]
        k.O['wheel_' + wn[0] + 'l'] = (-x, R, z); mirror(k, m, e, {'wheel_' + wn: 'wheel_' + wn[0] + 'l'})
    info = dict(size=D['size'], wheelR=R, wheelPos=[list(k.O['wheel_' + n]) for n in ('fl', 'fr', 'rl', 'rr')]); print({p: k.tris(p) for p in dict.fromkeys(f_[0] for f_ in k.F)}, len(k.F))
    if FAR: from far import far; far(k, near, nm, OUT, 512, info=info, start=.05, reach=.3)
    else: parts = k.save(OUT, 2048); write(OUT, nm, parts, origin={'body': [0, 0, 0], **{a: list(map(float, b)) for a, b in k.O.items() if not a.startswith('glass')}}, inBuilt=1, small=1, doorL=float(D['doors'][0][1] - D['doors'][0][0]), open='doors swing about y at their origin; glass_xx moves with door_xx', **info)
def inner(k, D): # floor, tunnel, dash, back seats: the right half. in: xs, ys, zs seat; yd top of the dash, zd its middle, wd half its width
    q = D['in']; xs, ys, zs, yd, zd, wd = (q[n] for n in ('xs', 'ys', 'zs', 'yd', 'zd', 'wd')); fl = D.get('floor', .21); four = len(D['doors']) > 1; z0, z1 = zd - .36, zs + (.95 if four or D.get('back') else .32); zm = (z0 + z1) / 2; L = z1 - z0; w = D['size'][0] / 2 - .11; m = D.get('incol', 'seat')
    k.box('carpet', (w, .02, L), (w / 2, fl, zm), skip='x-y-'); k.box('carpet', (.17, .24, L - .1), (.045, fl + .10, zm), bev=.03, skip='x-y-'); k.box('trimin', (.05, .16, L), (w - .01, fl + .04, zm), skip='y-'); k.box('carpet', (w, .50, .03), (w / 2, fl + .22, z0 + .02), (.3, 0, 0))
    k.box('trimin', (wd, .15, .28), (wd / 2 - .04, yd - .075, zd), (.12, 0, 0), .04, 'x-'); k.box('trimin', (wd, .10, .18), (wd / 2 - .04, yd - .20, zd + .08), (0, 0, 0), .03, 'x-'); k.box('black', (.17, .30, .08), (.045, yd - .32, zd + .02), (-.2, 0, 0), .02, 'x-'); k.box('carpet', (wd - .06, .02, .30), (wd / 2 - .04, yd - .03, zd - .16), skip='x-')
    if four or D.get('back'):
        zb = zs + (.80 if four else D['back']); wb = w - .10; k.box(m, (wb, .16, .46), (wb / 2, ys - .06, zb), (.08, 0, 0), .04, 'x-'); k.box(m, (wb, .56, .12), (wb / 2, ys + .24, zb + .28), (.32, 0, 0), .04, 'x-'); k.box(m, (.26, .16, .09), (.34, ys + .56, zb + .40), (.3, 0, 0), .035) if four else 0; k.box('carpet', (wb, .30, .50), (wb / 2, ys - .24, zb + .02), skip='x-y-'); k.box('trimin', (.60, .03, .50), (.30, D['shelf'][0], D['shelf'][1]), skip='x-')
    LL = D['size'][2] / 2; k.box('void', (.75, .04, L), (.375, fl - .035, zm), skip='x-y+'); [k.box('void', (.49, .04, .80), (.245, fl - .01, z), skip='x-y+') for z in (D['ZF'], D['ZR'])]; e_, w_ = D.get('under', (.12, .66)); a, b = D['ZR'] + .40, LL - e_; k.box('void', (w_, .04, b - a), (w_ / 2, fl + .02, (a + b) / 2), skip='x-y+'); a, b = -LL + e_, D['ZF'] - .40; k.box('void', (w_, .04, max(.06, b - a)), (w_ / 2, fl, (a + b) / 2), skip='x-y+')
    for z in (D['ZF'], D['ZR']): k.cyl('steel', .038, .8, (.4, D['R'], z), (0, 0, math.pi / 2), 8, cap=False)
def driver(k, D): # seats and instruments, left and right
    q = D['in']; xs, ys, zs, yd, zd = (q[n] for n in ('xs', 'ys', 'zs', 'yd', 'zd'))
    for s in (-1, 1): seat(k, s * xs, ys, zs, .50, q.get('sb', .56), q.get('lean', .36), D.get('incol', 'seat'))
    k.box('trimin', (.44, .13, .15), (-xs, yd + .01, zd + .08), (.18, 0, 0), .05); k.chart('dial', .12, .12, 'black', dialpaint, 700); [k.disc('dial', r_, (-xs + x, yd + .002, zd + .155), (math.pi / 2 + .12, 0, 0), 14) for x, r_ in D.get('dials', ((-.165, .034), (-.07, .056), (.07, .056), (.165, .034)))]
    k.tube('black', [(0, .30, zs - .24), (0, ys + .02, zs - .18)], .009, 5); blob(k, 'black', (0, ys + .04, zs - .175), (.045, .055, .045), n=(5, 6)); k.box('black', (.035, .05, .16), (0, ys - .06, zs + .02), (-.2, 0, 0), .012)
    if 'glassm' in D: k.box('black', (.20, .055, .03), D['glassm'], (.1, 0, 0), .012)
    t = q.get('screen'); t and k.box('void', t[0], t[1], (-.15, 0, 0), .006)
def main(cars):
    a = sys.argv[1:]; D = cars[a[0]](); build(D, a[1], len(a) > 2 and a[2] == 'far', a[3] if len(a) > 3 else None)
