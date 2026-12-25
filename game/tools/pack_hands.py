#!/usr/bin/env python3
"""Packs the Blender hands for src/handmodel.js:  python3 tools/pack_hands.py <folder with hand_*.json arm.json hands_c.webp hands_n.webp>
Shapes go to assets/models/hands.bin (whole numbers, column by column, see unstep in src/blob.js); tools/build.mjs puts that into a picture."""
import json, os, struct, sys
import numpy as np
from PIL import Image
S = sys.argv[1]; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'models')
def step(a):  # columns of bytes, each as the step from the one before
    b = np.frombuffer(a.tobytes(), np.uint8).reshape(len(a), -1).T.astype(np.int16); d = b.copy(); d[:, 1:] -= b[:, :-1]; return (d & 255).astype(np.uint8).tobytes()
head = {'info': {}, 'parts': {}}; blob = b''
for f in ('hand_grip', 'hand_trigger', 'hand_support', 'hand_fist', 'hand_relaxed', 'hand_pinch', 'arm'):
    m = json.load(open(os.path.join(S, f + '.json'))); k = f.replace('hand_', '')
    if 'grip' in m: head['info'][k] = m['grip']
    for s in ('right', 'left'):
        p = m[s]; P = np.array(p['position']).reshape(-1, 3); N = np.array(p['normal']).reshape(-1, 3); T = np.array(p['uv']).reshape(-1, 2); q = float(abs(P).max())
        v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('u', '<i2', 2), ('n', 'i1', 3), ('x', 'i1')])
        v['p'] = np.round(P / q * 32767); v['u'] = np.round(T * 32767); v['n'] = np.round(np.clip(N, -1, 1) * 127); ix = np.array(p['index'], '<u2')
        head['parts'][k + '.' + s] = {'n': len(P), 'i': len(ix), 'p': q, 'v': len(blob), 'x': len(blob) + len(P) * 14}; blob += step(v) + step(ix.reshape(-1, 1))
if os.path.exists(os.path.join(S, 'me.json')):  # the body below the eyes: two bones a point, their share after the shape
    p = json.load(open(os.path.join(S, 'me.json'))); P = np.array(p['position']).reshape(-1, 3); q = float(abs(P).max()); v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('u', '<i2', 2), ('n', 'i1', 3), ('x', 'i1')])
    v['p'] = np.round(P / q * 32767); v['u'] = np.round(np.array(p['uv']).reshape(-1, 2) * 32767); v['n'] = np.round(np.clip(np.array(p['normal']).reshape(-1, 3), -1, 1) * 127); ix = np.array(p['index'], '<u2'); b = np.stack([p['boneA'], p['boneB'], np.round(np.array(p['weightB']) * 255)], 1).astype(np.uint8)
    o = len(blob); head['parts']['me'] = {'n': len(P), 'i': len(ix), 'p': q, 'v': o, 'x': o + len(P) * 14, 'b': o + len(P) * 14 + len(ix) * 2}; blob += step(v) + step(ix.reshape(-1, 1)) + step(b)
j = json.dumps(head, separators=(',', ':')).encode(); open(os.path.join(G, 'hands.bin'), 'wb').write(struct.pack('<I', len(j)) + j + blob); print('hands.bin', (len(j) + len(blob)) >> 10, 'KB')
C = int(os.environ.get('C', 2048)); D = int(os.environ.get('D', 1024))
Image.open(os.path.join(S, 'hands_c.webp')).convert('RGB').resize((C, C), Image.LANCZOS).save(os.path.join(G, 'hands_c.webp'), quality=86, method=6)
a = np.asarray(Image.open(os.path.join(S, 'hands_n.webp')).convert('RGB')).astype(np.float32) / 255; k = a.shape[0] // D; a = a.reshape(D, k, D, k, 3).mean((1, 3))
xy = a[..., :2] * 2 - 1; z = np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1))
for q, e in ((np.dstack([a[..., 0], a[..., 1], z * .5 + .5]), 'n'), (np.dstack([np.ones_like(z), a[..., 2], np.zeros_like(z)]), 'r')):
    Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').save(os.path.join(G, f'hands_{e}.webp'), quality=88, method=6)
