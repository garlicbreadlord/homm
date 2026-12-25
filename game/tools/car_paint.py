#!/usr/bin/env python3
"""Cars that somebody looks after:  python3 -I tools/car_paint.py <folder with the pictures of pack_street.py> <out> [car...]
The pictures from Blender show eight wrecks: dust all over, holes in the paint, rust round every wheel. This paints them again from the
shape of the car (assets/models/street.bin): even paint with a thin film of road dust along the sills and behind the wheels, a little rust at
some arches, black tyres, steel wheels, clean trim. Seams, badges, lamps and wood stay. Changes _c and _r (red: paint, green: roughness, blue: metal)."""
import sys, os, json, struct
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S, OUT = sys.argv[1:3]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'models')
b = open(f'{G}/street.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + n]); D = b[4 + n:]
WEAR = dict(pickup=.55, offroader=.45, boxtruck=.40, wagon=.32, van=.28, hatchback=.25, sedan=.18, sport=.10) # how hard its life is
un = lambda b, s: (lambda a, k: np.stack([np.cumsum(a[i * k:(i + 1) * k], dtype=np.uint8) for i in range(s)], 1))(np.frombuffer(b, np.uint8), len(b) // s)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def part(k):
    p = H['parts'][k]; r = un(D[p['v']:p['v'] + p['n'] * 16], 16).copy(); x = un(D[p['x']:p['x'] + p['i'] * 2], 2).copy().view('<u2').reshape(-1, 3).astype(int)
    return r[:, :6].copy().view('<i2') / 32767 * p['p'], r[:, 6:10].copy().view('<i2') / 32767 * p['u'], r[:, 10:13].astype(np.int8) / 127, x
RNG = np.random.default_rng(7).random(1 << 16)
def noise(P, f): # smooth noise in the space of the car, 0 to 1
    q = P * f + 100; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t); o = 0
    for a in (0, 1):
        for b_ in (0, 1):
            for c in (0, 1): o = o + RNG[((i[:, 0] + a) * 73856093 ^ (i[:, 1] + b_) * 19349663 ^ (i[:, 2] + c) * 83492791) & 65535] * abs(1 - a - t[:, 0]) * abs(1 - b_ - t[:, 1]) * abs(1 - c - t[:, 2])
    return o
def raster(P, U, N, X, w): # where on the car every pixel lies, which way it looks, which island of the picture it belongs to
    lab = np.arange(len(P))
    while 1: # islands: corners joined by triangles
        m = lab[X].min(1); new = lab.copy(); [np.minimum.at(new, X[:, k], m) for k in range(3)]; new = new[new]
        if (new == lab).all(): break
        lab = new
    pos = np.zeros((w, w, 3), np.float32); nor = np.zeros((w, w, 3), np.float32); isl = np.full((w, w), -1); T = np.stack([U[:, 0] * w - .5, (1 - U[:, 1]) * w - .5], 1)
    for t in X:
        q = T[t]; x0, y0 = np.floor(q.min(0) - .5).astype(int); x1, y1 = np.ceil(q.max(0) + .5).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w - 1), min(y1, w - 1)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9: continue
        a = ((q[1, 1] - q[2, 1]) * (gx - q[2, 0]) + (q[2, 0] - q[1, 0]) * (gy - q[2, 1])) / d; c = ((q[2, 1] - q[0, 1]) * (gx - q[2, 0]) + (q[0, 0] - q[2, 0]) * (gy - q[2, 1])) / d; e = 1 - a - c; ok = (a > -.02) & (c > -.02) & (e > -.02)
        W = np.stack([a[ok], c[ok], e[ok]], 1); pos[gy[ok], gx[ok]] = W @ P[t]; nor[gy[ok], gx[ok]] = W @ N[t]; isl[gy[ok], gx[ok]] = lab[t[0]]
    return pos, nor, isl
DUST = np.array([.255, .205, .145]); RUST = np.array([.20, .062, .020])
def paint(car, far):
    n = car + ('_far' if far else ''); C = np.asarray(Image.open(f'{S}/{n}_c.webp').convert('RGB')); w = C.shape[0]; c = lin(C / 255.); R0 = Image.open(f'{S}/{n}_r.webp').convert('RGB'); wr = R0.size[0]; r = np.asarray(R0.resize((w, w), Image.BILINEAR)) / 255.
    P, U, N, X = part(car + ('.far' if far else '.body')); pos, nor, isl = raster(P, U, N, X, w); in_ = isl >= 0; I = H['info'][car]; WR = I['wheelR']; WP = np.array(I['wheelPos']); wear = WEAR[car]
    p = pos[in_]; nn = nor[in_]; q = c[in_]; rr = r[in_].copy(); ids, k = np.unique(isl[in_], return_inverse=True); K = len(ids); count = np.bincount(k)
    lum = q @ [.2126, .7152, .0722]; mx = q.max(1); sat = (mx - q.min(1)) / np.maximum(mx, 1e-4); warm = (q[:, 0] - q[:, 2]) / np.maximum(mx, 1e-4); green = (q[:, 1] - q[:, 2]) / np.maximum(q[:, 0] - q[:, 2], 1e-4)
    frac = np.bincount(k, rr[:, 0] > .75) / count; rusty = sm(.45, .60, warm) * sm(.42, .30, green) * (mx < .45)
    # the wheels: how far from the nearest hub
    d = np.stack([np.hypot(p[:, 1] - a[1], p[:, 2] - a[2]) + 9 * (abs(p[:, 0] - a[0]) > .22) for a in WP], 1); rad = d.min(1) / WR; far_ = np.zeros(K); np.maximum.at(far_, k, rad); wheel = (far_[k] < 1.03); tyre = wheel & (far_[k] > .80)
    lips = np.bincount(k, rusty * (rad > 1.02) * (rad < 1.6)) / count > .12; isp = ((frac > .10) | lips)[k] & ~wheel # the rolled edges of the arches were all rust: they get paint
    dusty = sm(.12, .30, warm) * sm(.92, .70, warm) * sm(.30, .42, green)
    f1, f2, f3 = noise(p, 3.1), noise(p, 11.), noise(p, 37.); out = q.copy()
    # fine dark lines of the picture: seams, gaps, the feet of badges
    L = np.zeros((w, w)); L[in_] = lum; M = in_.astype(float); s = 5 * w / 2048 + 1.5; blur = nd.gaussian_filter(L, s * 2) / np.maximum(nd.gaussian_filter(M, s * 2), 1e-3); line = np.clip(L / np.maximum(blur, 1e-3), 0, 1)[in_]; line = np.where(warm < .15, sm(.30, .80, line), 1)
    low = sm(.62, .20, p[:, 1]); behind = np.max([np.exp(-((p[:, 2] - a[2] - WR * 1.55) / .32) ** 2) for a in WP], 0) * sm(.75, .3, p[:, 1]); up = np.clip(nn[:, 1], 0, 1)
    dust = np.clip((low * .55 + behind * .45) * (.35 + .9 * f1) + (f2 - .5) * .25 * low, 0, 1) * (.25 + .9 * wear) + up * .05 * f1 * wear
    arch = np.min([abs(np.hypot(p[:, 1] - a[1], p[:, 2] - a[2]) / WR - 1.22) for a in WP], 0); edge = sm(.20, .02, arch) + .7 * sm(.30, .22, p[:, 1]); rust = sm(1.02 - .62 * wear, 1.09 - .62 * wear, edge * .45 + f1 * .45 + f2 * .22 + f3 * .16 - .12) * (abs(nn[:, 1]) < .8)
    a = isp; g = .395 * (.30 + .70 * line); base = g[:, None] * np.ones(3); m1 = dust[:, None] * .75; base = base * (1 - m1) + DUST * m1; base = base * (1 - rust[:, None]) + RUST * (.55 + .9 * f3)[:, None] * rust[:, None]
    out[a] = base[a]; rr[a, 0] = ((1 - dust * .75) * (1 - rust))[a]; rr[a, 1] = np.clip(.30 + .05 * f1 + .06 * up * wear + dust * .55 + rust * .5, 0, 1)[a]; rr[a, 2] = .02
    # tyres and wheels
    t = tyre; tread = sm(.90, .99, rad); dd = np.clip((.10 + .35 * f1) * (.3 + wear) * (.4 + .6 * tread), 0, .5)[:, None]; out[t] = (np.array([.020, .020, .021]) * (.75 + .5 * f3)[:, None] * (1 - dd) + DUST * .7 * dd)[t]; rr[t] = np.stack([0 * f1, .86 + 0 * f1, 0 * f1], 1)[t]
    h = wheel & ~tyre; hl = np.clip(lum / np.maximum((np.bincount(k, lum) / count)[k], 1e-3), 0, 1.15); hole = sm(.25, .60, hl); dd = (.10 + .25 * f1 * wear)[:, None] * .6; out[h] = ((np.array([.40, .40, .41]) * (.10 + .90 * hole)[:, None]) * (1 - dd) + DUST * dd)[h]; rr[h, 0] = 0; rr[h, 1] = np.where(hole > .5, .36, .8)[h]; rr[h, 2] = (.55 * hole)[h]
    # trim, bumpers, frames: take the dust off, down to the colour underneath
    o = ~isp & ~wheel & (p[:, 1] < 9); clean = np.full(K, .045); order = np.lexsort((lum, k)); st = np.r_[0, np.cumsum(count)]
    share = np.bincount(k, dusty) / count
    for i in range(K):
        e = order[st[i]:st[i + 1]]; e = e[dusty[e] < .3]
        if len(e) > .04 * count[i]: clean[i] = lum[e][len(e) // 2]
    even = o & (sat < .16) & (count[k] > 900 * (w / 1024) ** 2); LB = np.zeros((w, w)); LB[in_] = np.where(even, lum, 0); MB = np.zeros((w, w)); MB[in_] = even; soft = (nd.gaussian_filter(LB, w / 230) / np.maximum(nd.gaussian_filter(MB, w / 230), 1e-3))[in_]; med = np.array([np.median(lum[order[st[i]:st[i + 1]]]) for i in range(K)])[k]; q = np.where(even[:, None], q * np.clip(med / np.maximum(soft, 1e-3), .4, 2.2)[:, None] ** .85, q); out[even] = q[even] # no clouds on large plain panels
    v = o & (dusty > 0); a_ = (dusty * .90 * (1 - .5 * low * wear))[:, None]; out[v] = (q * (1 - a_) + (np.clip(clean[k], .02, .55) * (.88 + .24 * f3))[:, None] * a_)[v]; rr[v, 1] = np.clip(rr[v, 1] * (1 - .35 * dusty[v]), .2, 1)
    A = np.zeros_like(c); A[in_] = out; Z = np.zeros_like(r); Z[in_] = rr; ix = nd.distance_transform_edt(~in_, return_distances=True, return_indices=True); nr = ix[0] < 7; A[nr] = A[ix[1][0], ix[1][1]][nr]; Z[nr] = Z[ix[1][0], ix[1][1]][nr]
    Image.fromarray((srgb(np.clip(A, 0, 1)) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{n}_c.webp', quality=88, method=6); Image.fromarray((np.clip(Z, 0, 1) * 255 + .5).astype(np.uint8)).resize((wr, wr), Image.BOX).save(f'{OUT}/{n}_r.webp', quality=88, method=6)
    print(n, 'islands', K, 'paint', round(float(isp.mean()), 2), 'wheels', round(float(wheel.mean()), 2), 'rust', round(float(rust[isp].mean()), 3), os.path.getsize(f'{OUT}/{n}_c.webp') // 1024, 'KB')
for k in sys.argv[3:] or WEAR: paint(k, 0); paint(k, 1)
