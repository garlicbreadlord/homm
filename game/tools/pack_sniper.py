#!/usr/bin/env python3
"""Packs the Blender sniper rifle for src/sniper.js:  python3 tools/pack_sniper.py <folder with sniper.json sniper_c.webp sniper_n.webp sniper_m.webp>
Shapes go to assets/models/sniper.bin (whole numbers, column by column, see unstep in src/blob.js); tools/build.mjs puts that into a picture."""
import json, os, struct, sys
import numpy as np
from PIL import Image
S = sys.argv[1]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'models')
def step(a): b = np.frombuffer(a.tobytes(), np.uint8).reshape(len(a), -1).T.astype(np.int16); d = b.copy(); d[:, 1:] -= b[:, :-1]; return (d & 255).astype(np.uint8).tobytes()
m = json.load(open(os.path.join(S, 'sniper.json'))); head = {k: m[k] for k in ('muzzle', 'eject', 'support', 'aim', 'scopeEye', 'origin')}; head['parts'] = {}; blob = b''
for k in ('body', 'bolt', 'trigger', 'magazine', 'bipod', 'scope'):
    p = m[k]; P, N, C = (np.array(p[n]).reshape(-1, 3) for n in ('position', 'normal', 'color')); T = np.array(p['uv']).reshape(-1, 2); q = float(abs(P).max())
    v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('u', '<i2', 2), ('n', 'i1', 3), ('a', 'u1')])
    v['p'] = np.round(P / q * 32767); v['u'] = np.round(T * 32767); v['n'] = np.round(np.clip(N, -1, 1) * 127); v['a'] = np.round(np.clip(C[:, 0], 0, 1) * 255); ix = np.array(p['index'], '<u2')
    head['parts'][k] = {'n': len(P), 'i': len(ix), 'p': q, 'v': len(blob), 'x': len(blob) + len(P) * 14}; blob += step(v) + step(ix.reshape(-1, 1))
j = json.dumps(head, separators=(',', ':')).encode(); open(os.path.join(G, 'sniper.bin'), 'wb').write(struct.pack('<I', len(j)) + j + blob); print('sniper.bin', (len(j) + len(blob)) >> 10, 'KB')
rd = lambda k, s: np.asarray(Image.open(os.path.join(S, f'sniper_{k}.webp')).convert('RGB').resize((s, s), Image.BOX)).astype(np.float32) / 255
out = lambda a, k, q=88: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, f'sniper_{k}.webp'), quality=q, method=6)
a = rd('n', 1024); xy = a[..., :2] * 2 - 1; mt = rd('m', 1024)
out(rd('c', 2048), 'c'); out(np.dstack([a[..., :2], np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1)) * .5 + .5]), 'n', 90); out(np.dstack([np.ones_like(mt[..., 0]), a[..., 2], mt[..., 1]]), 'r')
