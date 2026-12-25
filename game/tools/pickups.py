#!/usr/bin/env python3
"""Things that lie on the ground for a fighter to pick up: python3 -I tools/pickups.py [pickups | crate] [folder of people.bin = private]
Needs bpy (Blender as a Python module), numpy, Pillow. The vest, the backpack and the helmet are the ones people wear (tools/people/kit.py), laid down;
the ammunition can and the medical case are made here. All five share one picture; the supply crate and its lid have one of their own.
Writes assets/models/<pickups or crate>.bin and _{c,n,r}.webp for src/pickups.js."""
import sys, os, json, struct, math, tempfile, numpy as np, bpy, bmesh
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(here, '..', 'assets', 'models'); SET = sys.argv[1] if len(sys.argv) > 1 else 'pickups'; src = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', 'private'); SIZE = 512
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; OBJ = []

# ---- materials: colour, roughness, metal, what its surface is like. `tint` things are pale: the game multiplies them by the colour of the gear
def mat(name, col, rough, metal=0, weave=0, band=0, wear=None, blotch=.12):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0
    co = N.new('ShaderNodeTexCoord').outputs['Object']
    def noise(s, d=3): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; L.new(co, n.inputs['Vector']); return n.outputs[0]
    def math_(op, a, c=None, k=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, c, k)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .05; ao.samples = 16; sh = math_('ADD', math_('MULTIPLY', math_('POWER', ao.outputs['AO'], 1.3), .62), .38)
    sh = math_('MULTIPLY', sh, math_('ADD', math_('MULTIPLY', noise(22, 5), blotch * 2), 1 - blotch)); hgt = math_('MULTIPLY', noise(260, 2), .15)
    if weave:
        w = math_('MULTIPLY', noise(900, 1), 1); sh = math_('MULTIPLY', sh, math_('ADD', math_('MULTIPLY', w, .36), .82)); hgt = math_('MULTIPLY', w, .5)
    if band: # rows of webbing, along the body
        s = N.new('ShaderNodeSeparateXYZ'); L.new(co, s.inputs[0]); f = math_('ABSOLUTE', math_('SUBTRACT', math_('FRACT', math_('MULTIPLY', s.outputs[1], 26.3)), .5)); e = math_('GREATER_THAN', f, .30); sh = math_('MULTIPLY', sh, math_('SUBTRACT', 1, math_('MULTIPLY', e, .26))); hgt = math_('ADD', hgt, math_('MULTIPLY', e, 1.2))
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = (*col, 1); L.new(sh, mx.inputs[7]); out = mx.outputs[2]; rv = math_('ADD', rough - .08, math_('MULTIPLY', noise(40, 4), .16)); mv = metal
    if wear: # paint rubbed off at the edges
        bv = N.new('ShaderNodeBevel'); bv.samples = 8; bv.inputs['Radius'].default_value = .006; ge = N.new('ShaderNodeNewGeometry'); vm = N.new('ShaderNodeVectorMath'); vm.operation = 'DOT_PRODUCT'; L.new(bv.outputs[0], vm.inputs[0]); L.new(ge.outputs['True Normal'], vm.inputs[1])
        e = math_('GREATER_THAN', math_('ADD', math_('MULTIPLY', math_('SUBTRACT', 1, vm.outputs['Value']), 5), math_('MULTIPLY', noise(70, 6), 1.15)), .93); m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; L.new(e, m2.inputs[0]); L.new(out, m2.inputs[6]); m2.inputs[7].default_value = (*wear, 1); out = m2.outputs[2]; mv = math_('MULTIPLY', e, .8); rv = math_('SUBTRACT', rv, math_('MULTIPLY', e, .2))
    bp = N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .0012; bp.inputs['Strength'].default_value = .8; L.new(hgt, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    m['out'] = 0; em = N.new('ShaderNodeEmission'); em.name = 'E'; val = lambda v: v if not isinstance(v, (int, float)) else math_('ADD', v, 0); cb = N.new('ShaderNodeCombineColor'); cb.inputs[0].default_value = 1; L.new(val(rv), cb.inputs[1]); L.new(val(mv), cb.inputs[2]); m['c'] = 1; PASS[name] = (m, out, cb.outputs[0], em, b); return m
PASS = {}
CLOTH = mat('cloth', (.86, .86, .86), .92, weave=1); WEBB = mat('webbing', (.60, .60, .60), .88, weave=1); VEST = mat('vest', (.86, .86, .86), .92, weave=1, band=1); SHELL = mat('shell', (.86, .86, .86), .62, blotch=.2)
CAN = mat('can', (.085, .095, .045), .55, wear=(.42, .41, .38), blotch=.25); STEEL = mat('steel', (.30, .30, .29), .38, .85); YELLOW = mat('band', (.55, .38, .07), .6, wear=(.12, .13, .07), blotch=.25)
CASE = mat('case', (.055, .22, .12), .50, blotch=.12); WHITE = mat('white', (.80, .79, .75), .5); BLACK = mat('black', (.03, .03, .032), .5)
if SET == 'crate': PLY = mat('ply', (.115, .125, .062), .72, wear=(.36, .27, .16), blotch=.38); RAIL = mat('rail', (.060, .068, .036), .5, wear=(.40, .39, .36), blotch=.25); STRAP = mat('strap', (.50, .17, .030), .85, weave=1); FOAM = mat('foam', (.030, .031, .030), .95, blotch=.2); WOOD = mat('wood', (.36, .25, .14), .8, blotch=.35)

# ---- shapes. Blender's z is the game's y; objects are made in the game's own axes (y up) and never turned
def obj(name, V, F, m, kind):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.materials.append(m); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o['kind'] = kind; OBJ.append(o); return o
def box(c, s, m, kind, bev=.004, seg=2, taper=0):
    x, y, z = (a / 2 for a in s); V = [(c[0] + i * x * (1 - taper * (j > 0)), c[1] + j * y, c[2] + k * z * (1 - taper * (j > 0))) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    o = obj('box', V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, kind)
    if bev:
        d = o.modifiers.new('b', 'BEVEL'); d.width = bev; d.segments = seg; d.limit_method = 'NONE'
    return o
def tube(P, r, m, kind, n=6, flat=1):
    P = np.array(P, float); V, F = [], []
    for i, p in enumerate(P):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, [0, 0, 1.] if abs(t[2]) < .8 else [0, 1., 0]); a /= np.linalg.norm(a); b = np.cross(t, a); V += [p + r * (math.cos(k / n * math.tau) * a + flat * math.sin(k / n * math.tau) * b) for k in range(n)]
    for i in range(len(P) - 1): F += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    return obj('tube', V, F + [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))], m, kind)

if SET == 'pickups':
    # ammunition can: a pressed steel body, a lid with a lip, a folding handle, a latch at one end
    box((0, .078, 0), (.268, .150, .138), CAN, 'ammo', .008); box((0, .164, 0), (.282, .030, .152), CAN, 'ammo', .006); box((0, .148, 0), (.276, .006, .146), BLACK, 'ammo', 0); box((0, .006, 0), (.274, .012, .144), CAN, 'ammo', .004)
    for s in (-1, 1): box((0, .080, s * .0685), (.200, .085, .008), CAN, 'ammo', .0035); box((0, .080, s * .0725), (.204, .020, .0022), YELLOW, 'ammo', 0)
    box((0, .180, 0), (.17, .006, .060), CAN, 'ammo', .0025); tube([(-.066, .180, 0), (-.066, .190, 0), (-.050, .196, 0), (.050, .196, 0), (.066, .190, 0), (.066, .180, 0)], .0045, STEEL, 'ammo', 6)
    box((.141, .118, 0), (.010, .088, .046), STEEL, 'ammo', .003); box((.148, .092, 0), (.008, .040, .034), STEEL, 'ammo', .003, taper=.1); box((-.141, .160, 0), (.008, .024, .090), STEEL, 'ammo', .003)

    # medical case: two green shells with a seam, a white cross on the lid, latches and a handle. It lies flat
    box((0, .036, 0), (.300, .066, .210), CASE, 'medkit', .015, 3); box((0, .080, 0), (.300, .046, .210), CASE, 'medkit', .015, 3); box((0, .0635, 0), (.292, .008, .202), BLACK, 'medkit', 0)
    box((0, .1035, -.004), (.040, .003, .124), WHITE, 'medkit', .001, 1); box((0, .1033, -.004), (.124, .003, .040), WHITE, 'medkit', .001, 1); box((0, .1022, -.004), (.236, .0024, .156), CASE, 'medkit', .001, 1)
    for s in (-1, 1): box((s * .092, .064, .106), (.034, .040, .010), WHITE, 'medkit', .003); box((s * .100, .052, -.106), (.030, .030, .008), BLACK, 'medkit', .002)
    tube([(-.050, .056, .103), (-.046, .056, .126), (-.030, .056, .133), (.030, .056, .133), (.046, .056, .126), (.050, .056, .103)], .0075, BLACK, 'medkit', 6)

if SET == 'crate': # 1.2 m wide, 0.8 m high with its lid. The lid turns round its own origin, the hinge at the back (HINGE, in the crate's axes)
    W, D_, Hh = 1.16, .72, .56; t = .028
    box((0, .125 + .014, 0), (W, t, D_), PLY, 'crate', .003, 1)
    for s in (-1, 1):
        box((0, .125 + Hh / 2, s * (D_ - t) / 2), (W, Hh, t), PLY, 'crate', .003, 1); box((s * (W - t) / 2, .125 + Hh / 2, 0), (t, Hh, D_ - 2 * t), PLY, 'crate', .003, 1)
        box((s * .44, .0625, 0), (.10, .125, .74), WOOD, 'crate', .006, 1); box((0, .100, s * .30), (1.18, .05, .09), WOOD, 'crate', .006, 1)
        for x in (-1, 1): box((x * .565, .125 + Hh / 2, s * .345), (.055, Hh + .004, .055), RAIL, 'crate', .005, 2)
        for x in (-.21, .21): box((x, .125 + Hh / 2, s * .368), (.050, Hh - .05, .016), RAIL, 'crate', .004, 1)
        box((0, .148, s * .369), (1.19, .046, .020), RAIL, 'crate', .004, 1); box((0, .125 + Hh - .022, s * .369), (1.19, .044, .020), RAIL, 'crate', .004, 1)
        box((s * .589, .148, 0), (.020, .046, .74), RAIL, 'crate', .004, 1); box((s * .589, .125 + Hh - .022, 0), (.020, .044, .74), RAIL, 'crate', .004, 1)
        tube([(s * .584, .43, -.10), (s * .602, .43, -.10), (s * .630, .37, -.085), (s * .630, .37, .085), (s * .602, .43, .10), (s * .584, .43, .10)], .010, STEEL, 'crate', 6); box((s * .588, .43, 0), (.014, .05, .26), RAIL, 'crate', .003, 1)
        for x in (-.39, .39): box((x, .125 + Hh / 2, s * .3625), (.052, Hh + .0, .006), STRAP, 'crate', 0)
    for x in (-.30, .30): box((x, .610, .384), (.070, .080, .012), STEEL, 'crate', .003, 1)
    box((0, .52, 0), (W - 2 * t - .002, .03, D_ - 2 * t - .002), FOAM, 'crate', 0) # what is inside: a black tray with things lying in it
    for x, z, w, d_, h_, m in ((-.36, -.12, .28, .30, .10, CAN), (-.36, .18, .24, .16, .07, WHITE), (-.02, 0, .30, .52, .075, CASE), (.36, -.14, .26, .24, .09, WOOD), (.36, .15, .26, .22, .11, CAN)): box((x, .535 + h_ / 2 - .002, z), (w, h_, d_), m, 'crate', .008, 1)
    L = lambda c, s_, m, bev=.004, seg=1: box(c, s_, m, 'crate_lid', bev, seg) # y from the top of the box, z from the hinge
    L((0, .072, .37), (1.18, .026, .75), PLY)
    for s in (-1, 1): L((0, .040, .37 + s * .363), (1.20, .082, .026), RAIL); L((s * .588, .040, .37), (.026, .082, .74), RAIL); L((s * .21, .089, .37), (.055, .014, .74), RAIL)
    for x in (-.39, .39):
        L((x, .0885, .37), (.052, .006, .756), STRAP, 0)
        for s in (-1, 1): L((x, .044, .37 + s * .3785), (.052, .092, .006), STRAP, 0)
        tube([(x - .030, .092, .37), (x - .034, .118, .37), (x, .136, .37), (x + .034, .118, .37), (x + .030, .092, .37)], .0065, STEEL, 'crate_lid', 6)
    for x in (-.30, .30): L((x, .022, .752), (.056, .070, .016), STEEL, .003); tube([(x - .02, -.004, .764), (x + .02, -.004, .764)], .007, STEEL, 'crate_lid', 6)

# what people wear, laid down
if SET == 'pickups': b = open(os.path.join(src, 'people.bin'), 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); d = b[4 + n:]
def part(bit):
    p = [p for p in h['parts'] if p['k'] == 'kit' and p['q'] == 1 and p['b'] == bit][0]; un = lambda o, k, s: np.cumsum(np.frombuffer(d[o:o + k * s], np.uint8).reshape(s, k), 1, dtype=np.uint8).T.copy()
    r = un(p['v'], p['n'], 32); return r[:, :6].copy().view('<i2') / 16000, un(p['x'], p['i'], 2).view('<u2').reshape(-1, 3).astype(int), np.floor(r[:, 6:8].copy().view('<i2')[:, 0] / 32000 * 16).astype(int)
def pieces(P, X): # corners that lie in the same place are one; what hangs together is a piece
    _, w = np.unique(np.round(P, 4), axis=0, return_inverse=True); w = w.ravel(); lab = np.arange(w.max() + 1)
    while True:
        l = lab.copy(); m = np.minimum.reduce([lab[w[X[:, i]]] for i in range(3)])
        for i in range(3): np.minimum.at(l, w[X[:, i]], m)
        if (l == lab).all(): break
        lab = l
    return lab[w]
MATS = {9: VEST, 10: WEBB, 11: SHELL, 12: CLOTH}
def lay(kind, bit, turn, keep=None):
    P, X, M = part(bit); lab = pieces(P, X)
    for l in np.unique(lab):
        at = np.where(lab == l)[0]
        if keep and not keep(P[at]): continue
        f = X[np.isin(X[:, 0], at)]; u, inv = np.unique(np.round(P[f].reshape(-1, 3), 4), axis=0, return_inverse=True); f = inv.reshape(-1, 3); f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; obj(kind, turn(u), f, MATS[M[at[0]]], kind)
if SET == 'pickups':
    lay('vest', 256, lambda p: np.stack([p[:, 0] * (1 + .10 * (p[:, 1] < 1.25)), np.where(p[:, 2] < -.03, .052 - (p[:, 2] + .03) * .42 , .052 - (p[:, 2] + .03) * .34) + .006 * np.sin(p[:, 0] * 14 + 1) * np.cos(p[:, 1] * 11), -(p[:, 1] - 1.23)], 1)) # empty, on its back, the chest up
    lay('pack', 1024, lambda p: np.stack([p[:, 0], (p[:, 2] - .09) * .92, -(p[:, 1] - 1.23)], 1), lambda p: p[:, 2].mean() > .10)
    for s in (-1, 1): tube([(s * .075, .012, -.196), (s * .096, .020, -.262), (s * .125, .012, -.300), (s * .172, .008, -.250), (s * .188, .007, -.130), (s * .180, .007, .010), (s * .150, .010, .120)], .022, WEBB, 'pack', 6, .28)
    tube([(-.035, .060, -.222), (-.030, .066, -.250), (.030, .066, -.250), (.035, .060, -.222)], .009, WEBB, 'pack', 5, .5)
    lay('helmet', 2048, lambda p: p - [0, 1.60, -.004])

# ---- one object, one picture
KIND = sorted({o['kind'] for o in OBJ}); dg = bpy.context.evaluated_depsgraph_get()
for o in OBJ:
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); a = o.data.attributes.new('k', 'INT', 'FACE'); a.data.foreach_set('value', [KIND.index(o['kind'])] * len(o.data.polygons))
Y = {}
for k in KIND: # stand on the ground, and a long way from each other
    L = [o for o in OBJ if o['kind'] == k]; y = 0 if k == 'crate_lid' else min(v.co.y for o in L for v in o.data.vertices)
    for o in L:
        for v in o.data.vertices: v.co.y -= y; v.co.x += KIND.index(k) * 3
bpy.context.view_layer.objects.active = OBJ[0]; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.join(); o = bpy.context.object
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004, area_weight=.3); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.005, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(38)) if hasattr(o.data, 'set_sharp_from_angle') else None
tr = o.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t')
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.bake.margin = 6; T = tempfile.mkdtemp(); BIG = SIZE * 2
def bake(kind, what, cs):
    im = bpy.data.images.new(kind, BIG, BIG, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for m, col, orm, em, bsdf in PASS.values():
        N, L = m.node_tree.nodes, m.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = im; N.active = t; O = N['Material Output']
        if what == 'EMIT': L.new(col if kind == 'c' else orm, em.inputs[0]); L.new(em.outputs[0], O.inputs[0])
        else: L.new(bsdf.outputs[0], O.inputs[0])
    bpy.ops.object.bake(type=what, margin=6); a = np.array(im.pixels[:], np.float32).reshape(BIG, BIG, 4)[::-1, :, :3]; a = a.reshape(SIZE, 2, SIZE, 2, 3).mean((1, 3))
    if cs: a = np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, 1) ** (1 / 2.4) - .055)
    if kind == 'n': a = a * 2 - 1; a /= np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-6); a = a * .5 + .5
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(G, f'{SET}_{kind}.webp'), quality=90, method=6)
bake('c', 'EMIT', 1); bake('r', 'EMIT', 0); bake('n', 'NORMAL', 0)

me = o.data; uv = me.uv_layers.active.data; kf = np.zeros(len(me.polygons), int); me.attributes['k'].data.foreach_get('value', kf); cn = me.corner_normals; blob = b''; head = {'parts': {}}
if SET == 'crate': head['hinge'] = [0, .685, -.37]
step = lambda a: (lambda b: np.concatenate([b[:, :1], b[:, 1:] - b[:, :-1]], 1).astype(np.uint8).tobytes())(np.frombuffer(a.tobytes(), np.uint8).reshape(len(a), -1).T.astype(np.int16) & 255)
for i, k in enumerate(KIND):
    R = [(*(round(c, 5) for c in me.vertices[me.loops[l].vertex_index].co), *(round(c, 5) for c in uv[l].uv), *(round(c, 2) for c in cn[l].vector)) for p in np.where(kf == i)[0] for l in me.polygons[p].loop_indices]
    u, ix = np.unique(np.array(R), axis=0, return_inverse=True); ix = ix.ravel(); u[:, 0] -= i * 3; q = float(abs(u[:, :3]).max()); v = np.zeros(len(u), dtype=[('p', '<i2', 3), ('u', '<u2', 2), ('n', 'i1', 3), ('a', 'u1')]); v['p'] = np.round(u[:, :3] / q * 32767); v['u'] = np.round(np.clip(u[:, 3:5], 0, 1) * 65535); v['n'] = np.round(np.clip(u[:, 5:], -1, 1) * 127)
    x = ix.astype('<u2').reshape(-1, 1); lo, hi = u[:, :3].min(0), u[:, :3].max(0); head['parts'][k] = {'n': len(u), 'i': len(ix), 'p': q, 'v': len(blob), 'x': len(blob) + len(u) * 14, 'size': [round(float(a), 3) for a in hi - lo], 'tint': int(k in ('vest', 'pack', 'helmet'))}; blob += step(v) + step(x); print(k, len(ix) // 3, 'triangles', head['parts'][k]['size'])
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(os.path.join(G, SET + '.bin'), 'wb').write(struct.pack('<I', len(j)) + j + blob); print(SET + '.bin', (len(j) + len(blob)) >> 10, 'KB')
