#!/usr/bin/env python3
"""Pictures of the army vehicles made in Blender:  python3 tools/pack_army_tex.py <folder>...
In: <n>_c colour, <n>_n = x, y, roughness, <n>_m = paint, metal. Out: assets/models/<n>_c, _n (plain), _r = paint, roughness, metal."""
import glob, os, sys
import numpy as np
from PIL import Image
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'models')
def rd(f, s): return np.asarray(Image.open(f).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
def out(a, n, q): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, n + '.webp'), quality=q, method=6)
for d in sys.argv[1:]:
    for f in sorted(glob.glob(os.path.join(d, '*_c.webp'))):
        p = f[:-7]; n = os.path.basename(p); w = Image.open(f).size[0]; s = min(1024, w); m = p + '_m.webp'
        a = rd(p + '_n.webp', s); xy = a[..., :2] * 2 - 1; r = s // 2 if w > 512 else s; k = rd(m, r) if os.path.exists(m) else np.zeros((r, r, 3), np.float32)
        out(rd(f, w), n + '_c', 86); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), n + '_n', 88)
        out(np.dstack([k[..., 0], rd(p + '_n.webp', r)[..., 2], k[..., 1]]), n + '_r', 86); print(n, w, s, r)
