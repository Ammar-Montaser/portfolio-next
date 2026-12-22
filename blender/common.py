import bpy, numpy as np
def mat(name, rough=.55, metal=0, color=None, coat=0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if color is None:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*color, 1)
    return m
def obj(name, v, f, m, col=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(v).tolist(), [], np.asarray(f).tolist()) if not isinstance(f, list) else me.from_pydata([tuple(map(float, x)) for x in v], [], f)
    me.update()
    if col is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        c = np.ones((len(me.vertices), 4), np.float32); c[:, :3] = np.clip(col, 0, 1); a.data.foreach_set('color', c.ravel())
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def tube(path, r, k=6, caps=True):
    path = np.asarray(path, float); n = len(path); r = np.broadcast_to(r, n)
    T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    N = np.cross(T[0], [.3, .8, .5]); N /= np.linalg.norm(N); V = []
    for i in range(n):
        N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N); B = np.cross(T[i], N)
        for j in range(k):
            a = 2 * np.pi * j / k; V.append(path[i] + r[i] * (np.cos(a) * N + np.sin(a) * B))
    F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
    if caps: F += [tuple(range(k))[::-1], tuple((n - 1) * k + j for j in range(k))]
    return V, F
def join(parts):
    V, F = [], []
    for v, f in parts: o = len(V); V += list(v); F += [tuple(i + o for i in q) for q in f]
    return V, F
def shot(path, cam, tgt, lens=70, res=(900, 1100), bg=(.8, .78, .02), samples=32):
    import mathutils
    s = bpy.context.scene
    for o in [o for o in s.objects if o.type in ('LIGHT', 'CAMERA')]: bpy.data.objects.remove(o)
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); c.data.lens = lens
    c.location = cam; c.rotation_euler = (mathutils.Vector(tgt) - c.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = c
    for loc, e, sz in (((-1.6, -2.4, 2.8), 90, 1.6), ((2.4, -1.4, 1.8), 40, 1.6), ((1.2, 2.2, 2.6), 120, 1), ((-1.8, 1.8, 2), 80, 1)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = sz; lo = bpy.data.objects.new('l', l); s.collection.objects.link(lo)
        lo.location = loc; lo.rotation_euler = (mathutils.Vector(tgt) - lo.location).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.get('W') or bpy.data.worlds.new('W'); s.world = w; w.use_nodes = True
    bgn = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bgn: bgn.inputs[0].default_value = (*bg, 1); bgn.inputs[1].default_value = .6
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
        for d in p.devices: d.use = True
        s.cycles.device = 'GPU'
    except Exception as e: print(e)
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = res; s.render.filepath = path; bpy.ops.render.render(write_still=True)
