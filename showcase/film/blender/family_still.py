"""The family of "One press" as big plush guinea pigs, in Blender (Cycles): one still of the owner, the partner
and the child at a breakfast table with the three helpers on the table for scale, to judge against
output/showcase-2026-12/concepts-family/a-big-cavies.png (target: studio-os growth/showcase/family/TARGET.md).

  blender -b -P blender/family_still.py -- --out out/family.png [--samples 256] [--quick] [--nofur]
      [--density 1] [--res 1] [--cpu] [--only owner,child] [--view owner] [--nohelpers] [--noprops]
  --view NAME frames one character's head, arms and what it holds (trials); --only builds only those characters.

The family is built by family_lib.py (Member: the builders that were in this file when Meow accepted the still,
moved there unchanged and drawing the same random numbers, so this still is the accepted picture). This file keeps
the scene: the table, chairs, rug, teapot, toast basket and plate, the helpers on the table (cavy_lib.cavy(), the
accepted builder, called as cavy_still.py calls it), the light and the camera. cavy_lib.py is not edited.

Round 2 (2 Dec 2026), after Meow's verdict on round 1 (faces small on big bodies, an arm like a sash, a scarf like
a band, a bare table with the chairs far apart):
  - The face is modelled, not painted on: a full, rounded muzzle pad and chubby cheeks are part of the body's
    shape (bshape), the face sits in the upper half (eyes at about 30 per cent down, as in the rough), the eyes
    are bigger (about a tenth of the body's width, half sunk, small highlights), the muzzle is cream with short
    fur combed out from the nose, the cheeks carry a strong blush.
  - Arms are short, thick front legs: one tapered limb each from inside the shoulder to the paw, furred in the
    coat colour where it leaves the body; the held mug is bigger and sits close to the chest.
  - The scarf is real knit: every row of stitches is a yarn tube (a stockinette loop path) laid over a soft
    core, with a short fuzz on the yarn; it wraps thick and lumpy under the chin and hangs a long flat end
    with a fringe.
    A second, thinner turn crosses the first at the front and runs into the knot.
  - The owner's glasses stand in front of the eyes: two round gold rims with a bridge over the nose and arms
    back to the ears (no glass: a faint glass disc greyed the eyes).
  - Staging, as in the rough: the owner and the partner sit at the two ends of the table turned in towards it,
    the child behind; the table is dressed (a striped linen runner hanging over the near edge, a teapot with a
    painted sprig on a woven trivet, a toast basket with a gingham cloth, a plate of jam toast), a braided coil
    rug, and the camera looks down at 30 degrees, framed tight on the family.

Size: a helper is about 1.1 tall; a grown-up's body is 3.3 tall seated (times 1.2; the child 0.95). Their fur is
the helper's recipe at about 2.2 times the scale (fibre width, clump spread, length 0.22), a little shaggier.
Coordinates: as cavy_lib (film: x forward, y up, z to the side); each character is built at the origin and its
root placed after. Props and the layout are in Blender's coordinates.
"""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family_lib import *
import cavy_lib, family_lib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
OUT = arg('out', '//family.png'); SAMPLES = int(arg('samples', 256)); CPU = '--cpu' in argv
QUICK = '--quick' in argv; NOFUR = '--nofur' in argv; RES = float(arg('res', 1.0))
DEN = float(arg('density', 0.25 if QUICK else 1.0)); ONLY = arg('only', ''); VIEW = arg('view', '')
NOHELP = '--nohelpers' in argv; NOPROPS = '--noprops' in argv
if QUICK or NOFUR: cavy_lib.configure(density=0.05 if NOFUR else 0.3)   # trials only; the still keeps the accepted helpers
family_lib.configure(density=DEN, nofur=NOFUR)
T0 = time.time()

bpy.ops.wm.read_factory_settings(use_empty=True); family_lib.reset()
scene = bpy.context.scene

# placement in Blender's coordinates: x across the picture, y away from the camera, z up
TABLE_C, TABLE_A, TABLE_B, TABLE_H = (0.0, 0.5), 3.1, 2.0, 1.6
SEAT_H = 1.45
# the grown-ups at the two ends of the table, turned in towards it; the child behind. (Tried and dropped: all three in a row
# behind the table facing the camera, x 3.0 and y 2.75; it read as a group photo and hid the basket and the plate.)
PLACES = {'owner': (-3.8, 1.35, -math.pi / 2 + 0.56, 1.2), 'partner': (3.8, 1.35, -math.pi / 2 - 0.56, 1.2), 'child': (0.0, 3.15, -math.pi / 2, 0.95)}

def box(name, size, loc, mat, bevel=0.03, parent=None, rot=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size; o.rotation_euler = (0, 0, rot)
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3; bv.limit_method = 'NONE'
    o.data.materials.append(mat)
    if parent: o.parent = parent
    return o
def cyl(name, r, h, loc, mat, parent=None, scale=(1, 1, 1), verts=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=verts); o = bpy.context.object; o.name = name; o.scale = scale
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3; bv.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat)
    if parent: o.parent = parent
    return o

WOOD = mat_wood('wood', '#d8a970', '#c4925a', 1.5); WOOD2 = mat_wood('wood2', '#d2a068', '#bb874f', 3.0)
CUSHION = mat_plain('cushion', '#eadfcd', 0.95)
def chair(name, x, y, hd, sc):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.location = (x, y, 0); e.rotation_euler = (0, 0, hd - math.pi / 2)
    # local frame: +y is the way the sitter faces, x across
    W, D = 2.75 * sc, 2.2 * sc; h = SEAT_H - 0.18
    box(name + '-seat', (W, D, 0.14), (0, 0, h - 0.07), WOOD2, 0.04, e)
    box(name + '-cush', (W * 0.92, D * 0.9, 0.16), (0, 0.02, h + 0.08), CUSHION, 0.07, e)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl(name + '-leg', 0.09, h - 0.14, (sx * (W / 2 - 0.15), sy * (D / 2 - 0.15), (h - 0.14) / 2), WOOD2, e, verts=24)
        cyl(name + '-post', 0.09, 2.1 * sc, (sx * (W / 2 - 0.12), -D / 2 + 0.12, h + 1.05 * sc), WOOD2, e, verts=24)
    box(name + '-rail', (W - 0.1, 0.12, 0.34 * sc), (0, -D / 2 + 0.12, h + 1.95 * sc), WOOD2, 0.05, e)
    box(name + '-rail2', (W - 0.2, 0.08, 0.14), (0, -D / 2 + 0.12, h + 1.15 * sc), WOOD2, 0.03, e)
    return e

def build():
    t = time.time()
    # --- the family ---
    for nm, ch in FAMILY.items():
        if ONLY and nm not in ONLY.split(','): continue
        x, y, hd, sc = PLACES[nm]
        m = Member(nm, ch, SEEDS[nm])
        m.place((x, y, SEAT_H + 0.06 - 0.04 * sc), hd, sc)
        chair(nm + '-chair', x, y, hd, max(sc, 0.9))
        print('built', nm, round(time.time() - t, 1), 's')
    if NOHELP: return
    # --- the helpers, exactly as accepted, on the near edge of the table ---
    hy = TABLE_C[1] - TABLE_B + 1.25
    for k, (nm, a_, b_, ea, eb, hd, cx, hp) in enumerate(COATS):
        root = cavy(nm, a_, b_, ea, eb, hd, 0.0, happy=hp, seed=11 + k, holding=hp)
        if hp: paper(root, TABLE_C[1] - TABLE_B - hy)
        root.location = (cx * 0.82, hy, TABLE_H); bpy.context.view_layer.update()
    print('helpers', round(time.time() - t, 1), 's')

def paper(root, edge):
    """The sheet the middle helper nibbles: from its mouth onto the table and over the near edge (film z = -edge from its middle)."""
    ez = -edge
    prof = [(0.74, 0.36), (0.86, 0.22), (1.0, 0.07), (1.12, 0.014), (ez - 0.03, 0.012), (ez + 0.03, -0.02), (ez + 0.05, -0.15), (ez + 0.055, -0.5)]
    seg = [0]
    for i in range(1, len(prof)): seg.append(seg[-1] + math.dist(prof[i], prof[i - 1]))
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=12, y_subdivisions=40, size=1); pa = bpy.context.object; pa.name = 'paper'
    for v in pa.data.vertices:
        a, b = v.co.x, v.co.y + 0.5; s = b * min(seg[-1], 1.35)
        z = float(np.interp(s, seg, [p[0] for p in prof])); y = float(np.interp(s, seg, [p[1] for p in prof]))
        v.co = to_bl(Vector((a * 0.95 + 0.12 * b, y, z)))
    bpy.ops.object.shade_smooth(); pa.data.materials.append(mat_plain('paperm', '#fbf9f2', 0.75))
    bpy.context.view_layer.update(); pa.parent = root; pa.matrix_parent_inverse = root.matrix_world.inverted()

def group_at(name, objs, loc, scale=1.0, rot=0.0):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); e.location = loc; e.scale = (scale,) * 3; e.rotation_euler = (0, 0, rot)
    for o in objs: o.parent = e
    return e
def coil(name, R, turns, r, mat, ry=1.0, flat=0.5, z=0.0, n_turn=160):
    """A flat coil of a round cord (a braided rug, a trivet), in Blender's coordinates at the origin."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    n = int(turns * n_turn); th = np.linspace(0, 2 * math.pi * turns, n); rr = r * 1.2 + (R - r * 1.2) * th / th[-1]
    P = np.stack([rr * np.cos(th), rr * ry * np.sin(th), np.full(n, (z + r) / flat), np.ones(n)], -1)
    sp = cu.splines.new('POLY'); sp.points.add(n - 1); sp.points.foreach_set('co', P.astype(np.float32).ravel())
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.scale = (1, 1, flat); cu.materials.append(mat); return o

def props():
    tx, ty = TABLE_C
    cyl('table-top', 1.0, 0.16, (tx, ty, TABLE_H - 0.08), WOOD, scale=(TABLE_A, TABLE_B, 1), verts=128, bevel=0.05)
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        lg = cyl('table-leg', 0.13, TABLE_H - 0.16, (tx + sx * TABLE_A * 0.55, ty + sy * TABLE_B * 0.5, (TABLE_H - 0.16) / 2), WOOD, verts=32)
        lg.rotation_euler = (sy * 0.08, -sx * 0.08, 0)
    rugm = mat_plain('rugm', '#e8dac2', 0.95); nt, N, Lk, b = nodes_of(rugm)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.0
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = hexcol('#dccab0'); cr.color_ramp.elements[1].color = hexcol('#efe4d2')
    Lk.new(nz.outputs['Fac'], cr.inputs['Fac']); Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    tc = N.new('ShaderNodeTexCoord')                                   # short slanted strands: a braided cord
    wv2 = N.new('ShaderNodeTexWave'); wv2.wave_type = 'BANDS'; wv2.bands_direction = 'DIAGONAL'; wv2.inputs['Scale'].default_value = 9.0
    wv2.inputs['Distortion'].default_value = 1.5; wv2.inputs['Detail'].default_value = 1.0; Lk.new(tc.outputs['Object'], wv2.inputs['Vector'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.6; Lk.new(wv2.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    rg = coil('rug', 5.7, 24, 0.115, rugm, ry=0.7, flat=0.45); rg.location = (tx, ty + 0.4, 0.0)
    # a linen runner along the table, hanging over the near and far edges, with two red stripes each side
    def drape(x, y):
        yn = ty - TABLE_B * math.sqrt(max(0.0, 1 - ((x - tx) / TABLE_A) ** 2)); yf = 2 * ty - yn
        if y < yn: return (x, yn - 0.012 - 0.02 * min(1, (yn - y) / 0.1), TABLE_H + 0.006 - (yn - y))
        if y > yf: return (x, yf + 0.012, TABLE_H + 0.006 - (y - yf))
        return (x, y, TABLE_H + 0.006)
    def strip(name, x0, x1, y0, y1, mat, lift=0.0, nx=10, ny=180):
        verts = []; faces = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                x, y, z = drape(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny)
                yn = ty - TABLE_B * math.sqrt(max(0.0, 1 - ((x - tx) / TABLE_A) ** 2))
                verts.append((x, y - (lift if y < yn else 0.0), z + lift))
        for j in range(ny):
            for i in range(nx): faces.append((j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i))
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(mat); return o
    linen = mat_plain('linen', '#efe6d6', 0.95); nt, N, Lk, b = nodes_of(linen)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 400; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.15
    Lk.new(nz.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    red = mat_plain('stripe', '#c24a43', 0.95)
    y0, y1 = ty - TABLE_B - 0.55, ty + TABLE_B + 0.4
    strip('runner', -0.85, 0.85, y0, y1, linen)
    for xs in (-0.68, -0.6, 0.6, 0.68):
        strip('stripe', xs - 0.018, xs + 0.018, y0, y1, red, lift=0.002, nx=1)
    def W(x, y, z): return from_bl(Vector((x, y, z)))
    # the teapot, on a woven trivet, between the first two helpers where the camera sees it
    px, py = -0.5, 1.8
    tv = coil('trivet', 0.62, 6, 0.035, mat_wicker('trivetm'), z=0.0); tv.location = (px, py, TABLE_H + 0.006)
    pot = [(0.0, 0.0), (0.42, 0.0), (0.55, 0.12), (0.62, 0.34), (0.58, 0.55), (0.42, 0.7), (0.0, 0.7)]
    o0 = Vector((0, 0, 0))
    tp = [lathe('teapot', pot, fmat('ceramic'), at=o0), lathe('lid', [(0.0, 0.82), (0.3, 0.72), (0.34, 0.68), (0.0, 0.68)], fmat('ceramic'), at=o0),
          blob('knob', (0.08, 0.07, 0.08), Vector((0, 0.86, 0)), mat=fmat('ceramic')),
          tube('spout', [Vector((0.5, 0.3, 0)), Vector((0.75, 0.42, 0)), Vector((0.9, 0.64, 0))], 0.075, fmat('ceramic'), taper=[1.4, 1.0, 0.7]),
          tube('pothandle', [Vector((-0.55, 0.5, 0)) + Vector((-0.28 * math.sin(math.pi * i / 10), -0.3 * i / 10, 0)) for i in range(11)], 0.045, fmat('ceramic'))]
    sage = mat_plain('sage', '#8fa57a', 0.4)                   # a sprig painted on the side the camera sees
    for i, (ya, za, rt) in enumerate(((0.36, 0.0, 0.0), (0.44, -0.13, 0.7), (0.28, -0.12, -0.7), (0.47, 0.11, -0.6), (0.3, 0.13, 0.6))):
        ang = math.atan2(za, 0.6); q = Vector((0.0, ya, 0.0)) + Vector((math.sin(ang), 0, math.cos(ang))) * 0.615
        lf = blob('leaf', (0.035, 0.075, 0.012), Vector((0, 0, 0)), mat=sage); Ml = Euler((0, ang, 0), 'XYZ').to_matrix() @ Euler((0, 0, rt), 'XYZ').to_matrix()
        for v in lf.data.vertices: v.co = to_bl(Ml @ from_bl(v.co) + q)
        tp.append(lf)
    tp.append(tube('stem', [Vector((0.0, 0.25, 0.61)), Vector((0.0, 0.38, 0.62)), Vector((0.0, 0.5, 0.6))], 0.008, sage))
    group_at('teapot', tp, (px, py, TABLE_H + 0.05), 1.3, -0.08)
    # a toast basket with a cloth, on the left
    bx, by = -1.95, 1.5
    bask = lathe('basket', [(0.0, 0.0), (0.42, 0.0), (0.56, 0.1), (0.64, 0.3), (0.66, 0.36), (0.61, 0.37), (0.55, 0.14), (0.4, 0.05), (0.0, 0.05)], mat_wicker('wickerm'), at=o0)
    cl = []; n = 36
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = -1 + 2 * i / n, -1 + 2 * j / n; r = math.hypot(u, v) * 0.78; an = math.atan2(v, u)
            if r < 0.56: rad, y = r, 0.07 + 0.26 * (r / 0.56) ** 2
            else: e = r - 0.56; rad = 0.6 + 0.12 * min(e, 0.1) + 0.02 * e; y = 0.33 + 0.06 * min(e / 0.1, 1) - max(0.0, e - 0.1) * 1.3
            y += 0.015 * math.sin(6 * an + 1)
            cl.append(Vector((rad * math.cos(an), y, rad * math.sin(an))))
    clf = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    cloth = mesh_obj('cloth', cl, clf, mat_check('gingham', '#efe2cf', '#d2b597', 26.0, coords='UV'), uv=[((v.x + 1) / 2, (v.z + 1) / 2) for v in cl])
    sl = []
    for k, (dx, dz, tl) in enumerate(((-0.18, 0.05, -0.3), (0.0, -0.04, 0.05), (0.17, 0.06, 0.35))):
        sl += toast_parts('bt%d' % k, Vector((dz, 0.5, dx)), (tl, 0.25 + 0.2 * k, 0.15), jam=False, size=1.0)
    group_at('basket', [bask, cloth] + sl, (bx, by, TABLE_H + 0.005), 1.1, 0.2)
    # a plate of jam toast on the right
    plate = [(0.0, 0.0), (0.38, 0.0), (0.5, 0.05), (0.56, 0.075)]
    pl = [lathe('plate', plate, fmat('ceramic'), at=o0)] + toast_parts('pltoast', Vector((0.0, 0.16, 0.0)), (0.0, -0.3, math.pi / 2 - 0.45))
    group_at('plate', pl, (1.75, 1.75, TABLE_H + 0.01), 1.05, -0.5)

def lights_camera():
    floor = bpy.ops.mesh.primitive_plane_add(size=600); fl = bpy.context.object; fl.data.materials.append(mat_plain('floor', '#f6efe6', 0.95))
    world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = hexcol('#f6efe6'); world.node_tree.nodes['Background'].inputs[1].default_value = 0.5
    aim = Vector((0, 1.0, 2.0))
    def area(name, pos, size, watts, col='#fff6ea'):
        li = bpy.data.lights.new(name, 'AREA'); li.size = size; li.energy = watts; li.color = hexcol(col)[:3]
        o = bpy.data.objects.new(name, li); bpy.context.collection.objects.link(o); o.location = pos
        o.rotation_euler = (aim - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
    # the accepted still's light, its lamps moved out 2.5 times for the bigger set (power by the square)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 1.75; sun.angle = math.radians(26); sun.color = hexcol('#fff3e2')[:3]
    so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so)
    so.rotation_euler = (to_bl(Vector((0, 0, 0))) - to_bl(Vector((-5.5, 8.5, 6.5)))).to_track_quat('-Z', 'Y').to_euler()
    area('fill', to_bl(Vector((6.5, 3.5, 6.0)) * 2.5) + aim * 0.5, 20.0, 90 * 6.25, '#f3f0ff')
    area('rim', to_bl(Vector((1.0, 6.0, -6.5)) * 2.5), 15.0, 160 * 6.25)
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(float(arg('fov', 25)))
    co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); scene.camera = co
    tgt = Vector((0.0, float(arg('ty', 1.0)), float(arg('tz', 2.35)))); el = math.radians(float(arg('el', 30))); dist = float(arg('dist', 16.9))
    back = Vector((0, -math.cos(el), math.sin(el)))
    if VIEW:                                                           # a trial close-up of one character
        x, y, hd, sc = PLACES[VIEW]; tgt = Vector((x, y - 0.9, SEAT_H + 1.75 * sc)); dist = 7.5; dof = False
    co.location = tgt + back * dist
    co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof = not VIEW; cam.dof.focus_distance = dist - 1.5; cam.dof.aperture_fstop = 9.0

build()
if not NOPROPS: props()
lights_camera()
print('scene built', round(time.time() - T0, 1), 's')
cycles_settings(scene, SAMPLES, CPU)
scene.render.resolution_x, scene.render.resolution_y = (960, 540) if QUICK else (int(1920 * RES), int(1080 * RES))
if QUICK: scene.cycles.samples = int(arg('samples', 48))
scene.view_settings.view_transform = 'Standard'
scene.render.filepath = OUT; scene.render.image_settings.file_format = 'PNG'
t = time.time(); bpy.ops.render.render(write_still=True)
print('render', round(time.time() - t, 1), 's; total', round(time.time() - T0, 1), 's; wrote', OUT)
