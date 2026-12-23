#!/usr/bin/env python3
"""Pictures of the Blender models, brought into the form the game reads:  python3 tools/pack_model_tex.py <folder>
Leaf cards are toned to match the light in the game. Normal + roughness + metal pictures are split into two plain ones,
because a picture whose alpha holds data is spoilt by browsers that multiply it in."""
import os, sys
import numpy as np
from PIL import Image
S = sys.argv[1]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
def leaf(src, dst, k, size=1024):
    im = Image.open(os.path.join(S, src)).convert('RGBA'); a = np.asarray(im).astype(np.float32) / 255
    a[..., :3] = np.clip(a[..., :3] ** 2.2 * np.array(k), 0, 1) ** (1 / 2.2)
    im = Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA')
    if size != 1024: im = im.resize((size, size), Image.BOX)
    im.save(os.path.join(G, 'tex', dst), quality=86, method=6, alpha_quality=92)
leaf('leaf_maple_sprig.webp', 'leaf_maple.webp', (.74, .70, .70))
leaf('leaf_oak.webp', 'leaf_oak.webp', (.92, .88, .9))
leaf('leaf_elm.webp', 'leaf_elm.webp', (.74, .72, .8))
leaf('leaf_bush_sprig.webp', 'leaf_sprig.webp', (.56, .56, .6))
leaf('leaf_weeds.webp', 'leaf_weeds.webp', (.80, .86, .7))
for n, c, d in (('wagon', 2048, 1024), ('pole', 1024, 1024)):
    Image.open(os.path.join(S, n + '_c.webp')).convert('RGB').resize((c, c), Image.LANCZOS).save(os.path.join(G, 'models', n + '_c.webp'), quality=84, method=6)
    a = np.asarray(Image.open(os.path.join(S, n + '_n.webp')).convert('RGBA').resize((d, d), Image.BOX) if 0 else Image.open(os.path.join(S, n + '_n.webp'))).astype(np.float32) / 255
    k = a.shape[0] // d; a = a[:d * k, :d * k].reshape(d, k, d, k, 4).mean((1, 3))
    xy = a[..., :2] * 2 - 1; z = np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1))
    nm = np.dstack([a[..., 0], a[..., 1], z * .5 + .5]); rm = np.dstack([np.ones_like(z), a[..., 2], 1 - a[..., 3]])
    for q, e in ((nm, 'n'), (rm, 'r')): Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, 'models', f'{n}_{e}.webp'), quality=84, method=6)
