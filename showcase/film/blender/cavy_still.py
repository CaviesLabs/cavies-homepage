"""The plush cavy with real hair, in Blender (Cycles). One still of the three cavies, to judge against
concepts/a-plush.png before anything in the film is built on it.

  blender -b -P blender/cavy_still.py -- --out out/cavy-blender.png [--samples 192] [--cpu]

The body is the same shape the film uses (src/cavy.js, shape()). Coordinates below are the film's
(x forward, y up, z to the cavy's left... the camera looks down -z); to_bl() turns them into Blender's.
Coat colours are separate hair systems, each grown from its own patch (a vertex group), like the patches
of a sewn plush toy.
"""
import bpy, math, sys
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
OUT = arg('out', '//cavy-blender.png'); SAMPLES = int(arg('samples', 192)); CPU = '--cpu' in argv
SCALE_HAIR = float(arg('hair', 1.0)); QUICK = '--quick' in argv

CY = 0.53
CREAM = '#fff2d2'
def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def ss(a, b, v):
    t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t)
def shape(x, y, z):
    n = 2.5; k = (abs(x) ** n + abs(y) ** n + abs(z) ** n) ** (-1 / n)
    x *= k; y *= k; z *= k
    X, Y, Z = x * 0.7, y * 0.56, z * 0.61
    if y > 0: Y += 0.07 * math.exp(-((x - 0.3) ** 2) / 0.14) * y
    Z *= 1 + 0.05 * math.exp(-((x + 0.4) ** 2) / 0.2)
    Z *= 1 - 0.07 * ss(0.6, 1, x)
    Z *= 1 + 0.1 * math.exp(-((x - 0.5) ** 2) / 0.06) * clamp(0.3 - y)
    X -= 0.05 * ss(0.5, 1, x) * clamp(y + 0.2)
    if Y < -0.47: Y = -0.47 + (Y + 0.47) * 0.2
    return Vector((X, Y + CY, Z))
def on(x, y, z, push=1.0):
    d = Vector((x, y, z)).normalized(); v = shape(d.x, d.y, d.z)
    return Vector((v.x * push, CY + (v.y - CY) * push, v.z * push))
to_bl = lambda v: Vector((v.x, -v.z, v.y))          # film (x, y up, z) -> Blender (x, y, z up)
from_bl = lambda v: Vector((v.x, v.z, -v.y))
def hexcol(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (a,)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------- materials ----------------
def mat_plain(name, col, rough=0.6, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = hexcol(col); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = hexcol(col); b.inputs['Emission Strength'].default_value = emit
    return m
def mat_hair(name, col):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); h = nt.nodes.new('ShaderNodeBsdfHairPrincipled')
    h.parametrization = 'COLOR'; h.inputs['Color'].default_value = hexcol(col)
    h.inputs['Roughness'].default_value = 0.78; h.inputs['Radial Roughness'].default_value = 0.85
    for key, val in (('Coat', 0.0), ('Random Roughness', 0.25), ('Random Color', 0.12)):
        if key in h.inputs: h.inputs[key].default_value = val
    nt.links.new(h.outputs[0], out.inputs['Surface'])
    return m

def blob(name, scale, pos, rot=(0, 0, 0), offset=(0, 0, 0), seg=48, rings=32, mat=None):
    """A stretched ball, placed in film coordinates (three.js order: offset, scale already in the mesh; then rotate XYZ; then move)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1)
    o = bpy.context.object; o.name = name
    R = Euler(rot, 'XYZ').to_matrix()
    for v in o.data.vertices:
        p = from_bl(v.co); p = Vector((p.x * scale[0] + offset[0], p.y * scale[1] + offset[1], p.z * scale[2] + offset[2]))
        v.co = to_bl(R @ p + Vector(pos))
    bpy.ops.object.shade_smooth()
    if mat: o.data.materials.append(mat)
    return o
def tube(name, pts, radius, mat):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): b = to_bl(q); p.co = (b.x, b.y, b.z, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o
def frame_at(p, out=0.04):
    n = (p - Vector((0.2, CY, 0))).normalized(); r = Vector((0, 1, 0)).cross(n).normalized(); u = n.cross(r).normalized()
    return p + n * out, r, u, n

def hair(o, name, group, count, mat_slot, length, children=12):
    o.modifiers.new(name, 'PARTICLE_SYSTEM'); ps = o.particle_systems[-1]; st = ps.settings; st.name = name
    st.type = 'HAIR'; st.count = max(10, int(count)); st.hair_length = length * SCALE_HAIR; st.emit_from = 'FACE'; st.use_emit_random = True
    st.hair_step = 4; st.material = mat_slot
    st.child_type = 'INTERPOLATED'; st.rendered_child_count = children; st.child_percent = 2 if False else children
    st.root_radius = 1.0; st.tip_radius = 0.35; st.radius_scale = 0.0075; st.shape = 0.25
    for key, val in (('clump_factor', 0.22), ('clump_shape', 0.1), ('roughness_1', 0.012), ('roughness_1_size', 0.6), ('roughness_2', 0.02), ('roughness_endpoint', 0.035),
                     ('factor_random', 0.006), ('length_random', 0.25), ('child_length', 1.0), ('child_roundness', 0.2), ('virtual_parents', 0.0), ('use_hair_bspline', True)):
        try: setattr(st, key, val)
        except Exception as e: print('setting skipped', key, e)
    try: st.object_align_factor = (-0.004, 0.0, -0.008)      # brushed a little back and down
    except Exception as e: print('align skipped', e)
    if group: ps.vertex_group_density = group
    if 'len' in o.vertex_groups: ps.vertex_group_length = 'len'
    return ps

def cavy(name, coatA, coatB, earA, earB, heading, x, z=0.0, happy=False):
    parts = []
    # ---- body: the film's shape, with patches as vertex groups ----
    bpy.ops.mesh.primitive_uv_sphere_add(segments=224, ring_count=140, radius=1)
    body = bpy.context.object; body.name = name + '-body'
    dirs = [from_bl(v.co).normalized() for v in body.data.vertices]
    for v, d in zip(body.data.vertices, dirs): v.co = to_bl(shape(d.x, d.y, d.z))
    bpy.ops.object.shade_smooth()
    groups = {k: body.vertex_groups.new(name=k) for k in ('A', 'B', 'cream', 'blush', 'len')}
    cheek = [Vector((0.74, -0.26, 0.62)).normalized(), Vector((0.74, -0.26, -0.62)).normalized()]
    sums = dict(A=0.0, B=0.0, cream=0.0, blush=0.0)
    coat = body.data.color_attributes.new('Coat', 'FLOAT_COLOR', 'POINT')
    cols = dict(A=hexcol(coatA), B=hexcol(coatB), cream=hexcol(CREAM), blush=hexcol('#f59ab0'))
    for i, d in enumerate(dirs):
        phi = abs(math.atan2(d.z, d.x)); t = d.y
        if t > 0.3: hw = 0.19 + (0.1 - 0.19) * (t - 0.3) / 0.7
        elif t > -0.2: hw = 0.47 + (0.19 - 0.47) * (t + 0.2) / 0.5
        elif t > -0.75: hw = 1.3 + (0.47 - 1.3) * (t + 0.75) / 0.55
        else: hw = 4.0
        cream = 1 - ss(hw - 0.025, hw + 0.025, phi)
        tuft = math.exp(-((d.x - 0.28) ** 2) / 0.045 - (d.z ** 2) / 0.03) * (1 if d.y > 0.7 else 0)
        cream = max(cream, clamp(tuft * 1.6))
        blush = max(math.exp(-(d.angle(c) ** 2) / 0.016) for c in cheek) * 0.92 * (1 - cream * 0.3)
        a = (1 if d.z > 0 else 0) * (1 - cream) * (1 - blush); b = (1 if d.z <= 0 else 0) * (1 - cream) * (1 - blush)
        w = dict(A=a, B=b, cream=cream * (1 - blush * 0.6), blush=blush)
        for k, val in w.items():
            if val > 0.002: groups[k].add([i], val, 'REPLACE'); sums[k] += val
        tw = sum(w.values()) or 1.0
        coat.data[i].color = tuple(sum(cols[k][c] * w[k] for k in w) / tw for c in range(3)) + (1.0,)
        ln = 0.29 * (1 - 0.4 * ss(0.3, 0.66, d.x)) * (0.55 + 0.45 * ss(-0.6, -0.2, d.y)) + tuft * 0.9
        groups['len'].add([i], clamp(ln, 0.05, 1.0), 'REPLACE')
    skin = mat_plain(name + '-skin', '#e9dccb', 1.0); at = skin.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Coat'
    skin.node_tree.links.new(at.outputs['Color'], skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    mats = [skin, mat_hair(name + '-A', coatA), mat_hair(name + '-B', coatB), mat_hair(name + '-cream', CREAM), mat_hair(name + '-blush', '#f59ab0')]
    for m in mats: body.data.materials.append(m)
    total = sum(sums.values()); PARENTS = 26000
    for slot, k in ((2, 'A'), (3, 'B'), (4, 'cream'), (5, 'blush')):
        hair(body, name + '-' + k, k, PARENTS * sums[k] / total, slot, 0.2)
    parts.append(body)

    dark = mat_plain(name + '-eye', '#1a1114', 0.06); white = mat_plain(name + '-hl', '#ffffff', 0.3, emit=3.0)
    lip = mat_plain(name + '-lip', '#5a3b40', 0.6); pink = mat_plain(name + '-pink', '#f5a9b8', 0.85)
    for s in (1, -1):
        ep = on(0.76, 0.17, 0.62 * s, 1.02)
        if not happy:
            parts.append(blob(name + '-eye', (0.118 * 0.8, 0.118 * 1.06, 0.118 * 0.9), ep, mat=dark))
            parts.append(blob(name + '-hl', (0.04,) * 3, ep + Vector((0.085, 0.055, 0.03 * s)), seg=16, rings=10, mat=white))
            parts.append(blob(name + '-hl2', (0.017,) * 3, ep + Vector((0.1, -0.04, -0.035 * s)), seg=12, rings=8, mat=white))
        else:
            c, r, u, n = frame_at(on(0.76, 0.15, 0.62 * s, 1.0), 0.07)
            parts.append(tube(name + '-arc', [c + r * 0.085 * math.cos(a) + u * (0.085 * math.sin(a) - 0.03) for a in [math.pi * i / 16 for i in range(17)]], 0.024, dark))
        # ear: a soft flap with its own hair
        ear = blob(name + '-ear', (0.19, 0.06, 0.26), on(0.42, 0.72, 0.62 * s, 0.98), rot=(1.0 * s, 0.28 * s, 0), offset=(0, 0, 0.19 * s), seg=64, rings=40, mat=mat_plain(name + '-earskin', '#e9dccb', 1.0))
        ear.data.materials.append(mat_hair(name + '-earhair', earA if s > 0 else earB))
        hair(ear, name + '-ear', None, 2600, 2, 0.06)
        parts.append(ear)
        parts.append(blob(name + '-paw', (0.085, 0.068, 0.077), on(0.95, -0.5, 0.36 * s, 1.09), seg=24, rings=16, mat=pink))
        for fx in (0.46, -0.28): parts.append(blob(name + '-foot', (0.143, 0.066, 0.11), Vector((fx, 0.05, 0.3 * s)), seg=24, rings=16, mat=pink))
    c, r, u, n = frame_at(on(1, -0.04, 0, 1.0), 0.05)
    nose = blob(name + '-nose', (0.062, 0.042, 0.03), Vector((0, 0, 0)), seg=24, rings=16, mat=mat_plain(name + '-nosem', '#f08fa6', 0.5))
    Mx = Matrix((r, u, n)).transposed()
    for v in nose.data.vertices: v.co = to_bl(Mx @ from_bl(v.co) + c)
    parts.append(nose)
    parts.append(tube(name + '-phil', [c + u * -0.035, c + u * -0.082], 0.011, lip))
    for s in (1, -1):
        parts.append(tube(name + '-lip', [c + r * (0.042 * s + 0.042 * math.cos(a)) + u * (-0.084 - 0.042 * math.sin(a)) for a in [math.pi * i / 12 for i in range(13)]], 0.011, lip))
    root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root)
    for p in parts: p.parent = root
    root.location = to_bl(Vector((x, 0, z))); root.rotation_euler = (0, 0, heading)
    return root

cavy('teal', '#43cfc3', '#dcaee6', '#35c4b8', '#d49fe0', -math.pi / 2 + 0.22, -1.75)
cavy('ginger', '#f0a868', '#8a5a48', '#e79a5e', '#7a4c3c', -math.pi / 2, 0.0, happy=True)
cavy('lav', '#c9c1ea', '#f3e6c8', '#b5abe2', '#f0bcc6', -math.pi / 2 - 0.22, 1.75)

# a sheet of paper for the middle one to nibble
bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=12, size=1)
paper = bpy.context.object; paper.name = 'paper'
for v in paper.data.vertices:
    a, b = v.co.x, v.co.y + 0.5                      # b: 0 at the mouth, 1 at the far edge
    p = Vector((a * 0.95 + 0.25 * b, 0.36 * (1 - b) ** 1.6 + 0.012, 0.74 + b * 1.25))   # film coords: drapes from the mouth to the floor
    v.co = to_bl(p)
bpy.ops.object.shade_smooth(); paper.data.materials.append(mat_plain('paperm', '#fbf9f2', 0.75))

# ---------------- set, light, camera ----------------
bpy.ops.mesh.primitive_plane_add(size=400); floor = bpy.context.object; floor.data.materials.append(mat_plain('floor', '#f6efe6', 0.95))
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = hexcol('#f6efe6'); world.node_tree.nodes['Background'].inputs[1].default_value = 0.5
def area(name, pos, size, watts, col='#fff6ea'):
    li = bpy.data.lights.new(name, 'AREA'); li.size = size; li.energy = watts; li.color = hexcol(col)[:3]
    o = bpy.data.objects.new(name, li); bpy.context.collection.objects.link(o); o.location = to_bl(Vector(pos))
    o.rotation_euler = (to_bl(Vector((0, 0.5, 0))) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 1.75; sun.angle = math.radians(26); sun.color = hexcol('#fff3e2')[:3]
so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so)
so.rotation_euler = (to_bl(Vector((0, 0, 0))) - to_bl(Vector((-5.5, 8.5, 6.5)))).to_track_quat('-Z', 'Y').to_euler()
area('fill', (6.5, 3.5, 6.0), 8.0, 90, '#f3f0ff')
area('rim', (1.0, 6.0, -6.5), 6.0, 160)
cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(22)
co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); scene.camera = co
el, dist = 0.25, 8.9
co.location = to_bl(Vector((0, 0.55 + dist * math.sin(el), dist * math.cos(el))))
co.rotation_euler = (to_bl(Vector((0, 0.55, 0))) - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = dist - 0.4; cam.dof.aperture_fstop = 5.6

scene.render.engine = 'CYCLES'; scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = (960, 540) if QUICK else (1920, 1080)
if QUICK: scene.cycles.samples = 32
scene.view_settings.view_transform = 'Standard'
try: scene.cycles_curves.shape = 'THICK'; scene.cycles_curves.subdivisions = 3
except Exception as e: print('curve settings skipped', e)
if not CPU:
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices: d.use = d.type in ('OPTIX', 'CUDA')
        scene.cycles.device = 'GPU'
    except Exception as e: print('GPU not set, rendering on the processor:', e)
dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if o.name == 'teal-body':
        e = o.evaluated_get(dg)
        for ps in e.particle_systems:
            ls = [(pp.hair_keys[-1].co - pp.hair_keys[0].co).length for pp in list(ps.particles)[:400] if len(pp.hair_keys) > 1]
            print('HAIR', ps.name, 'parents', len(ps.particles), 'length min/mean/max', round(min(ls), 3), round(sum(ls) / len(ls), 3), round(max(ls), 3))
        print('BODY size', [round(v, 2) for v in e.dimensions])
scene.render.filepath = OUT; scene.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
