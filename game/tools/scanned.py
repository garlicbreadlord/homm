#!/usr/bin/env python3
"""Turns scanned materials from Poly Haven (CC0) into layers of the town.

Usage: python3 tools/scanned.py <folder of scans> [layer ...]
The folder holds <scan>/{c,n,r}.jpg (and a.jpg): the 1k Diffuse, nor_gl, Rough and AO pictures of api.polyhaven.com/files/<scan>.
Every layer keeps the average colour it had when it was drawn by bake_textures.py (AVG below), because the tints of
houses, roads and roofs are chosen for it. Broad stains are flattened, or the eye would find the repeat on a long wall.
bake_textures.py would write the drawn ones again: name the other layers when running it.
The size of a scan in metres stands in src/texlist.js.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
# layer: scan, how much of the broad stains goes (0..1), contrast, how much of its own colouring stays, average colour, average roughness
# Tried and left out: gravel, dirt, forest_floor and bark_pine (the drawn ones look better), slate (the scan has a ridge in it),
# clapboard and roof_asphalt (nobody has scanned the American kinds)
SCAN = {
 'brick':      ('brick_wall_09', .9, 1.2, .8, (206, 181, 164), 223),
 'asphalt':    ('worn_asphalt', .9, .9, .35, (101, 99, 96), 225),
 'concrete':   ('concrete_floor_worn_02', .8, .9, .6, (187, 185, 179), 219),
 'stucco':     ('plastered_wall', .7, 1.3, .6, (186, 185, 181), 230),
 'stone':      ('rustic_stone_wall', .7, .85, .4, (190, 185, 176), 225),
 'floor_wood': ('raw_plank_wall', .5, .75, .8, (204, 184, 163), 92),
 'barnwood':   ('old_planks_02', .5, 1., .8, (192, 184, 175), 215),
 'roof_shake': ('roof_slates_02', .8, 1., .8, (191, 184, 176), 230),
}
S = 512
def pic(f, mode='RGB'): return np.asarray(Image.open(f).convert(mode).resize((S, S), Image.LANCZOS)).astype(np.float32)
def flat(a, k):  # takes the broad differences out, wrapping round the edges
    b = np.stack([gaussian_filter(a[..., i], S / 14, mode='wrap') for i in range(a.shape[2])], 2)
    return a * (1 - k + k * a.mean((0, 1)) / np.maximum(b, 1))
def save(n, k, a): Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)).save(os.path.join(TEX, f'{n}_{k}.webp'), quality=88, method=6)
def make(src, n):
    scan, k, con, sat, avg, rough = SCAN[n]; d = os.path.join(src, scan); avg = np.asarray(avg, np.float32)
    c, nm, r = pic(d + '/c.jpg'), pic(d + '/n.jpg'), pic(d + '/r.jpg', 'L')[..., None]
    if os.path.exists(d + '/a.jpg'): c = c * (.6 + .4 * pic(d + '/a.jpg', 'L')[..., None] / 255)
    c = flat(c, k); c /= c.mean((0, 1)); g = c.mean(2, keepdims=True); c = 1 + (g + (c - g) * sat - 1) * con  # 1 = the average
    c = np.clip(c * avg, 0, 255); c *= avg / c.mean((0, 1))
    r = flat(r, k); r = np.clip(rough + (r - r.mean()), 20, 252)
    save(n, 'c', c); save(n, 'n', np.concatenate([nm[..., :2], r], 2)); print(n, scan)
def sidewalk(src):  # the slabs and their joints stay ours, their surface is a scan
    n = 'sidewalk'; d = os.path.join(src, 'concrete_floor_02'); o, on = (np.asarray(Image.open(os.path.join(TEX, f'{n}_{k}.webp')).convert('RGB')).astype(np.float32) for k in 'cn')
    c = flat(pic(d + '/c.jpg'), .7); g = 1 + (c / c.mean((0, 1)) - 1).mean(2, keepdims=True) * .5; soft = np.stack([gaussian_filter(o[..., i], 2.5, mode='wrap') for i in range(3)], 2)
    nm = pic(d + '/n.jpg'); soft_n = np.stack([gaussian_filter(on[..., i], 1.5, mode='wrap') for i in range(3)], 2); r = flat(pic(d + '/r.jpg', 'L')[..., None], .7)
    save(n, 'c', soft * g); save(n, 'n', np.concatenate([soft_n[..., :2] + (nm[..., :2] - nm[..., :2].mean((0, 1))), np.clip(soft_n[..., 2:] + (r - r.mean()), 20, 252)], 2)); print(n, 'concrete_floor_02, own joints')
if __name__ == '__main__':
    src, only = sys.argv[1], sys.argv[2:]
    for n in SCAN:
        if not only or n in only: make(src, n)
    if not only or 'sidewalk' in only: sidewalk(src)
