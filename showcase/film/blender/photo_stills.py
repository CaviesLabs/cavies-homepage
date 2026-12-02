"""The two photos in the owner's photo frame (render group 1, 3 Dec 2026; the treatment's thread):
  old: the family the owner only sees in a photo: the partner, the child and the puppy, at the park;
  new: the one that drops into the frame on the end card: all of them at the park, the owner in the picture, the
       puppy with the ball.
The accepted family and puppy (family_lib.py: Member, Puppy, their look accepted 2 Dec 2026), posed for a photo, sat on
the grass in front of a simple park in the bench set's colours (src/sets.js buildBench: grass #cfe4b2, hills #b9d99a,
trees #9a7a62 and #8fcf9a / #6fbf85, bushes #86c48f, the day sky #b9dcef to #eef7fb), in the accepted still's light.
Portrait at the frame's aspect (the photo plane is 1.04 by 1.3: 4 to 5), 768 x 960.

  blender -b -P blender/photo_stills.py -- --old <abs path .png> --new <abs path .png> [--samples 128] [--quick]
All built in code: no image or model is read.
"""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family_lib import *
import cavy_lib, family_lib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
OLD = os.path.abspath(arg('old', 'out/photo-old.png')); NEW = os.path.abspath(arg('new', 'out/photo-new.png'))
QUICK = '--quick' in argv; SAMPLES = int(arg('samples', 32 if QUICK else 128))
family_lib.configure(density=0.3 if QUICK else 1.0)
T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); family_lib.reset()
scene = bpy.context.scene
FAR = Vector((0, 0, -1000))

# ---------------- the park (Blender coordinates: x across the picture, y away from the camera, z up) ----------------
L = still_light(scene, aim=Vector((0.0, 0.5, 2.0)), floor='#cfe4b2')
def sphere(name, r, loc, col, scale=(1, 1, 1), rough=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24); o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat_plain(name + 'm', col, rough)); return o
def cylinder(name, r0, r1, h, loc, col):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r0, depth=h, location=loc, vertices=24); o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat_plain(name + 'm', col, 0.9)); return o
# the sky: a plane far behind, its own light (not lit), the day sky's gradient
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 40, 14)); sky = bpy.context.object; sky.name = 'sky'; sky.scale = (120, 50, 1); sky.rotation_euler = (math.pi / 2, 0, 0)
sm = bpy.data.materials.new('skym'); sm.use_nodes = True; N = sm.node_tree.nodes; Lk = sm.node_tree.links
for n in list(N): N.remove(n)
out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); cr = N.new('ShaderNodeValToRGB')
cr.color_ramp.elements[0].color = hexcol('#eef7fb'); cr.color_ramp.elements[1].color = hexcol('#b9dcef'); cr.color_ramp.elements[0].position = 0.3; cr.color_ramp.elements[1].position = 0.5
Lk.new(tc.outputs['Generated'], sp.inputs[0]); Lk.new(sp.outputs['Y'], cr.inputs['Fac']); Lk.new(cr.outputs['Color'], em.inputs['Color']); Lk.new(em.outputs['Emission'], out.inputs['Surface'])
em.inputs['Strength'].default_value = 1.0; sky.data.materials.append(sm)
sky.visible_shadow = False; sky.visible_diffuse = False; sky.visible_glossy = False
# far hills, two trees, a few bushes (the bench set's shapes and colours)
for x, y, r, s in ((-16, 30, 13, 0.32), (4, 33, 16, 0.26), (20, 29, 12, 0.34)): sphere('hill', r, (x, y, 0), '#b9d99a', (1, 1, s))
rng = np.random.default_rng(9)
def tree(x, y, s):
    cylinder('trunk', 0.32 * s, 0.5 * s, 4.6 * s, (x, y, 2.3 * s), '#9a7a62')
    for i in range(10):
        sphere('leaf', (1.2 + rng.random() * 0.7) * s, (x + (rng.random() - 0.5) * 3.2 * s, y + (rng.random() - 0.5) * 2.4 * s, (5.0 + rng.random() * 1.8) * s), '#6fbf85' if i % 3 == 0 else '#8fcf9a')
tree(-6.2, 9.0, 1.15); tree(7.5, 14.0, 1.3)
for x, y, s in ((-2.5, 7.0, 1.1), (3.6, 9.5, 0.9), (10.5, 8.0, 1.0)):
    for dx, dz, dy, r in ((0, 0.55, 0, 0.9), (-0.75, 0.4, 0.2, 0.65), (0.7, 0.42, -0.1, 0.7), (0.15, 0.9, -0.25, 0.6)):
        sphere('bush', r * s, (x + dx * s, y + dy * s, dz * s), '#86c48f' if rng.random() > 0.5 else '#74b884')
print('park', round(time.time() - T0, 1), 's')

# ---------------- the camera: portrait 4:5, a little above, the family in the lower half ----------------
cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(34)
co = bpy.data.objects.new('cam', cam); scene.collection.objects.link(co); scene.camera = co
TGT = Vector((0.1, 0.0, 2.7)); EL = math.radians(16); DIST = 15.3
co.location = TGT + Vector((0, -math.cos(EL), math.sin(EL))) * DIST
co.rotation_euler = (TGT - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = DIST; cam.dof.aperture_fstop = 5.6
EYE = co.location.copy()

# ---------------- the family, sat on the grass, faces to the camera ----------------
SEAT = lambda sc: 0.06 - 0.04 * sc
def face_cam(x, y): return math.atan2(EYE.y - y, EYE.x - x)       # the heading that faces the camera (Blender: forward is (cos h, sin h))
t = time.time()
M = {r: Member(r, props=False) for r in ('owner', 'partner', 'child')}
P = Puppy()
print('built', round(time.time() - t, 1), 's')
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.24, segments=48, ring_count=24); ball = bpy.context.object; ball.name = 'ball'
bpy.ops.object.shade_smooth(); ball.data.materials.append(mat_plain('ballm', '#a9d63f', 0.55))

# where each one sits in each photo: (x, y, turn from facing the camera, sideways lean toward the middle)
LAY = {
    'new': dict(owner=(-1.9, 0.9, 0.12, 0.05), partner=(2.0, 1.1, -0.15, -0.06), child=(0.3, -1.3, 0.0, 0.0), pup=(-1.8, -1.9)),
    'old': dict(partner=(-1.0, 0.9, 0.12, 0.06), child=(1.25, -0.9, -0.12, -0.05), pup=(-1.5, -1.8)),
}
def photo(kind, path):
    lay = LAY[kind]
    for r, m in M.items():
        if r not in lay: m.root.matrix_world = Matrix.Translation(FAR); bpy.context.view_layer.update(); continue
        x, y, turn, side = lay[r]; sc = SIZE[r]
        m.pose(place=(x, y, SEAT(sc)), heading=face_cam(x, y) + turn, scale=sc, lean=(0.0, side), seated=True,
               look=EYE + Vector((0, 0, -0.3)), mouth='happy')
    px, py = lay['pup']; held = kind == 'new'
    P.pose('sit', place=(px, py, 0.0), heading=face_cam(px, py) + 0.35, scale=1.0, head=(-10, 12 if held else 22, 6),
           mouth='open' if held else 'smile', eyes='happy', tail=(-30, 12))
    ball.location = P.at('head', (1.2, 1.08, 0.0)) if held else FAR
    bpy.context.view_layer.update()
    scene.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True)
    print('PHOTO', kind, round(time.time() - t, 1), 's ->', path, flush=True)

cycles_settings(scene, SAMPLES)
scene.render.resolution_x, scene.render.resolution_y = (384, 480) if QUICK else (768, 960)
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
photo('new', NEW); photo('old', OLD)
print('total', round(time.time() - T0, 1), 's')
