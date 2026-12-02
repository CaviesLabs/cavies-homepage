"""The Blender cavies for the film: renders the cavies alone, frame by frame, at the film's own camera.

  blender -b -P blender/cavy_film.py -- --state out/munch/state.json --out out/munch/blender
      [--from FIRST --to LAST | --frames A,B] [--samples 128] [--eat y=0.375,grip=0.03] [--density 1] [--noborder] [--calib] [--nofur]
  blender -b -P blender/cavy_film.py -- --state out/munch/state.json --out out/munch/contact --layer contact
      [--samples 16] [--res 0.5]
  FIRST and LAST are frames of the film: take them from the shot's place in src/shots.js (the README's Blender
  section says how). The cut moves, so no frame numbers are written here.

Reads the state that passes.mjs wrote (camera, sun, and each cavy's place, squash, face and what it is eating),
builds each cavy once (cavy_lib.py, the accepted look), then for every frame moves the camera and the cavies and
renders them on a clear film. Each frame is one multilayer EXR, NNNN.exr (Blender writes each pass as its own part):
  --layer cavies (the default): cavies.Combined (RGBA, scene linear, alpha premultiplied), cavies.Depth (Z: distance
  along the camera axis, the same measure as the browser depth pass), cavies.Object Index (1, 2, 3 for cavies 0, 1, 2).
  --layer contact: contact.Combined, the soft contact shadow under each cavy alone (black; its alpha is the shadow),
  seen on a shadow-catcher floor that the sun does not light, at half size and 16 samples.
The fur is fixed to the body: a hop, a squash or a chewing wobble is the root's transform, as in the browser.

What the Blender cavy takes from the state, and what it leaves:
  - honoured: place, heading, hop, the pop jump, squash and breathing (the body scale), the chewing wobble
    (scale and roll), the face (open eyes, happy arcs for eating, hopping and blinking, sleeping arcs), and
    eating: the front paws lift while it eats (eased over a few frames) and hold the card it is eating, one at
    each side of the card where it goes into the mouth, following the card's width (the state's bite, smoothed
    over nine frames) and nibbling with the chewing wobble (cavy_lib.EAT and eat_paw; --eat key=value,... changes
    EAT for a trial); they are on the floor otherwise. While a card is in the mouth the "w" lips are hidden (the
    card covers the mouth).
  - ignored: the coat colours (each film cavy takes the nearest accepted coat), the browser cavy's six legs (the
    Blender one has four), its ear and tuft shapes (the accepted ones are used), and the night lighting.
--calib renders the first frame with the floor seen by the camera, so the join can match exposure to the set.
--nofur renders the bodies without fibres, to check the alignment with the browser cavy's silhouette.
"""
import bpy, json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cavy_lib import *
import cavy_lib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
STATE = arg('state', 'out/munch/state.json'); OUT = arg('out', 'out/munch/blender'); SAMPLES = int(arg('samples', 128))
CALIB = '--calib' in argv; BORDER = '--noborder' not in argv; NOFUR = '--nofur' in argv
for kv in arg('eat', '').split(','):                                              # --eat y=0.375,grip=0.03: try a pose
    if kv: cavy_lib.EAT[kv.split('=')[0]] = float(kv.split('=')[1])
LAYER = arg('layer', 'cavies')                                                       # cavies, or contact (the shadow)
if LAYER == 'contact': SAMPLES = int(arg('samples', 16))
cavy_lib.configure(density=arg('density', 1.0), fine=arg('fine', 1.0))
st = json.load(open(STATE)); frames = st['frames']
F0 = int(arg('from', frames[0]['frame'])); F1 = int(arg('to', frames[-1]['frame'] + 1))
todo = [f for f in frames if F0 <= f['frame'] < F1]
if arg('frames', None): todo = [f for f in frames if f['frame'] in {int(x) for x in arg('frames', '').split(',')}]   # a few frames, to try a pose
OUT = os.path.abspath(OUT); os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
# two collections: the cavies, and the floor that catches their contact shadow (each has its own view layer)
for nm_ in ('cavies', 'contact'): scene.collection.children.link(bpy.data.collections.new(nm_))
vl = scene.view_layers[0]; vl.name = 'cavies'
vl.active_layer_collection = vl.layer_collection.children['cavies']                # the builder adds its objects here
FAR = Vector((0, 0, -1000))                                                     # where a hidden part waits

C3 = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))); C4 = C3.to_4x4(); C4i = C4.inverted()   # film -> Blender
def m4(e): return Matrix([[e[c * 4 + r] for c in range(4)] for r in range(4)])          # three.js elements are by column

# ---------------- the cast: each film cavy takes the nearest accepted coat ----------------
def lin(h): return Vector(hexcol(h)[:3])
def coat_for(c):
    best = min(enumerate(COATS), key=lambda kv: (lin(kv[1][1]) - lin(c['coatA'])).length + (lin(kv[1][2]) - lin(c['coatB'])).length)
    return best
shown = sorted({c['index'] for f in frames for c in f['cavies'] if c['visible']})
cast = {}
for i in shown:
    k, (nm, a_, b_, ea, eb, hd, cx, hp) = coat_for(frames[0]['cavies'][i]['coat'])
    root, G = cavy('cavy%d-%s' % (i, nm), a_, b_, ea, eb, 0.0, 0.0, happy=hp, seed=11 + k, holding=hp, variants=True)
    home = {g: G[g].location.copy() for g in G}
    def tag(o, n):
        o.pass_index = n
        for ch in o.children: tag(ch, n)
    tag(root, i + 1)
    cast[i] = dict(root=root, G=G, home=home, coat=nm)
    print('COAT film cavy %d (%s / %s) -> accepted %s' % (i, frames[0]['cavies'][i]['coat']['coatA'], frames[0]['cavies'][i]['coat']['coatB'], nm))

vl.active_layer_collection = vl.layer_collection                                   # the rest of the scene goes in the main collection

# eating -> paws up: lift while eating, held through gaps of up to 8 frames, eased over 6 frames
def lift_curve(i):
    e = [bool(f['cavies'][i].get('eating')) for f in frames]; n = len(e)
    held = [any(e[max(0, j - 4):j + 5]) for j in range(n)]
    out = []
    for j in range(n):
        w = held[max(0, j - 3):j + 4]; out.append(sum(w) / len(w))
    return {frames[j]['frame']: out[j] for j in range(n)}
LIFT = {i: lift_curve(i) for i in shown}

# the held card's half width (the state's bite, body frame), smoothed over nine frames so the paws do not jump
# from card to card; where no card is held near a frame, the nearest known width (or EAT's rest spread)
def bite_curve(i):
    b = [f['cavies'][i].get('bite') for f in frames]; n = len(b); out = {}
    known = [j for j in range(n) if b[j] is not None]
    for j in range(n):
        w = [b[q] for q in range(max(0, j - 4), min(n, j + 5)) if b[q] is not None]
        if w: v = sum(w) / len(w)
        elif known: v = b[min(known, key=lambda q: abs(q - j))]
        else: v = cavy_lib.EAT['rest'] - cavy_lib.EAT['grip']
        out[frames[j]['frame']] = v
    return out
BITE = {i: bite_curve(i) for i in shown}

# ---------------- light: the still's soft rig, turned to the film's sun and camera ----------------
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = hexcol('#f6efe6'); world.node_tree.nodes['Background'].inputs[1].default_value = 0.5
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 1.75; sun.angle = math.radians(26)
so = bpy.data.objects.new('sun', sun); bpy.context.collection.objects.link(so)
def sun_skips_catcher():
    so.light_linking.receiver_collection = sun_recv; sun_recv.collection_objects[0].light_linking.link_state = 'EXCLUDE'
def area(name, size, watts, col):
    li = bpy.data.lights.new(name, 'AREA'); li.size = size; li.energy = watts; li.color = hexcol(col)[:3]
    o = bpy.data.objects.new(name, li); bpy.context.collection.objects.link(o); return o
fill = area('fill', 8.0, 90, '#f3f0ff'); rim = area('rim', 6.0, 160, '#fff6ea')
RIG = dict(fill=(6.5, 3.5, 6.0), rim=(1.0, 6.0, -6.5))                          # the still's places, relative to the cavies
def aim(o, at): o.rotation_euler = (at - o.location).to_track_quat('-Z', 'Y').to_euler()

# Two floors. The first is the set's ground colour (C.ground), lit by everything, and bounces light onto the
# cavies' bellies as the still's floor did; the camera does not see it (the browser draws the floor).
bpy.ops.mesh.primitive_plane_add(size=400); floor = bpy.context.object; floor.name = 'floor'
floor.data.materials.append(mat_plain('floor', '#eeeee7', 0.95))
floor.visible_camera = CALIB; floor.visible_shadow = False
# The second, 1 mm above, catches the soft contact shadow under each cavy (the occlusion of the sky and the two
# area lights). The sun does not light it, so the sun's shadow is not drawn twice: the browser's plate has it.
# Only the contact view layer sees it; it bounces nothing and blocks nothing.
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0.001)); catcher = bpy.context.object; catcher.name = 'contact'
for c_ in list(catcher.users_collection): c_.objects.unlink(catcher)
bpy.data.collections['contact'].objects.link(catcher)
catcher.data.materials.append(mat_plain('contact', '#eeeee7', 0.95)); catcher.is_shadow_catcher = True
for k in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(catcher, k, False)
sun_recv = bpy.data.collections.new('sun-receivers'); sun_recv.objects.link(catcher); sun_skips_catcher()

cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'
co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); scene.camera = co

cycles_settings(scene, SAMPLES)
if NOFUR:                                                                         # the bare body, for the alignment check
    for o in bpy.data.objects:
        if o.type == 'CURVES': o.hide_render = True
scene.render.resolution_x, scene.render.resolution_y = st['frames'][0]['width'], st['frames'][0]['height']; scene.render.resolution_percentage = 100
scene.render.film_transparent = not CALIB
scene.render.use_persistent_data = True                                          # build the fibres' BVH once, move them per frame
vl.use_pass_z = True; vl.use_pass_object_index = True
vl.layer_collection.children['contact'].exclude = True
if LAYER == 'contact' and not CALIB:
    # the contact layer: only the catcher floor is seen, the cavies only block light. It is smooth, so it runs at
    # half size and few samples, in its own Blender run (switching view layers in one run rebuilds the scene each
    # frame: 20 s a frame instead of 11)
    vc = scene.view_layers.new('contact'); vl.use = False
    vc.layer_collection.children['cavies'].indirect_only = True
    scene.render.resolution_percentage = int(100 * float(arg('res', 0.5)))
im = scene.render.image_settings; im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '32'; im.exr_codec = 'ZIP'
scene.view_settings.view_transform = 'Standard'

def pose(f):
    c = f['camera']; cam.angle_y = math.radians(c['fov']); cam.clip_start = 0.1; cam.clip_end = c['far']
    co.matrix_world = C4 @ m4(c['matrixWorld'])
    # sun from the browser's sun, warmth from the browser (#fffaf3), softness and strength from the still
    sp, stg = Vector(f['sun']['position']), Vector(f['sun']['target'])
    so.rotation_euler = (to_bl(stg) - to_bl(sp)).to_track_quat('-Z', 'Y').to_euler(); sun.color = hexcol(f['sun']['color'])[:3]
    rg = c['rig']; T = Vector(rg['target']); Ry = Matrix.Rotation(rg['az'], 3, 'Y')
    for o, key in ((fill, 'fill'), (rim, 'rim')):
        o.location = to_bl(T + Ry @ Vector(RIG[key])); aim(o, to_bl(Vector((T.x, 0.5, T.z))))
    for i, cv in cast.items():
        s = f['cavies'][i]; root, G, home = cv['root'], cv['G'], cv['home']
        if not s['visible']:
            root.matrix_world = Matrix.Translation(FAR); continue
        root.matrix_world = C4 @ (m4(s['matrixWorld']) @ m4(s['body'])) @ C4i
        face = s.get('face', 'open')
        for g, on_ in (('eyes_open', face == 'open'), ('eyes_happy', face == 'happy'), ('eyes_sleep', face == 'sleep'), ('eyefur', face != 'open'),
                       ('lips', s.get('bite') is None)):
            G[g].location = home[g] if on_ else home[g] + FAR
        k = LIFT[i].get(f['frame'], 0.0); e = k * k * (3 - 2 * k)
        ep = Vector(cavy_lib.eat_paw(BITE[i][f['frame']], s.get('wobble') or 0.0))
        for side, sg in (('L', 1), ('R', -1)):
            feet, paws = G['feet_' + side], G['paws_' + side]
            eat_at = to_bl(Vector((ep.x, ep.y, ep.z * sg)))                        # the group's pivot is the part's middle
            if k >= 0.999:
                paws.location = eat_at; feet.location = home['feet_' + side] + FAR; feet.scale = (1, 1, 1)
            else:
                paws.location = home['paws_' + side] + FAR
                feet.location = home['feet_' + side].lerp(eat_at, e)
                fs = Vector((0.08 / 0.143, 0.085 / 0.066, 0.075 / 0.11))         # foot size -> paw size, film axes
                sc = Vector((1, 1, 1)).lerp(fs, e); feet.scale = (sc.x, sc.z, sc.y)
    bpy.context.view_layer.update()
    if BORDER and not CALIB: set_border(f)

def set_border(f):
    """Render only the part of the frame the cavies and their contact shadows can be in (a box round each, projected)."""
    from bpy_extras.object_utils import world_to_camera_view
    xs, ys = [], []
    for i, cv in cast.items():
        s = f['cavies'][i]
        if not s['visible']: continue
        M = cv['root'].matrix_world
        for x in (-1.9, 2.1):                                                   # the cavy's box with its fur and the reach of its
            for y in (-0.05, 1.45):                                             # contact shadow, film coordinates
                for z in (-1.8, 1.8):
                    v = world_to_camera_view(scene, co, M @ to_bl(Vector((x, y, z))))
                    if v.z > 0: xs.append(v.x); ys.append(v.y)
    r = scene.render
    if not xs: r.use_border = True; r.border_min_x = r.border_max_x = 0; r.border_min_y = r.border_max_y = 0; return
    r.use_border = True; r.use_crop_to_border = False
    r.border_min_x, r.border_max_x = max(0, min(xs) - 0.01), min(1, max(xs) + 0.01)
    r.border_min_y, r.border_max_y = max(0, min(ys) - 0.01), min(1, max(ys) + 0.01)

t_all = time.time(); times = []
for f in (todo[:1] if CALIB else todo):
    t0 = time.time(); pose(f)
    scene.render.filepath = os.path.join(OUT, 'calib.exr' if CALIB else '%04d.exr' % f['frame'])
    bpy.ops.render.render(write_still=True)
    times.append(time.time() - t0); print('FRAME %d %.1fs' % (f['frame'], times[-1]), flush=True)
print('TIMES first %.1fs, rest mean %.1fs, frames %d, total %.1fs' % (times[0], sum(times[1:]) / max(1, len(times) - 1), len(times), time.time() - t_all))
