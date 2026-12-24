#!/usr/bin/env python3
"""Pictures of the cars and of the street clutter:  python3 tools/pack_street.py <folder that holds cars, street and scenery>
Shapes: node tools/pack_street.mjs <the same folder>"""
import os, sys
import numpy as np
from PIL import Image
S = sys.argv[1]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
# Cars: _c with neutral paint, _n = x, y, roughness, _m = where the paint is, metal. Out: _n plain, _r = paint, roughness, metal
NEW = ('hatchback', 'sport', 'van', 'offroader', 'boxtruck')
for n, c, d in [q for k in ('wagon', 'sedan', 'pickup', *NEW) for q in ((k, 1024 if k in NEW else 2048, 512 if k in NEW else 1024), (k + '_far', 512, 256))]:
    rd = lambda k, s: np.asarray(Image.open(os.path.join(S, 'cars', f'{n}_{k}.webp')).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
    out = lambda a, k, q=86: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, 'models', f'{n}_{k}.webp'), quality=q, method=6)
    a = rd('n', 1024 if '_far' not in n else 512); m = rd('m', d); xy = a[..., :2] * 2 - 1
    out(rd('c', c), 'c', 88); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 90); out(np.dstack([m[..., 0], rd('n', d)[..., 2], m[..., 1]]), 'r')
# Clutter: one set for all. _n = x, y, roughness, _m = metal. Out: _n plain, _r = 1, roughness, metal
rd = lambda k, s: np.asarray(Image.open(os.path.join(S, 'street', f'street_{k}.webp')).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
out = lambda a, k, q=86: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, 'models', f'street_{k}.webp'), quality=q, method=6)
a = rd('n', 1024); xy = a[..., :2] * 2 - 1; b = rd('n', 512); m = rd('m', 512)
out(rd('c', 2048), 'c', 86); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 88); out(np.dstack([np.ones_like(m[..., 0]), b[..., 2], m[..., 0]]), 'r')

# Scenery: one set per kind. _n = x, y, roughness, _m = glow, metal. Out: _n plain, _r = glow, roughness, metal
D = os.path.join(S, 'scenery')
for n in sorted(f[:-7] for f in os.listdir(D) if f.endswith('_c.webp')) if os.path.isdir(D) else []:
    rd = lambda k, s: np.asarray(Image.open(os.path.join(D, f'{n}_{k}.webp')).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
    out = lambda a, k, q=86: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, 'models', f'{n}_{k}.webp'), quality=q, method=6)
    far = n.endswith('_far'); w = 256 if far else 512 if n == 'reeds' else 1024; h = w if far or n == 'reeds' else 512
    a = rd('n', h); xy = a[..., :2] * 2 - 1; r = h // 2 if far else h; m = rd('m', r)
    out(rd('c', w), 'c', 82); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 84); out(np.dstack([m[..., 0], rd('n', r)[..., 2], m[..., 1]]), 'r', 82)
