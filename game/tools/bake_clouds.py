#!/usr/bin/env python3
"""Bakes the summer cumulus sky, assets/tex/sky_clouds.webp.   python3 tools/bake_clouds.py
Fair-weather clouds are built as real volumes on a wrapping 26 km field, then looked at from the town. The picture is six
grey planes stacked top to bottom (cover, light from +x, -x, above, +z, -z), so one bake serves every height of the sun.
Across: compass direction as in sky.js. Up: square root of the sine of the height, so the horizon gets most of the rows."""
import os, sys, zlib
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
W, H = 2560, 448
DX, N, NZ = 40., 640, 36            # metres a cell, cells across, layers
BASE, SIG = 1000., .027             # height of the flat undersides, extinction per metre
R = np.random.default_rng(zlib.crc32(b'cumulus7'))

def tile_noise(cell):               # smooth noise in -1..1 that wraps
    n, nz = N // cell, max(2, -(-NZ // cell) + 1); g = R.random((nz, n, n)).astype(np.float32) * 2 - 1
    g = np.pad(g, ((0, 0), (2, 2), (2, 2)), mode='wrap'); z = zoom(g, (cell, cell, cell), order=1, grid_mode=True, mode='nearest')
    z = gaussian_filter(z, cell * .28, mode='nearest'); k = 2 * cell; z = z[:NZ, k:k + N, k:k + N]; return z / np.abs(z).max()

def field():
    s = np.full((NZ, N, N), -1e3, np.float32); clouds = []; size = N * DX; tries = 0
    while len(clouds) < 62 and tries < 9000:
        tries += 1; big = R.random() ** 1.8; rad = 210 + 900 * big; x, y = R.random(2) * size
        if any(np.hypot((x - a + size / 2) % size - size / 2, (y - b + size / 2) % size - size / 2) < (rad + c) * 1.3 + 160 for a, b, c in clouds): continue
        if np.hypot((x + size / 2) % size - size / 2, (y + size / 2) % size - size / 2) < rad + 1700: continue   # keep straight overhead open
        clouds.append((x, y, rad)); st = R.random() * 6.3; el = 1 + .7 * R.random()
        for k in range(int(10 + 34 * big)):
            q = np.sqrt(R.random()) * .92; a = R.random() * 6.3; u, v = np.cos(a) * q * rad * el, np.sin(a) * q * rad / el; px, py = x + u * np.cos(st) - v * np.sin(st), y + u * np.sin(st) + v * np.cos(st)
            r = rad * (.17 + .27 * R.random()) * (1.12 - .5 * q) + 45; pz = r * (.05 + .25 * R.random()) + (1 - q) ** 1.1 * rad * (.15 + .62 * R.random())
            pz = min(pz, NZ * DX - r - 120); m = int(r / DX) + 14; cx, cy, cz = int(px / DX), int(py / DX), int(pz / DX)
            iz = np.arange(max(0, cz - m), min(NZ, cz + m + 1)); ix = np.arange(cx - m, cx + m + 1); iy = np.arange(cy - m, cy + m + 1)
            d = np.sqrt(((iz * DX - pz) ** 2)[:, None, None] * 1.15 + ((iy * DX - py) ** 2)[None, :, None] + ((ix * DX - px) ** 2)[None, None, :]); g = np.ix_(iz, iy % N, ix % N); s[g] = np.maximum(s[g], (r - d).astype(np.float32))
    print('clouds', len(clouds)); far = s < -400
    for cell, amp in ((16, 260), (8, 230), (4, 150), (2, 80)): s += amp * (.42 - 1.9 * np.abs(tile_noise(cell)))
    s[far] = -1e3; z = np.arange(NZ)[:, None, None] * DX; s = np.minimum(s, (z - 70) * 1.2)          # flat undersides
    d = np.clip((s + 35) / 300, 0, 1) ** 1.4; d[0] = d[-1] = 0; return d.astype(np.float32)

def light(d, ax, sign, reach):      # light left after passing through the cloud from one side; two softer copies stand for scattering inside
    c = np.cumsum(d if sign > 0 else np.flip(d, ax), ax, dtype=np.float32)
    if ax: t = c - np.roll(c, reach, ax); k = [slice(None)] * 3; k[ax] = slice(0, reach); t[tuple(k)] += np.take(c, [-1], ax)
    else: t = c
    t = (t if sign > 0 else np.flip(t, ax)) * DX * SIG * 1.9; t = gaussian_filter(t, .8, mode='wrap'); return .52 * np.exp(-.55 * t) + .31 * np.exp(-.16 * t) + .17 * np.exp(-.045 * t)

def main():
    d = field(); print('cover', (d.max(0) > .3).mean())
    # axis order z, y(=world z), x; light coming from +x has crossed everything at larger x
    L = [light(d, 2, -1, 40), light(d, 2, 1, 40), light(d, 0, -1, 0), light(d, 1, -1, 40), light(d, 1, 1, 40)]
    out = np.zeros((6, H, W), np.float32); az = ((np.arange(W) + .5) / W - .5) * 2 * np.pi; ca, sa = np.cos(az), np.sin(az); fine = R.random((64, 64, 64)).astype(np.float32); fine = gaussian_filter(fine, 1.1, mode='wrap'); fine = (fine - fine.mean()) / fine.std()
    for j in range(H):
      acc = np.zeros((6, W)); S = 4 if j < H * .42 else 2 if j < H * .55 else 1
      for sub in range(S): # distant clouds are smaller than a texel: average several looks
        y = max(((j + (sub + .5) / S) / H) ** 2, .006); jx = ((sub * .618) % 1 - .5) * 2 * np.pi / W * (S > 1); ca, sa = np.cos(az + jx), np.sin(az + jx); c = np.sqrt(1 - y * y); t0, t1 = BASE / y, (BASE + NZ * DX) / y; n = int(np.clip((t1 - t0) / 22, 90, 420)); ds = (t1 - t0) / n
        t = t0 + ds * (np.arange(n)[:, None] + R.random((1, W))); X, Z, Y = t * c * ca, t * c * sa, t * y - BASE; co = np.stack([Y / DX, Z / DX, X / DX]).reshape(3, -1)
        q = map_coordinates(d, co, order=1, mode='grid-wrap').reshape(n, W); on = q > .001
        if on.any(): # break the edges up below the size of a cell
            p = co.reshape(3, n, W)[:, on]; q[on] = np.clip(q[on] - .22 * np.clip(map_coordinates(fine, p * 2.6, order=1, mode='grid-wrap') + .55 * map_coordinates(fine, p * 6.1, order=1, mode='grid-wrap'), -.4, 2) * (1.05 - q[on]), 0, 1)
        T = np.exp(-SIG * ds * np.cumsum(q, 0)); Tp = np.concatenate([np.ones((1, W)), T[:-1]]); w = Tp - T; a = w.sum(0); acc[0] += a / S; use = w > .002
        if use.any():
            p = co.reshape(3, n, W)[:, use]
            for i, l in enumerate(L): v = np.zeros((n, W)); v[use] = map_coordinates(l, p, order=1, mode='grid-wrap'); acc[i + 1] += (v * w).sum(0) / S
      out[0, j] = acc[0]; out[1:, j] = acc[1:] / np.maximum(acc[0], 1e-3)
      if j % 64 == 0: print(j, flush=True)
    out[0] *= np.clip((np.arange(H) / H - .13) / .13, 0, 1)[:, None]; out[1:, :int(H * .13)] = .5; a = out[0]
    for i in range(1, 6): # carry the light a little past the edge so rims stay clean
        m = np.clip(a * 4, 0, 1); b = gaussian_filter(out[i] * m, 5, mode='wrap') / np.maximum(gaussian_filter(m, 5, mode='wrap'), .02); out[i] = np.where(a > .05, out[i], b)
    im = np.concatenate([o[::-1] for o in out]); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGB').save(os.path.join(os.path.dirname(__file__), '..', 'assets', 'tex', 'sky_clouds.webp'), quality=80, method=6)
if __name__ == '__main__': main()
