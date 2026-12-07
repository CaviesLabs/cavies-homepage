"""The family's poses for "One press", in Blender (Cycles): one still per pose the film asks of them, each at the
framing the film's animatic uses (output/showcase-2026-12/one-press-animatic-r2-sheet.jpg), for the poses round
(target: studio-os growth/showcase/family/TARGET.md, "The family's poses"). The family is built once (family_lib.py,
the accepted look) and posed cell by cell; the table, laptop, paper, desk, lamp, bench and button are plain
stand-in blocks at the right sizes (three.js builds them in the film), so the paws have something to meet.

  blender -b -P blender/family_poses.py -- --out OUTDIR [--cells after-morning,press] [--samples 128] [--res 0.5]
      [--quick] [--full after-morning,throw-release,press] [--time]
  OUTDIR/pose-<cell>.png for each cell (960x540 by default; --full renders those cells at 1920x1080 and 256 samples
  as full-<cell>.png). --time renders after-morning at 1920x1080 at 128 and 256 samples with all three and with the
  owner alone, and prints the seconds (job D). Paths are absolute.

Cells: after-morning (the child holds up a drawing, the owner turns to look), before-morning (the owner behind the
laptop and the paper, not looking), before-night (slumped at the desk), after-evening (waving to the helpers on
leaving), leave (standing up and walking off), throw-windup and throw-release (after-lunch), after-dinner (eating),
press (the paw on the button).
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
OUT = arg('out', ''); QUICK = '--quick' in argv
SAMPLES = int(arg('samples', 32 if QUICK else 128)); RES = float(arg('res', 0.5))
FULL = [c for c in arg('full', '').split(',') if c]
family_lib.configure(density=0.3 if QUICK else 1.0); cavy_lib.configure(density=0.3 if QUICK else 1.0)
bpy.ops.wm.read_factory_settings(use_empty=True); family_lib.reset()
scene = bpy.context.scene; T0 = time.time(); os.makedirs(OUT, exist_ok=True)

# ---------------- stand-ins ----------------
def mat(name, col, rough=0.7, emit=0.0): return mat_plain(name, col, rough, emit)
M_TABLE, M_DESK, M_DARK, M_PAPER = mat('table', '#e9dcc8', 0.6), mat('desk', '#efe8de', 0.55), mat('laptop', '#3b2a2e', 0.4), mat('paper', '#f7f4ec', 0.8)
M_BENCH, M_BUTTON, M_RIM, M_WALL = mat('bench', '#7a2f3a', 0.6), mat('button', '#8a2c3a', 0.35), mat('rim', '#ede6dc', 0.5), mat('wall', '#efe6da', 0.9)
M_BALL, M_CHAIR = mat('ball', '#cfe04f', 0.8), mat('chair', '#c99a64', 0.6)
SETS = {}
def box(name, size, loc, m, set_, rot=(0, 0, 0), bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size; o.rotation_euler = rot
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3
    o.data.materials.append(m); SETS.setdefault(set_, []).append(o); return o
def cyl(name, r, h, loc, m, set_, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=64, rotation=rot); o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth(); bv = o.modifiers.new('bev', 'BEVEL'); bv.width = 0.02; bv.segments = 3; bv.limit_method = 'ANGLE'
    o.data.materials.append(m); SETS.setdefault(set_, []).append(o); return o
def sphere(name, r, loc, m, set_):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24); o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth(); o.data.materials.append(m); SETS.setdefault(set_, []).append(o); return o
def show_set(names):
    for k, objs in SETS.items():
        for o in objs: o.hide_render = k not in names

TOP = 2.3                                      # table and desk tops; chairs' seats at the still's height
SEAT = 1.45
# the home table: the family sits behind it, facing the camera (as the animatic's breakfast and dinner)
box('home-table', (9.0, 2.2, 0.14), (0, -1.0, TOP - 0.07), M_TABLE, 'home')
for x in (-4.2, 4.2):
    for y in (-1.9, -0.1): box('home-leg', (0.16, 0.16, TOP - 0.14), (x, y, (TOP - 0.14) / 2), M_TABLE, 'home')
box('home-wall', (30, 0.2, 14), (0, 5.5, 7), M_WALL, 'home', bevel=0)
for x in (-2.0, 2.1): cyl('plate', 0.38, 0.05, (x, -0.95, TOP + 0.025), M_RIM, 'home')
# the table's skirt (as the animatic's, with its red band) hides the seats; a stool under each of the family
box('home-skirt', (9.0, 0.06, 0.62), (0, -2.08, TOP - 0.38), M_TABLE, 'home', bevel=0.01)
box('home-band', (9.02, 0.07, 0.07), (0, -2.09, TOP - 0.62), mat('band', '#7a2f3a', 0.6), 'home', bevel=0)
for x in (-3.3, 0.0, 3.3):
    box('stool', (1.9, 1.7, 0.14), (x, 1.15, SEAT - 0.09), M_CHAIR, 'home')
    for dx in (-0.8, 0.8):
        for dy in (0.45, 1.85): box('stool-leg', (0.12, 0.12, SEAT - 0.16), (x + dx, dy, (SEAT - 0.16) / 2), M_CHAIR, 'home')
# the drawing (a sheet with a few crayon marks), the laptop and the paper stack
def drawing(set_):
    o = bpy.data.objects.new('drawing', None); bpy.context.collection.objects.link(o)      # unscaled, so the marks keep their shape
    box('drawing-sheet', (1.25, 0.012, 0.95), (0, 0, 0), M_PAPER, set_, bevel=0).parent = o
    for col, pts in (('#d9534f', [(-0.3, -0.18), (-0.3, 0.1), (-0.12, 0.25), (0.06, 0.1), (0.06, -0.18), (-0.3, -0.18)]),
                     ('#f0ad2e', [(0.26 + 0.12 * math.cos(a), 0.2 + 0.12 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)]),
                     ('#5cb85c', [(-0.45, -0.25), (-0.1, -0.22), (0.2, -0.26), (0.45, -0.23)]),
                     ('#3a7bd5', [(0.18, -0.15), (0.18, 0.02), (0.3, 0.02), (0.3, -0.15)])):
        pts = [(x * 1.22, z * 1.22) for x, z in pts]
        cu = bpy.data.curves.new('crayon', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.016
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for p_, (x, z) in zip(sp.points, pts): p_.co = (x, -0.012, z, 1)
        c = bpy.data.objects.new('crayon', cu); bpy.context.collection.objects.link(c); cu.materials.append(mat('crayon', col, 0.9)); c.parent = o
        SETS[set_].append(c)
    return o
def laptop(loc, rot, set_):
    e = bpy.data.objects.new('laptop', None); bpy.context.collection.objects.link(e); e.location = loc; e.rotation_euler = (0, 0, rot)
    b = box('lap-base', (1.3, 0.9, 0.06), (0, 0, 0.03), M_DARK, set_); b.parent = e
    s = box('lap-screen', (1.3, 0.05, 0.88), (0, -0.45, 0.44), M_DARK, set_); s.parent = e
    s.rotation_euler = (math.radians(-12), 0, 0); s.location = (0, -0.43 - 0.44 * math.sin(math.radians(12)), 0.06 + 0.44 * math.cos(math.radians(12)))
    return e
def paper_stack(loc, h, set_, n=14):
    rng = np.random.default_rng(int(loc[0] * 100) % 97)
    for i in range(n):
        box('paper', (1.0, 0.72, h / n * 0.9), (loc[0] + rng.normal(0, 0.03), loc[1] + rng.normal(0, 0.03), loc[2] + h / n * (i + 0.5)), M_PAPER, set_,
            rot=(0, 0, rng.normal(0, 0.06)), bevel=0.004)

# the desk (before-night, after-evening, leave, press): a white desk, the owner's chair behind it
box('desk', (5.2, 2.2, 0.16), (0, -1.0, TOP - 0.08), M_DESK, 'desk')
box('desk-front', (5.2, 0.1, TOP - 0.3), (0, -2.05, (TOP - 0.16) / 2), M_DESK, 'desk')
box('desk-wall', (30, 0.2, 14), (0, 5.5, 7), M_WALL, 'desk', bevel=0)
box('chair-seat', (2.6, 2.1, 0.16), (0, 1.3, SEAT - 0.1), M_CHAIR, 'chair')
box('chair-back', (2.6, 0.16, 2.4), (0, 2.45, SEAT + 1.1), M_CHAIR, 'chair')
for x in (-1.15, 1.15):
    for y in (0.4, 2.2): box('chair-leg', (0.14, 0.14, SEAT - 0.18), (x, y, (SEAT - 0.18) / 2), M_CHAIR, 'chair')
paper_stack((-1.7, -0.9, TOP), 1.3, 'night'); laptop((0.35, -0.9, TOP), math.pi, 'night')
box('phone', (0.42, 0.8, 0.05), (1.75, -1.1, TOP + 0.025), M_DARK, 'night', rot=(0, 0, 0.15))
cyl('lamp-base', 0.28, 0.06, (-2.15, -0.2, TOP + 0.03), M_DARK, 'night'); cyl('lamp-arm', 0.035, 1.4, (-2.15, -0.2, TOP + 0.7), M_DARK, 'night')
cyl('lamp-shade', 0.32, 0.36, (-1.85, -0.45, TOP + 1.35), mat('shade', '#7a2f3a', 0.5), 'night', rot=(0.5, 0.3, 0))
box('frame', (0.9, 0.08, 1.1), (2.1, -0.4, TOP + 0.55), mat('frame', '#7a2f3a', 0.5), 'night', rot=(0.18, 0, -0.2))
laptop((0.6, -0.9, TOP), math.pi, 'evening')
box('mug-e', (0.32, 0.32, 0.4), (2.0, -1.0, TOP + 0.2), mat('mugm', '#7a2f3a', 0.4), 'evening', bevel=0.08)
# the bench and the ball (after-lunch)
box('bench-seat', (3.4, 1.2, 0.14), (-3.4, 1.8, 1.35), M_BENCH, 'bench'); box('bench-back', (3.4, 0.14, 1.0), (-3.4, 2.35, 2.15), M_BENCH, 'bench')
for x in (-4.9, -1.9): box('bench-leg', (0.16, 1.0, 1.3), (x, 1.8, 0.65), M_BENCH, 'bench')
# the press: a round button about as wide as the paw, on the desk
BTN = (0.0, -0.9, TOP + 0.17); PRESS_EL = float(arg('press-el', 64))
cyl('btn-base', 0.33, 0.08, (BTN[0], BTN[1], TOP + 0.04), M_RIM, 'press'); cyl('btn', 0.25, 0.14, (BTN[0], BTN[1], TOP + 0.1), M_BUTTON, 'press')

# ---------------- light ----------------
L = still_light(scene, aim=Vector((0, 0.5, 2.6)))
lamp = bpy.data.lights.new('lamp', 'POINT'); lamp.energy = 0; lamp.shadow_soft_size = 0.25; lamp.color = hexcol('#ffd39a')[:3]
lo = bpy.data.objects.new('lamp', lamp); bpy.context.collection.objects.link(lo)
def light(kind):
    w = L['world'].node_tree.nodes['Background']; sun = L['sun'].data
    fill, rim = L['fill'].data, L['rim'].data; floor = L['floor'].data.materials[0].node_tree.nodes['Principled BSDF']
    w.inputs[0].default_value = hexcol('#f6efe6'); w.inputs[1].default_value = 0.5; sun.energy = 1.75; sun.color = hexcol('#fff3e2')[:3]
    fill.energy = 90 * 6.25; fill.color = hexcol('#f3f0ff')[:3]; rim.energy = 160 * 6.25; lamp.energy = 0
    floor.inputs['Base Color'].default_value = hexcol('#f6efe6')
    if kind == 'evening':                          # warmer and lower, a pendant over the table
        sun.energy = 1.1; sun.color = hexcol('#ffd9a8')[:3]; w.inputs[1].default_value = 0.35; fill.energy = 60 * 6.25
        lamp.energy = 2500; lo.location = (0, -0.6, 7.5)
    elif kind == 'night':                          # the desk lamp alone, a dim blue room
        sun.energy = 0.0; w.inputs[0].default_value = hexcol('#5a6488'); w.inputs[1].default_value = 0.95
        fill.energy = 90 * 6.25; fill.color = hexcol('#8f9cd6')[:3]; rim.energy = 60 * 6.25
        lamp.energy = 6000; lo.location = (-1.25, -0.35, TOP + 1.25)
    elif kind == 'outside':
        floor.inputs['Base Color'].default_value = hexcol('#e2e9d3'); sun.energy = 2.0

# ---------------- the cast ----------------
FAM = {nm: Member(nm, props=True) for nm in ('owner', 'partner', 'child')}
HELP = []
for k, (nm, a_, b_, ea, eb, hd, cx, hp) in enumerate(COATS):
    HELP.append(cavy(nm, a_, b_, ea, eb, 0.0, 0.0, happy=hp, seed=11 + k, holding=False))
DRAW = drawing('drawing'); BALL = sphere('ball', 0.13, (0, 0, 0), M_BALL, 'ball')
TOAST_P = toast_parts('partner-toast', Vector((0, 0, 0)), (0.25, 0.35, -0.3), size=0.95)
for o in TOAST_P: o.parent = FAM['partner'].root; SETS.setdefault('ptoast', []).append(o)
print('cast built %.1f s' % (time.time() - T0))
def show(names):
    for nm, m in FAM.items():
        for o in m.root.children_recursive: o.hide_render = nm not in names
    for i, h in enumerate(HELP):
        for o in [h] + list(h.children_recursive): o.hide_render = 'helpers' not in names
def at_local(m, p):
    """Blender point -> film coordinates of a member's body (after its last placing)."""
    return from_bl(m.root.matrix_world.inverted() @ Vector(p))
def to_world(m, p): return m.root.matrix_world @ to_bl(Vector(p))
def sheet_grip(m, centre_w, normal_w, width):
    """Both paws on the side edges of a flat sheet (centre, its facing direction, in Blender), in local film coordinates."""
    c = at_local(m, centre_w); n = (at_local(m, Vector(centre_w) + Vector(normal_w)) - c).normalized()
    across = Vector((0, 1, 0)).cross(n).normalized()
    out = {}
    for side, s in (('R', 1), ('L', -1)):
        d = across * s
        if d.z * s < 0: d = -d
        out[side] = dict(at=tuple(c + d * (width / 2 / m.root.matrix_world.to_scale().x + 0.06) - n * 0.05), palm=tuple(-d), cup=None)
    return out
def seat(m, x, y=1.3, heading=-math.pi / 2):
    m.place((x, y, SEAT + 0.06 - 0.04 * m.size), heading, m.size)
def camera_front(tgt, dist, el, fov=25, az=0.0):
    cam = scene.camera
    off = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
    cam.location = Vector(tgt) + off; cam.rotation_euler = (-off).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle_y = math.radians(fov)
cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'VERTICAL'; co = bpy.data.objects.new('cam', cd); bpy.context.collection.objects.link(co); scene.camera = co

# ---------------- the cells ----------------
def cell_morning(after):
    show(['owner', 'partner', 'child']); show_set(['home', 'drawing'] + ([] if after else ['laptop']))
    light('day')
    ow, pa, ch = FAM['owner'], FAM['partner'], FAM['child']
    seat(pa, -3.3, heading=-math.pi / 2 + 0.25); seat(ch, 0.0); seat(ow, 3.3, heading=-math.pi / 2 - (0.42 if after else 0.0))
    # the child holds the drawing up in front, turned towards the owner
    dc = Vector((0.5, -0.3, 2.95)); dn = Vector((0.55, -1.0, 0.0)).normalized()
    DRAW.location = dc; DRAW.rotation_euler = (0, 0, math.atan2(dn.x, -dn.y))
    ch.pose(look=tuple(to_world(ow, (0.6, 2.3, 0.0))), mouth='happy', arms=sheet_grip(ch, dc, dn, 1.25))
    pa.pose(props=True, look=tuple(dc), arms={'R': dict(at=(1.48, 1.15, 0.42), palm=(0, 0, -1), cup=0.35), 'L': dict(at=(1.48, 1.15, -0.42), palm=(0, 0, 1), cup=0.35)})
    if after:
        ow.pose(props=True, look=tuple(dc), lean=(0.05, -0.07), mouth='happy',
                arms={'R': dict(at=(1.48, 1.31, 0.42), palm=(0, 0, -1), cup=0.35), 'L': dict(at=(1.48, 1.31, -0.42), palm=(0, 0, 1), cup=0.35)})
    else:
        # behind the laptop: head down to the screen, paws on the keys
        for o in SETS.get('laptop', []): pass
        ow.pose(props=False, look=tuple(Vector((3.0, -0.55, 2.6))), lean=(0.14, 0.0), mouth='flat', eyes='half',
                arms={'R': dict(at=tuple(at_local(ow, (3.6, -0.2, TOP + 0.17))), palm=(0, -1, 0), toes=True),
                      'L': dict(at=tuple(at_local(ow, (3.0, -0.2, TOP + 0.17))), palm=(0, -1, 0), toes=True)})
    camera_front((0.2, 0.0, 3.4), 19.5, math.radians(9))

def build_laptop_home():
    laptop((3.3, -0.85, TOP), math.pi, 'laptop'); paper_stack((5.0, -0.9, TOP), 0.95, 'laptop')

def cell_night():
    show(['owner']); show_set(['desk', 'chair', 'night']); light('night')
    ow = FAM['owner']; seat(ow, 0.0, 1.2)
    ow.pose(lean=(0.45, 0.08), squash=0.05, head=(0.12, 0.35, 0.2), eyes='half', mouth='tired',
            arms={'R': dict(at=tuple(at_local(ow, (-0.55, -0.3, TOP + 0.13))), palm=(0, -1, 0)),
                  'L': dict(at=tuple(at_local(ow, (0.55, -0.35, TOP + 0.13))), palm=(0, -1, 0))})
    camera_front((0.3, 0.0, 3.3), 13.5, math.radians(10))

def cell_evening():
    show(['owner', 'helpers']); show_set(['desk', 'evening']); light('day')
    for h, (x, hd) in zip(HELP, ((-2.0, -math.pi / 2 + 0.5), (-1.25, -math.pi / 2 + 0.3), (-0.5, -math.pi / 2 + 0.1))):
        h.location = (x, -1.1 + 0.25 * (x + 1.25), TOP); h.rotation_euler = (0, 0, hd + 0.35)
    ow = FAM['owner']; ow.place((3.7, -0.4, 0.0), -math.pi / 2 - 0.45, ow.size)
    hc = Vector((-1.25, -1.1, TOP + 0.6))
    ow.pose(seated=False, look=tuple(hc), eyes='happy', mouth='open', lean=(0.0, 0.08),
            arms={'R': dict(at=(0.4, 2.3, 1.7), palm=(1.0, 0.0, 0.0), toes=True), 'L': dict(at=(0.85, 1.15, -0.95))})
    camera_front((0.8, 0.0, 2.6), 19.0, math.radians(8))

def cell_leave():
    show(['owner']); show_set(['desk', 'chair']); light('day')
    bpy.data.objects['chair-seat'].location.x = -0.8
    ow = FAM['owner']; ow.place((3.7, 0.2, 0.0), -0.42, ow.size)
    ow.pose(seated=False, hop=0.18, squash=-0.04, lean=(0.14, 0.0), feet=((0.28, 0.14), (-0.22, 0.0)), head=(0.0, -0.05, 0.0), mouth='happy',
            arms={'R': dict(at=(1.0, 1.15, 1.0)), 'L': dict(at=(-0.35, 1.1, -1.1))})
    camera_front((1.8, 0.4, 2.3), 17.0, math.radians(8), az=0.0)

def cell_throw(release):
    show(['owner']); show_set(['bench', 'ball']); light('outside')
    ow = FAM['owner']; ow.place((0.6, 0.6, 0.0), -0.2 if release else -math.pi / 2 + 0.6, ow.size)
    if not release:                                   # facing the camera, turned to where it throws; the ball out to the side
        paw = Vector((0.25, 1.45, 1.75))
        ow.pose(seated=False, lean=(-0.1, 0.14), look=(7.0, -3.0, 2.2), mouth='flat',          # eyes on where the ball goes
                arms={'R': dict(at=tuple(paw), palm=(0.0, 1.0, 0.0), cup=0.24), 'L': dict(at=(1.2, 1.75, -1.0), palm=(0.3, -0.2, -1), toes=True)})
        bp = paw + Vector((0.0, 1.0, 0.0)) * (0.125 + 0.13 / ow.size + 0.01)
    else:
        paw = Vector((1.35, 1.85, 0.6))
        ow.pose(seated=False, lean=(0.16, -0.04), head=(0.1, -0.12, 0.0), eyes='happy', mouth='open', hop=0.06, feet=((0.15, 0.08), (0, 0)),
                arms={'R': dict(at=tuple(paw), palm=(1.0, 0.25, 0.0), toes=True), 'L': dict(at=(0.4, 1.2, -1.15))})
        bp = paw + Vector((1.5, 0.9, -0.1))
    BALL.location = to_world(ow, bp)
    camera_front((0.0, 0.6, 2.3), 17.5, math.radians(7), az=0.25)

def cell_dinner():
    show(['owner', 'partner', 'child']); show_set(['home', 'ptoast']); light('evening')
    ow, pa, ch = FAM['owner'], FAM['partner'], FAM['child']
    seat(pa, -3.3, heading=-math.pi / 2 + 0.25); seat(ch, 0.0); seat(ow, 3.3, heading=-math.pi / 2 - 0.3)
    tm = Vector((fpt(1.92, -0.28).x + 0.3, 1.92, -0.28))                     # the partner's toast at its mouth, as the child's
    for o in TOAST_P: o.matrix_parent_inverse = Matrix.Identity(4); o.location = to_bl(tm)
    ch.pose(props=True, mouth='open', look=tuple(to_world(pa, (0.6, 2.3, 0.0))),
            arms={'R': dict(at=(1.33, 1.66, 0.3), palm=(0, 0, -1), cup=0.34), 'L': dict(at=(1.33, 1.66, -0.3), palm=(0, 0, 1), cup=0.34)})
    pa.pose(props=False, mouth='open', caps=[(tm - Vector((0, 0.3, 0)), tm + Vector((0, 0.3, 0)), 0.34)],
            arms={'R': dict(at=tuple(tm + Vector((-0.04, -0.2, 0.32))), palm=(0, 0.3, -1), cup=0.34), 'L': dict(at=tuple(tm + Vector((-0.04, -0.2, -0.32))), palm=(0, 0.3, 1), cup=0.34)})
    ow.pose(props=True, eyes='happy', look=tuple(to_world(ch, (0.6, 2.3, 0.0))),
            arms={'R': dict(at=(1.48, 1.31, 0.42), palm=(0, 0, -1), cup=0.35), 'L': dict(at=(1.48, 1.31, -0.42), palm=(0, 0, 1), cup=0.35)})
    camera_front((0.2, 0.0, 3.4), 19.5, math.radians(9))

def cell_press():
    show(['owner']); show_set(['desk', 'press']); light('day')
    # the insert shot: the owner's arm reaches in from the top edge. The arms are short beside the round body (no
    # plush arm reaches far past its belly), so the owner stands where its paw just reaches and only its left arm is
    # rendered; the body is out of frame in the film's shot too.
    ow = FAM['owner']; btn = Vector(BTN); y = 1.0
    for _ in range(10):
        ow.place((-0.3, y, SEAT + 0.06 - 0.04 * ow.size), -math.pi / 2 - 0.1, ow.size, lean=(0.3, 0.0)); bpy.context.view_layer.update()
        d = (at_local(ow, btn + Vector((0, 0, 0.12))) - ow._shoulder(1)[1]).length; y += (1.2 - d) * ow.size
    ow.pose(lean=(0.3, 0.0), mouth='happy', arms={'R': dict(at=tuple(at_local(ow, btn + Vector((0, 0, 0.12)))), palm=(0.0, -1, 0.0), toes=True, alone=True)})
    keep = set(ow.arms['R'])                                       # the right paw, as the film's state ('paw', hand right)
    for o in ow.root.children_recursive: o.hide_render = o not in keep
    print('PRESS owner at y %.2f, paw %.2f from the shoulder' % (y, d))
    camera_front((btn.x - 0.08, btn.y + 0.12, btn.z + 0.1), 2.5, math.radians(PRESS_EL), fov=26, az=0.3)

CELLS = {'after-morning': lambda: cell_morning(True), 'before-morning': lambda: cell_morning(False), 'before-night': cell_night,
         'after-evening': cell_evening, 'leave': cell_leave, 'throw-windup': lambda: cell_throw(False), 'throw-release': lambda: cell_throw(True),
         'after-dinner': cell_dinner, 'press': cell_press}
build_laptop_home()
todo = [c for c in arg('cells', ','.join(CELLS)).split(',') if c]
TIMES = {}
def render(path, samples, res):
    cycles_settings(scene, samples); scene.render.resolution_x, scene.render.resolution_y = res
    scene.view_settings.view_transform = 'Standard'; scene.render.filepath = path
    t = time.time(); bpy.ops.render.render(write_still=True); dt = time.time() - t
    print('RENDER %s %d samples %dx%d: %.1f s' % (os.path.basename(path), samples, res[0], res[1], dt)); return dt
for c in todo:
    t = time.time(); CELLS[c](); TIMES[c] = time.time() - t
    if c in FULL: render(os.path.join(OUT, 'full-%s.png' % c), 256, (1920, 1080))
    render(os.path.join(OUT, 'pose-%s.png' % c), SAMPLES, (int(1920 * RES), int(1080 * RES)))
print('POSE TIMES', ', '.join('%s %.1f s' % kv for kv in TIMES.items()))
if '--time' in argv:                                                       # job D
    CELLS['after-morning']()
    for s in (128, 256): render(os.path.join(OUT, 'time-three-%d.png' % s), s, (1920, 1080))
    show(['owner']); show_set(['home'])
    for s in (128, 256): render(os.path.join(OUT, 'time-owner-%d.png' % s), s, (1920, 1080))
print('total %.1f s' % (time.time() - T0))
