"""The family's puppy, in Blender (Cycles), for its look round (target: studio-os growth/showcase/family/TARGET.md,
"The puppy's look"). The puppy is built in family_lib.py (Puppy); its lead and ball are three.js props in the film,
so here they are simple stand-ins.

  blender -b -P blender/puppy_still.py -- --mode still --out OUT.png [--samples 256] [--quick]
      the puppy beside the child and a helper on the accepted still's rug, in the accepted still's light
  blender -b -P blender/puppy_still.py -- --mode poses --out OUTDIR [--samples 128]
      the three film poses (sit with the lead in its mouth, run, jump for the ball), side and three-quarter:
      OUTDIR/pose-<name>-<view>.png, 960x540
  blender -b -P blender/puppy_still.py -- --mode filmsize --out OUT.png [--px 170]
      a 1920x1080 frame framed as the bench shot (after-lunch): the owner standing with the ball beside the bench,
      the puppy sitting beside it, the camera moved until the puppy is --px pixels tall
  blender -b -P blender/puppy_still.py -- --mode concept --out OUT.png [--head turn,nod,tilt]
      the puppy sitting, framed as the rough's puppy (1080x1080), for the side by side with it
  --time renders the puppy alone at 1920x1080 at 128 and 256 samples and prints the seconds (job D).
Paths are absolute (Blender reads a relative one from the drive's root).
"""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family_lib import *
import cavy_lib, family_lib
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
MODE = arg('mode', 'still'); OUT = arg('out', ''); QUICK = '--quick' in argv
SAMPLES = int(arg('samples', 48 if QUICK else (256 if MODE in ('still', 'filmsize') else 128)))
DEN = 0.3 if QUICK else 1.0
family_lib.configure(density=DEN); cavy_lib.configure(density=0.3 if QUICK else 1.0)
bpy.ops.wm.read_factory_settings(use_empty=True); family_lib.reset()
scene = bpy.context.scene; T0 = time.time()
LEAD = mat_plain('lead', '#b5393c', 0.55); BALL = mat_plain('ball', '#cfe04f', 0.8)

def lead(p, floor_to=(-0.35, 0.55), fz=0.03):
    """A lead held across the mouth: a short bar between the lips, the cord from one corner down to a loop on the floor."""
    a = p.at('head', (1.0, 0.975, -0.15)); b = p.at('head', (1.0, 0.975, 0.15))
    tube('lead-bar', [from_bl(a.lerp(b, t)) for t in np.linspace(0, 1, 8)], 0.028, LEAD)     # tube() takes film coordinates
    f = Vector((b.x + floor_to[0], b.y + floor_to[1], fz))                 # where the cord meets the floor
    c = Vector((b.x + 0.12 * floor_to[0], b.y + 0.12 * floor_to[1], fz + 0.02))     # it hangs, then lies on the floor
    pts = [b * (1 - t) ** 2 + c * 2 * t * (1 - t) + f * t * t for t in np.linspace(0, 1, 14)]
    d = Vector((floor_to[0], floor_to[1], 0)).normalized(); sd = Vector((-d.y, d.x, 0))
    pts += [f + d * (0.25 * t) + sd * (0.12 * math.sin(math.pi * t)) for t in np.linspace(0.1, 1, 6)]
    e = pts[-1]; pts += [e + d * (0.2 * math.sin(a_)) + sd * (0.14 * (1 - math.cos(a_))) for a_ in np.linspace(0.2, 2 * math.pi, 15)]
    tube('lead', [from_bl(q) for q in pts], 0.027, LEAD)
def ball(at, r=0.13):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=48, ring_count=24); o = bpy.context.object; bpy.ops.object.shade_smooth()
    o.data.materials.append(BALL); return o
def camera(loc, tgt, fov=25):
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(fov)
    co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); scene.camera = co
    co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return co
def aim_cam(co, loc, tgt):
    co.location = loc; co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def px_height(o):
    """How many pixels tall an object's mesh is in the frame."""
    bpy.context.view_layer.update(); M = o.matrix_world
    co = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[::7]
    ys = [world_to_camera_view(scene, scene.camera, M @ Vector(v)).y for v in co]
    return (max(ys) - min(ys)) * scene.render.resolution_y
def render(path, samples=SAMPLES, res=(1920, 1080)):
    cycles_settings(scene, samples); scene.render.resolution_x, scene.render.resolution_y = res
    scene.view_settings.view_transform = 'Standard'; scene.render.filepath = path; scene.render.image_settings.file_format = 'PNG'
    t = time.time(); bpy.ops.render.render(write_still=True); dt = time.time() - t
    print('RENDER %s %d samples %dx%d: %.1f s' % (os.path.basename(path), samples, res[0], res[1], dt)); return dt

if MODE == 'still':
    rug((-0.35, 0.25, 0.0))                                             # its middle under the puppy, where the coil starts
    RUG = 0.14                                                          # the coil's top is 0.167: the plush sinks into it a little
    HEAD = tuple(float(v) for v in arg('head', '-12,28,-12').split(','))   # turn, nod, tilt: the face to the camera, a curious tilt
    p = Puppy(density=DEN); p.pose('sit', place=(-0.35, 0.2, RUG), heading=-math.pi / 2 + 0.75, head=HEAD, tail=(-35, 25))
    lead(p, floor_to=(0.75, -0.35), fz=0.167 + 0.022)
    ch = Member('child', props=False)
    ch.place((2.1, 2.0, RUG), -math.pi / 2 - 0.6, SIZE['child'])
    ch.pose(seated=False, look=tuple(p.at('head', (0.8, 1.25, 0.0))), mouth='happy',
            arms={'R': dict(at=(1.28, 1.25, 0.42)), 'L': dict(at=(1.28, 1.25, -0.42))})
    k = 0; nm, a_, b_, ea, eb, hd, cx, hp = COATS[k]
    hroot = cavy(nm, a_, b_, ea, eb, -math.pi / 2 + 0.35, 0.0, happy=False, seed=11 + k, holding=False)
    hroot.location = (-2.2, 1.2, RUG)
    still_light(scene, aim=Vector((0, 0.8, 1.0)))
    el = math.radians(26); tgt = Vector((0.15, 1.0, 1.45)); dist = 11.6
    camera(tgt + Vector((0, -math.cos(el), math.sin(el))) * dist, tgt, 25)
    scene.camera.data.dof.use_dof = True; scene.camera.data.dof.focus_distance = dist; scene.camera.data.dof.aperture_fstop = 8.0
    print('scene built %.1f s' % (time.time() - T0))
    render(OUT, res=(960, 540) if QUICK else (1920, 1080))

elif MODE == 'poses':
    still_light(scene, aim=Vector((0, 0.0, 0.8)))
    p = Puppy(density=DEN)
    co = camera((0, -6, 1), (0, 0, 0.8), 25)
    os.makedirs(OUT, exist_ok=True)
    for name, extra in (('sit', None), ('run', None), ('jump', None)):
        for o in [o for o in bpy.data.objects if o.name.startswith(('lead', 'ball'))]: bpy.data.objects.remove(o)
        p.pose(name, place=(0, 0, 0), heading=0.0)
        if name == 'sit': lead(p, floor_to=(0.55, -0.3))
        if name == 'jump': ball(p.at('head', (1.2, 1.08, 0.0)))
        top = 2.4 if name == 'jump' else 1.0
        for view, loc in (('side', (0.15, -6.4, top + 1.7)), ('tq', (4.6, -4.6, top + 2.2))):
            aim_cam(co, loc, (0.15, 0, top * 0.62 + 0.25))
            render(os.path.join(OUT, 'pose-%s-%s.png' % (name, view)), res=(480, 270) if QUICK else (960, 540))

elif MODE == 'concept':                                                  # sitting, framed as the rough's puppy, for the side by side
    still_light(scene, aim=Vector((0, 0.0, 0.8)))
    HEAD = tuple(float(v) for v in arg('head', '-25,26,-8').split(','))
    p = Puppy(density=DEN); p.pose('sit', place=(0, 0, 0), heading=0.0, head=HEAD, mouth='smile', tail=(-35, 25))
    camera((2.6, -5.6, 1.5), (0.05, 0, 0.78), 21)
    render(OUT, res=(540, 540) if QUICK else (1080, 1080))

elif MODE == 'filmsize':
    floor = '#e4ead7'
    still_light(scene, aim=Vector((0, 0.5, 1.5)), floor=floor)
    box_m = mat_plain('bench', '#7a2f3a', 0.6)
    for x, (sx, sy, sz), z in ((-3.1, (3.4, 1.2, 0.14), 1.35), (-3.1, (3.4, 0.14, 1.0), 2.15), (-4.6, (0.16, 1.0, 1.35), 0.67), (-1.6, (0.16, 1.0, 1.35), 0.67)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 1.6 + (0.55 if sy < 0.5 else 0.0), z)); o = bpy.context.object; o.scale = (sx, sy, sz); o.data.materials.append(box_m)
    ow = Member('owner', props=False); ow.place((0.0, 0.6, 0.0), -math.pi / 2 + 0.35, SIZE['owner'])
    p = Puppy(density=DEN); p.pose('sit', place=(2.35, 0.1, 0.0), heading=-math.pi / 2 - 0.85)
    head_pt = tuple(p.at('head', (0.8, 1.25, 0.0)))
    paw = Vector((1.5, 1.35, -0.75))                                    # the near (left) paw held out level towards the puppy, palm up
    ow.pose(seated=False, look=head_pt, lean=(0.06, 0.0), mouth='happy', arms={'L': dict(at=tuple(paw), palm=(0, 1, 0), cup=0.25)})
    c = ow.root.matrix_world @ to_bl(paw)                               # the ball sits in the palm (the paw is 0.125 thick, times its size)
    ball(c + Vector((0, 0, 0.125 * SIZE['owner'] + 0.13 - 0.02)))
    co = camera((0, -14, 4.2), (0.6, 0.6, 1.4), 25)
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    want = float(arg('px', 170)); d = 14.0
    for _ in range(4):
        h = px_height(p.skin); d *= h / want; aim_cam(co, Vector((0.6, 0.6, 1.4)) + (Vector((0, -14, 4.2)) - Vector((0.6, 0.6, 1.4))).normalized() * d, (0.6, 0.6, 1.4))
    print('PUPPY height in the frame: %.0f px (camera %.1f away)' % (px_height(p.skin), d))
    render(OUT)

if '--time' in argv:                                                      # job D: the puppy alone at 1920x1080
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVES', 'CURVE') and not o.name.startswith(('puppy', 'floor')): o.hide_render = True
    for s in (128, 256): render(os.path.join(os.path.dirname(OUT) if MODE != 'poses' else OUT, 'time-puppy-%d.png' % s), samples=s)
print('total %.1f s' % (time.time() - T0))
