# Granite setts for the old town's lanes: assets/tex/cobble_c.webp and cobble_n.webp (normal in RG, roughness in B). 1.8 m per tile.
#   python3 tools/bake_cobble.py
import os
import numpy as np
from PIL import Image, ImageFilter
N, ROWS, COLS = 512, 9, 6
S = N * 2
rng = np.random.default_rng(12)
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tex')

def noise(cells, seed):
    """Soft tiling noise around 0, -1 to 1."""
    r = np.random.default_rng(seed).random((cells, cells))
    x = np.arange(S) * cells / S
    i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); j = (i + 1) % cells
    a = r[np.ix_(i, i)] * (1 - f) + r[np.ix_(i, j)] * f
    b = r[np.ix_(j, i)] * (1 - f) + r[np.ix_(j, j)] * f
    return (a * (1 - f[:, None]) + b * f[:, None]) * 2 - 1

yy, xx = np.mgrid[0:S, 0:S].astype(float)
xx = (xx + 7 * noise(9, 1)) % S
yy = (yy + 7 * noise(11, 2)) % S
rh = S / ROWS
row = (yy // rh).astype(int) % ROWS
v = yy / rh - yy // rh
edge = np.zeros((S, S)); shade = np.zeros((S, S)); hue = np.zeros((S, S)); tx = np.zeros((S, S)); ty = np.zeros((S, S))
for k in range(ROWS):
    w = rng.uniform(.75, 1.35, COLS); cut = np.concatenate([[0], np.cumsum(w) / w.sum()]) * S
    m = row == k
    x = (xx[m] + rng.uniform(0, S)) % S
    i = np.clip(np.searchsorted(cut, x, side='right') - 1, 0, COLS - 1)
    a, b = cut[i], cut[i + 1]
    u = np.minimum(x - a, b - x) / rh
    t = np.minimum(v[m], 1 - v[m])
    r = .20  # rounded corners
    q = np.hypot(np.maximum(r - u, 0), np.maximum(r - t, 0))
    edge[m] = np.where((u < r) & (t < r), r - q, np.minimum(u, t))
    shade[m] = rng.uniform(-1, 1, COLS)[i]; hue[m] = rng.uniform(-1, 1, COLS)[i]
    tx[m] = rng.uniform(-1, 1, COLS)[i] * ((x - a) / (b - a) - .5); ty[m] = rng.uniform(-1, 1, COLS)[i] * (v[m] - .5)
fine = noise(128, 3) * .5 + noise(256, 4) * .5
top = np.clip((edge - .035) / .20, 0, 1)
dome = np.sqrt(1 - (1 - top) ** 2)
h = dome * 1. + (tx + ty) * .22 * top + noise(40, 5) * .10 * top + fine * .035 + shade * .08 * top
joint = np.clip(1 - (edge - .015) / .035, 0, 1)

def small(a):
    return a.reshape(N, 2, N, 2).mean((1, 3))

g = small(h)
k = 4.6
nx = (np.roll(g, 1, 1) - np.roll(g, -1, 1)) * k
ny = (np.roll(g, 1, 0) - np.roll(g, -1, 0)) * k
z = 1 / np.sqrt(nx ** 2 + ny ** 2 + 1)
rough = small(np.clip(.66 - .14 * dome + .06 * fine + .22 * joint, 0, 1))
nrm = np.stack([nx * z * .5 + .5, ny * z * .5 + .5, rough], -1)
lum = .47 + .085 * shade + .05 * noise(24, 6) + .05 * fine + .05 * (dome - .6)
col = np.stack([lum * (1 + .035 * hue), lum, lum * (1.0 - .05 * hue)], -1) * np.array([1.0, .985, .95])
dirt = np.array([.20, .18, .15]) * (1 + .3 * fine[..., None])
col = col * (1 - joint[..., None]) + dirt * joint[..., None]
col = np.stack([small(col[..., i]) for i in range(3)], -1)
Image.fromarray((np.clip(col, 0, 1) * 255).astype('uint8')).save(os.path.join(OUT, 'cobble_c.webp'), quality=82, method=6)
Image.fromarray((np.clip(nrm, 0, 1) * 255).astype('uint8')).save(os.path.join(OUT, 'cobble_n.webp'), quality=86, method=6)
