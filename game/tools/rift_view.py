#!/usr/bin/env python3
"""Joins /tmp/pano/{realm,day}{0..3}.jpg (tools/rift_view.mjs; a side with no new pictures stays as it is) into assets/tex/rift_view.webp: a look round the realm above, round the town below.
Across: compass direction, atan(x,-z). Up: height angle from -.583 to .727. realm.js reads it."""
import os, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
W, H = 2048, 432; a = ((np.arange(W) + .5) / W) * 2 * np.pi; e = (1 - (np.arange(H) + .5) / H - .445) * 1.31; A, E = np.meshgrid(a, e); T = 1 / np.tan(np.radians(50)); P = .12
d = np.stack([np.sin(A) * np.cos(E), np.sin(E), -np.cos(A) * np.cos(E)]); out = []
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tex', 'rift_view.webp')
for j, s in enumerate(('realm', 'day')):
    if not os.path.exists(f'/tmp/pano/{s}3.jpg'): out.append(np.asarray(Image.open(OUT).convert('RGB'), float)[j * H:(j + 1) * H]); continue
    acc = np.zeros((H, W, 3)); ws = np.zeros((H, W, 1))
    for i in range(4):
        im = np.asarray(Image.open(f'/tmp/pano/{s}{i}.jpg').convert('RGB'), float); n = im.shape[0]; f = i * np.pi / 2; x = d[0] * np.cos(f) - d[2] * np.sin(f); z = d[0] * np.sin(f) + d[2] * np.cos(f); y = d[1] * np.cos(P) + z * np.sin(P); z = z * np.cos(P) - d[1] * np.sin(P)
        u, v = x / -z * T, y / -z * T; ok = z < -.05; w = np.clip((1.05 - np.abs(u)) / .16, 0, 1) * ok; u, v = np.clip(u, -.995, .995), np.clip(v, -.995, .995)
        acc += np.stack([map_coordinates(im[..., c], [(1 - v) * .5 * (n - 1), (u + 1) * .5 * (n - 1)], order=1) for c in range(3)], -1) * w[..., None]; ws += w[..., None]
    out.append(acc / np.maximum(ws, 1e-3))
Image.fromarray(np.clip(np.concatenate(out), 0, 255).astype('uint8')).save(OUT, quality=82)
