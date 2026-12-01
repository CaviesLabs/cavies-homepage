"""The plush cavy with real hair, in Blender (Cycles). One still of the three cavies, to judge against
concepts/a-plush.png before anything in the film is built on it. The cavy itself is built in cavy_lib.py, which
the film's frames (cavy_film.py) use too.

  blender -b -P blender/cavy_still.py -- --out out/cavy-blender.png [--samples 256] [--cpu]
      [--only ginger] [--dist 4.6] [--camx 0] [--density 0.3] [--fine 1] [--hair 1] [--res 1] [--quick]

The body is the same shape the film uses (src/cavy.js, shape()). Coordinates below are the film's
(x forward, y up, z to the cavy's left... the camera looks down -z); to_bl() turns them into Blender's.

The fur is placed fibre by fibre (round 2). Round 1 used Blender's particle hair: it could only grow straight
out, so the pile read as towelling, and its "advanced" velocity settings gave lengths thirty times too long.
Here every fibre has its own root, direction, curve, length and colour, worked out below with numpy and
written into one Curves object per cavy (cavy_lib.py):
  - the pile lies over: it flows away from the nose across the face, then down and back over the body;
  - fibres grow in small clumps that draw together towards the tip (wisps), with a few loose ones (fluff);
  - the coat patches are fibre colours, mixed at the borders like the seams of a sewn plush toy;
  - the pile is shorter on the face and shortest round the eyes, nose and mouth.
"""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cavy_lib import *
import cavy_lib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
OUT = arg('out', '//cavy-blender.png'); SAMPLES = int(arg('samples', 256)); CPU = '--cpu' in argv
QUICK = '--quick' in argv; ONLY = arg('only', '')
CAMDIST = float(arg('dist', 8.9)); CAMX = float(arg('camx', 0.0)); CAMY = float(arg('camy', 0.55)); SCALE_RES = float(arg('res', 1.0))
cavy_lib.configure(density=arg('density', 1.0), fine=arg('fine', 1.0), hair=arg('hair', 1.0), rough=arg('rough', 0.6))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

for k, (nm, a_, b_, ea, eb, hd, cx, hp) in enumerate(COATS):
    if not ONLY or nm in ONLY.split(','): cavy(nm, a_, b_, ea, eb, hd, cx, happy=hp, seed=11 + k, holding=hp)

# a sheet of paper for the middle one to nibble
bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=12, size=1)
paper = bpy.context.object; paper.name = 'paper'
if ONLY and 'ginger' not in ONLY.split(','): paper.hide_render = True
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
el, dist = 0.25, CAMDIST
co.location = to_bl(Vector((CAMX, CAMY + dist * math.sin(el), dist * math.cos(el))))
co.rotation_euler = (to_bl(Vector((CAMX, CAMY, 0))) - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = dist - 0.4; cam.dof.aperture_fstop = 5.6

cycles_settings(scene, SAMPLES, CPU)
scene.render.resolution_x, scene.render.resolution_y = (960, 540) if QUICK else (int(1920 * SCALE_RES), int(1080 * SCALE_RES))
if QUICK: scene.cycles.samples = 48
scene.view_settings.view_transform = 'Standard'
scene.render.filepath = OUT; scene.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
print('wrote', OUT)
