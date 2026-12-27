"""The light version for far away: python subway_far.py <out>, after subway.py"""
import sys, math, numpy as np
import subway as b
from kit import Kit
from far import far
k = Kit('subway_far', 70, .2); W, Z0, Z1, D, O, kb, zf, zb = b.W, b.Z0, b.Z1, b.D, b.O, b.kb, b.zf, b.zb; m = k.mark()
for s in (-1, 1): k.grid([[(s * W, y, z) for z in (Z0, Z1)] for y in (-D, kb)], [[(z - Z0, y + D) for z in (Z0, Z1)] for y in (-D, kb)], k.chart('w%d' % s, Z1 - Z0, D + kb, 'white'))
k.grid([[(x, y, Z1) for x in (-W, W)] for y in (-D, kb)], [[(x + W, y + D) for x in (-W, W)] for y in (-D, kb)], k.chart('end', 2 * W, D + kb, 'white')); k.aim(m, (0, -.5, 0)); m = k.mark()
k.grid([[(x, y, z) for x in (-W, W)] for y, z in ((0, Z0), (0, b.ZS), (-D, b.ZL), (-D, Z1))], [[(x + W, v) for x in (-W, W)] for v in (0, .1, 3.9, 4.96)], k.chart('st', 2 * W, 4.96, 'concrete')); k.aim(m, (0, 9, 0))
def bx(nm, s, at, skip='', mat='green'): k.box(mat, s, at, skip=skip, face={q: k.chart(nm + q, *((s[2], s[1]) if q[0] == 'x' else (s[0], s[2]) if q[0] == 'y' else (s[0], s[1])), mat) for q in ('x-', 'x+', 'y-', 'y+', 'z-', 'z+') if q not in skip})
for s in (-1, 1): bx('kb%d' % s, (.22, kb, Z1 - Z0 + .24), (s * O, kb / 2, .02), 'y-', 'concrete')
bx('kbz', (2 * W + .2, kb, .22), (0, kb / 2, Z1 + .11), 'y-x-x+', 'concrete'); g = lambda *a, **q: k.box('green', *a, **q)
for s in (-1, 1):
    for y in (b.RT, b.RB): g((.05, .045, zb - zf), (s * O, y, (zb + zf) / 2), skip='z-z+' + ('y-' if y == b.RT else 'y+'))
    for z in np.linspace(zf, zb, 11)[1:-1]: g((.03, .8, .05), (s * O, .66, z), skip='y-y+z+z-')
    for z in (zf, zb): g((.08, .96, .08), (s * O, .64, z), skip='y-y+')
    g((.08, 1.55, .08), (s * O, 1.85, zf), skip='y-y+'); k.lathe('green', [(.0, -.16), (.19, .03), (0, .22)], (s * O, kb + 2.62, zf), n=6)
for y in (b.RT, b.RB): g((2 * O, .045, .05), (0, y, zb), skip='x-x+' + ('y-' if y == b.RT else 'y+'))
for x in np.linspace(-O, O, 7)[1:-1]: g((.05, .8, .03), (x, .66, zb), skip='y-y+x-x+')
bx('sg', (2 * O - .1, .42, .05), (0, 2.18, zf), 'x-x+'); bx('mp', (.62, .74, .05), (.45, .68, zb + .07), 'x-x+y-y+')
print(k.tris()); far(k, sys.argv[1], 'subway', sys.argv[1], 512, info=dict(size=[2.5, 2.97, 4.7], hole=[-W, W, Z0, Z1, D]))
