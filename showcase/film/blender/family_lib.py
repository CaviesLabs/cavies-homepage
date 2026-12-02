"""The family of "One press" (the owner, the partner, the child) and their puppy, as plush toys with real fibres, in
Blender (Cycles): the builders, built once and then posed by parameters, the way cavy_film.py builds each helper
once and moves it per frame. family_still.py (the accepted still), family_poses.py (the pose sheet) and
puppy_still.py use it; the film's frames will.

The family's look was accepted by Meow on 2 Dec 2026 ("family still - accept, thanks"; family goal, round 2):
do not change the body shape, the coats, the fur, the face or the worn things here without a new round. The
builders are the ones family_still.py had at that commit, moved here unchanged; the random numbers are drawn in
the same order, so the same seed gives the same fibres and family_still.py still makes the accepted picture.

A family member: m = Member('owner'); then m.pose(...) as often as wanted. Pose parameters (README, Blender section):
  place (x, y, z) in Blender's coordinates: where the middle of the body's base is; heading (radians about Blender's
  z, as the still's PLACES); scale (default: the member's size); lean (forward, sideways) radians, about the base;
  seated (True: feet forward on the seat edge, as the still; False: standing on its feet); feet ((dx, lift) for each
  foot, a step); hop (height); squash (0.1 is 10 per cent flatter and a little wider);
  head (turn, nod, tilt) radians, or look (a point in Blender's coordinates the face turns to): the top of the
  body turns as a soft toy's does, up to 30 degrees, the face and everything on it with it;
  eyes 'open', 'half', 'happy' (the partner's arcs), 'closed' (asleep); gaze (left, up) from -1 to 1: the eyes
  slide a little in their sockets; mouth 'happy' (the accepted "w"), 'flat', 'tired', 'open';
  arms {'L': arm, 'R': arm} (L is the member's own left, +z in film coordinates), each arm a dict(at=(x, y, z)
  where the paw's middle goes, space='local' (film coordinates of the body, x forward, y up, z left) or 'world'
  (Blender's), palm=(x, y, z) the way the paw's inside faces, cup=radius it wraps round (a held thing of width w:
  cup = w / 2 + 0.12; None is a flat paw), toes=False); a missing arm hangs at its side;
  caps [(a, b, r), ...] keep-out capsules in local film coordinates for held things (the body's fibres are cut
  back where a thing touches them), and props=False hides the still's mug or toast.

What a pose change costs (measured, see README): place, heading, scale, lean, hop, squash, seated and feet move
whole objects (the fibres go with them; free); head, look, eyes, gaze, mouth, arms and caps rework the body's
fibres from the rest arrays kept at build (no regrowing: about 2 to 4 s for 1.3 million fibres); only a new
character, seed or density grows fibres again (about 10 s for one member).

Coordinates: as cavy_lib (film: x forward, y up, z to the side); each character is built at the origin and its
root placed after.
"""
import bpy, math, time
import numpy as np
from mathutils import Vector, Matrix, Euler
from cavy_lib import *
import cavy_lib

SET = dict(density=1.0, nofur=False)
def configure(**kw):
    """density: the share of the family's body fibres (trials); nofur: no body fibres at all (trials)."""
    for k, v in kw.items():
        if k not in SET: raise KeyError(k)
        SET[k] = type(SET[k])(v)
_MATS = {}
def fmat(key):
    """Shared materials, made on first use (so the library can be imported before the scene is reset)."""
    if key not in _MATS:
        _MATS[key] = {'ceramic': lambda: mat_plain('ceramic', '#f2e9dc', 0.22), 'tea': lambda: mat_plain('tea', '#6a3a1e', 0.08),
                      'pink': lambda: mat_plain('fam-pink', '#f2a6b4', 0.85)}[key]()
    return _MATS[key]
def reset():
    """Forget made materials: call after bpy.ops.wm.read_factory_settings."""
    global TOAST
    _MATS.clear(); TOAST = None

# ---------------- the family's body ----------------
RX, RY, RZ, CYB = 1.0, 1.66, 1.34, 1.62          # half depth, half height, half width, centre height
R3 = np.array([RX, RY, RZ]); C3 = np.array([0.0, CYB, 0.0])
# the face, in the body's frame, heights measured from the seat (the body runs from 0.06 to 3.28)
EYE_Y, EYE_Z = 2.37, 0.53
NOSE_Y = 2.07
MUZ_Y, MUZ_H, MUZ_W, MUZ_A = 1.98, 0.34, 0.46, 0.3     # the muzzle pad: middle height, half height, half width, how far it stands out
CHK_Y, CHK_A = 1.95, 0.12                               # the cheeks: height, how much wider the head gets there
BLUSH_Y, BLUSH_Z = 2.0, 0.74

def bshape(d):
    x, y, z = d[..., 0], d[..., 1], d[..., 2]; n = 2.4
    k = (np.abs(x) ** n + np.abs(y) ** n + np.abs(z) ** n) ** (-1 / n)
    x = x * k; y = y * k; z = z * k
    w = 1 + 0.12 * (-y)                                                                   # wider low: a loaf, not an egg
    X = x * RX * w; Y = y * RY; Z = z * RZ * w
    fl = RY - 0.1; Y = np.where(Y < -fl, -fl + (Y + fl) * 0.2, Y)                         # sits flat on the seat
    Ya = Y + CYB; front = np.clip(X / RX, 0, 1)
    ck = np.exp(-((Ya - CHK_Y) ** 2) / 0.1) * np.clip(X / RX + 0.5, 0, 1)                 # chubby cheeks: the head is widest there
    Z = Z * (1 + CHK_A * ck)
    r2 = ((Ya - MUZ_Y) / MUZ_H) ** 2 + (Z / MUZ_W) ** 2                                   # the muzzle: a full, rounded pad
    X = X + MUZ_A * np.clip(1 - r2, 0, 1) ** 1.5 * front ** 2
    return np.stack([X, Ya, Z], -1)
def bnorm(d):
    up = np.where(np.abs(d[..., 1:2]) > 0.9, np.array([1.0, 0, 0]), np.array([0, 1.0, 0]))
    t1 = unit(np.cross(d, up)); t2 = np.cross(d, t1); e = 0.01
    p0 = bshape(d); n = unit(np.cross(bshape(unit(d + e * t1)) - p0, bshape(unit(d + e * t2)) - p0))
    return n * np.sign((n * (p0 - C3)).sum(-1, keepdims=True))
def pdir(p): return unit((np.asarray(p, float) - C3) / R3)          # a point back to (roughly) its body direction
def bpt(dv, out=0.0):
    d = unit(np.array(dv, float))[None]; return Vector(bshape(d)[0] + bnorm(d)[0] * out)
def bn(dv): return Vector(bnorm(unit(np.array(dv, float))[None])[0])
def inside_body(p, margin=0.0):
    d = pdir(p); return np.linalg.norm(p - C3, axis=-1) < np.linalg.norm(bshape(d) - C3, axis=-1) - margin
def fdir(Ya, Za):
    """The body direction whose surface point is at height Ya and side Za, on the front."""
    d = unit(np.array([1.0, (Ya - CYB) / RY, Za / RZ]))
    for _ in range(60):
        p = bshape(d[None])[0]; d = unit(d + np.array([0.0, (Ya - p[1]) / RY, (Za - p[2]) / RZ]) * 0.8)
    return d
def fpt(Ya, Za, out=0.0):
    d = fdir(Ya, Za); return Vector(bshape(d[None])[0] + bnorm(d[None])[0] * out)
def fframe(Ya, Za, out):
    d = fdir(Ya, Za); n = Vector(bnorm(d[None])[0]); p = Vector(bshape(d[None])[0])
    r = Vector((0, 1, 0)).cross(n).normalized(); u = n.cross(r).normalized(); return p + n * out, r, u, n
def ring_pt(Ya, phi, out=0.0):
    """The surface point at height Ya seen from the body's axis at azimuth phi (0 is straight ahead, +z is pi/2), and its normal."""
    d = unit(np.array([math.cos(phi), (Ya - CYB) / RY, math.sin(phi)]))
    for _ in range(60):
        p = bshape(d[None])[0]; az = math.atan2(p[2], p[0]); da = (phi - az + math.pi) % (2 * math.pi) - math.pi
        h = math.hypot(d[0], d[2]); a0 = math.atan2(d[2], d[0]) + da * 0.8
        d = unit(np.array([h * math.cos(a0), d[1] + (Ya - p[1]) / RY * 0.8, h * math.sin(a0)]))
    p = bshape(d[None])[0]; n = bnorm(d[None])[0]
    return Vector(p + n * out), Vector(n)

EYE_P = [np.array(fpt(EYE_Y, EYE_Z * s)) for s in (1, -1)]
NOSE_P = np.array(fpt(NOSE_Y, 0.0)); MOUTH_P = np.array(fpt(NOSE_Y - 0.15, 0.0))
BLUSH_P = [np.array(fpt(BLUSH_Y, BLUSH_Z * s)) for s in (1, -1)]
LB, SIG = 0.22, 0.04                                 # fur length and clump spread: the helper's 0.112 and 0.017, scaled, a little shaggier
FAM_CREAM = '#f4e1c1'; MUZ_CREAM = '#faeedb'
EYE_R = (0.16, 0.21, 0.185)                          # the eye's half sizes: depth, height, width

def muzzle_mask(P):
    r2 = ((P[:, 1] - MUZ_Y) / MUZ_H) ** 2 + (P[:, 2] / MUZ_W) ** 2
    return np.clip(1 - r2, 0, 1) * nss(0.2, 0.5, P[:, 0])

def coat(P, ch):
    """Probability of cream and the coloured side at body points P: a guinea pig's blaze, narrow between the eyes,
    wide over the muzzle and the chest, with cream blending into the cheeks."""
    Ya = P[:, 1]; X = P[:, 0]; az = np.abs(P[:, 2]) / ch.get('blaze', 1.0)
    hw = np.interp(Ya, [0.0, 0.7, 1.2, 1.55, 1.75, 2.1, 2.3, 2.5, 2.8, 3.4], [0.98, 0.92, 0.78, 0.6, 0.55, 0.5, 0.26, 0.2, 0.14, 0.14])
    xm = np.interp(Ya, [0.0, 2.3, 2.9, 3.4], [0.2, 0.2, -0.3, -0.6])
    cream = (1 - nss(hw - 0.06, hw + 0.06, az)) * nss(xm - 0.1, xm + 0.1, X)
    cheek = 0.55 * np.exp(-((Ya - 1.92) ** 2) / 0.05 - ((np.abs(P[:, 2]) - 0.62) ** 2) / 0.06) * nss(0.0, 0.4, X)
    cream = np.maximum(cream, cheek)
    A, B = (np.array(hexcol(h)[:3]) for h in (ch['A'], ch['B']))
    side = np.where((P[:, 2] > 0)[:, None], A, B)
    if 'band' in ch:                                   # a third colour low on one side
        bc, lo, hi, sgn = ch['band']; t = (Ya - CYB) / RY
        bw = nss(lo - 0.08, lo + 0.08, t) * (1 - nss(hi - 0.08, hi + 0.08, t)) * (P[:, 2] * sgn > 0)
        side = side * (1 - bw[:, None]) + np.array(hexcol(bc)[:3]) * bw[:, None]
    return cream, side

def shrink_clear(pts, caps):
    """Fibres that would go into a held thing, an arm, a paw or the scarf: shortened until clear, else left out."""
    if not caps: return np.ones(len(pts), bool), pts
    reach = float(np.linalg.norm(pts[:, -1] - pts[:, 0], axis=-1).max()) + 0.05
    near = []
    for a, b, r in caps:
        a = np.array(a, float); b = np.array(b, float); m = (a + b) / 2
        near.append(np.nonzero(np.linalg.norm(pts[:, 0] - m, axis=-1) < np.linalg.norm(b - a) / 2 + r + reach)[0])
    def hit(P):
        h = np.zeros(len(P), bool)
        for (a, b, r), idx in zip(caps, near):
            if not len(idx): continue
            a = np.array(a, float); ab = np.array(b, float) - a; L2 = max(float(ab @ ab), 1e-9); Q = P[idx]
            t = np.clip(((Q - a) @ ab) / L2, 0, 1); d = np.linalg.norm(Q - (a + t[..., None] * ab), axis=-1)
            h[idx] |= (d[:, 1:] < r).any(-1)
        return h
    root = pts[:, :1].copy()
    for _ in range(4):
        h = hit(pts)
        if not h.any(): break
        pts[h] = root[h] + (pts[h] - root[h]) * 0.72
    return ~hit(pts), pts

def body_fur_rest(ch, rng):
    """The body's fibres before any are left out (round the eyes, where things touch the body): points, colours and
    roots. The random numbers are drawn in the order the accepted still drew them."""
    G = int(9200 * SET['density']); F = 110
    i = np.arange(G) + 0.5; y = 1 - 2 * i / G; r = np.sqrt(1 - y * y); ph = i * math.pi * (3 - math.sqrt(5))
    d = unit(np.stack([r * np.cos(ph), y, r * np.sin(ph)], -1) + rng.normal(0, 0.006, (G, 3)))
    d = d[d[:, 1] > -0.9]
    P0 = bshape(d); N = bnorm(d)
    face = (nss(0.3, 0.75, d[:, 0]) * nss(1.45, 1.75, P0[:, 1]))[:, None]
    T = face * unit(P0 - NOSE_P) + (1 - face) * (0.75 * DOWN + 0.45 * BACK) + 0.25 * DOWN
    for e in EYE_P:                                                    # the pile parts round each eye
        w = np.exp(-(np.linalg.norm(P0 - e, axis=-1) ** 2) / 0.07)[:, None]; T = T + 1.6 * w * unit(P0 - e)
    T = T - (T * N).sum(-1, keepdims=True) * N; T = unit(T)
    near = np.maximum.reduce([np.exp(-(np.linalg.norm(P0 - c, axis=-1) ** 2) / w) for c, w in
                              ((EYE_P[0], 0.05), (EYE_P[1], 0.05), (NOSE_P, 0.025), (MOUTH_P, 0.02))])
    muz = muzzle_mask(P0)
    L = LB * (1 - 0.3 * face[:, 0]) * (1 - 0.55 * muz) * (0.72 + 0.28 * nss(-0.7, -0.2, d[:, 1])) * (1 - 0.62 * near)
    pts, roots = grow(P0, N, T, L, F, SIG, rng, project=lambda R: bshape(pdir(R)), frizz=0.13, loose=0.045, clump=(0.4, 0.8))
    cream_p, side = coat(roots, ch)
    df = pdir(roots)
    tw = ch.get('tuftcream', 0.0) * np.exp(-((df[:, 0] - 0.2) ** 2) / 0.05 - (df[:, 2] ** 2) / 0.03) * (df[:, 1] > 0.75)
    is_cream = rng.random(len(df)) < np.maximum(cream_p, np.clip(tw * 1.6, 0, 1))
    blush = np.maximum.reduce([np.exp(-(np.linalg.norm(roots - c, axis=-1) ** 2) / 0.07) for c in BLUSH_P]) * 0.95
    is_blush = rng.random(len(df)) < blush
    C, P = np.array(hexcol(FAM_CREAM)[:3]), np.array(hexcol(PINK)[:3])
    col = np.where(is_cream[:, None], C, side)
    mz = muzzle_mask(roots)[:, None]; col = col * (1 - mz) + np.array(hexcol(MUZ_CREAM)[:3]) * mz      # the muzzle a paler cream
    col = np.where(is_blush[:, None], col * 0.2 + P * 0.8, col) * rng.uniform(0.9, 1.06, (len(df), 1))
    return pts, col, roots

def tuft_big(ch, rng):
    spots = [(0.42, 0.0), (0.34, -0.1), (0.34, 0.1), (0.25, -0.17), (0.25, 0.0), (0.25, 0.17), (0.15, -0.09), (0.15, 0.09), (0.06, 0.0)]
    d = unit(np.array([[x, 1.0, z] for x, z in spots])); P0 = bshape(d); N = bnorm(d)
    dirs = unit(np.array([[-0.25 + (x - 0.25) * 1.3, 1.0, z * 2.4] for x, z in spots]) + rng.normal(0, 0.06, (len(spots), 3)))
    L = (0.36 - 0.4 * np.abs(np.array([z for _, z in spots]))) * rng.uniform(0.9, 1.1, len(spots))
    G, F = len(spots), int(2400 * max(SET['density'], 0.3)); s = np.linspace(0, 1, 5)[None, :, None]
    Q = L[:, None, None] * (s * dirs[:, None, :] + 0.3 * s * s * np.array([-1.0, -0.25, 0]))
    off = rng.normal(0, 0.075, (G, F, 3)); off -= (off * N[:, None, :]).sum(-1, keepdims=True) * N[:, None, :]
    roots = bshape(pdir(P0[:, None, :] + off))
    lf = rng.uniform(0.7, 1.05, (G, F, 1, 1)); sp = s[None]
    pts = roots[:, :, None, :] + Q[:, None] * lf - (roots - P0[:, None, :])[:, :, None, :] * 0.9 * sp ** 0.85
    pts = pts + L[:, None, None, None] * 0.06 * sp ** 1.5 * rng.normal(0, 1, (G, F, 1, 3))
    col = np.array(hexcol(ch['tuft'])[:3]) * rng.uniform(0.92, 1.06, (G * F, 1))
    return pts.reshape(G * F, 5, 3).astype(np.float32), col

# ---------------- small modelled parts, film coordinates ----------------
def mesh_obj(name, verts, faces, mat=None, uv=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(to_bl(Vector(v))) for v in verts], [], faces); me.update()
    if uv is not None:
        lay = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices: lay.data[li].uv = uv[me.loops[li].vertex_index]
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def limb(name, a, b, r0, r1, mat, seg=48, rings=32):
    """A soft tapered sausage from a (radius r0) to b (radius r1): a front leg."""
    a, b = Vector(a), Vector(b); e1 = (b - a).normalized(); e2 = e1.cross(Vector((0, 1, 0)))
    if e2.length < 1e-3: e2 = e1.cross(Vector((1, 0, 0)))
    e2.normalize(); e3 = e1.cross(e2); mid = (a + b) / 2; h = (b - a).length / 2
    verts = []; faces = []
    for i in range(rings + 1):
        th = math.pi * i / rings; x = -math.cos(th); rr = math.sin(th)
        r = r0 + (r1 - r0) * (x + 1) / 2; L = h + r * 0.7
        for j in range(seg):
            ph = 2 * math.pi * j / seg
            verts.append(mid + e1 * x * L + (e2 * math.cos(ph) + e3 * math.sin(ph)) * rr * r)
    for i in range(rings):
        for j in range(seg): faces.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    return mesh_obj(name, verts, faces, mat)
def lathe(name, prof, mat, seg=64, at=(0, 0, 0)):
    """A turned shape round the film's y axis: prof is [(radius, height)]."""
    verts = []; faces = []; n = len(prof)
    for j in range(seg):
        ph = 2 * math.pi * j / seg
        for r, y in prof: verts.append(Vector(at) + Vector((r * math.cos(ph), y, r * math.sin(ph))))
    for j in range(seg):
        for i in range(n - 1):
            a, b = j * n + i, ((j + 1) % seg) * n + i; faces.append((a, a + 1, b + 1, b))
    return mesh_obj(name, verts, faces, mat)
def ring(name, c, e1, e2, R, r, mat):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4
    sp = cu.splines.new('POLY'); sp.points.add(47); sp.use_cyclic_u = True
    for i, p in enumerate(sp.points):
        a = 2 * math.pi * i / 48; q = to_bl(c + e1 * R * math.cos(a) + e2 * R * math.sin(a)); p.co = (q.x, q.y, q.z, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(mat); return o
def curves_poly(name, rows, radius, mat, cyclic=True, res=3):
    """Many polylines (film coordinates) in one bevelled curve object: yarn."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = res; cu.use_fill_caps = True
    for P in rows:
        sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1); sp.use_cyclic_u = cyclic
        bl = np.stack([P[:, 0], -P[:, 2], P[:, 1], np.ones(len(P))], -1)
        sp.points.foreach_set('co', bl.astype(np.float32).ravel())
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(mat); return o


# ---------------- materials ----------------
def nodes_of(m):
    nt = m.node_tree; return nt, nt.nodes, nt.links, nt.nodes['Principled BSDF']
def math_node(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: nt.links.new(v, n.inputs[k])
    return n.outputs[0]
def setin(b, key, val):
    if key in b.inputs: b.inputs[key].default_value = val
def mat_wood(name, base='#c99560', dark='#a46f40', scale=2.5):
    m = mat_plain(name, base, 0.5); nt, N, Lk, b = nodes_of(m)
    tc = N.new('ShaderNodeTexCoord'); wv = N.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = scale; wv.inputs['Distortion'].default_value = 3; wv.inputs['Detail'].default_value = 3
    Lk.new(tc.outputs['Object'], wv.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = hexcol(base); cr.color_ramp.elements[1].color = hexcol(dark)
    Lk.new(wv.outputs['Fac'], cr.inputs['Fac']); Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.03; Lk.new(wv.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_yarn(name, col):
    m = mat_plain(name, col, 0.92); b = m.node_tree.nodes['Principled BSDF']
    setin(b, 'Sheen Weight', 0.6); setin(b, 'Sheen Roughness', 0.5); setin(b, 'Subsurface Weight', 0.08)
    return m
def mat_check(name, a, b_, scale, rough=0.9, bump=0.0, coords='Object'):
    m = mat_plain(name, a, rough); nt, N, Lk, b = nodes_of(m)
    tc = N.new('ShaderNodeTexCoord'); ck = N.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = scale
    ck.inputs['Color1'].default_value = hexcol(a); ck.inputs['Color2'].default_value = hexcol(b_)
    Lk.new(tc.outputs[coords], ck.inputs['Vector']); Lk.new(ck.outputs['Color'], b.inputs['Base Color'])
    if bump:
        bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; Lk.new(ck.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_wicker(name):
    """Woven cane: bands one way, a checker the other, both in the bump."""
    m = mat_plain(name, '#c99a5e', 0.75); nt, N, Lk, b = nodes_of(m)
    tc = N.new('ShaderNodeTexCoord'); wv = N.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Z'
    wv.inputs['Scale'].default_value = 26; wv.inputs['Distortion'].default_value = 0.3; Lk.new(tc.outputs['Object'], wv.inputs['Vector'])
    ck = N.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 34; Lk.new(tc.outputs['Object'], ck.inputs['Vector'])
    mix = N.new('ShaderNodeMixRGB'); mix.inputs['Color1'].default_value = hexcol('#b07d43'); mix.inputs['Color2'].default_value = hexcol('#ddb57c')
    h = math_node(nt, 'MULTIPLY', wv.outputs['Fac'], ck.outputs['Fac']); Lk.new(h, mix.inputs['Fac']); Lk.new(mix.outputs[0], b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.6; Lk.new(h, bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_toast(name, col='#efc78c'):
    m = mat_plain(name, col, 0.85); nt, N, Lk, b = nodes_of(m)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.25
    Lk.new(nz.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
TOAST = None
def mat_metal(name, col, rough=0.3):
    m = mat_plain(name, col, rough); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1.0; return m
FELT = '#f4a0b2'
YARN = '#ebdec6'
# ---------------- knit ----------------
def knit_tube(name, C, OUT, ACR, A, B, cyclic, nst, rp, yr, rng, p=2.0):
    """A knitted tube round a path: C (K, 3) centres, OUT and ACR the two axes of the section, A and B its half
    sizes along them (a superellipse of power p). Every row of stitches is one closed yarn loop round the section,
    on a stockinette path (legs stand out, heads tuck in), rows stacked along the path. Returns the parts, the
    yarn fuzz (points, colours) and caps that keep body fibres out."""
    K = len(C)
    Cc = np.vstack([C, C[:1]]) if cyclic else C
    sk = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(Cc, axis=0), axis=1))]); Lt = sk[-1]
    def ip(arr, s):
        a2 = (np.concatenate([arr, arr[:1]]) if cyclic else arr)
        s = np.mod(s, Lt) if cyclic else np.clip(s, 0, Lt)
        if a2.ndim == 1: return np.interp(s, sk, a2)
        return np.stack([np.interp(s, sk, a2[:, i]) for i in range(3)], -1)
    e = 2.0 / p
    def point(s, th, off):
        c = ip(C, s); o = unit(ip(OUT, s)); a = unit(ip(ACR, s)); A_ = ip(A, s); B_ = ip(B, s)
        cc = np.cos(th); sn = np.sin(th); cx = np.sign(cc) * np.abs(cc) ** e; sy = np.sign(sn) * np.abs(sn) ** e
        P = c + o * (A_ * cx)[:, None] + a * (B_ * sy)[:, None]
        nx = np.sign(cx) * np.abs(cx) ** (p - 1) / A_; ny = np.sign(sy) * np.abs(sy) ** (p - 1) / B_
        Nn = unit(o * nx[:, None] + a * ny[:, None]); return P + Nn * np.asarray(off)[:, None], Nn
    R = max(2, int(round(Lt / rp))); rp_ = Lt / R
    rows = []; fz = []
    t = np.linspace(0, 2 * math.pi * nst, nst * 16, endpoint=False)
    for j in range(R):
        s0 = (j + (0.0 if cyclic else 0.5)) * rp_
        th = (t + 0.85 * np.sin(2 * t)) / nst + rng.uniform(0, 0.3) + 0.02 * np.sin(t / nst * 3 + j)
        s = s0 + 0.62 * rp_ * np.cos(t)
        off = yr * (1.0 - 0.5 * np.cos(2 * t)) + rng.normal(0, yr * 0.08, len(t))
        P, Nn = point(s, th, off); rows.append(P)
        tg = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); rd = unit(np.cross(tg, rng.normal(0, 1, P.shape)))
        q = np.arange(0, len(P), 2); fz.append((P[q] + rd[q] * yr, rd[q], tg[q]))
    yarn = curves_poly(name + '-yarn', rows, yr, mat_yarn(name + '-yarnm', YARN), cyclic=True)
    # the core under the stitches (it fills the gaps with the same wool, in shade)
    M = 28; verts = []; faces = []; ks = np.linspace(0, Lt, K, endpoint=not cyclic) if not cyclic else sk[:-1]
    th = np.linspace(0, 2 * math.pi, M, endpoint=False)
    for s in ks:
        P, _ = point(np.full(M, s), th, np.full(M, -0.2 * yr)); verts += [Vector(v) for v in P]
    nr = len(ks)
    for k in range(nr if cyclic else nr - 1):
        for m in range(M): faces.append((k * M + m, k * M + (m + 1) % M, ((k + 1) % nr) * M + (m + 1) % M, ((k + 1) % nr) * M + m))
    if not cyclic:
        faces.append(tuple(reversed(range(M)))); faces.append(tuple((nr - 1) * M + m for m in range(M)))
    core = mesh_obj(name + '-core', verts, faces, mat_yarn(name + '-corem', '#d9cab0'))
    P0 = np.concatenate([f[0] for f in fz]); Nf = np.concatenate([f[1] for f in fz]); Tf = np.concatenate([f[2] for f in fz])
    Tf = unit(Tf - (Tf * Nf).sum(-1, keepdims=True) * Nf + 1e-4)
    fp, _ = grow(P0, Nf, Tf, np.full(len(P0), 0.034), 3, 0.006, rng, lean=(58, 16), frizz=0.35, droop=0.2, loose=0.06)
    fc = np.array(hexcol('#efe4cf')[:3]) * rng.uniform(0.9, 1.05, (len(fp), 1))
    caps = [(C[k], C[min(k + 2, K - 1) if not cyclic else (k + 2) % K], float(max(A[k], B[k])) + 2 * yr) for k in range(0, K - (0 if cyclic else 1), 2)]
    print('knit', name, 'rows', R, 'stitches round', nst, 'yarn points', sum(len(r) for r in rows))
    return [yarn, core], (fp, fc), caps

def scarf(name, rng, Yw, side=-1):
    """The partner's chunky scarf: a thick lumpy wrap under the chin, a long flat end hanging on one side, a fringe."""
    parts = []; fur = []; caps = []
    K = 140; phis = np.linspace(0, 2 * math.pi, K, endpoint=False); pk = side * 0.85
    C = []; OUT = []; ACR = []; A = []; B = []
    for ph in phis:
        dk = (ph - pk + math.pi) % (2 * math.pi) - math.pi; knot = math.exp(-dk * dk / 0.1)
        a = 0.2 * (1 + 0.16 * math.sin(3 * ph + 1.0) + 0.06 * math.sin(7 * ph)) * (1 + 0.25 * knot); b = 0.24 * (1 + 0.14 * math.sin(2 * ph + 0.5) + 0.05 * math.sin(5 * ph + 2)) * (1 + 0.2 * knot)
        y = Yw - 0.12 * (1 - math.cos(ph)) / 2 + 0.05 * math.sin(2 * ph + 0.7) + 0.02 * math.sin(5 * ph)
        S, n = ring_pt(y, ph); o = Vector((n.x, 0.25 * n.y, n.z)).normalized()
        C.append(np.array(S + o * a * 0.7)); OUT.append(np.array(o)); ACR.append(np.array((Vector((0, 1, 0)) - o * o.y).normalized())); A.append(a); B.append(b)
    p_, f_, c_ = knit_tube(name + '-wrap', np.array(C), np.array(OUT), np.array(ACR), np.array(A), np.array(B), True, 14, 0.072, 0.027, rng)
    parts += p_; fur.append(f_); caps += c_
    # the second turn: thinner, from the back on the far side, across the front over the first turn, into the knot
    K2 = 70; ph2 = np.linspace(-side * 2.3, pk + side * 0.05, K2); C = []; OUT = []; ACR = []; A2 = []; B2 = []
    for i, ph in enumerate(ph2):
        u = i / (K2 - 1); a1 = 0.2 * (1 + 0.16 * math.sin(3 * ph + 1.0))
        y = Yw - 0.07 + 0.04 * math.sin(math.pi * u) - 0.1 * (1 - math.cos(ph)) / 2
        S, n = ring_pt(y, ph); o = Vector((n.x, 0.25 * n.y, n.z)).normalized()
        C.append(np.array(S + o * (a1 * 1.25 + 0.05))); OUT.append(np.array(o))
        tw = 0.35 * math.sin(math.pi * u)                                     # the turn lies across the first at a slant
        up = (Vector((0, 1, 0)) - o * o.y).normalized(); tg = up.cross(o).normalized()
        ACR.append(np.array((up * math.cos(tw) + tg * math.sin(tw)).normalized()))
        A2.append(0.11 * (1 + 0.15 * math.sin(4 * ph))); B2.append(0.17 * (1 + 0.1 * math.sin(3 * ph + 1)))
    p_, f_, c_ = knit_tube(name + '-turn', np.array(C), np.array(OUT), np.array(ACR), np.array(A2), np.array(B2), False, 11, 0.07, 0.026, rng, p=2.6)
    parts += p_; fur.append(f_); caps += c_
    # the hanging end: from inside the knot, down the front of the body
    Kt = 40; Ye = 0.62; C = []; OUT = []; ACR = []
    for i in range(Kt):
        u = i / (Kt - 1); y = Yw - (Yw - Ye) * u; ph = pk + side * 0.12 * u
        S, n = ring_pt(y, ph); o = Vector((n.x, 0.0, n.z)).normalized()
        out = 0.12 + 0.14 * math.sin(math.pi * min(u * 1.6, 1)) + (0.1 if u < 0.08 else 0.0)
        C.append(np.array(S + o * out)); OUT.append(np.array(o)); ACR.append(np.array(Vector((0, 1, 0)).cross(o).normalized()))
    A = np.full(Kt, 0.075); B = np.full(Kt, 0.21)
    p_, f_, c_ = knit_tube(name + '-end', np.array(C), np.array(OUT), np.array(ACR), A, B, False, 10, 0.07, 0.025, rng, p=4.0)
    parts += p_; fur.append(f_); caps += c_
    # the fringe
    end = Vector(C[-1]); o = Vector(OUT[-1]); ac = Vector(ACR[-1]); strands = []
    for j in range(10):
        q0 = end + ac * (-0.19 + 0.042 * j) + Vector((0, 0.02, 0)); sw = rng.uniform(-0.04, 0.04)
        strands.append(np.array([q0 + Vector((0, -0.065 * i, 0)) + o * (0.012 * i + sw * (i / 5) ** 2) + ac * (0.01 * math.sin(i + j)) for i in range(6)]))
    parts.append(curves_poly(name + '-fringe', strands, 0.022, mat_yarn(name + '-fringem', YARN), cyclic=False))
    for S_ in strands:
        tg = unit(np.gradient(S_, axis=0)); rd = unit(np.cross(tg, rng.normal(0, 1, S_.shape)))
        fp, _ = grow(S_ + rd * 0.022, rd, tg, np.full(len(S_), 0.03), 6, 0.006, rng, lean=(60, 16), frizz=0.35)
        fur.append((fp, np.array(hexcol('#efe4cf')[:3]) * rng.uniform(0.9, 1.05, (len(fp), 1))))
    return parts, fur, caps

# ---------------- the still's held things (in the film these are three.js props) ----------------
def mug_parts(name, M, handle_side, r=0.31, h=0.52):
    """A mug standing at M (film local, its middle), handle on the side handle_side (+1 or -1 in z), turned towards the front."""
    prof = [(0.0, -h / 2), (r * 0.92, -h / 2), (r, -h / 2 + 0.04), (r, h / 2), (r - 0.035, h / 2), (r - 0.035, h / 2 - 0.08), (0.0, h / 2 - 0.08)]
    body = lathe(name + '-mug', prof, fmat('ceramic'), at=M)
    tea = lathe(name + '-tea', [(0.0, h / 2 - 0.075), (r - 0.034, h / 2 - 0.075)], fmat('tea'), at=M)
    dirv = Vector((0.5, 0, handle_side)).normalized()
    pts = [Vector(M) + dirv * (r - 0.02) + Vector((0, 0.14 * math.cos(math.pi * i / 12), 0)) + dirv * (0.14 * math.sin(math.pi * i / 12)) for i in range(13)]
    hd = tube(name + '-handle', pts, 0.034, fmat('ceramic'))
    return [body, tea, hd], (Vector(M) - Vector((0, h / 2, 0)), Vector(M) + Vector((0, h / 2, 0)), r + 0.04), dirv

def slice_outline(w=0.27, h=0.3, top=0.32, n=40):
    """A slice of bread seen face on, in its own (y up, z across): flat bottom, straight sides, a domed top wider than the sides."""
    pts = []
    for i in range(9): a = -math.pi / 2 + math.pi / 2 * i / 8; pts.append((-h + 0.06 + 0.06 * math.sin(a), w - 0.06 + 0.06 * math.cos(a)))
    pts.append((0.05, w))
    for i in range(n + 1):
        a = math.pi * i / n; pts.append((0.08 + 0.24 * math.sin(a) + 0.03 * math.sin(a) ** 8, top * math.cos(a)))
    pts.append((0.05, -w))
    for i in range(9): a = math.pi + math.pi / 2 * i / 8; pts.append((-h + 0.06 + 0.06 * math.sin(a), -w + 0.06 + 0.06 * math.cos(a)))
    return pts
def slab(name, outline, x0, x1, at, R, mat, bevel=0.0):
    n = len(outline); verts = []; faces = []
    for x in (x0, x1):
        for y, z in outline: verts.append(R @ Vector((x, y, z)) + Vector(at))
    faces.append(tuple(range(n))[::-1]); faces.append(tuple(range(n, 2 * n)))
    for i in range(n): faces.append((i, (i + 1) % n, n + (i + 1) % n, n + i))
    mats = mat if isinstance(mat, (list, tuple)) else [mat]
    o = mesh_obj(name, verts, faces, mats[0], smooth=False)
    if len(mats) > 1:                                                  # the two big faces take the first material, the sides the second
        o.data.materials.append(mats[1])
        for k, poly in enumerate(o.data.polygons): poly.material_index = 0 if k < 2 else 1
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.harden_normals = False
    return o
def toast_parts(name, M, tilt, jam=True, size=1.0):
    global TOAST
    if TOAST is None: TOAST = (mat_toast('toast-crumb', '#efc78c'), mat_toast('toast-crust', '#b8743c'))
    R = Euler(tilt, 'XYZ').to_matrix() * size; parts = [slab(name + '-toast', slice_outline(), -0.04, 0.04, M, R, TOAST, 0.022 * size)]
    if jam:
        rr = np.random.default_rng(len(name)); k = rr.uniform(0, 6.3, 3)
        ol = []
        for i in range(48):                                               # a round spread with a soft wavy edge
            a = 2 * math.pi * i / 48; w_ = 1 + 0.07 * math.sin(5 * a + k[0]) + 0.04 * math.sin(9 * a + k[1])
            ol.append((0.03 + 0.17 * w_ * math.sin(a), 0.19 * w_ * math.cos(a)))
        parts.append(slab(name + '-jam', ol, 0.04, 0.058, M, R, mat_plain(name + '-jamm', '#bd4446', 0.2), 0.008 * size))
    return parts

# ---------------- a family member, built once, posed by parameters ----------------
FAMILY = {
    'owner': dict(A='#5b3322', B='#b46d36', ears=('#4e2b1d', '#5b3322'), band=('#b8743a', -0.55, -0.12, 1), hold='mug', handle=1,
                  wear='glasses', tuft='#ead3b2', tuftcream=1.0),
    'partner': dict(A='#cd8644', B='#764126', ears=('#c07a3c', '#6c3a21'), hold='mug', handle=-1, mug_y=1.2,
                    wear='scarf', happy=True, tuft='#d4914e', scarf_y=1.5, blaze=1.1),
    'child': dict(A='#8f8a8a', B='#9c9797', ears=('#7d7878', '#857f7f'), hold='toast', wear='bow', tuft='#efe3cf', tuftcream=1.0, blaze=0.9),
}
SEEDS = {'owner': 21, 'partner': 22, 'child': 23}
SIZE = {'owner': 1.2, 'partner': 1.2, 'child': 0.95}
FUR_ROOT, FUR_TIP = 0.0026, 0.0008                   # the family's fibre width, at the root and the tip
HEAD_PIV = np.array([0.15, 1.5, 0.0])                # what the top of the body turns about (film coordinates of the body)
HEAD_W = (1.3, 1.95)                                 # how much of a head turn each height takes: none below 1.3, all above 1.95 (the mouth)
HEAD_MAX = (math.radians(30), math.radians(20), math.radians(15))   # turn, nod, tilt: as far as a stuffed toy goes
ARM_MAX = 1.25                                       # shoulder to wrist; the still's arms are about 0.9 (longer reads as a pole)
LIFT_STAND = 0.1                                     # standing: the body rests on its feet
STITCH_PINK = '#d77790'

def rot_field(P, w, rv, pivot):
    """Rotate points P (..., 3) about pivot by the rotation vector w * rv; w broadcasts against P's leading axes."""
    r = np.asarray(w, float)[..., None] * np.asarray(rv, float)
    th = np.linalg.norm(r, axis=-1, keepdims=True); k = r / np.maximum(th, 1e-12)
    Q = P - pivot; c = np.cos(th); s = np.sin(th)
    return pivot + Q * c + np.cross(np.broadcast_to(k, Q.shape), Q) * s + k * (k * Q).sum(-1, keepdims=True) * (1 - c)

def head_w(y): return nss(HEAD_W[0], HEAD_W[1], np.asarray(y, float))

def still_hold(name, ch, make=True):
    """What the member holds in the accepted still (a mug, or the child's toast): the parts (film coordinates of the
    body), its keep-out capsule and where the two paws go. make=False gives only the capsule and the paws."""
    held = []
    if ch['hold'] == 'mug':
        my = ch.get('mug_y', 1.36); Mv = Vector((fpt(my, 0.0).x + 0.14 + 0.31, my, ch.get('mug_z', 0.0)))
        if make: mp, cap, hdir = mug_parts(name, Mv, ch.get('handle', 1)); held += mp
        else: cap = (Mv - Vector((0, 0.26, 0)), Mv + Vector((0, 0.26, 0)), 0.35)
        paws = [Mv + Vector((0.03, -0.05, s * 0.42)) for s in (1, -1)]
    else:                                                              # toast, lifted towards the mouth in both paws
        ty, tz = ch.get('toast_y', 1.86), ch.get('toast_z', -0.3)
        Mv = Vector((fpt(ty, tz).x + 0.3, ty, tz))
        if make: held += toast_parts(name, Mv, ch.get('toast_tilt', (0.25, -0.35, 0.3)), size=0.95)
        cap = (Mv - Vector((0, 0.3, 0)), Mv + Vector((0, 0.3, 0)), 0.34)
        paws = [Mv + Vector((-0.04, -0.2, s * 0.3)) for s in (1, -1)]
    return held, cap, paws

def grip(centre, width, side, up=(0, 1, 0)):
    """An arm that holds the side of a thing of the given width: centre in local film coordinates, side the
    direction from the thing's middle to this paw. Returns the arm dict."""
    c = Vector(centre); d = Vector(side).normalized()
    return dict(at=tuple(c + d * (width / 2 + 0.1)), palm=tuple(-d), cup=width / 2 + 0.12)

def hair_swap(o, pts, col):
    """Give a Curves object new fibres (film coordinates), keeping its material and width."""
    t = curves_object(o.name + '-new', [(pts, col)], o.data.materials[0], root=FUR_ROOT, tip=FUR_TIP)
    old = o.data; o.data = t.data; bpy.data.objects.remove(t); bpy.data.hair_curves.remove(old)

def drop(objs):
    """Remove objects and their data."""
    for o in objs:
        d = o.data; bpy.data.objects.remove(o, do_unlink=True)
        if d is None or d.users: continue
        for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.hair_curves):
            if coll.get(d.name) == d: coll.remove(d); break

class Member:
    """One of the family, built once (the still's fibres, from the same random numbers), then posed with pose()."""
    def __init__(self, name, ch=None, seed=None, props=True):
        t0 = time.time()
        self.name = name; ch = self.ch = dict(FAMILY[name] if ch is None else ch)
        self.seed = SEEDS.get(name, 1) if seed is None else seed; self.size = SIZE.get(name, 1.0)
        rng = np.random.default_rng(self.seed); nofur = SET['nofur']
        self.root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(self.root)
        self.rest = {}; self.face = []; self.timing = {}
        caps = []; wearfur = []
        # body, skin coloured like the coat above it
        bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=100, radius=1); body = bpy.context.object; body.name = name + '-body'
        co = np.zeros(len(body.data.vertices) * 3); body.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        d = unit(np.stack([co[:, 0], co[:, 2], -co[:, 1]], -1)); P = bshape(d)
        body.data.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1).ravel()); body.data.update()
        bpy.ops.object.shade_smooth()
        cream_p, side = coat(P, ch); C = np.array(hexcol(FAM_CREAM)[:3])
        sk = (C * cream_p[:, None] + side * (1 - cream_p[:, None])) * 0.8
        ca = body.data.color_attributes.new('Coat', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([sk, np.ones((len(sk), 1))], 1).ravel())
        skin = mat_plain(name + '-skin', '#e9dccb', 1.0); at = skin.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Coat'
        skin.node_tree.links.new(at.outputs['Color'], skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
        body.data.materials.append(skin); self._own(body, True)
        self.furm = mat_fur(name + '-furm')
        self.mats = dict(dark=mat_plain(name + '-eye', '#20120f', 0.07), white=mat_plain(name + '-hl', '#ffffff', 0.3, emit=3.0),
                         stitch=mat_plain(name + '-stitch', '#2b1a17', 0.5), lip=mat_plain(name + '-lip', '#5a3b40', 0.6),
                         nose=mat_plain(name + '-nosem', '#f08fa6', 0.5), mouth=mat_plain(name + '-mouthm', '#3a1f22', 0.6),
                         tongue=mat_plain(name + '-tongue', '#e9788e', 0.5), toe=mat_plain(name + '-toe', STITCH_PINK, 0.8))
        self.eyes0 = 'happy' if ch.get('happy') else 'open'
        self._face(self.eyes0, 'happy', (0.0, 0.0))
        # ears: petals high on the sides of the head, hanging out and down
        for k, s in enumerate((1, -1)):
            col = ch['ears'][k]
            at_ = bpt((0.12, 0.8, 0.72 * s), 0.08)
            ear = blob(name + '-ear', (0.44, 0.11, 0.54), at_, rot=(0.8 * s, 0.3 * s, 0), offset=(0, 0, 0.4 * s), seg=64, rings=40, mat=mat_plain(name + '-earskin', col, 1.0))
            tip_ = at_ + Euler((0.8 * s, 0.3 * s, 0), 'XYZ').to_matrix() @ Vector((0, 0, 0.64 * s)); caps.append((at_, tip_, 0.2))
            wearfur.append(mesh_fur(ear, col, rng, 40, 0.14, 0.026, flow=(0.0, -0.8, 0.6 * s))); self._own(ear, True)
        # hind feet at the front of the seat; each foot is one object with its own fibres, moved whole
        self.feet = []
        for s in (1, -1):
            ft = blob(name + '-foot', (0.27, 0.13, 0.21), Vector((0.84, 0.13, 0.62 * s)), seg=32, rings=20, mat=fmat('pink'))
            ff = mesh_fur(ft, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2); self._own(ft, False)
            self.feet.append([ft] + ([self._hair(name + '-footfur', [ff])] if not nofur else []))
        if ch.get('wear') == 'scarf':
            p_, f_, c_ = scarf(name, rng, ch.get('scarf_y', 1.47)); wearfur += f_; caps += c_
            for p in p_: self._own(p, True)
        # what the still's paws hold, and the still's arms (from the main random stream, as the still drew them)
        self.held, self.held_cap, paws = still_hold(name, ch, make=props)
        for p in self.held: self._own(p, False)
        self.arms = {}; arm_caps = []
        for k, s in enumerate((1, -1)):
            objs, ac = self._arm_still(s, paws[k], rng); self.arms['R' if s > 0 else 'L'] = objs; arm_caps += ac
        if ch.get('wear') == 'glasses':
            for p, c_ in self._glasses(): self._own(p, True); caps += c_
        if ch.get('wear') == 'bow':
            coral = mat_plain(name + '-bowm', '#cf5d53', 0.9); top = bpt((0.42, 1.0, 0.1), 0.14)
            bow = [blob(name + '-bowl', (0.16, 0.22, 0.3), top, rot=(0.0, 0.0, -0.35), offset=(0, 0, 0.27), mat=coral),
                   blob(name + '-bowr', (0.16, 0.22, 0.3), top, rot=(0.0, 0.0, -0.35), offset=(0, 0, -0.27), mat=coral),
                   blob(name + '-bowk', (0.13, 0.14, 0.12), top + Vector((0.02, 0, 0)), mat=coral)]
            for b_ in bow: wearfur.append(mesh_fur(b_, '#d3655b', rng, 14, 0.025, 0.008, lean=(45, 14), frizz=0.25)); self._own(b_, True)
            caps.append((top - Vector((0, 0, 0.55)), top + Vector((0, 0, 0.55)), 0.26))
        self.static_caps = caps; self.hair = None
        if not nofur:
            self.bodyfur = body_fur_rest(ch, rng); wearfur.append(tuft_big(ch, rng))
            self.wearfur = (np.concatenate([p for p, _ in wearfur]), np.concatenate([c for _, c in wearfur]))
            self._body_hair(self.eyes0, (0.0, 0.0), [self.held_cap] + arm_caps, np.zeros(3))
        self.rv = np.zeros(3); self.state = dict(eyes=self.eyes0, mouth='happy', gaze=(0.0, 0.0))
        self.timing['build'] = time.time() - t0
        print('MEMBER', name, 'built in %.1f s' % self.timing['build'])

    # ---- bookkeeping ----
    def _own(self, o, turns):
        """Parent a part (made in film coordinates of the body) to the root; turns: it goes with a head turn."""
        o.parent = self.root
        if not turns: return
        if o.type == 'MESH':
            co = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
            self.rest[o.name] = (o, np.stack([co[:, 0], co[:, 2], -co[:, 1]], -1))
        elif o.type == 'CURVE':
            sp = []
            for s_ in o.data.splines:
                a = np.zeros(len(s_.points) * 4); s_.points.foreach_get('co', a); a = a.reshape(-1, 4)
                sp.append(np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1))
            self.rest[o.name] = (o, sp)
    def _hair(self, name, parts):
        o = curves_object(name, parts, self.furm, root=FUR_ROOT, tip=FUR_TIP); o.parent = self.root; return o
    def _drop(self, objs):
        for o in objs: self.rest.pop(o.name, None)
        drop(objs)
    def _turn(self, P, rv, sign=1.0):
        """A head turn of points P (film coordinates, rows of 3): each point takes the share its height gives."""
        P = np.asarray(P, float)
        if not np.any(rv): return P
        return rot_field(P, head_w(P[..., 1]), sign * rv, HEAD_PIV)
    def _turn_v(self, v, rv, sign=1.0): return Vector(self._turn(np.array(v, float)[None], rv, sign)[0])

    # ---- the face (made in the rest frame; it turns with the head) ----
    def _face(self, eyes, mouth, gaze):
        self._drop(self.face); self.face = []; nm = self.name; m = self.mats; parts = []
        for k, s in enumerate((1, -1)):
            c0, r0, u0, n0 = fframe(EYE_Y, EYE_Z * s, 0.0)
            sh = r0 * (0.035 * gaze[0]) + u0 * (0.03 * gaze[1])
            if eyes in ('open', 'half'):
                ep = Vector(EYE_P[k]) + sh; en = bn(pdir(EYE_P[k])); a = math.atan2(en.z, en.x) * 0.7; Rm = Euler((0, -a, 0), 'XYZ').to_matrix()
                E = 1.75; er = EYE_R
                if eyes == 'half': ep = ep - u0 * 0.07; er = (EYE_R[0], EYE_R[1] * 0.6, EYE_R[2])
                parts += [blob(nm + '-eye', er, ep, rot=(0, -a, 0), mat=m['dark']),
                          blob(nm + '-hl', (0.024 * E,) * 3, ep + Rm @ (Vector((0.077, 0.05 * (0.5 if eyes == 'half' else 1), 0.03)) * E), seg=16, rings=10, mat=m['white'])]
                if eyes == 'open':
                    parts.append(blob(nm + '-hl2', (0.01 * E,) * 3, ep + Rm @ (Vector((0.086, -0.03, -0.028)) * E), seg=12, rings=8, mat=m['white']))
                else:                                                  # the lid: a soft seam across the top of the half-closed eye
                    c, r, u, n = fframe(EYE_Y, EYE_Z * s, 0.0); c = c + sh
                    pts = [Vector(bshape(pdir(np.array(c + r * (0.21 * t) + u * (0.0 - 0.05 * t * t)))[None])[0]) + n * 0.03 for t in np.linspace(-1, 1, 21)]
                    parts.append(tube(nm + '-lid', pts, 0.026, m['stitch'], taper=[0.4 + 0.6 * math.sin(math.pi * i / 20) ** 0.6 for i in range(21)]))
            else:                                                      # happy arcs (the partner's), or the arcs turned over (asleep)
                c, r, u, n = fframe(EYE_Y - 0.02, EYE_Z * s, 0.0); c = c + sh
                arc = [math.pi * (0.06 + 0.88 * i / 20) for i in range(21)]
                taper = [0.35 + 0.65 * math.sin(math.pi * i / 20) ** 0.7 for i in range(21)]
                sg = 1 if eyes == 'happy' else -1
                pts = []
                for a_ in arc:
                    q = c + (r * 0.09 * math.cos(a_) + u * (sg * 0.085 * math.sin(a_) - sg * 0.035)) * 1.6
                    pts.append(Vector(bshape(pdir(np.array(q))[None])[0]) + n * 0.025)
                parts.append(tube(nm + '-arc', pts, 0.021 * 1.5, m['stitch'], taper=taper))
        # nose and mouth, the helper's scaled, on the muzzle
        Mo = 1.65
        c, r, u, n = fframe(NOSE_Y, 0.0, 0.07)
        nose = blob(nm + '-nose', (0.062 * Mo, 0.042 * Mo, 0.03 * Mo), Vector((0, 0, 0)), seg=24, rings=16, mat=m['nose'])
        Mx = Matrix((r, u, n)).transposed()
        for v in nose.data.vertices: v.co = to_bl(Mx @ from_bl(v.co) + c)
        parts.append(nose); parts.append(tube(nm + '-phil', [c + u * -0.035 * Mo, c + u * -0.082 * Mo], 0.011 * Mo, m['lip']))
        if mouth == 'happy':
            for s in (1, -1):
                parts.append(tube(nm + '-lip', [c + (r * (0.042 * s + 0.042 * math.cos(a)) + u * (-0.084 - 0.042 * math.sin(a))) * Mo for a in [math.pi * i / 12 for i in range(13)]], 0.011 * Mo, m['lip']))
        elif mouth in ('flat', 'tired'):
            bend = 0.0 if mouth == 'flat' else 0.022
            pts = [c + (r * (0.075 * t) + u * (-0.096 + bend * (1 - t * t) - (0.0 if mouth == 'flat' else 0.01))) * Mo - n * 0.012 * t * t for t in np.linspace(-1, 1, 13)]
            parts.append(tube(nm + '-lip', pts, 0.011 * Mo, m['lip']))
        elif mouth == 'open':
            mo = blob(nm + '-mouth', (0.05 * Mo, 0.042 * Mo, 0.02 * Mo), Vector((0, 0, 0)), seg=24, rings=16, mat=m['mouth'])
            to = blob(nm + '-tongue', (0.032 * Mo, 0.018 * Mo, 0.012 * Mo), Vector((0, 0, 0)), seg=16, rings=10, mat=m['tongue'])
            for o_, off in ((mo, c + u * (-0.13 * Mo) - n * 0.03), (to, c + u * (-0.145 * Mo) - n * 0.012)):
                for v in o_.data.vertices: v.co = to_bl(Mx @ from_bl(v.co) + off)
            parts += [mo, to]
        for p in parts: self._own(p, True)
        self.face = parts

    def _eye_holes(self, eyes, gaze):
        """Where the body's fibres are left out round the eyes: (centre, radius, vertical squash) in the rest frame."""
        if eyes not in ('open', 'half'): return []
        out = []
        for k, s in enumerate((1, -1)):
            c0, r0, u0, n0 = fframe(EYE_Y, EYE_Z * s, 0.0)
            sh = np.array(r0 * (0.035 * gaze[0]) + u0 * (0.03 * gaze[1]))
            if eyes == 'open': out.append((EYE_P[k] + sh, EYE_R[1] + 0.03, 1.0, np.array(u0)))
            else: out.append((EYE_P[k] + sh - np.array(u0) * 0.07, EYE_R[1] + 0.03, 0.62, np.array(u0)))
        return out

    # ---- the glasses ----
    def _glasses(self):
        nm = self.name; out = []
        gold = mat_metal(nm + '-gold', '#b88c47', 0.28); RL = 0.3
        rims = []
        for k, s in enumerate((1, -1)):
            ctr = Vector(EYE_P[k]) + Vector((0.26, -0.06, 0.03 * s)); n = Vector((1, 0.05, 0.32 * s)).normalized()
            e1 = Vector((0, 1, 0)).cross(n).normalized(); e2 = n.cross(e1).normalized()
            cs = []
            rims.append(ctr)
            for i in range(12):
                a0 = 2 * math.pi * i / 12; a1 = 2 * math.pi * (i + 1) / 12
                cs.append((ctr + (e1 * math.cos(a0) + e2 * math.sin(a0)) * RL, ctr + (e1 * math.cos(a1) + e2 * math.sin(a1)) * RL, 0.04))
            out.append((ring(nm + '-rim', ctr, e1, e2, RL, 0.017, gold), cs))          # rims only: a glass disc greyed the eyes (trial 2 Dec)
        c0, c1 = rims; a0 = c0 + (c1 - c0).normalized() * RL; a1 = c1 + (c0 - c1).normalized() * RL
        mid = fpt((a0.y + a1.y) / 2 + 0.05, 0.0, 0.13)
        br = [a0 * (1 - t) ** 2 + mid * 2 * t * (1 - t) + a1 * t * t for t in [i / 12 for i in range(13)]]
        out.append((tube(nm + '-bridge', br, 0.015, gold), [(q, q, 0.05) for q in br[::3]]))
        for k, s in enumerate((1, -1)):
            o0 = rims[k] + Vector((-0.02, 0.02, s * RL))
            ph0 = math.atan2(o0.z, o0.x); path = [o0]
            for i in range(1, 6):
                S, nn = ring_pt(o0.y + 0.03 * i, ph0 + s * 0.22 * i, 0.12 - 0.012 * i); path.append(S)
            out.append((tube(nm + '-temple', path, 0.014, gold), [(q, q, 0.05) for q in path]))
        return out

    # ---- arms ----
    def _arm_col(self, shp):
        cr, sd = coat(np.array(shp)[None], self.ch); acol_v = sd[0] if cr[0] < 0.5 else np.array(hexcol(FAM_CREAM)[:3])
        return '#%02x%02x%02x' % tuple(int(round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))) for c in np.clip(acol_v, 0, 1))
    def _shoulder(self, s):
        shp, shn = ring_pt(self.ch.get('sh_y', 1.55), s * math.radians(self.ch.get('sh_phi', 46)))
        return shp, shp - shn * 0.2
    def _arm_still(self, s, pw, rng):
        """The still's arm: a round paw at pw and one thick tapered front leg from inside the shoulder."""
        nm = self.name; ch = self.ch
        paw = blob(nm + '-paw', (0.16, 0.18, 0.15), pw, seg=32, rings=20, mat=fmat('pink'))
        pf = mesh_fur(paw, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2)
        shp, sh = self._shoulder(s); wr = pw + (sh - pw).normalized() * 0.1
        acol = self._arm_col(shp)
        arm = limb(nm + '-arm', sh, wr, 0.31, 0.2, mat_plain(nm + '-armskin', acol, 1.0))
        ap, ac = mesh_fur(arm, acol, rng, 30, 0.17, 0.035, flow=tuple((wr - sh).normalized() * 0.8 + Vector((0, -0.4, 0))))
        keep = ~inside_body(ap[:, 0], 0.03); ap = ap[keep]
        # each fibre takes the coat of the body just behind it, so the leg is the same fur where it joins (mostly coloured, a little cream)
        cr, sd = coat(bshape(pdir(ap[:, 0])), ch); isc = rng.random(len(ap)) < cr * 0.45
        ac = np.where(isc[:, None], np.array(hexcol(FAM_CREAM)[:3]), sd) * rng.uniform(0.9, 1.06, (len(ap), 1))
        self._own(paw, False); self._own(arm, False)
        objs = [paw, arm] + ([self._hair(nm + '-armfur', [pf, (ap, ac)])] if not SET['nofur'] else [])
        return objs, [(sh, wr, 0.33), (pw, pw, 0.2)]
    def _arm(self, s, spec, rv):
        """A posed arm: the paw's middle at spec['at'], its inside facing spec['palm'], cupped round spec['cup'].
        Its fibres come from their own random stream, the same numbers every pose, so a moving arm does not flicker."""
        nm = self.name; ch = self.ch; spec = dict(spec or {})
        rng = np.random.default_rng(self.seed * 1000 + (7 if s > 0 else 8))
        shp, sh0 = self._shoulder(s); sh = self._turn_v(sh0, rv)
        if 'at' in spec:
            pw = Vector(spec['at'])
            if spec.get('space') == 'world': pw = from_bl(self.root.matrix_world.inverted() @ pw)
        else: pw = Vector(ring_pt(1.02, s * 0.78, 0.16)[0])                # resting on the side of the belly
        d = pw - sh
        if d.length > ARM_MAX + 0.1:
            print('ARM %s %s: the paw is %.2f from the shoulder, more than %.2f; it stops short' % (nm, 'R' if s > 0 else 'L', d.length - 0.1, ARM_MAX))
            pw = sh + d.normalized() * (ARM_MAX + 0.1)
        wr = pw + (sh - pw).normalized() * 0.1
        a = (pw - wr).normalized()
        if 'palm' in spec: palm = Vector(spec['palm'])
        else: palm = -bn(pdir(np.array(self._turn_v(pw, rv, -1))))
        n = palm - a * palm.dot(a)
        if n.length < 1e-3: n = a.orthogonal()
        n.normalize(); b = n.cross(a)
        R = max(float(spec.get('cup') or 9.0), 0.16)
        paw = blob(nm + '-paw', (0.18, 0.16, 0.125), Vector((0, 0, 0)), seg=32, rings=20, mat=fmat('pink'))
        def place(q):                                                  # paw frame (along the arm, across, out of the palm) -> body
            return pw + a * q[0] + b * q[1] + n * (q[2] + (q[0] ** 2 + q[1] ** 2) / (2 * R))
        for v in paw.data.vertices: v.co = to_bl(place(from_bl(v.co)))
        paw.data.update()
        pf = mesh_fur(paw, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2)
        parts = [paw]
        if spec.get('toes'):                                           # three short seams over the front of the paw's back
            for j in (-1, 0, 1):
                seam = []
                for x in np.linspace(0.17, 0.05, 9):
                    y = 0.052 * j * (1 - 0.15 * (0.17 - x))
                    z = -0.125 * math.sqrt(max(0.0, 1 - (x / 0.18) ** 2 - (y / 0.16) ** 2)) - 0.03
                    seam.append(place(Vector((x, y, z))))
                parts.append(tube(nm + '-toe', seam, 0.0075, self.mats['toe'], taper=[0.5 + 0.5 * math.sin(math.pi * i / 8) for i in range(9)]))
        acol = self._arm_col(shp)
        arm = limb(nm + '-arm', sh, wr, 0.31, 0.2, mat_plain(nm + '-armskin', acol, 1.0))
        ap, _ = mesh_fur(arm, acol, rng, 30, 0.17, 0.035, flow=tuple((wr - sh).normalized() * 0.8 + Vector((0, -0.4, 0))))
        rr = rng.random(len(ap)); uu = rng.uniform(0.9, 1.06, (len(ap), 1))
        R0 = self._turn(ap[:, 0], rv, -1)                              # where each root would be on the unturned body
        keep = ~inside_body(R0, 0.03)
        cr, sd = coat(bshape(pdir(R0)), ch)
        ac = np.where((rr < cr * 0.45)[:, None], np.array(hexcol(FAM_CREAM)[:3]), sd) * uu
        parts.append(arm)
        for p in parts: self._own(p, False)
        if not SET['nofur']: parts.append(self._hair(nm + '-armfur', [pf, (ap[keep], ac[keep])]))
        return parts, [(sh, wr, 0.33), (pw, pw, 0.2)]

    # ---- the body's fibres for a pose ----
    def _body_hair(self, eyes, gaze, caps, rv):
        pts, col, roots = self.bodyfur
        keep = np.ones(len(roots), bool)
        for c, rad, sq, u in self._eye_holes(eyes, gaze):
            D = roots - c
            if sq == 1.0: keep &= np.linalg.norm(D, axis=-1) > rad
            else:
                du = D @ u; keep &= np.sqrt(((D - du[:, None] * u) ** 2).sum(-1) + (du / sq) ** 2) > rad
        rc = list(self.static_caps)
        for a_, b_, r_ in caps:                                        # things in the posed frame, taken back to the unturned body
            rc.append((self._turn_v(a_, rv, -1), self._turn_v(b_, rv, -1), r_))
        k2, P = shrink_clear(pts[keep], rc)
        P = P[k2]; Cc = col[keep][k2]
        P = np.concatenate([P, self.wearfur[0]]); Cc = np.concatenate([Cc, self.wearfur[1]])
        if np.any(rv):
            w = head_w(P[:, 0, 1]); mv = w > 1e-4
            P[mv] = rot_field(P[mv].astype(float), w[mv][:, None], rv, HEAD_PIV).astype(np.float32)
        if self.hair is None: self.hair = self._hair(self.name + '-fur', [(P, Cc)])
        else: hair_swap(self.hair, P, Cc)

    def _deform(self, rv):
        for nm_, (o, rest) in self.rest.items():
            if o.type == 'MESH':
                P = self._turn(rest, rv); o.data.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1).ravel()); o.data.update()
            else:
                for s_, R in zip(o.data.splines, rest):
                    P = self._turn(R, rv); s_.points.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1], np.ones(len(P))], -1).ravel())
                o.data.update_tag()

    # ---- placing ----
    def place(self, place, heading=0.0, scale=None, lean=(0.0, 0.0), hop=0.0, squash=0.0, lift=0.0):
        """The root: where the base is (Blender), which way it faces, its size, a lean about the base, a hop, a squash."""
        sc = self.size if scale is None else scale
        S = Matrix.Diagonal((sc * (1 + squash / 2), sc * (1 + squash / 2), sc * (1 - squash), 1.0))
        R = Matrix.Rotation(heading, 4, 'Z') @ Matrix.Rotation(lean[0], 4, 'Y') @ Matrix.Rotation(-lean[1], 4, 'X')
        self.root.matrix_world = Matrix.Translation(Vector(place) + Vector((0, 0, hop))) @ R @ S @ Matrix.Translation((0, 0, lift))
        self.placed = dict(place=tuple(place), heading=heading, scale=sc, lean=tuple(lean), hop=hop, squash=squash, lift=lift)
        bpy.context.view_layer.update()

    def pose(self, place=None, heading=None, scale=None, lean=(0.0, 0.0), seated=True, feet=None, hop=0.0, squash=0.0,
             head=None, look=None, eyes=None, gaze=(0.0, 0.0), mouth='happy', arms=None, caps=(), props=False):
        """Pose the member (module docstring). Returns the seconds each step took."""
        T = {}; t = time.time()
        pl = getattr(self, 'placed', dict(place=(0, 0, 0), heading=0.0, scale=self.size))
        self.place(pl['place'] if place is None else place, pl['heading'] if heading is None else heading,
                   pl['scale'] if scale is None else scale, lean, hop, squash, 0.0 if seated else LIFT_STAND)
        for k, s in enumerate((1, -1)):                                 # the feet: forward on the seat, or under the body standing
            dx, up = (feet or ((0, 0), (0, 0)))[k]
            off = Vector((0.0, 0.0, 0.0)) if seated else Vector((-0.12, -LIFT_STAND - 0.01, -0.06 * s))
            off = off + Vector((dx, up, 0.0))
            for o in self.feet[k]: o.location = to_bl(off)
        T['place'] = time.time() - t; t = time.time()
        if look is not None:                                            # turn the face to a point: the top of the body first, the eyes the rest
            q = from_bl(self.root.matrix_world.inverted() @ Vector(look)) - Vector((0.6, 2.3, 0.0))
            turn = math.atan2(-q.z, q.x); nod = -math.atan2(q.y, math.hypot(q.x, q.z))
            ht = max(-HEAD_MAX[0], min(HEAD_MAX[0], turn)); hn = max(-HEAD_MAX[1], min(HEAD_MAX[1], nod))
            head = (ht, hn, 0.0) if head is None else head
            gaze = (max(-1, min(1, (turn - ht) / 0.35)), max(-1, min(1, -(nod - hn) / 0.35)))
        h = head or (0.0, 0.0, 0.0)
        h = (max(-HEAD_MAX[0], min(HEAD_MAX[0], h[0])), max(-HEAD_MAX[1], min(HEAD_MAX[1], h[1])), max(-HEAD_MAX[2], min(HEAD_MAX[2], h[2])))
        rv = np.array([-h[2], h[0], -h[1]])
        eyes = eyes or self.eyes0
        if (eyes, mouth, tuple(gaze)) != (self.state['eyes'], self.state['mouth'], tuple(self.state['gaze'])):
            self._face(eyes, mouth, gaze)
        T['face'] = time.time() - t; t = time.time()
        self._deform(rv)
        T['turn parts'] = time.time() - t; t = time.time()
        for o in self.held: o.hide_render = not props
        acaps = [] if not props else [self.held_cap]
        for side, s in (('R', 1), ('L', -1)):
            self._drop(self.arms[side])
            self.arms[side], c_ = self._arm(s, (arms or {}).get(side), rv); acaps += c_
        T['arms'] = time.time() - t; t = time.time()
        if not SET['nofur']: self._body_hair(eyes, gaze, acaps + list(caps), rv)
        T['body fibres'] = time.time() - t
        self.rv = rv; self.state = dict(eyes=eyes, mouth=mouth, gaze=tuple(gaze))
        bpy.context.view_layer.update()
        self.timing.update(T); print('POSE', self.name, ', '.join('%s %.2f s' % kv for kv in T.items()))
        return T
