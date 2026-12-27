# python3 tools/creatures/gen.py [out-dir] [kind...]   Bakes the ten creatures: shapes as json and pictures as webp, in the layout that
# the Blender models use too. tools/pack_creatures.py packs either. Needs numpy, scipy, Pillow, xatlas, fast-simplification and g++.
import sys;from core import *;import kinds_a
try:import kinds_b
except ImportError:kinds_b=None
import kinds_c,kinds_d,kinds_e,kinds_g,kinds_h
K={"horse":kinds_h.horse,'stalker':kinds_c.stalker,**{n:getattr(kinds_d,n) for n in('deer','doe','rabbit','turkey','boar','meat','antler') if hasattr(kinds_d,n)},**{n:getattr(kinds_e,n) for n in('deer_mount','boar_mount','hide','casserole')},**{n:getattr(kinds_g,n) for n in('fish_bass','fish_pike','fish_cat','fish_catfish')}}
for m in(kinds_a,kinds_b):
    for n in('walker','hound','wraith','lurker','weaver','warden','dragger','watcher','brute','leviathan'):
        if m and hasattr(m,n):K[n]=getattr(m,n)
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/cr/out'
for n in sys.argv[2:] or K:
    b,o=K[n]();b.build(out,**o)
