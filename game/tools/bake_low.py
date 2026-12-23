#!/usr/bin/env python3
"""Small copies of the textures for phones: 16 pictures of 256 px to a sheet (lo_c0.webp, lo_n0.webp ...), leaves on one
sheet with clear parts, and smaller clouds. Half the size of a phone's download and a quarter of the unpacking.
Run by tools/build.mjs when a texture has changed:  python3 tools/bake_low.py <layer names, comma separated>"""
import os, sys, math
from PIL import Image
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
S, L = 256, Image.LANCZOS
names = sys.argv[1].split(',')
for k in 'cn':
    for s in range(0, len(names), 16):
        im = Image.new('RGB', (S * 4, S * 4))
        for i, n in enumerate(names[s:s + 16]):
            f = os.path.join(T, f'{n}_{k}.webp')
            im.paste(Image.open(f).convert('RGB').resize((S, S), Image.BOX), (i % 4 * S, i // 4 * S))
        im.save(os.path.join(T, f'lo_{k}{s // 16}.webp'), quality=80 if k == 'c' else 78, method=6)
leaves = sorted(f[5:-5] for f in os.listdir(T) if f.startswith('leaf_'))
W = 5
im = Image.new('RGBA', (S * W, S * math.ceil(len(leaves) / W)))
for i, n in enumerate(leaves):
    q = Image.open(os.path.join(T, f'leaf_{n}.webp')).convert('RGBA').resize((S, S), Image.BOX)
    im.paste(q, (i % W * S, i // W * S))
im.save(os.path.join(T, 'lo_leaf.webp'), quality=82, method=6, alpha_quality=95)
im = Image.open(os.path.join(T, 'sky_clouds.webp')).convert('L')
print('clouds', im.size, im.mode)
im.resize((1280, 448 * 3), L).save(os.path.join(T, 'lo_clouds.webp'), quality=82, method=6)
print('low textures', sum(os.path.getsize(os.path.join(T, f)) for f in os.listdir(T) if f.startswith('lo_')) // 1024, 'KB', ','.join(leaves))
