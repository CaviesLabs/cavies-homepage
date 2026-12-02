"""The family of "One press" as big plush guinea pigs, in Blender (Cycles): one still of the owner, the partner
and the child at a breakfast table with the three helpers on the table for scale, to judge against
output/showcase-2026-12/concepts-family/a-big-cavies.png (target: studio-os growth/showcase/family/TARGET.md).

  blender -b -P blender/family_still.py -- --out out/family.png [--samples 256] [--quick] [--nofur]
      [--density 1] [--res 1] [--cpu] [--only owner,child] [--view owner] [--nohelpers] [--noprops]
  --view NAME frames one character's head, arms and what it holds (trials); --only builds only those characters.

What it takes from cavy_lib.py, unchanged: the helpers themselves (cavy(), the accepted builder, called as
cavy_still.py calls it), and for the family the fibre grower (grow: clumps, lean, droop, loose fibres), the fuzz on
modelled parts (mesh_fur), the Curves writer, the hair material (each fibre carries its colour), materials, blob,
tube and the render settings. cavy_lib.py is not edited.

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
from cavy_lib import *
import cavy_lib

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index('--' + name) + 1] if ('--' + name) in argv else default
OUT = arg('out', '//family.png'); SAMPLES = int(arg('samples', 256)); CPU = '--cpu' in argv
QUICK = '--quick' in argv; NOFUR = '--nofur' in argv; RES = float(arg('res', 1.0))
DEN = float(arg('density', 0.25 if QUICK else 1.0)); ONLY = arg('only', ''); VIEW = arg('view', '')
NOHELP = '--nohelpers' in argv; NOPROPS = '--noprops' in argv
if QUICK or NOFUR: cavy_lib.configure(density=0.05 if NOFUR else 0.3)   # trials only; the still keeps the accepted helpers
T0 = time.time()

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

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

def body_fur_big(ch, rng, caps):
    G = int(9200 * DEN); F = 110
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
    keep = np.ones(len(df), bool)
    if not ch.get('happy'):
        for e in EYE_P: keep &= np.linalg.norm(roots - e, axis=-1) > EYE_R[1] + 0.03
    pts, col = pts[keep], col[keep]
    k2, pts = shrink_clear(pts, caps); return pts[k2], col[k2]

def tuft_big(ch, rng):
    spots = [(0.42, 0.0), (0.34, -0.1), (0.34, 0.1), (0.25, -0.17), (0.25, 0.0), (0.25, 0.17), (0.15, -0.09), (0.15, 0.09), (0.06, 0.0)]
    d = unit(np.array([[x, 1.0, z] for x, z in spots])); P0 = bshape(d); N = bnorm(d)
    dirs = unit(np.array([[-0.25 + (x - 0.25) * 1.3, 1.0, z * 2.4] for x, z in spots]) + rng.normal(0, 0.06, (len(spots), 3)))
    L = (0.36 - 0.4 * np.abs(np.array([z for _, z in spots]))) * rng.uniform(0.9, 1.1, len(spots))
    G, F = len(spots), int(2400 * max(DEN, 0.3)); s = np.linspace(0, 1, 5)[None, :, None]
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
CERAMIC = mat_plain('ceramic', '#f2e9dc', 0.22)
TEA = mat_plain('tea', '#6a3a1e', 0.08)
PINKM = mat_plain('fam-pink', '#f2a6b4', 0.85)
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

# ---------------- one big cavy ----------------
def mug_parts(name, M, handle_side, r=0.31, h=0.52):
    """A mug standing at M (film local, its middle), handle on the side handle_side (+1 or -1 in z), turned towards the front."""
    prof = [(0.0, -h / 2), (r * 0.92, -h / 2), (r, -h / 2 + 0.04), (r, h / 2), (r - 0.035, h / 2), (r - 0.035, h / 2 - 0.08), (0.0, h / 2 - 0.08)]
    body = lathe(name + '-mug', prof, CERAMIC, at=M)
    tea = lathe(name + '-tea', [(0.0, h / 2 - 0.075), (r - 0.034, h / 2 - 0.075)], TEA, at=M)
    dirv = Vector((0.5, 0, handle_side)).normalized()
    pts = [Vector(M) + dirv * (r - 0.02) + Vector((0, 0.14 * math.cos(math.pi * i / 12), 0)) + dirv * (0.14 * math.sin(math.pi * i / 12)) for i in range(13)]
    hd = tube(name + '-handle', pts, 0.034, CERAMIC)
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

def big_cavy(name, ch, seed):
    rng = np.random.default_rng(seed); parts = []; fur = []; caps = []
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
    body.data.materials.append(skin); parts.append(body)

    # eyes: big, dark, half sunk, small highlights (lit from the same side, as the helpers'); or the happy closed seam
    dark = mat_plain(name + '-eye', '#20120f', 0.07); white = mat_plain(name + '-hl', '#ffffff', 0.3, emit=3.0)
    stitch = mat_plain(name + '-stitch', '#2b1a17', 0.5); lip = mat_plain(name + '-lip', '#5a3b40', 0.6)
    for k, s in enumerate((1, -1)):
        ep = Vector(EYE_P[k]); en = bn(pdir(EYE_P[k])); a = math.atan2(en.z, en.x) * 0.7; Rm = Euler((0, -a, 0), 'XYZ').to_matrix()
        if not ch.get('happy'):
            E = 1.75
            parts += [blob(name + '-eye', EYE_R, ep, rot=(0, -a, 0), mat=dark),
                      blob(name + '-hl', (0.024 * E,) * 3, ep + Rm @ (Vector((0.077, 0.05, 0.03)) * E), seg=16, rings=10, mat=white),
                      blob(name + '-hl2', (0.01 * E,) * 3, ep + Rm @ (Vector((0.086, -0.03, -0.028)) * E), seg=12, rings=8, mat=white)]
        else:
            c, r, u, n = fframe(EYE_Y - 0.02, EYE_Z * s, 0.0)
            arc = [math.pi * (0.06 + 0.88 * i / 20) for i in range(21)]
            taper = [0.35 + 0.65 * math.sin(math.pi * i / 20) ** 0.7 for i in range(21)]
            pts = []
            for a_ in arc:
                q = c + (r * 0.09 * math.cos(a_) + u * (0.085 * math.sin(a_) - 0.035)) * 1.6
                pts.append(Vector(bshape(pdir(np.array(q))[None])[0]) + n * 0.025)
            parts.append(tube(name + '-arc', pts, 0.021 * 1.5, stitch, taper=taper))
    # nose and the "w" mouth, the helper's scaled, on the muzzle
    Mo = 1.65
    c, r, u, n = fframe(NOSE_Y, 0.0, 0.07)
    nose = blob(name + '-nose', (0.062 * Mo, 0.042 * Mo, 0.03 * Mo), Vector((0, 0, 0)), seg=24, rings=16, mat=mat_plain(name + '-nosem', '#f08fa6', 0.5))
    Mx = Matrix((r, u, n)).transposed()
    for v in nose.data.vertices: v.co = to_bl(Mx @ from_bl(v.co) + c)
    parts.append(nose); parts.append(tube(name + '-phil', [c + u * -0.035 * Mo, c + u * -0.082 * Mo], 0.011 * Mo, lip))
    for s in (1, -1):
        parts.append(tube(name + '-lip', [c + (r * (0.042 * s + 0.042 * math.cos(a)) + u * (-0.084 - 0.042 * math.sin(a))) * Mo for a in [math.pi * i / 12 for i in range(13)]], 0.011 * Mo, lip))
    # ears: petals high on the sides of the head, hanging out and down
    for k, s in enumerate((1, -1)):
        col = ch['ears'][k]
        at_ = bpt((0.12, 0.8, 0.72 * s), 0.08)
        ear = blob(name + '-ear', (0.44, 0.11, 0.54), at_, rot=(0.8 * s, 0.3 * s, 0), offset=(0, 0, 0.4 * s), seg=64, rings=40, mat=mat_plain(name + '-earskin', col, 1.0))
        tip_ = at_ + Euler((0.8 * s, 0.3 * s, 0), 'XYZ').to_matrix() @ Vector((0, 0, 0.64 * s)); caps.append((at_, tip_, 0.2))
        fur.append(mesh_fur(ear, col, rng, 40, 0.14, 0.026, flow=(0.0, -0.8, 0.6 * s))); parts.append(ear)
    # hind feet at the front of the seat
    for s in (1, -1):
        ft = blob(name + '-foot', (0.27, 0.13, 0.21), Vector((0.84, 0.13, 0.62 * s)), seg=32, rings=20, mat=PINKM)
        fur.append(mesh_fur(ft, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2)); parts.append(ft)
    # the one worn thing that the arms must pass (the scarf comes first so its caps are known)
    if ch.get('wear') == 'scarf':
        p_, f_, c_ = scarf(name, rng, ch.get('scarf_y', 1.47)); parts += p_; fur += f_; caps += c_
    # what the paws hold, the paws and the arms
    hold = ch['hold']; held = []
    if hold == 'mug':
        my = ch.get('mug_y', 1.36); M = Vector((fpt(my, 0.0).x + 0.14 + 0.31, my, ch.get('mug_z', 0.0)))
        mp, cap, hdir = mug_parts(name, M, ch.get('handle', 1)); held += mp; caps.append(cap)
        paws = [M + Vector((0.03, -0.05, s * 0.42)) for s in (1, -1)]
    else:                                                              # toast, lifted towards the mouth in both paws
        ty, tz = ch.get('toast_y', 1.86), ch.get('toast_z', -0.3)
        M = Vector((fpt(ty, tz).x + 0.3, ty, tz)); held += toast_parts(name, M, ch.get('toast_tilt', (0.25, -0.35, 0.3)), size=0.95)
        caps.append((M - Vector((0, 0.3, 0)), M + Vector((0, 0.3, 0)), 0.34))
        paws = [M + Vector((-0.04, -0.2, s * 0.3)) for s in (1, -1)]
    for k, s in enumerate((1, -1)):
        pw = paws[k]
        paw = blob(name + '-paw', (0.16, 0.18, 0.15), pw, seg=32, rings=20, mat=PINKM)
        fur.append(mesh_fur(paw, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2)); parts.append(paw)
        shp, shn = ring_pt(ch.get('sh_y', 1.55), s * math.radians(ch.get('sh_phi', 46)))
        sh = shp - shn * 0.2; wr = pw + (sh - pw).normalized() * 0.1
        cr, sd = coat(np.array(shp)[None], ch); acol_v = sd[0] if cr[0] < 0.5 else np.array(hexcol(FAM_CREAM)[:3])
        acol = '#%02x%02x%02x' % tuple(int(round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))) for c in np.clip(acol_v, 0, 1))
        arm = limb(name + '-arm', sh, wr, 0.31, 0.2, mat_plain(name + '-armskin', acol, 1.0))
        ap, ac = mesh_fur(arm, acol, rng, 30, 0.17, 0.035, flow=tuple((wr - sh).normalized() * 0.8 + Vector((0, -0.4, 0))))
        keep = ~inside_body(ap[:, 0], 0.03); ap = ap[keep]
        # each fibre takes the coat of the body just behind it, so the leg is the same fur where it joins (mostly coloured, a little cream)
        cr, sd = coat(bshape(pdir(ap[:, 0])), ch); isc = rng.random(len(ap)) < cr * 0.45
        ac = np.where(isc[:, None], np.array(hexcol(FAM_CREAM)[:3]), sd) * rng.uniform(0.9, 1.06, (len(ap), 1))
        fur.append((ap, ac)); parts.append(arm); caps.append((sh, wr, 0.33)); caps.append((pw, pw, 0.2))
    # glasses and the bow
    if ch.get('wear') == 'glasses':
        gold = mat_metal(name + '-gold', '#b88c47', 0.28); RL = 0.3
        rims = []
        for k, s in enumerate((1, -1)):
            ctr = Vector(EYE_P[k]) + Vector((0.26, -0.06, 0.03 * s)); n = Vector((1, 0.05, 0.32 * s)).normalized()
            e1 = Vector((0, 1, 0)).cross(n).normalized(); e2 = n.cross(e1).normalized()
            parts.append(ring(name + '-rim', ctr, e1, e2, RL, 0.017, gold))          # rims only: a glass disc greyed the eyes (trial 2 Dec)
            rims.append(ctr)
            for i in range(12):
                a0 = 2 * math.pi * i / 12; a1 = 2 * math.pi * (i + 1) / 12
                caps.append((ctr + (e1 * math.cos(a0) + e2 * math.sin(a0)) * RL, ctr + (e1 * math.cos(a1) + e2 * math.sin(a1)) * RL, 0.04))
        c0, c1 = rims; a0 = c0 + (c1 - c0).normalized() * RL; a1 = c1 + (c0 - c1).normalized() * RL
        mid = fpt((a0.y + a1.y) / 2 + 0.05, 0.0, 0.13)
        br = [a0 * (1 - t) ** 2 + mid * 2 * t * (1 - t) + a1 * t * t for t in [i / 12 for i in range(13)]]
        parts.append(tube(name + '-bridge', br, 0.015, gold))
        for q in br[::3]: caps.append((q, q, 0.05))
        for k, s in enumerate((1, -1)):
            o0 = rims[k] + Vector((-0.02, 0.02, s * RL))
            ph0 = math.atan2(o0.z, o0.x); path = [o0]
            for i in range(1, 6):
                S, nn = ring_pt(o0.y + 0.03 * i, ph0 + s * 0.22 * i, 0.12 - 0.012 * i); path.append(S)
            parts.append(tube(name + '-temple', path, 0.014, gold))
            for q in path: caps.append((q, q, 0.05))
    if ch.get('wear') == 'bow':
        coral = mat_plain(name + '-bowm', '#cf5d53', 0.9); top = bpt((0.42, 1.0, 0.1), 0.14)
        bow = [blob(name + '-bowl', (0.16, 0.22, 0.3), top, rot=(0.0, 0.0, -0.35), offset=(0, 0, 0.27), mat=coral),
               blob(name + '-bowr', (0.16, 0.22, 0.3), top, rot=(0.0, 0.0, -0.35), offset=(0, 0, -0.27), mat=coral),
               blob(name + '-bowk', (0.13, 0.14, 0.12), top + Vector((0.02, 0, 0)), mat=coral)]
        for b_ in bow: fur.append(mesh_fur(b_, '#d3655b', rng, 14, 0.025, 0.008, lean=(45, 14), frizz=0.25)); parts.append(b_)
        caps.append((top - Vector((0, 0, 0.55)), top + Vector((0, 0, 0.55)), 0.26))
    parts += held
    if not NOFUR:
        fur.insert(0, body_fur_big(ch, rng, caps))
        fur.append(tuft_big(ch, rng))
        furm = mat_fur(name + '-furm')
        parts.append(curves_object(name + '-fur', fur, furm, root=0.0026, tip=0.0008))
    root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root)
    for p in parts: p.parent = root
    return root

FAMILY = {
    'owner': dict(A='#5b3322', B='#b46d36', ears=('#4e2b1d', '#5b3322'), band=('#b8743a', -0.55, -0.12, 1), hold='mug', handle=1,
                  wear='glasses', tuft='#ead3b2', tuftcream=1.0),
    'partner': dict(A='#cd8644', B='#764126', ears=('#c07a3c', '#6c3a21'), hold='mug', handle=-1, mug_y=1.2,
                    wear='scarf', happy=True, tuft='#d4914e', scarf_y=1.5, blaze=1.1),
    'child': dict(A='#8f8a8a', B='#9c9797', ears=('#7d7878', '#857f7f'), hold='toast', wear='bow', tuft='#efe3cf', tuftcream=1.0, blaze=0.9),
}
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
        root = big_cavy(nm, ch, seed={'owner': 21, 'partner': 22, 'child': 23}[nm])
        root.location = (x, y, SEAT_H + 0.06 - 0.04 * sc); root.rotation_euler = (0, 0, hd); root.scale = (sc, sc, sc)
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
    tp = [lathe('teapot', pot, CERAMIC, at=o0), lathe('lid', [(0.0, 0.82), (0.3, 0.72), (0.34, 0.68), (0.0, 0.68)], CERAMIC, at=o0),
          blob('knob', (0.08, 0.07, 0.08), Vector((0, 0.86, 0)), mat=CERAMIC),
          tube('spout', [Vector((0.5, 0.3, 0)), Vector((0.75, 0.42, 0)), Vector((0.9, 0.64, 0))], 0.075, CERAMIC, taper=[1.4, 1.0, 0.7]),
          tube('pothandle', [Vector((-0.55, 0.5, 0)) + Vector((-0.28 * math.sin(math.pi * i / 10), -0.3 * i / 10, 0)) for i in range(11)], 0.045, CERAMIC)]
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
    pl = [lathe('plate', plate, CERAMIC, at=o0)] + toast_parts('pltoast', Vector((0.0, 0.16, 0.0)), (0.0, -0.3, math.pi / 2 - 0.45))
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
