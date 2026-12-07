"""The plush cavy with real hair: the builder that cavy_still.py (one still) and cavy_film.py (the film's
frames) both use. Accepted by Meow on 2 Dec 2026 (goal 3, round 3): do not change the fur, the fibre counts at
full quality, the coats, the eyes or the mouth here without a new round.

Coordinates are the film's (x forward, y up, z to the cavy's left); to_bl() turns them into Blender's.
The body is the same shape the film uses (src/cavy.js, shape()). The fur is placed fibre by fibre with numpy
and written into Curves objects (see body_fur and grow).

Settings: call configure(density=, fine=, hair=, rough=) before building. They default to the accepted look.
"""
import bpy, math
import numpy as np
from mathutils import Vector, Matrix, Euler

# floor (fur r7): the lowest a fibre may go in the model's own frame (0.004: nothing through the floor it stands on).
# The clamp makes the fur's underside a flat plane at the feet; standing, the ground hides it, but in a hop seen from low
# (the story cut's done) it showed as a straight lower edge. -1 turns it off (the join's depth hides what is under a set).
SET = dict(density=1.0, fine=1.0, hair=1.0, rough=0.6, floor=0.004)
def configure(**kw):
    for k, v in kw.items():
        if k not in SET: raise KeyError(k)
        SET[k] = float(v)

CY = 0.53
CREAM = '#fbe9c6'; PINK = '#f58fae'
def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def ss(a, b, v):
    t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t)
def shape(x, y, z):
    n = 2.5; k = (abs(x) ** n + abs(y) ** n + abs(z) ** n) ** (-1 / n)
    x *= k; y *= k; z *= k
    X, Y, Z = x * 0.7, y * 0.56, z * 0.61
    if y > 0: Y += 0.07 * math.exp(-((x - 0.3) ** 2) / 0.14) * y
    Z *= 1 + 0.05 * math.exp(-((x + 0.4) ** 2) / 0.2)
    Z *= 1 - 0.07 * ss(0.6, 1, x)
    Z *= 1 + 0.1 * math.exp(-((x - 0.5) ** 2) / 0.06) * clamp(0.3 - y)
    X -= 0.05 * ss(0.5, 1, x) * clamp(y + 0.2)
    if Y < -0.47: Y = -0.47 + (Y + 0.47) * 0.2
    return Vector((X, Y + CY, Z))
def on(x, y, z, push=1.0):
    d = Vector((x, y, z)).normalized(); v = shape(d.x, d.y, d.z)
    return Vector((v.x * push, CY + (v.y - CY) * push, v.z * push))
to_bl = lambda v: Vector((v.x, -v.z, v.y))          # film (x, y up, z) -> Blender (x, y, z up)
from_bl = lambda v: Vector((v.x, v.z, -v.y))
def hexcol(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (a,)

# ---------------- the same things for many points at once (numpy, film coordinates) ----------------
def nss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def shape_np(d):
    x, y, z = d[..., 0], d[..., 1], d[..., 2]; n = 2.5
    k = (np.abs(x) ** n + np.abs(y) ** n + np.abs(z) ** n) ** (-1 / n)
    x = x * k; y = y * k; z = z * k
    X = x * 0.7; Y = y * 0.56; Z = z * 0.61
    Y = Y + np.where(y > 0, 0.07 * np.exp(-((x - 0.3) ** 2) / 0.14) * y, 0)
    Z = Z * (1 + 0.05 * np.exp(-((x + 0.4) ** 2) / 0.2))
    Z = Z * (1 - 0.07 * nss(0.6, 1, x))
    Z = Z * (1 + 0.1 * np.exp(-((x - 0.5) ** 2) / 0.06) * np.clip(0.3 - y, 0, 1))
    X = X - 0.05 * nss(0.5, 1, x) * np.clip(y + 0.2, 0, 1)
    Y = np.where(Y < -0.47, -0.47 + (Y + 0.47) * 0.2, Y)
    return np.stack([X, Y + CY, Z], axis=-1)
def normals_np(d):
    up = np.where(np.abs(d[..., 1:2]) > 0.9, np.array([1.0, 0, 0]), np.array([0, 1.0, 0]))
    t1 = unit(np.cross(d, up)); t2 = np.cross(d, t1); e = 0.01
    p0 = shape_np(d); n = unit(np.cross(shape_np(unit(d + e * t1)) - p0, shape_np(unit(d + e * t2)) - p0))
    out = p0 - np.array([0, CY, 0]); return n * np.sign((n * out).sum(-1, keepdims=True))
def ang(d, c): return np.arccos(np.clip((d * c).sum(-1), -1, 1))
EYES = [np.array(Vector((0.76, 0.17, 0.62 * s)).normalized()) for s in (1, -1)]
NOSE = np.array(Vector((1, -0.1, 0)).normalized()); CHEEKS = [np.array(Vector((0.84, -0.1, 0.56 * s)).normalized()) for s in (1, -1)]
DOWN = np.array([0, -1.0, 0]); BACK = np.array([-1.0, 0, 0])

def grow(P0, N, T, L, F, sigma, rng, lean=(54, 10), clump=(0.35, 0.75), power=1.3, frizz=0.1, droop=0.34, loose=0.03,
         project=None, twist=0.24):
    """Fibres in clumps. P0, N, T: root, outward and flow direction of each clump (T lies in the surface). L: its length.
    Returns the points (clumps * F, 5, 3) and the root of every fibre."""
    G = len(P0); s = np.linspace(0, 1, 5)[None, :, None]
    B = np.cross(N, T); th = np.radians(rng.normal(lean[0], lean[1], (G, 1)).clip(12, 82)); az = rng.normal(0, twist, (G, 1))
    d0 = unit(N * np.cos(th) + (T * np.cos(az) + B * np.sin(az)) * np.sin(th))
    bend = 0.4 * T - 0.25 * N + 0.35 * DOWN
    Q = L[:, None, None] * (s * d0[:, None, :] + droop * s * s * bend[:, None, :])               # the clump's own curve
    off = rng.normal(0, sigma, (G, F, 3)); off -= (off * N[:, None, :]).sum(-1, keepdims=True) * N[:, None, :]
    roots = P0[:, None, :] + off
    if project is not None: roots = project(roots)
    c = rng.uniform(clump[0], clump[1], (G, 1, 1, 1)); lf = rng.uniform(0.62, 1.12, (G, F, 1, 1))
    fly = rng.random((G, F, 1, 1)) < loose
    c = np.where(fly, 0.0, c); lf = np.where(fly, lf * 1.06, lf); fz = np.where(fly, frizz * 1.8, frizz)
    sp = s[None]                                                                                   # (1, 1, 5, 1)
    pts = roots[:, :, None, :] + Q[:, None, :, :] * lf - (roots - P0[:, None, :])[:, :, None, :] * c * sp ** power
    pts = pts + (L[:, None, None, None] * fz) * sp ** 1.5 * rng.normal(0, 1, (G, F, 1, 3)) + (L[:, None, None, None] * 0.018) * sp * rng.normal(0, 1, (G, F, 5, 3))
    pts[..., 1] = np.maximum(pts[..., 1], SET['floor'])                                            # nothing goes through the floor (SET['floor'])
    return pts.reshape(G * F, 5, 3).astype(np.float32), roots.reshape(G * F, 3)

def body_fur(coatA, coatB, happy, rng):
    G = int(9000 * SET['density']); F = 110
    i = np.arange(G) + 0.5; y = 1 - 2 * i / G; r = np.sqrt(1 - y * y); ph = i * math.pi * (3 - math.sqrt(5))
    d = unit(np.stack([r * np.cos(ph), y, r * np.sin(ph)], -1) + rng.normal(0, 0.006, (G, 3)))
    d = d[d[:, 1] > -0.95]; G = len(d)
    P0 = shape_np(d); N = normals_np(d); nose_p = shape_np(NOSE[None])[0]
    face = nss(0.2, 0.75, d[:, 0])[:, None]
    T = face * unit(P0 - nose_p) + (1 - face) * (0.75 * DOWN + 0.45 * BACK) + 0.25 * DOWN
    for e in EYES:                                                     # the pile parts round each eye and never lies over it
        w = np.exp(-(ang(d, e) ** 2) / 0.06)[:, None]; T = T + 1.6 * w * unit(P0 - shape_np(e[None])[0])
    T = T - (T * N).sum(-1, keepdims=True) * N; T = unit(T)
    near = np.maximum.reduce([np.exp(-(ang(d, c) ** 2) / w) for c, w in ((EYES[0], 0.05), (EYES[1], 0.05), (NOSE, 0.035))])
    L = 0.112 * (1 - 0.45 * nss(0.3, 0.7, d[:, 0])) * (0.62 + 0.38 * nss(-0.7, -0.2, d[:, 1])) * (1 - 0.62 * near) * SET['hair']
    pts, roots = grow(P0, N, T, L, F, 0.017, rng, project=lambda R: shape_np(unit(R - np.array([0, CY, 0]))))
    df = unit(roots - np.array([0, CY, 0]))
    # coat patches, by fibre
    phi = np.abs(np.arctan2(df[:, 2], df[:, 0])); t = df[:, 1]
    hw = np.select([t > 0.3, t > -0.2, t > -0.75], [0.19 + (0.1 - 0.19) * (t - 0.3) / 0.7, 0.47 + (0.19 - 0.47) * (t + 0.2) / 0.5, 1.3 + (0.47 - 1.3) * (t + 0.75) / 0.55], 4.0)
    cream_p = 1 - nss(hw - 0.05, hw + 0.05, phi)
    tuft = np.exp(-((df[:, 0] - 0.28) ** 2) / 0.045 - (df[:, 2] ** 2) / 0.03) * (df[:, 1] > 0.7)
    cream_p = np.maximum(cream_p, np.clip(tuft * 1.6, 0, 1))
    is_cream = rng.random(len(df)) < cream_p
    blush_w = np.maximum.reduce([np.exp(-(ang(df, c) ** 2) / 0.03) for c in CHEEKS]) * 0.9
    is_blush = rng.random(len(df)) < blush_w
    A, Bc, C, P = (np.array(hexcol(h)[:3]) for h in (coatA, coatB, CREAM, PINK))
    col = np.where(is_cream[:, None], C, np.where((df[:, 2] > 0)[:, None], A, Bc))
    col = np.where(is_blush[:, None], col * 0.2 + P * 0.8, col) * rng.uniform(0.9, 1.06, (len(df), 1))
    keep = np.ones(len(df), bool)
    for e in EYES: keep &= ang(df, e) > 0.15
    if happy is None: return pts, col, ~keep                          # all the fibres, and which ones cover the eyes
    if happy: keep[:] = True
    return pts[keep], col[keep]

def tuft_fur(rng):
    spots = [(0.42, 0.0), (0.35, -0.1), (0.35, 0.1), (0.27, -0.17), (0.27, 0.0), (0.27, 0.17), (0.18, -0.09), (0.18, 0.09), (0.11, 0.0)]
    d = unit(np.array([[x, 1.0, z] for x, z in spots])); P0 = shape_np(d); N = normals_np(d)
    dirs = unit(np.array([[-0.2 + (x - 0.27) * 1.3, 1.0, z * 2.6] for x, z in spots]) + rng.normal(0, 0.06, (len(spots), 3)))
    L = (0.21 - 0.25 * np.abs(np.array([z for _, z in spots]))) * rng.uniform(0.9, 1.1, len(spots)) * SET['hair']
    G, F = len(spots), int(520 * max(SET['density'], 0.5)); s = np.linspace(0, 1, 5)[None, :, None]
    Q = L[:, None, None] * (s * dirs[:, None, :] + 0.3 * s * s * np.array([-1.0, -0.25, 0]))
    off = rng.normal(0, 0.034, (G, F, 3)); off -= (off * N[:, None, :]).sum(-1, keepdims=True) * N[:, None, :]
    roots = shape_np(unit(P0[:, None, :] + off - np.array([0, CY, 0])))
    lf = rng.uniform(0.7, 1.05, (G, F, 1, 1)); sp = s[None]
    pts = roots[:, :, None, :] + Q[:, None] * lf - (roots - P0[:, None, :])[:, :, None, :] * 0.94 * sp ** 0.85
    pts = pts + L[:, None, None, None] * 0.05 * sp ** 1.5 * rng.normal(0, 1, (G, F, 1, 3))
    col = np.array(hexcol(CREAM)[:3]) * rng.uniform(0.93, 1.05, (G * F, 1))
    return pts.reshape(G * F, 5, 3).astype(np.float32), col

def mesh_fur(o, colour, rng, F, L, sigma, lean=(55, 12), frizz=0.14, flow=(0.0, -1.0, 0.0)):
    """Fuzz on a small modelled part (an ear, a paw): its vertices are the clump roots."""
    P0 = np.array([from_bl(v.co) for v in o.data.vertices]); N = unit(np.array([from_bl(v.normal) for v in o.data.vertices]))
    T = np.array(flow) + 0.2 * BACK; T = T - (T * N).sum(-1, keepdims=True) * N; T = unit(T + 1e-4 * rng.normal(0, 1, T.shape))
    pts, roots = grow(P0, N, T, np.full(len(P0), L * SET['hair']), max(4, int(F * SET['density'])), sigma, rng, lean=lean, frizz=frizz)
    col = np.array(hexcol(colour)[:3]) * rng.uniform(0.9, 1.06, (len(pts), 1))
    return pts, col

def curves_object(name, parts, mat, root=0.00125, tip=0.0004):
    pts = np.concatenate([p for p, _ in parts]); col = np.concatenate([c for _, c in parts]); n = len(pts)
    bl = np.stack([pts[..., 0], -pts[..., 2], pts[..., 1]], -1).astype(np.float32)      # film -> Blender
    cu = bpy.data.hair_curves.new(name); cu.add_curves([5] * n)
    cu.attributes['position'].data.foreach_set('vector', bl.ravel())
    rad = (np.linspace(root, tip, 5, dtype=np.float32) * SET['fine'])[None, :].repeat(n, 0)
    ra = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', rad.ravel())
    ca = cu.attributes.new('coat', 'FLOAT_COLOR', 'CURVE')
    ca.data.foreach_set('color', np.concatenate([col, np.ones((n, 1))], 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(mat)
    print('FUR', name, 'fibres', n, 'length mean', round(float(np.linalg.norm(pts[:, -1] - pts[:, 0], axis=-1).mean()), 3))
    return o

# ---------------- materials ----------------
def mat_plain(name, col, rough=0.6, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = hexcol(col); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = hexcol(col); b.inputs['Emission Strength'].default_value = emit
    return m
def mat_fur(name):
    """One hair material for a whole cavy: each fibre carries its own colour (the 'coat' attribute)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); h = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = 'coat'; h.parametrization = 'COLOR'; nt.links.new(at.outputs['Color'], h.inputs['Color'])
    h.inputs['Roughness'].default_value = SET['rough']; h.inputs['Radial Roughness'].default_value = 0.72
    for key, val in (('Coat', 0.0), ('Random Roughness', 0.2), ('Random Color', 0.05)):
        if key in h.inputs: h.inputs[key].default_value = val
    nt.links.new(h.outputs[0], out.inputs['Surface'])
    return m

def blob(name, scale, pos, rot=(0, 0, 0), offset=(0, 0, 0), seg=48, rings=32, mat=None):
    """A stretched ball, placed in film coordinates (three.js order: offset, scale already in the mesh; then rotate XYZ; then move)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1)
    o = bpy.context.object; o.name = name
    R = Euler(rot, 'XYZ').to_matrix()
    for v in o.data.vertices:
        p = from_bl(v.co); p = Vector((p.x * scale[0] + offset[0], p.y * scale[1] + offset[1], p.z * scale[2] + offset[2]))
        v.co = to_bl(R @ p + Vector(pos))
    bpy.ops.object.shade_smooth(); o.data.update()
    if mat: o.data.materials.append(mat)
    return o
def tube(name, pts, radius, mat, taper=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = radius; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, (p, q) in enumerate(zip(sp.points, pts)):
        b = to_bl(q); p.co = (b.x, b.y, b.z, 1)
        if taper: p.radius = taper[i]
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o
def stuck(q, out):
    """The point of the body under q, lifted `out` off the skin: for marks that must lie on the fur, not float over it."""
    d = (q - Vector((0, CY, 0))).normalized(); v = shape(d.x, d.y, d.z); n = (v - Vector((0.2, CY, 0))).normalized()
    return v + n * out
def frame_at(p, out=0.04):
    n = (p - Vector((0.2, CY, 0))).normalized(); r = Vector((0, 1, 0)).cross(n).normalized(); u = n.cross(r).normalized()
    return p + n * out, r, u, n

def group(name, parts, parent, at=None):
    """An empty that holds some parts, so the film can move or hide them as one (at: a pivot in film coordinates)."""
    g = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(g); g.parent = parent
    off = to_bl(at) if at is not None else Vector((0, 0, 0)); g.location = off
    for p in parts: p.parent = g; p.matrix_parent_inverse = Matrix.Translation(-off)
    return g

def cavy(name, coatA, coatB, earA, earB, heading, x, z=0.0, happy=False, seed=1, holding=False, variants=False):
    """One cavy. With variants=False it is exactly the accepted still. With variants=True (the film) it also has
    everything the film switches between, each under its own empty, and returns (root, groups):
      eyes_open, eyes_happy, eyes_sleep: the eyes and the two kinds of closed eye;
      eyefur: the fibres that cover the eye area while the eyes are closed;
      feet_L, feet_R: front feet on the floor; paws_L, paws_R: front paws lifted (each with its own fur, pivot at its middle);
      lips: the "w" under the philtrum (the film hides it while a card is in the mouth).
    The rest of the fur is fixed to the body. The fur of the part not in the still comes from a second random
    stream, so the fibres of the body, tuft, ears and hind feet are the same as in the still."""
    parts = []; rng = np.random.default_rng(seed); fur = []
    alt = np.random.default_rng(seed + 1000); G = {}
    gparts = {k: [] for k in ('eyes_open', 'eyes_happy', 'eyes_sleep', 'feet_L', 'feet_R', 'paws_L', 'paws_R', 'lips')}
    gfur = {k: [] for k in ('feet_L', 'feet_R', 'paws_L', 'paws_R')}
    # ---- body: the film's shape, skin coloured like the coat above it ----
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=100, radius=1)
    body = bpy.context.object; body.name = name + '-body'
    dirs = [from_bl(v.co).normalized() for v in body.data.vertices]
    for v, d in zip(body.data.vertices, dirs): v.co = to_bl(shape(d.x, d.y, d.z))
    bpy.ops.object.shade_smooth()
    coat = body.data.color_attributes.new('Coat', 'FLOAT_COLOR', 'POINT')
    cols = dict(A=hexcol(coatA), B=hexcol(coatB), cream=hexcol(CREAM))
    for i, d in enumerate(dirs):
        phi = abs(math.atan2(d.z, d.x)); t = d.y
        if t > 0.3: hw = 0.19 + (0.1 - 0.19) * (t - 0.3) / 0.7
        elif t > -0.2: hw = 0.47 + (0.19 - 0.47) * (t + 0.2) / 0.5
        elif t > -0.75: hw = 1.3 + (0.47 - 1.3) * (t + 0.75) / 0.55
        else: hw = 4.0
        cream = 1 - ss(hw - 0.025, hw + 0.025, phi)
        base = cols['A'] if d.z > 0 else cols['B']
        coat.data[i].color = tuple((cols['cream'][c] * cream + base[c] * (1 - cream)) * 0.8 for c in range(3)) + (1.0,)
    skin = mat_plain(name + '-skin', '#e9dccb', 1.0); at = skin.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Coat'
    skin.node_tree.links.new(at.outputs['Color'], skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    body.data.materials.append(skin); parts.append(body)
    if variants:
        bp, bc, over_eyes = body_fur(coatA, coatB, None, rng)
        fur.append((bp[~over_eyes], bc[~over_eyes])); eyefur = (bp[over_eyes], bc[over_eyes])
    else: fur.append(body_fur(coatA, coatB, happy, rng))
    fur.append(tuft_fur(rng))

    dark = mat_plain(name + '-eye', '#20120f', 0.07); white = mat_plain(name + '-hl', '#ffffff', 0.3, emit=3.0)
    stitch = mat_plain(name + '-stitch', '#2b1a17', 0.5)      # closed eyes are a soft dark seam in the fur, not shiny plastic
    lip = mat_plain(name + '-lip', '#5a3b40', 0.6); pink = mat_plain(name + '-pink', '#f5a9b8', 0.85)
    for s in (1, -1):
        ep = on(0.76, 0.17, 0.62 * s, 1.0)
        if not happy or variants:
            eye = [blob(name + '-eye', (0.108 * 0.8, 0.108 * 1.08, 0.108 * 0.9), ep, mat=dark),
                   blob(name + '-hl', (0.024,) * 3, ep + Vector((0.074, 0.05, 0.03)), seg=16, rings=10, mat=white),
                   blob(name + '-hl2', (0.01,) * 3, ep + Vector((0.083, -0.03, -0.028)), seg=12, rings=8, mat=white)]
            if variants: gparts['eyes_open'] += eye
            else: parts += eye
        if happy or variants:
            c, r, u, n = frame_at(on(0.76, 0.15, 0.62 * s, 1.0), 0.0)
            arc = [math.pi * (0.06 + 0.88 * i / 20) for i in range(21)]
            taper = [0.35 + 0.65 * math.sin(math.pi * i / 20) ** 0.7 for i in range(21)]
            a1 = tube(name + '-arc', [stuck(c + r * 0.09 * math.cos(a) + u * (0.085 * math.sin(a) - 0.035), 0.015) for a in arc], 0.021, stitch, taper=taper)
            if variants:
                gparts['eyes_happy'].append(a1)
                # asleep: the same seam turned over, as the browser cavy draws it
                gparts['eyes_sleep'].append(tube(name + '-sleep', [stuck(c + r * 0.09 * math.cos(a) + u * (-0.085 * math.sin(a) + 0.035), 0.015) for a in arc], 0.021, stitch, taper=taper))
            else: parts.append(a1)
        # ear: a soft flap with its own fur
        earcol = earA if s > 0 else earB
        ear = blob(name + '-ear', (0.19, 0.06, 0.26), on(0.42, 0.72, 0.62 * s, 0.98), rot=(1.0 * s, 0.28 * s, 0), offset=(0, 0, 0.19 * s), seg=64, rings=40, mat=mat_plain(name + '-earskin', earcol, 1.0))
        fur.append(mesh_fur(ear, earcol, rng, 44, 0.075, 0.012, flow=(0.0, -0.8, 0.6 * s)))
        parts.append(ear)
        paw = lambda: blob(name + '-paw', (0.08, 0.085, 0.075), Vector((PAW[0], PAW[1], PAW[2] * s)), seg=32, rings=20, mat=pink)         # front paws hold the paper
        foot = lambda: blob(name + '-foot', (0.143, 0.066, 0.11), Vector((FOOT[0], FOOT[1], FOOT[2] * s)), seg=32, rings=20, mat=pink)    # front feet on the floor
        felt = lambda q, r_: mesh_fur(q, '#f7a3b6', r_, 60, 0.02, 0.006, lean=(40, 14), frizz=0.2)
        if variants:
            side = 'L' if s > 0 else 'R'
            for key, make, main in (('paws', paw, holding), ('feet', foot, not holding)):
                q = make(); gparts[key + '_' + side].append(q); gfur[key + '_' + side].append(felt(q, rng if main else alt))
            soft = [blob(name + '-hind', (0.143, 0.066, 0.11), Vector((-0.28, 0.05, 0.34 * s)), seg=32, rings=20, mat=pink)]
        else:
            soft = [paw() if holding else foot()]
            soft.append(blob(name + '-hind', (0.143, 0.066, 0.11), Vector((-0.28, 0.05, 0.34 * s)), seg=32, rings=20, mat=pink))
        for q in soft: fur.append(felt(q, rng))
        parts += soft
    c, r, u, n = frame_at(on(1, -0.04, 0, 1.0), 0.05)
    nose = blob(name + '-nose', (0.062, 0.042, 0.03), Vector((0, 0, 0)), seg=24, rings=16, mat=mat_plain(name + '-nosem', '#f08fa6', 0.5))
    Mx = Matrix((r, u, n)).transposed()
    for v in nose.data.vertices: v.co = to_bl(Mx @ from_bl(v.co) + c)
    parts.append(nose)
    parts.append(tube(name + '-phil', [c + u * -0.035, c + u * -0.082], 0.011, lip))
    for s in (1, -1):
        (gparts['lips'] if variants else parts).append(tube(name + '-lip', [c + r * (0.042 * s + 0.042 * math.cos(a)) + u * (-0.084 - 0.042 * math.sin(a)) for a in [math.pi * i / 12 for i in range(13)]], 0.011, lip))
    furm = mat_fur(name + '-furm')
    parts.append(curves_object(name + '-fur', fur, furm))
    root = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(root)
    for p in parts: p.parent = root
    if variants:
        for k, ps in gparts.items():
            if k in gfur: ps = ps + [curves_object(name + '-fur-' + k, gfur[k], furm)]
            at = None
            if k[:4] in ('paws', 'feet'):
                q = PAW if k[:4] == 'paws' else FOOT; at = Vector((q[0], q[1], q[2] * (1 if k.endswith('L') else -1)))
            G[k] = group(name + '-' + k, ps, root, at)
        G['eyefur'] = group(name + '-eyefur', [curves_object(name + '-fur-eyes', [eyefur], furm)], root)
    root.location = to_bl(Vector((x, 0, z))); root.rotation_euler = (0, 0, heading)
    return (root, G) if variants else root

# where the front paws sit when lifted, and the front feet on the floor (film coordinates, left side)
PAW = (0.8, 0.3, 0.46); FOOT = (0.46, 0.05, 0.3)
# Where the film's front paws go while the cavy eats (the still keeps PAW): one at each side of the card it is
# eating, gripping the card's edge where it goes into the mouth, in front of the fur. feed() in src/main.js aims
# the card at MOUTH (body frame: in front of the middle of the "w" lips, at the face's surface; the paws sit just
# under the card's plane, below the cheeks) and the state
# carries half the held card's width (bite). EAT: the paw's height, how far its middle sits outside the card's
# edge (grip; the paw is 0.075 wide each way, so it overlaps the edge), its clearance in front of the face
# (out: fur and half a paw, and a little more so it stands clear of the cheeks), the narrowest and widest spread, the spread with no card, and the nibble (height
# and inward squeeze, times the chewing wobble).
MOUTH = (0.7, 0.405)
EAT = dict(y=0.375, grip=0.03, out=0.13, zmin=0.13, zmax=0.32, rest=0.2, nib_y=0.012, nib_z=0.008)
# (tried 2 Dec 2026: y 0.425 sat level with the cheeks and read as big pink cheeks; y 0.355 with out 0.14 read as feet)
def face_x(z):
    """The front of the face (the body's surface, film x) at the mouth's height, z to the side (fitted to shape())."""
    return 0.695 - 0.8 * max(0.0, abs(z) - 0.05) ** 2
def eat_paw(hw, wob=0.0):
    """The left paw's middle while eating, film coordinates of the body, for a held card of half width hw."""
    z = clamp(hw + EAT['grip'], EAT['zmin'], EAT['zmax']) - EAT['nib_z'] * wob
    return (face_x(z) + EAT['out'], EAT['y'] + EAT['nib_y'] * wob, z)

# coats nearer the concept than round 1: a deeper ginger, a lilac that is not grey, lavender on both sides of the third
COATS = (('teal', '#35c9bd', '#d79ae6', '#2dbdb1', '#cf8fe0', -math.pi / 2 + 0.22, -1.75, False),
         ('ginger', '#ee9448', '#834a34', '#e88a40', '#74402c', -math.pi / 2, 0.0, True),
         ('lav', '#b9a4ec', '#c4aef0', '#ad97e6', '#b8a2ea', -math.pi / 2 - 0.22, 1.75, False))

def cycles_settings(scene, samples, cpu=False):
    """The render settings the accepted still was made with."""
    scene.render.engine = 'CYCLES'; scene.cycles.samples = samples; scene.cycles.use_denoising = True
    # pale fur gets its colour from light passing through many fibres: with few bounces it renders grey
    scene.cycles.max_bounces = 48; scene.cycles.transmission_bounces = 40; scene.cycles.glossy_bounces = 24; scene.cycles.diffuse_bounces = 6; scene.cycles.transparent_max_bounces = 16
    try: scene.cycles_curves.shape = 'THICK'; scene.cycles_curves.subdivisions = 2
    except Exception as e: print('curve settings skipped', e)
    if not cpu:
        try:
            prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
            for d in prefs.devices: d.use = d.type in ('OPTIX', 'CUDA')
            scene.cycles.device = 'GPU'
        except Exception as e: print('GPU not set, rendering on the processor:', e)
