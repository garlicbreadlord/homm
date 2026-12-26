"""python shot.py folder name out.png [yaw pitch dist fov tx ty tz paint far] : a picture of a model, Cycles"""
import bpy, sys, json, math, numpy as np
from mathutils import Vector
a = sys.argv[1:]; D, N, OUT = a[:3]; f = [float(x) for x in a[3:10]] + [35, 12, 16, 30, 0, 1.4, 0][len(a[3:10]):]; paint = a[10] if len(a) > 10 else '#2d4a6e'
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; m = json.load(open(f'{D}/{N}.json')); O = m.get('origin', {}); B = lambda p: (p[0], -p[2], p[1])
def img(k, cs):
    i = bpy.data.images.load(f"{D}/{m['texture']}_{k}.webp"); i.colorspace_settings.name = cs; return i
def mat(glass):
    M = bpy.data.materials.new('g' if glass else 'm'); M.use_nodes = True; T = M.node_tree; n, l = T.nodes, T.links; b = n['Principled BSDF']
    if glass: b.inputs['Base Color'].default_value = (.02, .03, .035, 1); b.inputs['Roughness'].default_value = .05; b.inputs['Alpha'].default_value = .5; return M
    t = {}
    for k, cs in (('c', 'sRGB'), ('n', 'Non-Color'), ('m', 'Non-Color')): t[k] = n.new('ShaderNodeTexImage'); t[k].image = img(k, cs)
    sn = n.new('ShaderNodeSeparateColor'); l.new(t['n'].outputs[0], sn.inputs[0]); sm = n.new('ShaderNodeSeparateColor'); l.new(t['m'].outputs[0], sm.inputs[0]); l.new(sn.outputs[2], b.inputs['Roughness']); l.new(sm.outputs[1], b.inputs['Metallic'])
    c = n.new('ShaderNodeCombineColor'); l.new(sn.outputs[0], c.inputs[0]); l.new(sn.outputs[1], c.inputs[1]); c.inputs[2].default_value = 1; nm = n.new('ShaderNodeNormalMap'); l.new(c.outputs[0], nm.inputs['Color']); l.new(nm.outputs[0], b.inputs['Normal'])
    h = paint.lstrip('#'); lin = [((int(h[i:i + 2], 16) / 255) ** 2.2) * 1.8 for i in (0, 2, 4)]; mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; l.new(sm.outputs[0], mx.inputs[0]); l.new(t['c'].outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*lin, 1); l.new(mx.outputs[2], b.inputs['Base Color'])
    if 'CULL' in __import__('os').environ: # like the game: faces seen from behind are not there
        ge = n.new('ShaderNodeNewGeometry'); tr = n.new('ShaderNodeBsdfTransparent'); ms = n.new('ShaderNodeMixShader'); l.new(ge.outputs['Backfacing'], ms.inputs[0]); l.new(b.outputs[0], ms.inputs[1]); l.new(tr.outputs[0], ms.inputs[2]); l.new(ms.outputs[0], n['Material Output'].inputs[0])
    return M
mm, mg = mat(0), mat(1)
for k, p in m.items():
    if not (isinstance(p, dict) and 'index' in p): continue
    o = O.get(k.replace('glass_', 'door_'), (0, 0, 0)) if k not in ('glass',) else (0, 0, 0); P = np.array(p['position']).reshape(-1, 3) + o; me = bpy.data.meshes.new(k); me.from_pydata([B(q) for q in P], [], np.array(p['index']).reshape(-1, 3).tolist()); u = me.uv_layers.new(); uv = np.array(p['uv']).reshape(-1, 2)[p['index']]; u.data.foreach_set('uv', uv.ravel()); nr = np.array(p['normal']).reshape(-1, 3)[p['index']]; me.normals_split_custom_set([B(q) for q in nr]); me.materials.append(mg if k.startswith('glass') else mm); S.collection.objects.link(bpy.data.objects.new(k, me))
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -2.05 if 'NOGROUND' in __import__('os').environ else 0)); g = bpy.data.materials.new('gr'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .12, .12, 1); g.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9; bpy.context.object.data.materials.append(g)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
L = bpy.data.lights.new('s', 'SUN'); L.energy = 3.6; L.angle = .02; o = bpy.data.objects.new('s', L); o.rotation_euler = (math.radians(48), 0, math.radians(35)); S.collection.objects.link(o)
y, p, d = math.radians(f[0]), math.radians(f[1]), f[2]; t = Vector(B(f[4:7])); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); c.location = t + Vector((math.sin(y) * math.cos(p), math.cos(y) * math.cos(p), math.sin(p))) * d; c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.angle = math.radians(f[3]); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.resolution_x, S.render.resolution_y = 1200, 800; S.view_settings.view_transform = 'Standard'; S.render.filepath = OUT; bpy.ops.render.render(write_still=True)
