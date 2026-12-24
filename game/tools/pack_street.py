#!/usr/bin/env python3
"""Pictures of the wagon and of the street clutter:  python3 tools/pack_street.py <folder that holds wagon3 and street>
Shapes: node tools/pack_street.mjs <the same folder>"""
import os, sys
import numpy as np
from PIL import Image
S = sys.argv[1]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
# Wagon: _c with neutral paint, _n = x, y, roughness, _m = where the paint is, metal. Out: _n plain, _r = paint, roughness, metal
for n, c, d in (('wagon', 2048, 1024), ('wagon_far', 512, 256)):
    rd = lambda k, s: np.asarray(Image.open(os.path.join(S, 'wagon3', f'{n}_{k}.webp')).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
    out = lambda a, k, q=86: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, 'models', f'{n}_{k}.webp'), quality=q, method=6)
    a = rd('n', c // 2 if n == 'wagon' else 512); m = rd('m', d); xy = a[..., :2] * 2 - 1
    out(rd('c', c), 'c', 88); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 90); out(np.dstack([m[..., 0], rd('n', d)[..., 2], m[..., 1]]), 'r')
# Clutter: one set for all. _n = x, y, roughness, _m = metal. Out: _n plain, _r = 1, roughness, metal
rd = lambda k, s: np.asarray(Image.open(os.path.join(S, 'street', f'street_{k}.webp')).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
out = lambda a, k, q=86: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, 'models', f'street_{k}.webp'), quality=q, method=6)
a = rd('n', 1024); xy = a[..., :2] * 2 - 1; b = rd('n', 512); m = rd('m', 512)
out(rd('c', 2048), 'c', 86); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 88); out(np.dstack([np.ones_like(m[..., 0]), b[..., 2], m[..., 0]]), 'r')
