"""The family of "One press" as big plush guinea pigs, in Blender (Cycles): one still of the owner, the partner
and the child at a breakfast table with the three helpers on the table for scale, to judge against
output/showcase-2026-12/concepts-family/a-big-cavies.png (target: studio-os growth/showcase/family/TARGET.md).

  blender -b -P blender/family_still.py -- --out out/family.png [--samples 256] [--quick] [--nofur]
      [--density 1] [--res 1] [--cpu]

What it takes from cavy_lib.py, unchanged: the helpers themselves (cavy(), the accepted builder, called as
cavy_still.py calls it), and for the family the fibre grower (grow: clumps, lean, droop, loose fibres), the fuzz on
modelled parts (mesh_fur), the Curves writer, the hair material (each fibre carries its colour), materials, blob,
tube and the render settings. cavy_lib.py is not edited.

What is new here: the family's body (an upright loaf: wider low, a blunt face with a little muzzle and chubby
cheeks, a flat seat), their fur placed on that body at their size, natural coats with a cream blaze, the face
(eyes, nose and mouth scaled from the helper's), petal ears low on the head, short furred arms whose pink paws
hold a mug or toast, the one worn thing each (round glasses, a knitted scarf, a bow) and the props.

Size: a helper is about 1.1 tall; a grown-up's body is 3.25 tall seated (the child 0.82 of that). Their fur is
the helper's recipe at 2.2 times the scale (fibre width, clump spread, length 0.2), because in the film's home
shots they are seen at about 140 pixels a unit where the accepted helper still was 312: on screen a family
fibre is about as wide and as long as an accepted helper fibre was.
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
DEN = float(arg('density', 0.25 if QUICK else 1.0)); ONLY = arg('only', '')
if QUICK or NOFUR: cavy_lib.configure(density=0.05 if NOFUR else 0.3)   # trials only; the still keeps the accepted helpers
T0 = time.time()

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------- the family's body ----------------
RX, RY, RZ, CYB = 0.92, 1.66, 1.24, 1.62          # half depth, half height, half width, centre height
R3 = np.array([RX, RY, RZ]); C3 = np.array([0.0, CYB, 0.0])
def bshape(d):
    x, y, z = d[..., 0], d[..., 1], d[..., 2]; n = 2.4
    k = (np.abs(x) ** n + np.abs(y) ** n + np.abs(z) ** n) ** (-1 / n)
    x = x * k; y = y * k; z = z * k
    w = 1 + 0.09 * (-y)                                                                   # wider low: a loaf, not an egg
    X = x * RX * w; Y = y * RY; Z = z * RZ * w
    Z = Z * (1 + 0.06 * np.exp(-((y - 0.1) ** 2) / 0.06) * np.clip(x + 0.3, 0, 1))        # chubby cheeks
    X = X + 0.08 * np.exp(-((y - 0.16) ** 2) / 0.025 - z ** 2 / 0.05) * np.clip(x, 0, 1)   # a little blunt muzzle
    fl = RY - 0.1; Y = np.where(Y < -fl, -fl + (Y + fl) * 0.2, Y)                         # sits flat on the seat
    return np.stack([X, Y + CYB, Z], -1)
def bnorm(d):
    up = np.where(np.abs(d[..., 1:2]) > 0.9, np.array([1.0, 0, 0]), np.array([0, 1.0, 0]))
    t1 = unit(np.cross(d, up)); t2 = np.cross(d, t1); e = 0.01
    p0 = bshape(d); n = unit(np.cross(bshape(unit(d + e * t1)) - p0, bshape(unit(d + e * t2)) - p0))
    return n * np.sign((n * (p0 - C3)).sum(-1, keepdims=True))
def pdir(p): return unit((np.asarray(p, float) - C3) / R3)          # a point back to (roughly) its body direction
def bpt(dv, out=0.0):
    d = unit(np.array(dv, float))[None]; return Vector(bshape(d)[0] + bnorm(d)[0] * out)
def bn(dv): return Vector(bnorm(unit(np.array(dv, float))[None])[0])
def bstick(q, out):
    d = pdir(np.array(q))[None]; return Vector(bshape(d)[0] + bnorm(d)[0] * out)
def bframe(dv, out):
    p = bpt(dv); n = bn(dv); r = Vector((0, 1, 0)).cross(n).normalized(); u = n.cross(r).normalized()
    return p + n * out, r, u, n
def inside_body(p, margin=0.0):
    d = pdir(p); return np.linalg.norm(p - C3, axis=-1) < np.linalg.norm(bshape(d) - C3, axis=-1) - margin

EYE_D = [(0.9, 0.40, 0.40 * s) for s in (1, -1)]; NOSE_D = (1.0, 0.13, 0.0)
CHEEK_D = [(0.78, 0.13, 0.58 * s) for s in (1, -1)]
EYE_P = [np.array(bpt(e)) for e in EYE_D]; NOSE_P = np.array(bpt(NOSE_D)); CHEEK_P = [np.array(bpt(c)) for c in CHEEK_D]
LB, SIG = 0.2, 0.037                                 # fur length and clump spread: the helper's 0.112 and 0.017, scaled
FAM_CREAM = '#f4e1c1'

def coat(df, ch):
    """Probability of cream and the coloured side, by body direction: a guinea pig's cream blaze."""
    t = df[:, 1]; az = np.abs(df[:, 2]) / ch.get('blaze', 1.0)
    wz = np.interp(t, [-1, -0.6, -0.1, 0.05, 0.25, 0.45, 0.7, 1], [0.72, 0.72, 0.68, 0.62, 0.3, 0.16, 0.12, 0.12])
    xmin = np.interp(t, [-1, 0.5, 0.8, 1], [0.12, 0.12, -0.3, -0.5])
    cream = (1 - nss(wz - 0.05, wz + 0.05, az)) * nss(xmin - 0.08, xmin + 0.08, df[:, 0])
    A, B = (np.array(hexcol(h)[:3]) for h in (ch['A'], ch['B']))
    side = np.where((df[:, 2] > 0)[:, None], A, B)
    if 'band' in ch:                                   # a third colour low on one side
        bc, lo, hi, sgn = ch['band']; bw = nss(lo - 0.08, lo + 0.08, t) * (1 - nss(hi - 0.08, hi + 0.08, t)) * (df[:, 2] * sgn > 0)
        side = side * (1 - bw[:, None]) + np.array(hexcol(bc)[:3]) * bw[:, None]
    return cream, side

def shrink_clear(pts, caps, body=False):
    """Fibres that would go into a held thing, an arm, a paw or the scarf: shortened until clear, else left out."""
    if not caps and not body: return np.ones(len(pts), bool), pts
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
    face = nss(0.25, 0.75, d[:, 0])[:, None]
    T = face * unit(P0 - NOSE_P) + (1 - face) * (0.75 * DOWN + 0.45 * BACK) + 0.25 * DOWN
    for e in EYE_P:                                                    # the pile parts round each eye
        w = np.exp(-(np.linalg.norm(P0 - e, axis=-1) ** 2) / 0.06)[:, None]; T = T + 1.6 * w * unit(P0 - e)
    T = T - (T * N).sum(-1, keepdims=True) * N; T = unit(T)
    near = np.maximum.reduce([np.exp(-(np.linalg.norm(P0 - c, axis=-1) ** 2) / w) for c, w in ((EYE_P[0], 0.035), (EYE_P[1], 0.035), (NOSE_P, 0.025))])
    L = LB * (1 - 0.42 * face[:, 0]) * (0.72 + 0.28 * nss(-0.7, -0.2, d[:, 1])) * (1 - 0.6 * near)
    pts, roots = grow(P0, N, T, L, F, SIG, rng, project=lambda R: bshape(pdir(R)))
    df = pdir(roots)
    cream_p, side = coat(df, ch)
    tw = ch.get('tuftcream', 0.0) * np.exp(-((df[:, 0] - 0.2) ** 2) / 0.05 - (df[:, 2] ** 2) / 0.03) * (df[:, 1] > 0.75)
    is_cream = rng.random(len(df)) < np.maximum(cream_p, np.clip(tw * 1.6, 0, 1))
    blush = np.maximum.reduce([np.exp(-(np.linalg.norm(roots - c, axis=-1) ** 2) / 0.05) for c in CHEEK_P]) * 0.85
    is_blush = rng.random(len(df)) < blush
    C, P = np.array(hexcol(FAM_CREAM)[:3]), np.array(hexcol(PINK)[:3])
    col = np.where(is_cream[:, None], C, side)
    col = np.where(is_blush[:, None], col * 0.25 + P * 0.75, col) * rng.uniform(0.9, 1.06, (len(df), 1))
    keep = np.ones(len(df), bool)
    if not ch.get('happy'):
        for e in EYE_P: keep &= np.linalg.norm(roots - e, axis=-1) > 0.17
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
def limb(name, a, b, r, mat, seg=48, rings=32):
    """A soft sausage from a to b (an arm)."""
    a, b = Vector(a), Vector(b); e1 = (b - a).normalized(); e2 = e1.cross(Vector((0, 1, 0)))
    if e2.length < 1e-3: e2 = e1.cross(Vector((1, 0, 0)))
    e2.normalize(); e3 = e1.cross(e2); mid = (a + b) / 2; h = (b - a).length / 2 + r * 0.6
    verts = []; faces = []
    for i in range(rings + 1):
        th = math.pi * i / rings
        for j in range(seg):
            ph = 2 * math.pi * j / seg; x = -math.cos(th); rr = math.sin(th)
            verts.append(mid + e1 * x * h + (e2 * math.cos(ph) + e3 * math.sin(ph)) * rr * r)
    for i in range(rings):
        for j in range(seg): faces.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    return mesh_obj(name, verts, faces, mat)
def sweep(name, path, a, b, mat, cyclic=False, M=20, up=None, nu=1.0):
    """An elliptical tube along a path (film coords): a across (along the path normal 'out'), b along 'up'."""
    K = len(path); verts = []; uv = []; faces = []
    for k in range(K):
        p = Vector(path[k]); t = (Vector(path[(k + 1) % K]) - Vector(path[k - 1])) if cyclic else (Vector(path[min(k + 1, K - 1)]) - Vector(path[max(k - 1, 0)]))
        t.normalize(); u = Vector(up[k]) if up else Vector((0, 1, 0)); o = t.cross(u).normalized(); u = o.cross(t).normalized()
        for m in range(M):
            ph = 2 * math.pi * m / M; verts.append(p + o * math.cos(ph) * a + u * math.sin(ph) * b); uv.append((k / K * nu, m / M))
    for k in range(K if cyclic else K - 1):
        for m in range(M): faces.append((k * M + m, k * M + (m + 1) % M, ((k + 1) % K) * M + (m + 1) % M, ((k + 1) % K) * M + m))
    if not cyclic:
        for k in (0, K - 1): faces.append(tuple(k * M + m for m in range(M)) if k else tuple(reversed(range(M))))
    return mesh_obj(name, verts, faces, mat, uv)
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
def mat_wood(name, base='#c99560', dark='#a46f40', scale=2.5):
    m = mat_plain(name, base, 0.5); nt, N, Lk, b = nodes_of(m)
    tc = N.new('ShaderNodeTexCoord'); wv = N.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = scale; wv.inputs['Distortion'].default_value = 3; wv.inputs['Detail'].default_value = 3
    Lk.new(tc.outputs['Object'], wv.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = hexcol(base); cr.color_ramp.elements[1].color = hexcol(dark)
    Lk.new(wv.outputs['Fac'], cr.inputs['Fac']); Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.03; Lk.new(wv.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_knit(name, col, nu=1.0, rows=14):
    """Chevron stitches from the tube's UV (u along, v round)."""
    m = mat_plain(name, col, 0.95); nt, N, Lk, b = nodes_of(m)
    uvn = N.new('ShaderNodeUVMap'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(uvn.outputs['UV'], sep.inputs[0])
    colx = math_node(nt, 'FRACT', math_node(nt, 'MULTIPLY', sep.outputs[1], 6.0))
    chev = math_node(nt, 'MULTIPLY', math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', colx, 0.5)), 0.9)
    h = math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', sep.outputs[0], rows), chev), 2 * math.pi))
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.9; bu.inputs['Distance'].default_value = 0.03
    Lk.new(h, bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    dark = N.new('ShaderNodeMixRGB'); dark.blend_type = 'MULTIPLY'; dark.inputs['Color1'].default_value = hexcol(col)
    dark.inputs['Color2'].default_value = (0.82, 0.8, 0.78, 1); fac = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', h, 1.0), 0.5)
    inv = math_node(nt, 'SUBTRACT', 1.0, fac); Lk.new(inv, dark.inputs['Fac']); Lk.new(dark.outputs[0], b.inputs['Base Color'])
    return m
def mat_toast(name):
    m = mat_plain(name, '#e2b274', 0.85); nt, N, Lk, b = nodes_of(m)
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Normal'], sep.inputs[0])
    f = math_node(nt, 'ABSOLUTE', sep.outputs[0])                  # the big faces of the slice point along object x
    mix = N.new('ShaderNodeMixRGB'); mix.inputs['Color1'].default_value = hexcol('#b0703a'); mix.inputs['Color2'].default_value = hexcol('#f0c88c')
    Lk.new(math_node(nt, 'POWER', f, 6.0), mix.inputs['Fac']); Lk.new(mix.outputs[0], b.inputs['Base Color'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.25
    Lk.new(nz.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_rug(name):
    m = mat_plain(name, '#eadcc5', 0.95); nt, N, Lk, b = nodes_of(m)
    tc = N.new('ShaderNodeTexCoord'); wv = N.new('ShaderNodeTexWave'); wv.wave_type = 'RINGS'; wv.inputs['Scale'].default_value = 42
    wv.inputs['Distortion'].default_value = 0.6; wv.inputs['Detail'].default_value = 1; Lk.new(tc.outputs['Object'], wv.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = hexcol('#dccbaf'); cr.color_ramp.elements[1].color = hexcol('#efe3cf')
    Lk.new(wv.outputs['Fac'], cr.inputs['Fac']); Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.7; Lk.new(wv.outputs['Fac'], bu.inputs['Height']); Lk.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def mat_metal(name, col, rough=0.3):
    m = mat_plain(name, col, rough); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1.0; return m
CERAMIC = mat_plain('ceramic', '#f2e9dc', 0.22)
TEA = mat_plain('tea', '#6a3a1e', 0.08)
PINKM = mat_plain('fam-pink', '#f2a6b4', 0.85)
FELT = '#f4a0b2'

# ---------------- one big cavy ----------------
def mug_parts(name, M, handle_side):
    """A mug standing at M (film local, its middle), handle on the side handle_side (+1 or -1 in z), turned towards the front."""
    r, h = 0.27, 0.5
    prof = [(0.0, -h / 2), (r * 0.92, -h / 2), (r, -h / 2 + 0.04), (r, h / 2), (r - 0.035, h / 2), (r - 0.035, h / 2 - 0.08), (0.0, h / 2 - 0.08)]
    body = lathe(name + '-mug', prof, CERAMIC, at=M)
    tea = lathe(name + '-tea', [(0.0, h / 2 - 0.075), (r - 0.034, h / 2 - 0.075)], TEA, at=M)
    dirv = Vector((0.5, 0, handle_side)).normalized()
    pts = [Vector(M) + dirv * (r - 0.02) + Vector((0, 0.13 * math.cos(math.pi * i / 12), 0)) + dirv * (0.13 * math.sin(math.pi * i / 12)) for i in range(13)]
    hd = tube(name + '-handle', pts, 0.032, CERAMIC)
    return [body, tea, hd], (Vector(M) - Vector((0, h / 2, 0)), Vector(M) + Vector((0, h / 2, 0)), r + 0.04), dirv

def slice_outline(w=0.27, h=0.3, top=0.32, n=40, wobble=None):
    """A slice of bread seen face on, in its own (y up, z across): flat bottom, straight sides, a domed top wider than the sides."""
    pts = []
    for i in range(9): a = -math.pi / 2 + math.pi / 2 * i / 8; pts.append((-h + 0.06 + 0.06 * math.sin(a), w - 0.06 + 0.06 * math.cos(a)))
    pts.append((0.05, w))
    for i in range(n + 1):
        a = math.pi * i / n; pts.append((0.08 + 0.24 * math.sin(a) + 0.03 * math.sin(a) ** 8, top * math.cos(a)))
    pts.append((0.05, -w))
    for i in range(9): a = math.pi + math.pi / 2 * i / 8; pts.append((-h + 0.06 + 0.06 * math.sin(a), -w + 0.06 + 0.06 * math.cos(a)))
    if wobble: pts = [(y * wobble[0](i), z * wobble[0](i)) for i, (y, z) in enumerate(pts)]
    return pts
def slab(name, outline, x0, x1, at, R, mat, bevel=0.0):
    n = len(outline); verts = []; faces = []
    for x in (x0, x1):
        for y, z in outline: verts.append(R @ Vector((x, y, z)) + Vector(at))
    faces.append(tuple(range(n))[::-1]); faces.append(tuple(range(n, 2 * n)))
    for i in range(n): faces.append((i, (i + 1) % n, n + (i + 1) % n, n + i))
    o = mesh_obj(name, verts, faces, mat, smooth=False)
    if bevel: bv = o.modifiers.new('bev', 'BEVEL'); bv.width = bevel; bv.segments = 3; bv.limit_method = 'ANGLE'; bv.harden_normals = False
    return o
def toast_parts(name, M, tilt, jam=True):
    R = Euler(tilt, 'XYZ').to_matrix(); parts = [slab(name + '-toast', slice_outline(), -0.04, 0.04, M, R, mat_toast(name + '-toastm'), 0.022)]
    if jam:
        rr = np.random.default_rng(len(name)); k = rr.uniform(0, 6.3, 3)
        ol = []
        for i in range(48):                                               # a round spread with a soft wavy edge
            a = 2 * math.pi * i / 48; w_ = 1 + 0.07 * math.sin(5 * a + k[0]) + 0.04 * math.sin(9 * a + k[1])
            ol.append((0.03 + 0.17 * w_ * math.sin(a), 0.19 * w_ * math.cos(a)))
        parts.append(slab(name + '-jam', ol, 0.04, 0.058, M, R, mat_plain(name + '-jamm', '#bd4446', 0.2), 0.008))
    return parts

def big_cavy(name, ch, seed):
    rng = np.random.default_rng(seed); parts = []; fur = []; caps = []
    # body, skin coloured like the coat above it
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=100, radius=1); body = bpy.context.object; body.name = name + '-body'
    co = np.zeros(len(body.data.vertices) * 3); body.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    d = unit(np.stack([co[:, 0], co[:, 2], -co[:, 1]], -1)); P = bshape(d)
    body.data.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1).ravel()); body.data.update()
    bpy.ops.object.shade_smooth()
    cream_p, side = coat(d, ch); C = np.array(hexcol(FAM_CREAM)[:3])
    sk = (C * cream_p[:, None] + side * (1 - cream_p[:, None])) * 0.8
    ca = body.data.color_attributes.new('Coat', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([sk, np.ones((len(sk), 1))], 1).ravel())
    skin = mat_plain(name + '-skin', '#e9dccb', 1.0); at = skin.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Coat'
    skin.node_tree.links.new(at.outputs['Color'], skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    body.data.materials.append(skin); parts.append(body)

    # eyes: the helper's, a quarter bigger; or the happy closed seam
    dark = mat_plain(name + '-eye', '#20120f', 0.07); white = mat_plain(name + '-hl', '#ffffff', 0.3, emit=3.0)
    stitch = mat_plain(name + '-stitch', '#2b1a17', 0.5); lip = mat_plain(name + '-lip', '#5a3b40', 0.6)
    E = 1.25
    for k, s in enumerate((1, -1)):
        ep = Vector(EYE_P[k])
        if not ch.get('happy'):
            parts += [blob(name + '-eye', (0.086 * E, 0.117 * E, 0.097 * E), ep, mat=dark),
                      blob(name + '-hl', (0.024 * E,) * 3, ep + Vector((0.074, 0.05, 0.03 * s)) * E, seg=16, rings=10, mat=white),
                      blob(name + '-hl2', (0.01 * E,) * 3, ep + Vector((0.083, -0.03, -0.028 * s)) * E, seg=12, rings=8, mat=white)]
        else:
            c, r, u, n = bframe(EYE_D[k], 0.0)
            arc = [math.pi * (0.06 + 0.88 * i / 20) for i in range(21)]
            taper = [0.35 + 0.65 * math.sin(math.pi * i / 20) ** 0.7 for i in range(21)]
            parts.append(tube(name + '-arc', [bstick(c + (r * 0.09 * math.cos(a) + u * (0.085 * math.sin(a) - 0.035)) * 1.35, 0.025) for a in arc], 0.021 * 1.3, stitch, taper=taper))
    # nose and the "w" mouth, the helper's scaled
    Mo = 1.35
    c, r, u, n = bframe(NOSE_D, 0.07)
    nose = blob(name + '-nose', (0.062 * Mo, 0.042 * Mo, 0.03 * Mo), Vector((0, 0, 0)), seg=24, rings=16, mat=mat_plain(name + '-nosem', '#f08fa6', 0.5))
    Mx = Matrix((r, u, n)).transposed()
    for v in nose.data.vertices: v.co = to_bl(Mx @ from_bl(v.co) + c)
    parts.append(nose); parts.append(tube(name + '-phil', [c + u * -0.035 * Mo, c + u * -0.082 * Mo], 0.011 * Mo, lip))
    for s in (1, -1):
        parts.append(tube(name + '-lip', [c + (r * (0.042 * s + 0.042 * math.cos(a)) + u * (-0.084 - 0.042 * math.sin(a))) * Mo for a in [math.pi * i / 12 for i in range(13)]], 0.011 * Mo, lip))
    nose_clear = (c, c - u * 0.2 * Mo, 0.06)
    # ears: petals low on the sides of the head, hanging out and down
    for k, s in enumerate((1, -1)):
        col = ch['ears'][k]
        at_ = bpt((0.1, 0.78, 0.7 * s), 0.08)
        ear = blob(name + '-ear', (0.42, 0.11, 0.52), at_, rot=(0.8 * s, 0.3 * s, 0), offset=(0, 0, 0.38 * s), seg=64, rings=40, mat=mat_plain(name + '-earskin', col, 1.0))
        tip_ = at_ + Euler((0.8 * s, 0.3 * s, 0), 'XYZ').to_matrix() @ Vector((0, 0, 0.62 * s)); caps.append((at_, tip_, 0.2))
        fur.append(mesh_fur(ear, col, rng, 40, 0.13, 0.026, flow=(0.0, -0.8, 0.6 * s))); parts.append(ear)
    # hind feet at the front of the seat
    for s in (1, -1):
        ft = blob(name + '-foot', (0.26, 0.13, 0.2), Vector((0.78, 0.13, 0.55 * s)), seg=32, rings=20, mat=PINKM)
        fur.append(mesh_fur(ft, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2)); parts.append(ft)
    # what the paws hold, the paws and the arms
    hold = ch['hold']; held = []
    if hold == 'mug':
        M = Vector((1.3, ch.get('mug_y', 1.1), ch.get('mug_z', -0.05)))
        mp, cap, hdir = mug_parts(name, M, ch.get('handle', 1)); held += mp; caps.append(cap)
        paws = [M + Vector((0.06, -0.04, s * 0.36)) for s in (1, -1)]
    else:                                                              # toast, held up in both paws
        M = Vector((1.32, 1.3, 0.0)); held += toast_parts(name, M, (0.0, -0.15, 0.4)); caps.append((M - Vector((0, 0.3, 0)), M + Vector((0, 0.3, 0)), 0.36))
        paws = [M + Vector((-0.03, -0.1, s * 0.37)) for s in (1, -1)]
    for k, s in enumerate((1, -1)):
        pw = paws[k]; acol = ch['A'] if s > 0 else ch['B']
        paw = blob(name + '-paw', (0.15, 0.17, 0.14), pw, seg=32, rings=20, mat=PINKM)
        fur.append(mesh_fur(paw, FELT, rng, 60, 0.035, 0.012, lean=(40, 14), frizz=0.2)); parts.append(paw)
        sh = bpt((0.5, ch.get('arm_y', -0.18), 1.0 * s), -0.12); el = bpt((0.85, ch.get('arm_y', -0.18) - 0.1, 0.75 * s), 0.1)
        wr = pw - Vector((0.13, 0.0, -0.06 * s))
        for j, (a_, b_) in enumerate(((sh, el), (el, wr))):
            arm = limb(name + '-arm', a_, b_, 0.2 if j == 0 else 0.18, mat_plain(name + '-armskin', acol, 1.0))
            ap, ac = mesh_fur(arm, acol, rng, 26, 0.13, 0.03, flow=tuple((b_ - a_).normalized() * 0.8 + Vector((0, -0.4, 0))))
            fur.append((ap, ac)); parts.append(arm); caps.append((a_, b_, 0.22 if j == 0 else 0.2))
        caps.append((pw, pw, 0.19))
    # the one worn thing
    if ch.get('wear') == 'glasses':
        gold = mat_metal(name + '-gold', '#b88c47', 0.28); Rr = 0.2
        rims = []
        for k, s in enumerate((1, -1)):
            ctr = Vector(EYE_P[k]) + bn(EYE_D[k]) * 0.11 + Vector((0.0, 0.0, 0.0)); n = bn(EYE_D[k]); n = (n + Vector((0.6, 0, 0))).normalized()
            e1 = Vector((0, 1, 0)).cross(n).normalized(); e2 = n.cross(e1).normalized()
            parts.append(ring(name + '-rim', ctr, e1, e2, Rr, 0.014, gold)); rims.append((ctr, e1))
        (c0, e10), (c1, e11) = rims
        a0 = c0 + (c1 - c0).normalized() * Rr; a1 = c1 + (c0 - c1).normalized() * Rr
        parts.append(tube(name + '-bridge', [a0.lerp(a1, t) + Vector((0.04 * math.sin(math.pi * t), 0.05 * math.sin(math.pi * t), 0)) for t in [i / 10 for i in range(11)]], 0.013, gold))
        for k, s in enumerate((1, -1)):
            ctr = rims[k][0]; o0 = ctr + Vector((0, 0, s)) * Rr * 0.95 - Vector((0.05, 0, 0))
            path = [o0, bstick(o0 + Vector((-0.15, 0.0, 0.1 * s)), 0.12), bstick(o0 + Vector((-0.35, 0.02, 0.2 * s)), 0.07), bstick(o0 + Vector((-0.6, 0.03, 0.3 * s)), 0.03)]
            parts.append(tube(name + '-temple', path, 0.012, gold))
    if ch.get('wear') == 'scarf':
        knit = mat_knit(name + '-knit', '#e8dcc6', rows=48); ys = ch.get('scarf_y', -0.2); K = 120
        path = []; ups = []
        for k in range(K):
            a = math.pi + 2 * math.pi * k / K; dv = (math.cos(a), ys - 0.05 * math.cos(a), math.sin(a)); path.append(bpt(dv, 0.1 + 0.015 * math.sin(5 * a))); ups.append(Vector((0, 1, 0)))
        sc = sweep(name + '-scarf', path, 0.15, 0.22, knit, cyclic=True, M=24, up=ups, nu=1.0); parts.append(sc)
        for k in range(0, K, 2): caps.append((path[k], path[(k + 2) % K], 0.24))
        # the tail hangs on one side, over the arm, down to the seat
        a0 = -0.42; tp = []
        for i in range(16):
            t = i / 15; dv = (math.cos(a0 - 0.25 * t), ys - 0.95 * t, math.sin(a0 - 0.25 * t)); tp.append(bpt(dv, 0.2 + 0.2 * math.sin(math.pi * min(t * 1.4, 1))))
        tail = sweep(name + '-tail', tp, 0.07, 0.22, mat_knit(name + '-knit2', '#e8dcc6', rows=20), M=16, up=[bn((math.cos(a0), 0, math.sin(a0))).cross(Vector((0, 1, 0))) for _ in tp])
        parts.append(tail)
        for k in range(len(tp) - 1): caps.append((tp[k], tp[k + 1], 0.2))
        end = tp[-1]; tdir = (tp[-1] - tp[-2]).normalized(); side = bn((math.cos(a0), 0, math.sin(a0))).cross(Vector((0, 1, 0))).normalized()
        for j in range(9):
            q = end + side * (-0.2 + 0.05 * j); parts.append(tube(name + '-fringe', [q, q + tdir * 0.12 + Vector((0, -0.12, 0)), q + tdir * 0.14 + Vector((0, -0.24, 0))], 0.018, knit))
        fur.append(mesh_fur(sc, '#efe4d0', rng, 10, 0.03, 0.01, lean=(50, 15), frizz=0.3))
        fur.append(mesh_fur(tail, '#efe4d0', rng, 10, 0.03, 0.01, lean=(50, 15), frizz=0.3))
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
    'partner': dict(A='#cd8644', B='#764126', ears=('#c07a3c', '#6c3a21'), hold='mug', handle=-1, mug_y=0.92, arm_y=-0.3,
                    wear='scarf', happy=True, tuft='#d4914e', scarf_y=-0.2, blaze=1.1),
    'child': dict(A='#8f8a8a', B='#9c9797', ears=('#7d7878', '#857f7f'), hold='toast', wear='bow', tuft='#efe3cf', tuftcream=1.0, blaze=0.9),
}
# placement in Blender's coordinates: x across the picture, y away from the camera, z up
TABLE_C, TABLE_A, TABLE_B, TABLE_H = (0.0, 0.5), 3.1, 2.0, 1.6
SEAT_H = 1.45
PLACES = {'owner': (-3.95, 2.35, -math.pi / 2 + 0.42, 1.2), 'partner': (3.95, 2.35, -math.pi / 2 - 0.42, 1.2), 'child': (0.0, 3.5, -math.pi / 2, 0.95)}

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
    W, D = 2.95 * sc, 2.2 * sc; h = SEAT_H - 0.18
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

def props():
    tx, ty = TABLE_C
    cyl('table-top', 1.0, 0.16, (tx, ty, TABLE_H - 0.08), WOOD, scale=(TABLE_A, TABLE_B, 1), verts=128, bevel=0.05)
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        lg = cyl('table-leg', 0.13, TABLE_H - 0.16, (tx + sx * TABLE_A * 0.62, ty + sy * TABLE_B * 0.6, (TABLE_H - 0.16) / 2), WOOD, verts=32)
        lg.rotation_euler = (sy * 0.08, -sx * 0.08, 0)
    cyl('rug', 1.0, 0.04, (tx, ty + 0.3, 0.02), mat_rug('rugm'), scale=(5.6, 3.9, 1), verts=128)
    # a linen runner across the table, teapot, toast on plates
    box('runner', (1.5, 3.6, 0.012), (tx, ty + 0.4, TABLE_H + 0.006), mat_plain('linen', '#efe6d6', 0.95), 0.0)
    def W(x, y, z): return from_bl(Vector((x, y, z)))
    tp = W(0.8, 1.75, TABLE_H)
    pot = [(0.0, 0.0), (0.42, 0.0), (0.55, 0.12), (0.62, 0.34), (0.58, 0.55), (0.42, 0.7), (0.0, 0.7)]
    lathe('teapot', pot, CERAMIC, at=tp); lathe('lid', [(0.0, 0.82), (0.3, 0.72), (0.34, 0.68), (0.0, 0.68)], CERAMIC, at=tp)
    blob('knob', (0.08, 0.07, 0.08), tp + Vector((0, 0.86, 0)), mat=CERAMIC)
    tube('spout', [tp + Vector((0.5, 0.3, 0)), tp + Vector((0.75, 0.42, 0)), tp + Vector((0.9, 0.64, 0))], 0.075, CERAMIC, taper=[1.4, 1.0, 0.7])
    tube('pothandle', [tp + Vector((-0.55, 0.5, 0)) + Vector((-0.28 * math.sin(math.pi * i / 10), -0.3 * i / 10, 0)) for i in range(11)], 0.045, CERAMIC)
    plate = [(0.0, 0.0), (0.38, 0.0), (0.5, 0.05), (0.55, 0.07)]
    for (x, y, rot) in ((-1.9, 0.9, 0.3), (1.95, 0.95, -0.4)):
        p = W(x, y, TABLE_H + 0.01); lathe('plate', plate, CERAMIC, at=p)
        toast_parts('pl' + str(x), p + Vector((0, 0.1, 0)), (0.0, rot, math.pi / 2))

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
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(22)
    co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); scene.camera = co
    tgt = Vector((0.0, 1.1, 2.3)); el = math.radians(float(arg('el', 19))); dist = float(arg('dist', 22.5))
    co.location = tgt + Vector((0, -math.cos(el), math.sin(el))) * dist
    co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof = True; cam.dof.focus_distance = dist - 1.2; cam.dof.aperture_fstop = 9.0

build(); props(); lights_camera()
print('scene built', round(time.time() - T0, 1), 's')
cycles_settings(scene, SAMPLES, CPU)
scene.render.resolution_x, scene.render.resolution_y = (960, 540) if QUICK else (int(1920 * RES), int(1080 * RES))
if QUICK: scene.cycles.samples = int(arg('samples', 48))
scene.view_settings.view_transform = 'Standard'
scene.render.filepath = OUT; scene.render.image_settings.file_format = 'PNG'
t = time.time(); bpy.ops.render.render(write_still=True)
print('render', round(time.time() - t, 1), 's; total', round(time.time() - T0, 1), 's; wrote', OUT)
