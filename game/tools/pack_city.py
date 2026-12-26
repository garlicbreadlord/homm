#!/usr/bin/env python3
"""Pictures for tools/pack_city.mjs:  python3 tools/pack_city.py <folder>...      _n = x, y, roughness, _m = paint, metal. Out: _n plain, _r = paint, roughness, metal"""
import os, sys, glob, json
import numpy as np
from PIL import Image, ImageFilter
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'models')
for S in sys.argv[1:]:
    for f in sorted(glob.glob(os.path.join(S, '*_c.webp'))):
        n = os.path.basename(f)[:-7]; w = Image.open(f).size[0]; h = max(256, w // 2)
        rd = lambda k, s: np.asarray(Image.open(os.path.join(S, f'{n}_{k}.webp')).convert('RGB').filter(ImageFilter.MaxFilter(3 if k == 'm' else 1)).resize((s, s), Image.BOX)).astype(np.float32) / 255
        out = lambda a, k, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, f'{n}_{k}.webp'), quality=q, method=6)
        a = rd('n', h); xy = a[..., :2] * 2 - 1; l = np.sqrt((xy ** 2).sum(-1, keepdims=True)); xy = xy * np.clip((l - .012) / .02, 0, 1); a[..., :2] = xy * .5 + .5 # next to nothing is flat, or smooth paint shows the squares of the packed picture
        m = rd('m', h); c = rd('c', w)
        j = os.path.join(S, n.replace('_far', '') + '.json'); J = json.load(open(j)); lv = J.get('livery')
        if J.get('small') and w == 2048: # many of them: a little smaller, for the memory of the graphics card
            w, h = 1536, 768; a = rd('n', h); m = rd('m', h); c = rd('c', w)
            xy = a[..., :2] * 2 - 1; l = np.sqrt((xy ** 2).sum(-1, keepdims=True)); xy = xy * np.clip((l - .012) / .02, 0, 1); a[..., :2] = xy * .5 + .5
        if lv: # one fixed colour: it goes into the picture at full size, so lettering stays sharp; 1.8 is TONE in wagon.js
            lin = lambda q: np.where(q <= .04045, q / 12.92, ((q + .055) / 1.055) ** 2.4); p = np.asarray(Image.open(os.path.join(S, f'{n}_m.webp')).convert('RGB')).astype(np.float32)[..., :1] / 255; t = lin(np.array([int(lv[i:i + 2], 16) / 255 for i in (1, 3, 5)])) * 1.8
            q = lin(c) * (1 - p + p * t); c = np.where(q <= .0031308, q * 12.92, 1.055 * np.maximum(q, 1e-9) ** (1 / 2.4) - .055); m = m * [0, 1, 1]
        out(c, 'c', 88); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 88); out(np.dstack([m[..., 0], a[..., 2], m[..., 1]]), 'r', 86)
        print(n, w, h, sum(os.path.getsize(os.path.join(G, f'{n}_{k}.webp')) for k in 'cnr') // 1024, 'KB')
