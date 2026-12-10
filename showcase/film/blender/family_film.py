"""The Blender family (and the helpers) for the film: everything with fur in a shot, in one scene, frame by frame, at
the film's own camera and in the set's own light. The family's version of cavy_film.py, and a superset of it.

  blender -b -P blender/family_film.py -- --state out/<shot>/state.json --out out/<shot>/blender
      [--from FIRST --to LAST | --frames A,B] [--samples 128] [--density 1] [--noborder] [--nofur] [--noset]
      [--roles owner,pup,helpers] [--preview]
  blender -b -P blender/family_film.py -- --state out/<shot>/state.json --out out/<shot>/contact --layer contact
      [--samples 16] [--res 0.5]
  blender -b -P blender/family_film.py -- --state out/<shot>/state.json --out out/<shot>/blender --layer both
      [--contact-out out/<shot>/contact] [--samples 128] [--contact-samples 16] [--res 0.5]
FIRST and LAST are frames of the film (src/shots.js; the README's Blender section). Paths are absolute.

Reads the state passes.mjs wrote ("The family's state" in the README) and, when they are there, the shot's depth/
and plate/ beside it. Builds each character on screen once (the helpers from cavy_lib.py, the owner, partner and child
and the puppy from family_lib.py, and the owner's pressing paw, family_lib.PressPaw), poses them per frame and renders
one multilayer EXR a frame, NNNN.exr, with the layers cavy_film.py writes, so join.py takes it as it is:
  --layer cavies (default): cavies.Combined (RGBA, scene linear, premultiplied), cavies.Depth (camera-axis distance,
  the browser depth's measure), cavies.Object Index (1 to 3 the helpers, 4 owner, 5 partner, 6 child, 7 puppy, 8 paw).
  --layer contact: contact.Combined (the soft contact shadow: black, its alpha the shadow) and contact.Depth (where
  it lies), on the floor and on the set itself (below), half size, 16 samples.
  --layer both (render group 1, 3 Dec 2026): both of the above from one scene build and one pose a frame, each frame
  rendered twice with the same settings the two separate runs use (the cavies layer to --out, the contact layer to
  --contact-out, default the folder `contact` beside --out). render_shot.py uses it.
All fur is in one scene, so the family and the helpers shade and shadow each other.

The set in Blender. The three.js set is not rebuilt; where the shot's depth pass is there, its visible surfaces are
turned into a mesh each frame (every fourth pixel, cut where the depth jumps, coloured from the plate). The camera
never sees it. It blocks the sun (so a table or a held mug shades the fur where it shades in the plate), bounces the
set's colours onto the fur, and catches the contact shadow, so a seated body darkens its chair and a paw the desk.
The floor (which the depth pass leaves out) is a plane in the set's floor colour.

The light follows the state's `light` (job B, 2 Dec 2026). The helpers' accepted rig (cavy_film.py: a soft sun 1.75
with a 26 degree disc, a fill and a rim turned with the camera, a warm sky at 0.5) is the day desk's light, where the
browser has a sun of 2.05, a hemisphere of 0.8 and an environment of 0.3. Every other light is that rig scaled by the
state: the sun's strength by the sun's intensity and its colour and direction from the state; the sky, fill and rim
by the ambient (hemisphere plus environment) and tinted by its sky and ground colours; each lamp that is on becomes a
point light, its power set so that at the characters it gives the browser lamp's light (its intensity, distance and
decay) at the rig's overall level (the Blender rig is about 1/1.5 of the browser's: README, Light).

What a family member takes from the state: the body matrix (place, heading, lean, hop, squash, scale; standing adds
the feet), look (the head turns up to 30 degrees, the eyes the rest), face and blink, and each paw at the body point
the state gives (`hands[].body`, already within the reach). The paw's grip follows what it holds: round a mug or a
bowl (palms in, cupped), the side edges of the drawing (palm and pads turned up off the paper toward the camera, `DRAW_PALM`), on the laptop's keys (palms down, toe seams), a
ball on the palm (palm up); a paw the state marks as waving (`hands[].wave`, 0 to 1, set only in after-evening's wave;
nothing is guessed from the paw's height) turns its palm and pads to the camera, the cheek's fur kept off the arm; an
empty paw raised high without it is the throw's follow-through. The ears swing against a hop (they lag going up and flop on landing). The puppy: place,
heading, sit and run (with its leg cycle), the tail's wag, the head's look, the mouth round what it holds. The paw:
its matrix (size and press squash included); the forearm built to the longest `fore` of the shot.
"""
import bpy, json, math, os, sys, time
T_START = time.time()
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from family_lib import *
import cavy_lib, family_lib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
STATE = os.path.abspath(arg('state', 'out/shot/state.json')); OUT = os.path.abspath(arg('out', 'out/shot/blender'))
LAYER = arg('layer', 'cavies'); SAMPLES = int(arg('samples', 16 if LAYER == 'contact' else 128)); BOTH = LAYER == 'both'
CSAMPLES = int(arg('contact-samples', 16)); CRES = int(100 * float(arg('res', 0.5)))
BORDER = '--noborder' not in argv; NOFUR = '--nofur' in argv; NOSET = '--noset' in argv; PREVIEW = '--preview' in argv
ROLES = set(arg('roles', 'helpers,owner,partner,child,rep,pup,paw').split(','))
DEN = float(arg('density', 1.0)); cavy_lib.configure(density=DEN); family_lib.configure(density=DEN, nofur=NOFUR)
SDIR = os.path.dirname(STATE)
st = json.load(open(STATE))
# fur r7 (the teal's straight lower edge while it hops in done, r6's note): done's camera is low, so the fur's flat
# underside (cavy_lib's floor clamp) showed in every hop; done is rendered without the clamp
# r9 fur (9 Dec 2026): yes and next, where the helpers cheer in hops, too
if st.get('shot') in ('done', 'yes', 'next'): cavy_lib.configure(floor=-1.0)
if 'frames' not in st: st = dict(frames=[st], ss=2)                              # a one-frame state sample
frames = st['frames']; SS = int(st.get('ss', 2))
F0 = int(arg('from', frames[0]['frame'])); F1 = int(arg('to', frames[-1]['frame'] + 1))
todo = [f for f in frames if F0 <= f['frame'] < F1]
if arg('frames', None): todo = [f for f in frames if f['frame'] in {int(x) for x in arg('frames', '').split(',')}]
os.makedirs(OUT, exist_ok=True)
OUTC = os.path.abspath(arg('contact-out', os.path.join(os.path.dirname(OUT), 'contact')))
if BOTH: os.makedirs(OUTC, exist_ok=True)
W, H = frames[0]['width'], frames[0]['height']

bpy.ops.wm.read_factory_settings(use_empty=True); family_lib.reset()
scene = bpy.context.scene
for nm_ in ('cavies', 'contact', 'setocc'): scene.collection.children.link(bpy.data.collections.new(nm_))
vl = scene.view_layers[0]; vl.name = 'cavies'
vl.active_layer_collection = vl.layer_collection.children['cavies']                # characters go here
FAR = Vector((0, 0, -1000))
C4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); C4i = C4.inverted()   # film -> Blender
def m4(e): return Matrix([[e[c * 4 + r] for c in range(4)] for r in range(4)])          # three.js elements are by column
def bl_m(e): return C4 @ m4(e) @ C4i
def lin3(h): return np.array(hexcol(h)[:3])
INDEX = dict(owner=4, partner=5, child=6, pup=7, paw=8, rep=9)   # rep: the story cut's Cavies rep (round 3)
def tag(o, n):
    o.pass_index = n
    for ch in o.children: tag(ch, n)

# ---------------- who is on screen ----------------
on = lambda f, r: f['family'].get(r, {}).get('visible', False) if 'family' in f else False
cast_roles = [r for r in ('owner', 'partner', 'child', 'rep', 'pup', 'paw') if r in ROLES and any(on(f, r) for f in todo)]
shown_h = sorted({c['index'] for f in todo for c in f['cavies'] if c['visible']}) if 'helpers' in ROLES else []
print('CAST', cast_roles, 'helpers', shown_h, 'frames', len(todo))

# ---------------- the helpers (as cavy_film.py) ----------------
def coat_for(c):
    lv = lambda h: Vector(hexcol(h)[:3])
    return min(enumerate(COATS), key=lambda kv: (lv(kv[1][1]) - lv(c['coatA'])).length + (lv(kv[1][2]) - lv(c['coatB'])).length)
HELP = {}
for i in shown_h:
    k, (nm, a_, b_, ea, eb, hd, cx, hp) = coat_for(frames[0]['cavies'][i]['coat'])
    root, G = cavy('cavy%d-%s' % (i, nm), a_, b_, ea, eb, 0.0, 0.0, happy=hp, seed=11 + k, holding=hp, variants=True)
    tag(root, i + 1); HELP[i] = dict(root=root, G=G, home={g: G[g].location.copy() for g in G})
def lift_curve(i):
    e = [bool(f['cavies'][i].get('eating')) for f in frames]; n = len(e)
    held = [any(e[max(0, j - 4):j + 5]) for j in range(n)]
    return {frames[j]['frame']: sum(held[max(0, j - 3):j + 4]) / len(held[max(0, j - 3):j + 4]) for j in range(n)}
def bite_curve(i):
    b = [f['cavies'][i].get('bite') for f in frames]; n = len(b); out = {}; known = [j for j in range(n) if b[j] is not None]
    for j in range(n):
        w = [b[q] for q in range(max(0, j - 4), min(n, j + 5)) if b[q] is not None]
        out[frames[j]['frame']] = sum(w) / len(w) if w else (b[min(known, key=lambda q: abs(q - j))] if known else cavy_lib.EAT['rest'] - cavy_lib.EAT['grip'])
    return out
LIFT = {i: lift_curve(i) for i in shown_h}; BITE = {i: bite_curve(i) for i in shown_h}
def pose_helper(i, s, n):
    cv = HELP[i]; root, G, home = cv['root'], cv['G'], cv['home']
    if not s['visible']: root.matrix_world = Matrix.Translation(FAR); return
    root.matrix_world = C4 @ (m4(s['matrixWorld']) @ m4(s['body'])) @ C4i
    face = s.get('face', 'open')
    for g, on_ in (('eyes_open', face == 'open'), ('eyes_happy', face == 'happy'), ('eyes_sleep', face == 'sleep'), ('eyefur', face != 'open'), ('lips', s.get('bite') is None)):
        G[g].location = home[g] if on_ else home[g] + FAR
    k = LIFT[i].get(n, 0.0); e = k * k * (3 - 2 * k)
    ep = Vector(cavy_lib.eat_paw(BITE[i][n], s.get('wobble') or 0.0))
    for side, sg in (('L', 1), ('R', -1)):
        feet, paws = G['feet_' + side], G['paws_' + side]; eat_at = to_bl(Vector((ep.x, ep.y, ep.z * sg)))
        if k >= 0.999: paws.location = eat_at; feet.location = home['feet_' + side] + FAR; feet.scale = (1, 1, 1)
        else:
            paws.location = home['paws_' + side] + FAR; feet.location = home['feet_' + side].lerp(eat_at, e)
            fs = Vector((0.08 / 0.143, 0.085 / 0.066, 0.075 / 0.11)); sc = Vector((1, 1, 1)).lerp(fs, e); feet.scale = (sc.x, sc.z, sc.y)

# ---------------- the family ----------------
FAM = {}
for r in ('owner', 'partner', 'child', 'rep'):
    if r in cast_roles: FAM[r] = Member(r, props=False)
PUP = Puppy() if 'pup' in cast_roles else None
PAW = None
if 'paw' in cast_roles:
    fs = [f for f in todo if on(f, 'paw')]; f0 = fs[0]; p0 = f0['family']['paw']
    cam0 = m4(f0['camera']['matrixWorld']).to_translation()
    loc = m4(p0['matrixWorld']).inverted() @ cam0                                 # the camera in the paw's frame: the toes face it
    # story fur r3: no toe seams in the story cut's press-one (they stood off the paw's tip as pink beads)
    PAW = PressPaw(fore=max(f['family']['paw']['fore'] for f in fs) + 0.2, toes=(loc.x, 0.0, loc.z),
                   seams=not any(f.get('shot') == 'press-one' for f in fs))
for r, m in FAM.items(): tag(m.root, INDEX[r])
if PUP: tag(PUP.root, INDEX['pup'])
if PAW: tag(PAW.root, INDEX['paw'])
vl.active_layer_collection = vl.layer_collection

def hop_series(r):
    """Each frame's hop (world), for the ears: they lag the body's rise and flop as it comes down."""
    return {f['frame']: (f['family'][r].get('hop', 0.0) if on(f, r) else 0.0) for f in frames}
HOPS = {r: hop_series(r) for r in FAM}
def ears_at(r, n):
    h = HOPS[r]; v = (h.get(n - 1, h.get(n, 0)) - h.get(n - 3, h.get(n - 2, h.get(n, 0)))) / 2    # rise per frame, two frames late
    return max(-0.3, min(0.5, -12.0 * v))

GRIP = dict(mug=0.35, bowl=0.42, ball=0.36); BALL_R = 0.24                  # day.js: the ball's radius
WAVE_HEAD = Vector((0.3, 1.9, 0.0)); WAVE_OUT = 0.3   # a waving paw is moved this far from the head, across the camera's view
WAVE_PALM = 0.6   # the state's wave amount past which the palm turns to the camera (about where the paw passes the shoulder)
FACE_MAX = math.radians(35); TIP_LEAN = (0.1, 0.2)   # render group 3: leaning forward past TIP_LEAN (eased between the two), the
                                                     # head turns the face at most FACE_MAX from the camera (only the throw, 2035 to 2051)
FACE_AWAY = (math.radians(45), math.radians(45), math.radians(90))   # story fur r2 ('done', the state's faceAway): the face this far
                                                     # off the camera hides its parts; the cheeks' pink eases out between the other two
                                                     # (r3: 45, was 55, so 1581 at 46 degrees hides them; its glasses' rim sat at the head's edge)
DRAW_PALM = (0.6, 0.6, 0.3)   # render group 3: a paw at the drawing's edge turns its palm toward us, off the paper's face, a little in
EAR_DROOP = float(arg('ear-droop', 0.6))              # story cut: the state's ears 1 (drooped flat) swings each ear this far (radians) down against the head
PAPER_R = 0.07                # the keep-out capsules that keep the body's fibres off a held drawing: radius (body units), rows
def paper_in_body(f, r, Mi):
    """The drawing role r holds (the state's props, day.js drawHold), in r's body frame: its normal and a sheet of
    keep-out capsules (rows across its width, PAPER_R apart) for the body's fibres. None if the state has none."""
    pr = next((p for p in f.get('props', []) if p.get('kind') == 'drawing' and p.get('holder') == r), None)
    if pr is None: return None
    P = m4(pr['matrixWorld']); w, h, d = pr['size']
    loc = lambda x, y, z: from_bl(Mi @ to_bl(P @ Vector((x, y, z))))
    n = (loc(0, 0, 1) - loc(0, 0, 0)).normalized()
    caps = []
    for k in range(int(h / (PAPER_R * 0.95)) + 1):
        y = -h / 2 + min(h, k * PAPER_R * 0.95)
        caps.append((tuple(loc(-w / 2, y, d / 2)), tuple(loc(w / 2, y, d / 2)), PAPER_R))
    return dict(n=n, caps=caps)
def fam_kwargs(r, m, s, f):
    M = bl_m(s['body']); seated = bool(s.get('seated', True)); lift = 0.0 if seated else LIFT_STAND
    Mi = (M @ Matrix.Translation((0, 0, lift))).inverted()
    cam = m4(f['camera']['matrixWorld']).to_translation(); cam_l = from_bl(Mi @ to_bl(cam))
    up_l = from_bl((Mi.to_3x3() @ Vector((0, 0, 1))).normalized())
    hands = {('L' if h['side'] == 'left' else 'R'): h for h in s.get('hands', [])}
    arms = {}; raised = False; waving = False; wave_w = 0.0; caps = []; ear_up = {'R': 0.0, 'L': 0.0}
    paper = None
    if any(h.get('holds') == 'drawing' for h in hands.values()):
        paper = paper_in_body(f, r, Mi)
        if paper: caps += paper['caps']
    for side, h in hands.items():
        at = Vector(h['body']); at.y -= lift
        o = hands.get('R' if side == 'L' else 'L'); other = Vector(o['body']) - Vector((0, lift, 0)) if o else at + Vector((0, 0, -1 if side == 'R' else 1))
        inward = other - at; inward.y = 0
        inward = inward.normalized() if inward.length > 1e-3 else Vector((0, 0, -1 if side == 'R' else 1))
        hold = h.get('holds'); spec = dict(at=tuple(at))
        if hold in ('mug', 'bowl'): spec.update(palm=tuple(inward), cup=GRIP[hold])
        elif hold == 'drawing':                                            # render group 3: the paw at the paper's side edge, just in
            n_d = paper.get('n') if paper else None                          # front of it (day.js drawHold); palm and pads up off the
            pv = (cam_l - at).normalized() * DRAW_PALM[0] + (n_d or up_l) * DRAW_PALM[1] + inward * DRAW_PALM[2]   # paper's face, to us
            spec.update(palm=tuple(pv.normalized()), cup=None, pads=True)
        elif hold == 'laptop': spec.update(palm=(0, -1, 0), toes=True)
        elif hold == 'paw':                                                # story cut round 3: a handshake (the owner and the rep). The
            spec.update(palm=(0.0, -0.25, -1.0 if at.z > 0 else 1.0))      # palm to the body's middle, a little down, as a shake;
                                                                           # not 'raised' (no open mouth), though it is high
        elif hold == 'case': spec.update(palm=(0.0, -1.0, 0.0), toes=True) # the case's handle hangs under the paw
        elif hold == 'ball':                                               # the state's point is the ball's middle: the paw goes under it
            caps.append((tuple(at), tuple(at), BALL_R - 0.03))               # and the body's fibres part round the ball (its rim still sits in the pile)
            at = at - up_l * (BALL_R + 0.1); spec.update(at=tuple(at), palm=tuple(up_l), cup=GRIP['ball'])
        elif (h.get('wave') or 0.0) > 0.0:                                 # the state says this paw waves (after-evening only)
            ray = (cam_l - at).normalized(); away = at - WAVE_HEAD; away -= ray * away.dot(ray)   # away from the head, across the view
            wv = min(1.0, float(h['wave'])); wave_w = max(wave_w, wv)          # eased in by the state's amount as the arm rises
            if away.length > 1e-3: at = at + away.normalized() * WAVE_OUT * wv
            spec.update(at=tuple(at))
            if wv >= WAVE_PALM: spec.update(palm=tuple((cam_l - at).normalized()), pads=True, part=0.1)   # palm and pads to us once well up
            raised = True; waving = True
            ear_up[side] = 1.1 * max(0.0, min(1.0, (at.y - 1.95) / 0.4))       # the ear on that side is pushed up out of the paw's way
        elif at.y > 1.95:                                                  # raised, empty, not waving: the throw's follow-through
            spec.update(palm=(0.85, -0.5, 0.0), toes=True); raised = True
        arms[side] = spec
    face = s.get('face', 'flat'); hop = s.get('hop', 0.0) or 0.0
    eyes, mouth = None, {'happy': 'happy', 'flat': 'flat', 'tired': 'tired'}.get(face, 'happy')
    if face == 'tired': eyes = 'half'
    if face == 'happy' and (raised or hop > 0.02): eyes, mouth = 'happy', ('happy' if waving else 'open')   # an open mouth turned away reads as surprise
    if s.get('blink'): eyes = 'closed'
    # the head takes part of the look (a plush toy turns a little and keeps its face to us), the eyes the rest
    look = s.get('look'); head = (0.0, 0.0, 0.0); gaze = (0.0, 0.0)
    if look:
        yaw, pitch = look['yaw'], look['pitch']
        ht = 0.35 * yaw
        if waving: ht += wave_w * (0.5 * math.atan2(-cam_l.z, cam_l.x) - ht)   # waving: the face turns half toward us, the eyes keep the look
        ht = max(-HEAD_MAX[0], min(HEAD_MAX[0], ht))
        tip = max(0.0, min(1.0, (float(s.get('lean', 0.0)) - TIP_LEAN[0]) / (TIP_LEAN[1] - TIP_LEAN[0])))
        if tip > 0:                                                      # render group 3: tipped forward (the throw's follow-through), the
            ca = math.atan2(-cam_l.z, cam_l.x); lim = max(FACE_MAX, abs(ca))   # head does not turn the face further than FACE_MAX from us
            ht += (max(ca - lim, min(ca + lim, ht)) - ht) * tip         # (the glasses' far rim stood out past the head); the eyes take the rest
        fc = float(s.get('faceCam') or 0.0)
        if fc > 0:                                                       # story fur r2 (the handshake): the state asks the head to turn its
            ca = math.atan2(-cam_l.z, cam_l.x)                           # face to FACE_MAX from the camera (in profile the glasses stood off
            ht += (max(ca - FACE_MAX, min(ca + FACE_MAX, ht)) - ht) * fc  # the face); the eyes take the rest of the look
        hn = max(-HEAD_MAX[1], min(HEAD_MAX[1], -0.4 * pitch))
        gaze = (round(max(-1, min(1, (yaw - ht) / 0.35)), 2), round(max(-1, min(1, (pitch + hn) / 0.35)), 2))
        head = (round(ht, 4), round(hn, 4), 0.0)
    # story fur r2 ('done'): the owner turns away to leave. In profile and past it the glasses stood off the head, the nose
    # and mouth showed at its edge and the skin inside the eyes' fibre holes read as see-through fur. With the state's
    # faceAway (the fur only; the stand-in is unchanged), a face more than FACE_AWAY[0] off the camera hides its parts and
    # its fur is solid, and the cheeks' pink eases out as it turns.
    face_kw = {}
    if s.get('faceAway'):
        off = abs((math.atan2(-cam_l.z, cam_l.x) - head[0] + math.pi) % (2 * math.pi) - math.pi)
        face_kw = dict(noface=off >= FACE_AWAY[0], blush=round(1.0 - max(0.0, min(1.0, (off - FACE_AWAY[1]) / (FACE_AWAY[2] - FACE_AWAY[1]))), 3))
    e = ears_at(r, f['frame']); dr = EAR_DROOP * float(s.get('ears') or 0.0)   # story pass 2: the owner's slump droops the ears
    # (the droop is taken off after the max with ear_up: max(e, 0) drops any swing below 0, the hop's flop included,
    # as the old cut was rendered; the old cut's state has ears 0 everywhere, so it is unchanged)
    return dict(matrix=M, seated=seated, feet=tuple(tuple(x) for x in s['feet']) if s.get('feet') else None, look=None, head=head, gaze=gaze, eyes=eyes, mouth=mouth, arms=arms, caps=tuple(caps),
                ears=(round(max(e, ear_up['R']) - dr, 3), round(max(e, ear_up['L']) - dr, 3)), **face_kw)

def blend(a, b, t):
    """Mix two puppy poses (dicts of numbers, tuples and dicts)."""
    out = {}
    for k in set(a) | set(b):
        x, y = a.get(k), b.get(k)
        if k in ('mouth', 'eyes'): out[k] = y if (t >= 0.5 and y is not None) or x is None else x
        elif k == 'lift': out[k] = None if (x is None and y is None) else (x or 0.0) * (1 - t) + (y or 0.0) * t
        elif isinstance(x, dict) or isinstance(y, dict):
            x, y = x or {}, y or {}; out[k] = {q: x.get(q, 0.0) * (1 - t) + y.get(q, 0.0) * t for q in set(x) | set(y)}
        elif isinstance(x, tuple) or isinstance(y, tuple):
            n = len(x or y); x = x or (0.0,) * n; y = y or (0.0,) * n; out[k] = tuple(x[i] * (1 - t) + y[i] * t for i in range(n))
        else: out[k] = (x or 0.0) * (1 - t) + (y or 0.0) * t
    return out
def pup_kwargs(s):
    if s.get('rig'):                                                   # sets r2: the state carries Puppy().pose()'s own parameters
        P = {}
        for k, v in s['rig'].items():
            P[k] = tuple(v) if isinstance(v, list) else (dict(v) if isinstance(v, dict) else v)
        return P
    P = blend(dict(PUP_POSES['stand']), dict(PUP_POSES['sit']), float(s.get('sit', 0)))
    if s.get('run') and s.get('runPhase') is not None:
        P = blend(P, PUP.gait((s['runPhase'] / (2 * math.pi)) % 1.0), float(s['run']))
    t0 = P.get('tail', (0.0, 0.0)); P['tail'] = (t0[0], 22.0 * float(s.get('wag', 1.0)) * math.sin(s.get('wagPhase') or 0.0))
    lk = s.get('look') or [0, 0]; hd = P.get('head', (0.0, 0.0, 0.0))
    P['head'] = (math.degrees(lk[0]) + hd[0], hd[1] - math.degrees(lk[1]), hd[2])
    hold = s.get('holds')
    if hold == 'lead': P['mouth'] = 'lead'
    elif hold == 'ball': P['mouth'] = 'open'
    return P

# ---------------- the set: its visible surfaces from the depth pass ----------------
setocc = None; setcatch = None
def set_mesh(f):
    """A mesh of what the browser's depth sees (every fourth pixel at film size), cut at jumps, coloured by the plate."""
    n = f['frame']; dp = os.path.join(SDIR, 'depth', '%04d.f32' % n); pp = os.path.join(SDIR, 'plate', '%04d.png' % n)
    if NOSET or not os.path.exists(dp): return None
    z = np.fromfile(dp, np.float32).reshape(H * SS, W * SS)[::-1]
    step = 4 * SS; zz = z[step // 2::step, step // 2::step].astype(float); gh, gw = zz.shape
    c = f['camera']; th = math.tan(math.radians(c['fov']) / 2); M = np.array(m4(c['matrixWorld']))
    xs = ((np.arange(gw) * step + step / 2) / (W * SS) * 2 - 1) * th * c['aspect']; ys = (1 - (np.arange(gh) * step + step / 2) / (H * SS) * 2) * th
    zmax = 3.0 * max([CHAR_DEPTH.get(n, 10.0)]) + 4.0
    ok = np.isfinite(zz) & (zz < zmax) & (zz > 0.05)
    zc = np.where(ok, zz, 1.0)
    P = np.stack([xs[None, :] * zc, np.broadcast_to(ys[:, None], zc.shape) * zc, -zc, np.ones_like(zc)], -1) @ M.T
    V = P[..., :3].reshape(-1, 3)
    q = np.arange(gh * gw).reshape(gh, gw); a, b_, c_, d = q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]
    Z4 = np.stack([zz[:-1, :-1], zz[:-1, 1:], zz[1:, 1:], zz[1:, :-1]], -1); O4 = np.stack([ok[:-1, :-1], ok[:-1, 1:], ok[1:, 1:], ok[1:, :-1]], -1)
    good = O4.all(-1) & (np.nanmax(np.where(O4, Z4, np.nan), -1) / np.maximum(np.nanmin(np.where(O4, Z4, np.nan), -1), 1e-6) < 1.0 + 0.012 * step / 2 + 0.02)
    quads = np.stack([a, b_, c_, d], -1)[good]
    used = np.unique(quads); remap = -np.ones(gh * gw, np.int64); remap[used] = np.arange(len(used))
    quads = remap[quads]; V = V[used]
    Vb = np.stack([V[:, 0], -V[:, 2], V[:, 1]], -1)
    me = quad_mesh('set', Vb, quads)
    # the contact shadow is caught only on surfaces that face up (floor, seats, table tops): a held card or a wall
    # just behind the fur would take a shadow it should not, cut in steps at the mesh's four-pixel edge
    nn = np.cross(Vb[quads[:, 2]] - Vb[quads[:, 0]], Vb[quads[:, 3]] - Vb[quads[:, 1]])
    mc = quad_mesh('setup', Vb, quads[np.abs(nn[:, 2]) > 0.6 * np.linalg.norm(nn, axis=1)])
    try:
        img = bpy.data.images.load(pp, check_existing=False); px = np.array(img.pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3]; bpy.data.images.remove(img)
        cs = px[(np.arange(gh) * step + step // 2) // SS][:, (np.arange(gw) * step + step // 2) // SS].reshape(-1, 3)[used]
        cs = np.where(cs <= 0.04045, cs / 12.92, ((cs + 0.055) / 1.055) ** 2.4) * 0.85
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([cs, np.ones((len(cs), 1))], 1).astype(np.float32).ravel())
    except Exception as e: print('SET no plate colours', e)
    me.materials.append(SETMAT); mc.materials.append(SETMAT)
    return me, mc
def quad_mesh(name, Vb, quads):
    me = bpy.data.meshes.new(name); me.vertices.add(len(Vb)); me.vertices.foreach_set('co', Vb.astype(np.float32).ravel())
    nq = len(quads); me.loops.add(nq * 4); me.loops.foreach_set('vertex_index', quads[:, ::-1].astype(np.int32).ravel())
    me.polygons.add(nq); me.polygons.foreach_set('loop_start', (np.arange(nq) * 4).astype(np.int32)); me.update(calc_edges=True)
    return me
SETMAT = mat_plain('setm', '#d8d0c4', 0.9)
_at = SETMAT.node_tree.nodes.new('ShaderNodeAttribute'); _at.attribute_name = 'Col'
SETMAT.node_tree.links.new(_at.outputs['Color'], SETMAT.node_tree.nodes['Principled BSDF'].inputs['Base Color'])

# ---------------- light ----------------
REF = dict(sun=2.05, amb=0.8 + 1.5 * 0.3); K_LAMP = 1 / 1.5
FLOOR = dict(home='#efe5d6', bench='#cfe4b2', office='#eeeee7', desk='#eeeee7')
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True; wn = world.node_tree.nodes; wl = world.node_tree.links
bg = wn['Background']; tc = wn.new('ShaderNodeTexCoord'); sep = wn.new('ShaderNodeSeparateXYZ'); mr = wn.new('ShaderNodeMapRange'); mix = wn.new('ShaderNodeMix')
mix.data_type = 'RGBA'; wl.new(tc.outputs['Generated'], sep.inputs[0]); wl.new(sep.outputs['Z'], mr.inputs['Value'])
mr.inputs['From Min'].default_value = -1.0; mr.inputs['From Max'].default_value = 1.0
wl.new(mr.outputs['Result'], mix.inputs['Factor']); wl.new(mix.outputs['Result'], bg.inputs['Color'])
sun = bpy.data.lights.new('sun', 'SUN'); sun.angle = math.radians(26); so = bpy.data.objects.new('sun', sun); scene.collection.objects.link(so)
def area(name, size, col):
    li = bpy.data.lights.new(name, 'AREA'); li.size = size; li.color = hexcol(col)[:3]
    o = bpy.data.objects.new(name, li); scene.collection.objects.link(o); return o
fill = area('fill', 8.0, '#f3f0ff'); rim = area('rim', 6.0, '#fff6ea')
RIG = dict(fill=(6.5, 3.5, 6.0), rim=(1.0, 6.0, -6.5))
LAMPS = {}
for lm in (frames[0].get('light') or {}).get('lamps', []):
    li = bpy.data.lights.new('lamp-' + lm['name'], 'SPOT' if lm.get('spot') else 'POINT'); li.shadow_soft_size = 0.3 if lm.get('spot') else 0.12
    o = bpy.data.objects.new('lamp-' + lm['name'], li); scene.collection.objects.link(o); LAMPS[lm['name']] = o
def aim(o, at): o.rotation_euler = (at - o.location).to_track_quat('-Z', 'Y').to_euler()

# floors: the bounce floor (lit, unseen) and the contact catcher (the contact layer only)
bpy.ops.mesh.primitive_plane_add(size=400); floor = bpy.context.object; floor.name = 'floor'
FLOORM = mat_plain('floor', '#eeeee7', 0.95); floor.data.materials.append(FLOORM); floor.visible_camera = PREVIEW; floor.visible_shadow = False
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0.001)); catcher = bpy.context.object; catcher.name = 'contact'
for c_ in list(catcher.users_collection): c_.objects.unlink(catcher)
bpy.data.collections['contact'].objects.link(catcher)
catcher.data.materials.append(mat_plain('contactm', '#eeeee7', 0.95)); catcher.is_shadow_catcher = True
for k in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(catcher, k, False)
setocc = bpy.data.objects.new('set', bpy.data.meshes.new('set0')); bpy.data.collections['setocc'].objects.link(setocc)
setocc.visible_camera = False; setocc.visible_glossy = False
setcatch = bpy.data.objects.new('setcatch', setocc.data); bpy.data.collections['contact'].objects.link(setcatch); setcatch.is_shadow_catcher = True
for k in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(setcatch, k, False)
# light linking: only the world darkens the catchers (an ambient occlusion: the contact shadow), the sun's shadow and
# the lamps' are the browser's own; only the sun is blocked by the set (the fill and rim stand for the room's light)
recv = bpy.data.collections.new('no-catchers'); recv.objects.link(catcher); recv.objects.link(setcatch)
blk = bpy.data.collections.new('no-set'); blk.objects.link(setocc)
for o in [so, fill, rim] + list(LAMPS.values()):
    o.light_linking.receiver_collection = recv
    if o is not so: o.light_linking.blocker_collection = blk
for c_ in (recv, blk):
    for co_ in c_.collection_objects: co_.light_linking.link_state = 'EXCLUDE'

def three_atten(d, D, decay):
    a = 1.0 / max(d ** decay, 0.01)
    if D > 0: a *= max(0.0, 1 - (d / D) ** 4) ** 2
    return a
CHAR_DEPTH = {}
def light_for(f, centre):
    L = f.get('light')
    if L is None:                                                     # an old state: the sun only
        L = dict(set='desk', night=0, sun=dict(dir=list((Vector(f['sun']['position']) - Vector(f['sun']['target'])).normalized()), color=f['sun']['color'], intensity=REF['sun']),
                 ambient=dict(sky='#ffffff', ground='#dcdcd6', intensity=0.8, environment=0.3), lamps=[])
    sd = to_bl(Vector(L['sun']['dir']).normalized()); so.rotation_euler = (-sd).to_track_quat('-Z', 'Y').to_euler()
    sun.energy = 1.75 * L['sun']['intensity'] / REF['sun']; sun.color = hexcol(L['sun']['color'])[:3]
    A = L['ambient']; amb = (A['intensity'] + 1.5 * A.get('environment', 0.0)) / REF['amb']
    base = lin3('#f6efe6'); sky = lin3(A['sky']); gr = lin3(A['ground']) / lin3('#dcdcd6')
    mix.inputs[7].default_value = (*(base * sky), 1.0); mix.inputs[6].default_value = (*(base * gr), 1.0)
    bg.inputs[1].default_value = 0.5 * amb
    tint = sky * 0.7 + gr * 0.3
    fill.data.energy = 90 * amb; fill.data.color = tuple(lin3('#f3f0ff') * tint / max(tint.max(), 1e-6))
    rim.data.energy = 160 * amb; rim.data.color = tuple(lin3('#fff6ea') * tint / max(tint.max(), 1e-6))
    fl = FLOOR.get(L.get('set'), '#eeeee7'); FLOORM.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexcol(fl)
    for lm in L.get('lamps', []):
        o = LAMPS.get(lm['name'])
        if o is None: continue
        p = to_bl(Vector(lm['at'])); d = max((Vector(lm['at']) - centre).length, 0.3)
        I = lm['intensity'] * (1.0 if lm.get('scaled') else lm.get('on', 1.0))   # scaled: the fade is already in the intensity
        if I <= 0 or d > (lm.get('distance') or 1e9): o.data.energy = 0.0; o.location = p; continue
        o.location = p; o.data.color = hexcol(lm['color'])[:3]
        sp = lm.get('spot')
        # fur r4: a lamp the state marks `shade` (the story's office lamp in done) lights only down through its shade's
        # opening: a spot straight down, its half angle the state's (r3: a point light, hot on fur that passed the shade)
        if not sp: o.data.type = 'SPOT' if lm.get('shade') else 'POINT'
        if lm.get('shade'):
            aim(o, p - Vector((0, 0, 1))); o.data.spot_size = 2 * lm['shade']; o.data.spot_blend = 0.35; o.data.shadow_soft_size = 0.3
        if sp and o.data.type == 'SPOT':                                  # the story cut's window light: a spot aimed as the browser's,
            pf = sp.get('fill') or (1.0, 1.0)                             # its cone the panes' square (the map's dark margin left out)
            aim(o, to_bl(Vector(sp['target']))); o.data.spot_size = 2 * math.atan(pf[1] * math.tan(sp['angle'])); o.data.spot_blend = min(1.0, sp.get('penumbra', 0.0) + 0.1)
            I *= pf[0]
        o.data.energy = 4 * math.pi * d * d * K_LAMP * I * three_atten(d, lm.get('distance', 0), lm.get('decay', 2))
    return L, amb

cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'
co = bpy.data.objects.new('cam', cam); scene.collection.objects.link(co); scene.camera = co

cycles_settings(scene, SAMPLES)
scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.resolution_percentage = 100
scene.render.film_transparent = not PREVIEW
scene.render.use_persistent_data = not BOTH   # --layer both: persistent data keeps the set and the fur's visibility from one layer into the other
vl.use_pass_z = True; vl.use_pass_object_index = True
vl.layer_collection.children['contact'].exclude = True
if LAYER in ('contact', 'both'):
    vc = scene.view_layers.new('contact'); vc.use_pass_z = True
    vc.layer_collection.children['cavies'].indirect_only = True
    vc.layer_collection.children['setocc'].exclude = True
    if LAYER == 'contact': vl.use = False; scene.render.resolution_percentage = CRES
def use_layer(which):
    """--layer both: switch between the two layers' settings, as the separate runs set them."""
    r = scene.render
    if which == 'cavies': vl.use, vc.use = True, False; scene.cycles.samples = SAMPLES; r.resolution_percentage = 100
    else: vl.use, vc.use = False, True; scene.cycles.samples = CSAMPLES; r.resolution_percentage = CRES; r.use_border = False
im = scene.render.image_settings; im.media_type = 'MULTI_LAYER_IMAGE'; im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '32'; im.exr_codec = 'ZIP'
scene.view_settings.view_transform = 'Standard'

# ---------------- per frame ----------------
LAST = {}
def char_points(f):
    """Rough middles of everything with fur on screen (film coordinates), for the lamps and the set's reach."""
    pts = []
    for c in f['cavies']:
        if c['visible'] and c['index'] in HELP: pts.append(Vector(c['matrixWorld'][12:15]) + Vector((0, 0.5, 0)))
    for r in FAM:
        s = f['family'][r]
        if s.get('visible'): pts.append(Vector(s['place']) + Vector((0, 1.6 * s.get('scale', 1.2), 0)))
    if PUP and on(f, 'pup'): pts.append(Vector(f['family']['pup']['place']) + Vector((0, 0.7, 0)))
    if PAW and on(f, 'paw'): pts.append(Vector(f['family']['paw']['at']))
    return pts

def ground_of(f):
    """The height the contact shadow lies at (story cut, 4 Dec 2026): with nobody of the family in view (the press paw
    does not count), the surface the helpers stand on (the state's `ground`: the owner's desk top, 2.6, in the story
    cut's helper shots; 0 on the old desk set's floor); otherwise the floor. join.py takes the same height."""
    if any(on(f, r) for r in ('owner', 'partner', 'child', 'rep', 'pup')): return 0.0
    gs = [float(c.get('ground') or 0.0) for c in f['cavies'] if c['visible']]
    return min(gs) if gs else 0.0

def pose(f):
    n = f['frame']; c = f['camera']; T = {}; t = time.time()
    g = ground_of(f); floor.location.z = g; catcher.location.z = g + 0.001   # the bounce floor and the contact catcher
    cam.angle_y = math.radians(c['fov']); cam.clip_start = 0.05; cam.clip_end = c['far']; co.matrix_world = C4 @ m4(c['matrixWorld'])
    pts = char_points(f); centre = sum(pts, Vector()) / len(pts) if pts else Vector((0, 1, 0))
    Mi = m4(c['matrixWorld']).inverted(); CHAR_DEPTH[n] = max([-(Mi @ p).z for p in pts] or [10.0])
    L, amb = light_for(f, centre)
    rg = c.get('rig') or {}; Tg = Vector(rg.get('target', tuple(centre))); Ry = Matrix.Rotation(rg.get('az', 0.0), 3, 'Y')
    for o, key in ((fill, 'fill'), (rim, 'rim')):
        o.location = to_bl(Tg + Ry @ Vector(RIG[key])); aim(o, to_bl(Vector((Tg.x, Tg.y + 0.5, Tg.z))))
    for i in HELP: pose_helper(i, f['cavies'][i], n)
    for r, m in FAM.items():
        s = f['family'][r]
        if not s.get('visible'): m.root.matrix_world = Matrix.Translation(FAR); LAST.pop(r, None); continue
        kw = fam_kwargs(r, m, s, f); key = repr(kw)
        if LAST.get(r) != key:
            m.pose(**kw); tag(m.root, INDEX[r]); LAST[r] = key
        else: m.root.matrix_world = kw['matrix'] @ Matrix.Translation((0, 0, 0.0 if kw['seated'] else LIFT_STAND))
    if PUP:
        s = f['family']['pup']
        if not s.get('visible'): PUP.root.matrix_world = Matrix.Translation(FAR)
        else:
            kw = pup_kwargs(s); key = repr((kw, s['place'], s['heading']))
            if LAST.get('pup') != key:
                PUP.pose(None, place=to_bl(Vector(s['place'])), heading=s['heading'], scale=s.get('scale', 1.0), **kw); LAST['pup'] = key
                for key_, pt in (('mouth', PUP.mouth_pt), ('ball', (1.2, 1.08, 0.0))):       # where the lead and the ball are held
                    if s.get('holds') and s.get(key_):
                        mb = from_bl(PUP.at('head', pt)); d = mb - Vector(s[key_])
                        if d.length > 0.02: print('PUP %s %d: Blender %s, state %s, off %.3f' % (key_, n, tuple(round(v, 3) for v in mb), s[key_], d.length))
    if PAW:
        s = f['family']['paw']
        PAW.root.matrix_world = bl_m(s['matrixWorld']) if s.get('visible') else Matrix.Translation(FAR)
    T['pose'] = time.time() - t; t = time.time()
    global setocc
    ms = set_mesh(f)
    olds = (setocc.data, setcatch.data)
    if ms is not None: setocc.data, setcatch.data = ms
    else: setocc.data = bpy.data.meshes.new('set0'); setcatch.data = setocc.data
    for old in set(olds):
        if old.users == 0: bpy.data.meshes.remove(old)
    T['set'] = time.time() - t
    bpy.context.view_layer.update()
    if BORDER and not PREVIEW and LAYER == 'cavies': set_border(f)       # the contact shadow is broad: the whole frame, half size
    return T, L

def set_border(f):
    """Render only the part of the frame the characters and their contact shadows can be in."""
    from bpy_extras.object_utils import world_to_camera_view
    xs, ys = [], []
    roots = [HELP[i]['root'] for i in HELP if f['cavies'][i]['visible']] + [FAM[r].root for r in FAM if f['family'][r].get('visible')]
    if PUP and on(f, 'pup'): roots.append(PUP.root)
    if PAW and on(f, 'paw'): roots.append(PAW.root)
    for rt in roots:
        for o in [rt] + list(rt.children_recursive):
            if o.type not in ('MESH', 'CURVES', 'CURVE') or o.matrix_world.to_translation().z < -500: continue
            M = o.matrix_world
            for v in o.bound_box:
                w = M @ Vector(v)
                for q in ((w,) if LAYER != 'contact' else (w, Vector((w.x, w.y, 0.0)), w + Vector((0.8, 0.8, 0)), w - Vector((0.8, 0.8, 0)))):
                    p = world_to_camera_view(scene, co, q)
                    if p.z > 0: xs.append(p.x); ys.append(p.y)
    r = scene.render
    if not xs:   # nobody in view: a tiny corner, empty (a zero border stops Blender with "Image too small")
        r.use_border = True; r.use_crop_to_border = False; r.border_min_x = r.border_min_y = 0; r.border_max_x = r.border_max_y = 0.01; return
    r.use_border = True; r.use_crop_to_border = False
    x0, x1, y0, y1 = max(0, min(xs) - 0.01), min(1, max(xs) + 0.01), max(0, min(ys) - 0.01), min(1, max(ys) + 0.01)
    if x1 - x0 < 0.02 or y1 - y0 < 0.02:   # everything with fur is out of the frame (the press-one helpers, left of it): the empty corner
        r.border_min_x = r.border_min_y = 0; r.border_max_x = r.border_max_y = 0.05; return
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, y0, y1

print('BUILT %.1fs' % (time.time() - T_START), flush=True)
# fur r4: --clearance <clear.json> (passes.mjs --only clear): renders nothing. Poses each frame as for the render, then
# measures every family member's and helper's body (its meshes without fibres; run with --nofur and a low --density)
# against the set's surface points the browser sampled at that frame, and each member against the helpers: the signed
# distance from the body's surface (negative: the point is inside the body). One line a frame and pair; the fibres'
# length is the margin a reader compares with (the family's coat 0.22 x 1.2 long, leaning, about 0.15 out from the skin).
CLR = json.load(open(arg('clearance', ''))) if '--clearance' in argv else None
if CLR is not None:
    from mathutils.bvhtree import BVHTree
    def body_tree(root):
        """One BVH a closed piece of the body (the inside test counts crossings piece by piece, so it holds whatever way
        a piece's normals face and where pieces overlap), and the body's vertices."""
        dg = bpy.context.evaluated_depsgraph_get(); trees, Vall = [], []
        for o in [root] + list(root.children_recursive):
            if o.type != 'MESH' or o.hide_render: continue
            if any(k in o.name.lower() for k in ('fur', 'hair', 'fibre', 'strand', 'contact', 'shadow')): continue
            e = o.evaluated_get(dg); me = e.to_mesh(); mw = e.matrix_world
            if len(me.vertices) > 400000 or not me.polygons: e.to_mesh_clear(); continue
            V = [mw @ v.co for v in me.vertices]; F = [list(poly.vertices) for poly in me.polygons]; e.to_mesh_clear()
            trees.append(BVHTree.FromPolygons(V, F)); Vall += V
        return trees, Vall
    DIRS = (Vector((0.0, 0.0, 1.0)), Vector((0.577, 0.577, -0.577)), Vector((-0.577, 0.577, 0.577)))
    def inside(t, p):
        votes = 0
        for d in DIRS:
            n, q = 0, p.copy()
            for _ in range(64):
                loc, nrm, i, dist = t.ray_cast(q, d)
                if loc is None: break
                n += 1; q = loc + d * 1e-4
            votes += n % 2
        return votes >= 2
    def signed(trees, P):
        best = (1e9, None)
        for p in P:
            for t in trees:
                loc, nrm, i, d = t.find_nearest(p)
                if loc is None: continue
                sd = -d if d < 0.6 and inside(t, p) else d
                if sd < best[0]: best = (sd, p)
        return best
    for f in todo:
        pose(f); bpy.context.view_layer.update(); n = f['frame']; sets = CLR.get(str(n), {})
        bodies = {r: m.root for r, m in FAM.items() if f['family'][r].get('visible')}
        bodies.update({'helper%d' % i: HELP[i]['root'] for i in HELP if f['cavies'][i]['visible']})
        trees = {k: body_tree(r) for k, r in bodies.items()}
        # fur r5: each member's lowest point, the body (everything but the feet) and the feet apart, film coordinates
        dg = bpy.context.evaluated_depsgraph_get()
        for r, m in FAM.items():
            if r not in bodies: continue
            low = {}
            for o in [m.root] + list(m.root.children_recursive):
                if o.type != 'MESH' or o.hide_render: continue
                nm = o.name.lower()
                if any(k in nm for k in ('fur', 'hair', 'fibre', 'strand', 'contact', 'shadow')): continue
                e = o.evaluated_get(dg); me = e.to_mesh(); mw = e.matrix_world
                kind = 'feet' if '-foot' in nm else 'body'
                for v in me.vertices:
                    q = from_bl(mw @ v.co)
                    if kind not in low or q.y < low[kind].y: low[kind] = q
                e.to_mesh_clear()
            for kind, q in low.items():
                print('LOW %d %s %s %.3f at %s' % (n, r, kind, q.y, (round(q.x, 2), round(q.z, 2))), flush=True)
        for k, (tree, Vb) in trees.items():
            if not tree: continue
            for lab, flat in sets.items():
                P = [to_bl(Vector(flat[j:j + 3])) for j in range(0, len(flat), 3)]
                d, p = signed(tree, P)
                print('CLEAR %d %s %s %.3f at %s' % (n, k, lab, d, tuple(round(v, 2) for v in from_bl(p)) if p is not None else '-'), flush=True)
            if k in FAM:
                for h, (_, Vh) in trees.items():
                    if h.startswith('helper') and Vh:
                        d, p = signed(tree, Vh[::3])
                        print('CLEAR %d %s %s %.3f at %s' % (n, k, h, d, tuple(round(v, 2) for v in from_bl(p)) if p is not None else '-'), flush=True)
    print('CLEARANCE DONE', len(todo), 'frames'); sys.exit(0)
t_all = time.time(); times = []
for f in todo:
    t0 = time.time(); T, L = pose(f)
    if PREVIEW: im.media_type = 'IMAGE'; im.file_format = 'PNG'; im.color_depth = '8'
    t1 = time.time()
    if BOTH:
        use_layer('cavies')
        if BORDER and not PREVIEW: set_border(f)
        scene.render.filepath = os.path.join(OUT, '%04d.exr' % f['frame']); bpy.ops.render.render(write_still=True); t2 = time.time()
        use_layer('contact')
        scene.render.filepath = os.path.join(OUTC, '%04d.exr' % f['frame']); bpy.ops.render.render(write_still=True)
        extra = ', cavies %.1f, contact %.1f' % (t2 - t1, time.time() - t2)
    else:
        scene.render.filepath = os.path.join(OUT, ('%04d.png' if PREVIEW else '%04d.exr') % f['frame'])
        bpy.ops.render.render(write_still=True); extra = ''
    times.append(time.time() - t0)
    print('FRAME %d %.1fs (pose %.1f, set %.1f, render %.1f%s) light %s night %.2f' % (f['frame'], times[-1], T['pose'], T['set'], time.time() - t1, extra, L.get('set'), L.get('night', 0)), flush=True)
print('TIMES first %.1fs, rest mean %.1fs, frames %d, total %.1fs' % (times[0], sum(times[1:]) / max(1, len(times) - 1), len(times), time.time() - t_all))
