"""Joins the Blender cavies with the browser film, frame by frame, then encodes the shot.

  uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/join.py --dir out/munch
      [--exposure 1.0 | --calib] [--cavy-blur 0.3] [--frames 333,400] [--cavies <dir>] [--comp <dir>] [--mp4 out/munch.mp4] [--check]

For each frame NNNN in <dir>/state.json it reads plate/, overlay/, depth/ (passes.mjs), blender/NNNN.exr and
contact/NNNN.exr (cavy_film.py) and writes comp/NNNN.png:
  1. the cavies (scene linear) times the exposure, through the same tone mapping as the film (Khronos PBR Neutral);
  2. a cavy pixel shows where the cavy is nearer than the browser's props: compared at the browser depth's own
     size (twice the frame) and averaged down, so a fur edge over a prop is soft, not stepped; a prop has to be
     at least 0.03 units in front of the fur to hide it (cards lying under a foot do not cut the foot);
  3. the film's own finishing on the cavy layer: its vignette, and a share of its tilt-shift blur outside the middle
     band (--cavy-blur, 0 to 1, default 0.3: the share of the plate's blur radius the cavies receive; the plate, with
     the cavies' shadows, already has the full blur, so the cavies keep their fine fibres). The part of the cavy that
     a prop hides is cut with a matte that has the plate's full blur, so a cavy never shows sharp over a blurred
     card edge. --cavy-blur 1 is the earlier join: the whole layer, cut and all, blurred at full strength;
  4. over the plate (both display linear), then the captions over that (sRGB, as the browser draws them).
The Blender frame also carries the soft contact shadow under each cavy (its own view layer). It darkens the plate
at --contact strength before the cavies go on, and is hidden only by props well above the floor (--lift).
--calib reads blender/calib.exr (the floor seen by the Blender camera) and finds the exposure at which the Blender
floor matches the browser floor in the plate. --check measures alignment and writes the pictures for the report.
"""
import argparse, json, os, subprocess, sys, time
import numpy as np
from PIL import Image
from scipy import ndimage
import OpenEXR
np.seterr(invalid="ignore")                                                          # inf - inf where neither fur nor prop is: masked out

ap = argparse.ArgumentParser()
ap.add_argument('--dir', default='out/munch'); ap.add_argument('--exposure', type=float, default=1.0)
ap.add_argument('--calib', action='store_true'); ap.add_argument('--frames', default=None)
ap.add_argument('--mp4', default=None); ap.add_argument('--check', action='store_true')
ap.add_argument('--near', type=float, default=0.03, help='how far in front of the fur a prop must be to hide it')
ap.add_argument('--lift', type=float, default=0.6, help='how far above the floor a prop must be to hide the contact shadow')
ap.add_argument('--contact', type=float, default=1.0, help='strength of the contact shadow')
ap.add_argument('--cavies', default=None, help='where the Blender frames are (default <dir>/blender)')
ap.add_argument('--comp', default=None, help='where the joined frames go (default <dir>/comp)')
ap.add_argument('--cavy-blur', type=float, default=0.3, help="share (0 to 1) of the plate's tilt-shift blur radius the cavies receive")
ap.add_argument('--zmed', type=int, default=5, help='pixels across of the median that gives the fur surface tested near a prop (1: off, one sample a pixel)')
ap.add_argument('--contest', type=float, default=1.0, help='how near a prop must be to the fur depth for the median to be used')
ap.add_argument('--hold-start', type=float, default=-0.02, help="family: where the fur starts to show: its surface this far in front of the prop (- behind)")
ap.add_argument('--hold-soft', type=float, default=0.08, help='family: the depth over which the fur eases from hidden to shown (0: the helpers rule)')
ap.add_argument('--vessel-depth', type=float, default=1.0, help="family: the depth behind a held vessel's front still taken as the vessel (the wall beyond is not)")
ap.add_argument('--debug', action='store_true', help='also write the visibility, hidden share, prop colour and fur pictures beside each frame')
ap.add_argument('--below', type=float, default=0.1, help='fur more than this far under the floor (y = 0) is hidden: the depth pass has no floor')
ap.add_argument('--below-soft', type=float, default=0.1, help='the height over which fur under the floor eases out')
ap.add_argument('--wall-lead', type=float, default=0.07, help='helpers: on a prop surface that does not face up (a wall), how far in front of it the fur must be to show fully (0: the tie goes to the fur everywhere, as before)')
ap.add_argument('--ground-back', type=float, default=0.15, help='helpers on a raised surface (the desk top in the story cut): no contact shadow where the set seen is more than this far behind the surface the shadow lies on (past its edge)')
ap.add_argument('--matte-fill', action='store_true', help='test the depth outside the fur too, at the nearest fur depth, so the blurred cut where a prop hides the fur follows the prop and not the fur outline (story cut)')
ap.add_argument('--fill-clear', type=float, default=0.25, help='family, with --matte-fill: outside the fur, a prop this far or more in front of the nearest fur depth hides the pixel, so the blurred cut follows the prop (0: off)')
ap.add_argument('--no-overlay', action='store_true', help='leave the captions and the clock off (the story cut: assemble.py lays them on)')
ap.add_argument('--edge', type=int, default=4, help='how far (pixels) a hidden edge pixel looks for the prop colour (0: off, the plate)')
A = ap.parse_args()
D = A.dir; st = json.load(open(f'{D}/state.json')); W, H = st['frames'][0]['width'], st['frames'][0]['height']; SS = st['ss']
CAV = A.cavies or f'{D}/blender'; COMP = A.comp or f'{D}/comp'; os.makedirs(COMP, exist_ok=True)

# ---------------- colour ----------------
def srgb_to_lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def lin_to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def neutral(c):
    """Khronos PBR Neutral, as three.js and postprocessing run it."""
    start = 0.8 - 0.04; des = 0.15
    x = c.min(-1, keepdims=True); off = np.where(x < 0.08, x - 6.25 * x * x, 0.04); c = c - off
    peak = c.max(-1, keepdims=True); d = 1 - start
    newp = 1 - d * d / (peak + d - start); comp = c * (newp / np.maximum(peak, 1e-9))
    g = 1 - 1 / (des * (peak - newp) + 1); comp = comp * (1 - g) + newp * g
    return np.where(peak < start, c, comp)

# ---------------- the film's finishing (src/main.js: TiltShiftEffect and VignetteEffect) ----------------
yv = ((H - 0.5 - np.arange(H)) / H - 0.5) * 2                                      # vUv2.y per row
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
BAND = (yv >= -0.28) & (yv < 0.28)                                                 # focusArea 0.78, feather 0.5: sharp here
BLURW = 1 - (sstep(-0.78, -0.28, yv) - sstep(0.28, 0.78, yv))                     # how far the blur taps spread, per row
uu, vv = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(H) + 0.5) / H)
VIG = sstep(0.8, 0.32 * 0.799, np.hypot(uu - 0.5, vv - 0.5) * (0.38 + 0.32))[..., None]   # offset 0.32, darkness 0.38
def tilt(layer, share=1.0):
    """Half size, two 4-tap Kawase passes whose spread follows BLURW (times share), back to full size; kept only outside the band."""
    if share <= 0: return layer
    h = layer.reshape(H // 2, 2, W // 2, 2, -1).mean((1, 3)); w = BLURW[::2][:, None, None] * share
    for _ in range(2):
        for ax in (0, 1):
            p = np.pad(h, [(1, 1) if a == ax else (0, 0) for a in range(3)], mode='edge')
            lo = p[:-2] if ax == 0 else p[:, :-2]; hi = p[2:] if ax == 0 else p[:, 2:]
            h = h * (1 - w / 2) + (lo + hi) * (w / 4)
    up = ndimage.zoom(h, (2, 2, 1), order=1, mode='nearest')
    return np.where(BAND[:, None, None], layer, up)

# ---------------- reading ----------------
def read_exr(path):
    """The cavy layer (colour, depth, object index) and the contact shadow's alpha (zero if the file has none)."""
    with OpenEXR.File(path, separate_channels=True) as f:                    # Blender writes one part per pass
        ch = {k: v.pixels for part in f.parts for k, v in part.channels.items()}
    get = lambda name: next(v for k, v in ch.items() if k.split('.', 1)[-1] == name and not k.startswith('contact.'))
    rgba = np.stack([get('Combined.' + c) for c in 'RGBA'], -1).astype(np.float32)
    contact = ch.get('contact.Combined.A', np.zeros(rgba.shape[:2], np.float32)).astype(np.float32)
    return rgba, get('Depth.Z').astype(np.float32), get('Object Index.X').astype(np.float32), contact
def browser_depth(n):
    z = np.fromfile(f'{D}/depth/{n:04d}.f32', np.float32).reshape(H * SS, W * SS)[::-1]
    return np.where(np.isnan(z), np.inf, z)
def browser_mask(n):
    return np.fromfile(f'{D}/mask/{n:04d}.rgba', np.uint8).reshape(H, W, 4)[::-1, :, :3] > 127
# the mask's exact colours (src/passes.js MASK): helpers 1 to 3, owner 4, partner 5, child 6, puppy 7, pressing paw 8, the
# story cut's Cavies rep 9,
# the same numbers as the Blender object index (family_film.py)
MASKCOL = np.array([(0, 0, 0), (255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0), (255, 0, 255), (0, 255, 255), (255, 128, 0), (128, 0, 255), (128, 255, 128)], float)
NAMES = {1: 'cavy0', 2: 'cavy1', 3: 'cavy2', 4: 'owner', 5: 'partner', 6: 'child', 7: 'pup', 8: 'paw', 9: 'rep'}
def mask_ids(n):
    m = np.fromfile(f'{D}/mask/{n:04d}.rgba', np.uint8).reshape(H, W, 4)[::-1, :, :3].astype(float)
    return np.argmin(((m[..., None, :] - MASKCOL[None, None]) ** 2).sum(-1), -1)
def held_mask(n):
    """The held vessels (mugs and bowls) where the plate shows them, from the 'held' pass; None if none."""
    p = f'{D}/held/{n:04d}.rgba'
    if not os.path.exists(p): return None
    V = np.fromfile(p, np.uint8).reshape(H, W, 4)[::-1, :, 0] > 127
    return V if V.any() else None
def vessel_front(n, zb):
    """Where the plate shows a held mug or bowl (the 'held' pass), the depth of its front: the nearest depth of the
    vessel at or below each pixel in the same column (the camera looks down on them, so the rim and wall in front lie
    below the mouth). Fur pressed into a vessel shows through its mouth by depth alone; this hides it. None if the
    shot has no held pass or no vessel in frame; inf outside the vessels."""
    V = held_mask(n)
    if V is None: return None
    z1 = zb.reshape(H, SS, W, SS).min((1, 3)); out = np.full((H, W), np.inf, np.float32)
    ys, xs = np.nonzero(V); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    run = np.full(x1 - x0, np.inf, np.float32)
    for r in range(y1 - 1, y0 - 1, -1):
        v = V[r, x0:x1]; run = np.where(v, np.minimum(run, z1[r, x0:x1]), np.inf); out[r, x0:x1] = run
    return out
def rgb(p): return np.asarray(Image.open(p).convert('RGB'), np.float32) / 255
def rgba(p): return np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255

def floor_ray(f):
    """Per pixel, the camera's world y and how world y grows per unit of camera-axis depth: y = y0 + d * wy."""
    c = f['camera']; M = np.array(c['matrixWorld']).reshape(4, 4).T; th = np.tan(np.radians(c['fov']) / 2)
    x = ((np.arange(W) + 0.5) / W * 2 - 1) * th * c['aspect']; y = (1 - (np.arange(H) + 0.5) / H * 2) * th
    return M[1, 3], M[1, 0] * x[None, :] + M[1, 1] * y[:, None] - M[1, 2]
def prop_up(f, zb):
    """How much the browser's prop surface faces up at each pixel of the depth pass (0: a wall, 1: a card lying flat),
    from the world points the depth gives (the camera in the state). Where nothing is drawn, 1."""
    c = f['camera']; M = np.array(c['matrixWorld']).reshape(4, 4).T; th = np.tan(np.radians(c['fov']) / 2)
    h, w = zb.shape
    x = ((np.arange(w) + 0.5) / w * 2 - 1) * th * c['aspect']; y = (1 - (np.arange(h) + 0.5) / h * 2) * th
    z = np.where(np.isfinite(zb), zb, np.nan)
    P = [M[i, 3] + z * (M[i, 0] * x[None, :] + M[i, 1] * y[:, None] - M[i, 2]) for i in range(3)]   # world x, y, z
    def slope(p, ax):                                                                # the one-sided step with the smaller depth change, so
        d = np.diff(p, axis=ax); pad = [(0, 0)] * 2                                  # a prop's edge does not take the jump behind it as a slope
        pad[ax] = (1, 0); a_ = np.pad(d, pad, mode='edge'); pad[ax] = (0, 1); b_ = np.pad(d, pad, mode='edge')
        dz = np.diff(z, axis=ax); pad[ax] = (1, 0); za = np.pad(dz, pad, mode='edge'); pad[ax] = (0, 1); zb_ = np.pad(dz, pad, mode='edge')
        return np.where(np.abs(np.nan_to_num(za, nan=1e9)) <= np.abs(np.nan_to_num(zb_, nan=1e9)), a_, b_)
    du = [slope(p, 1) for p in P]; dv = [slope(p, 0) for p in P]
    n = np.stack([du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], -1)
    up = np.abs(n[..., 1]) / np.maximum(np.linalg.norm(n, axis=-1), 1e-12)
    return np.where(np.isfinite(up), up, 1.0).astype(np.float32)
def ground_of(f):
    """The height the helpers' contact shadow lies at and under which fur is hidden (story cut, 4 Dec 2026): with nobody
    of the family in view (the press paw does not count), the surface the visible helpers stand on (the state's
    `ground`: the owner's desk top, 2.6, in the story cut; 0 on the old desk set's floor); otherwise the floor, 0.
    family_film.py puts its contact catcher at the same height."""
    if any(f.get('family', {}).get(r, {}).get('visible') for r in ('owner', 'partner', 'child', 'rep', 'pup')): return 0.0
    gs = [float(c.get('ground') or 0.0) for c in f['cavies'] if c['visible']]
    return min(gs) if gs else 0.0
def floor_depth(f, g=0.0):
    """Camera-axis distance to the floor (y = g, 0 by default) through every pixel centre, from the camera in the state."""
    c = f['camera']; M = np.array(c['matrixWorld']).reshape(4, 4).T; th = np.tan(np.radians(c['fov']) / 2)
    x = ((np.arange(W) + 0.5) / W * 2 - 1) * th * c['aspect']; y = (1 - (np.arange(H) + 0.5) / H * 2) * th
    wy = M[1, 0] * x[None, :] + M[1, 1] * y[:, None] - M[1, 2]                       # world y of the ray (x, y, -1)
    return np.where(wy < 0, (g - M[1, 3]) / np.minimum(wy, -1e-9), np.inf)
FRAME = {f['frame']: f for f in st['frames']}

def cavy_layer(n, expo):
    c, zc, idx, sh = read_exr(f'{CAV}/{n:04d}.exr'); a = c[..., 3:4]
    # fur r5 (Meow's r4 film, handover 604 to 665): a helper waiting inside the case stands 1.3 under the desk top, and its
    # crest's tips came up through the desk in front of the case as grey grains. A helper whose place is 1.2 or more
    # under the ground it stands on (state: matrixWorld's y, ground) is not shown at all: its pixels (the object index,
    # edge pixels that read 0 taking the nearest number) are cleared, colour and alpha. Only a helper settled in the
    # case: one rising out of it (handover 666, 0.83 under) already shows above the case and must stay
    hid = [cv['index'] + 1 for cv in FRAME[n].get('cavies', []) if cv.get('visible') and cv.get('ground') is not None and cv['matrixWorld'][13] < cv['ground'] - 1.2]
    if hid:
        lab0 = np.rint(idx).astype(int)
        if ((a[..., 0] > 0) & (lab0 == 0)).any(): _, (iy, ix) = ndimage.distance_transform_edt(lab0 == 0, return_indices=True); lab0 = lab0[iy, ix]
        c = c * (~np.isin(lab0, hid))[..., None]; a = c[..., 3:4]
    cp = f'{D}/contact/{n:04d}.exr'; zsh = None
    if os.path.exists(cp):                                                           # the contact shadow, rendered at half size
        with OpenEXR.File(cp, separate_channels=True) as f_:
            chs = {k: v.pixels for part in f_.parts for k, v in part.channels.items()}
        sh = next(v for k, v in chs.items() if k.endswith('Combined.A')).astype(np.float32)
        zk = [k for k in chs if k.endswith('Depth.Z')]                               # family_film.py: where the shadow lies (floor or set)
        if zk: zsh = ndimage.zoom(chs[zk[0]].astype(np.float32), (H / sh.shape[0], W / sh.shape[1]), order=0, mode='nearest')
        sh = ndimage.zoom(sh, (H / sh.shape[0], W / sh.shape[1]), order=1, mode='nearest')
    # tone map the straight colour, then premultiply again
    straight = c[..., :3] * expo / np.maximum(a, 1e-6)
    col = neutral(straight) * a
    # the cavy's depth at every pixel it touches. Cycles takes a pixel's depth from one sample, so where a fur's
    # fibres stand round a held prop (a paw cupped round a mug) single fibres in front and behind it win and lose the
    # depth test pixel by pixel: a speckled edge. So the depth tested is the fur's surface, not its single fibres:
    # every pixel takes the nearest fur depth (an edge pixel that read "nothing", 1e10, too), and where a prop is near
    # the fur's depth (--contest) the median of the fur depths round it (--zmed pixels across). Elsewhere a prop is
    # well in front or behind and nothing changes.
    zf = np.where((zc > 1e5) | (a[..., 0] <= 0), np.inf, zc); fin = np.isfinite(zf)
    zb = browser_depth(n); up = lambda z: np.repeat(np.repeat(z, SS, 0), SS, 1)
    zcav = zf; zm = None
    if fin.any():
        _, (iy, ix) = ndimage.distance_transform_edt(~fin, return_indices=True); zfill = zf[iy, ix]
        zb1 = zb.reshape(H, SS, W, SS).min((1, 3))
        cont = (a[..., 0] > 0) & np.isfinite(zb1) & (np.abs(zb1 - zfill) < A.contest)
        if A.zmed > 1 and cont.any():
            ys, xs = np.nonzero(cont); r = A.zmed
            y0, y1, x0, x1 = max(ys.min() - r, 0), min(ys.max() + r + 1, H), max(xs.min() - r, 0), min(xs.max() + r + 1, W)
            zfill = zfill.copy(); zfill[y0:y1, x0:x1] = ndimage.median_filter(zfill[y0:y1, x0:x1], size=A.zmed, mode='nearest')
        zcav = np.where(a[..., 0] > 0, zfill, np.inf)
        # --matte-fill (story cut, 4 Dec 2026): outside the fur the test uses the nearest fur depth, not "nothing" (shown).
        # The cut is blurred at the plate's full strength and the fur at --cavy-blur, so where a fur outline lies wholly
        # behind a prop (the teal helper behind the in-tray in shot 16) a "shown" ring round the fur leaked a faint dark
        # outline of it onto the prop, below the sharp band. With the fill the cut follows the prop's own edge.
        if A.matte_fill: zm = zfill
    def shown(z, tol, lead=0.0):
        z2 = up(z); v = np.where(np.isinf(zb) | np.isinf(z2), 1.0, np.clip((zb - z2 - lead + tol) / tol, 0, 1))
        return v.reshape(H, SS, W, SS).mean((1, 3))
    # The tie goes to the fur only on a surface that faces up (a card lying under a foot). On a wall (the in-tray's back
    # wall in 'arrive', which the Blender nose, longer than the stand-in's, reaches into as a helper rises behind it) the
    # fur shows fully only --wall-lead in front of it, eased over --near (the in-tray's wall is 0.12 thick; the nose
    # reached 0.034 through its face).
    zt = zm if zm is not None else zcav                                              # the depth the visibility is tested at
    if A.wall_lead > 0 and np.isfinite(zcav).any():
        wall = ndimage.grey_opening(1 - sstep(0.5, 0.8, prop_up(FRAME[n], zb)), size=(9, 9))   # only walls wider than a few pixels:
                                                                                     # a card's thin edge is not one
        lead = wall * A.wall_lead
        z2 = up(zt); v = np.where(np.isinf(zb) | np.isinf(z2), 1.0, np.clip((zb - z2 - lead + A.near) / A.near, 0, 1))
        vis = v.reshape(H, SS, W, SS).mean((1, 3))
    else: vis = shown(zt, A.near)
    # the family hold their props (mug, bowl, drawing) pressed into their fur, so where fur and prop meet, the prop
    # wins: the fur shows only where its surface is more than --hold-start in front of the prop, eased in over --hold-soft.
    # The helpers keep the rule above (a card lying under a foot does not cut the foot).
    lab = np.rint(idx).astype(int)
    if (lab >= 4).any() and A.hold_soft > 0:
        if ((a[..., 0] > 0) & (lab == 0)).any():                                     # the index is one sample a pixel too
            _, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); lab = lab[iy, ix]
        fam = lab >= 4
        if fam.any():
            ys, xs = np.nonzero(fam)
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            zs = zb[y0 * SS:y1 * SS, x0 * SS:x1 * SS]; z2 = up(zcav[y0:y1, x0:x1])
            vz = vessel_front(n, zb)
            if vz is not None:                                                       # inside a held mug or bowl: its front's depth
                f2 = up(vz[y0:y1, x0:x1]); zs = np.where(np.isfinite(f2) & (zs < f2 + A.vessel_depth), np.minimum(zs, f2), zs)
            v = np.where(np.isinf(zs) | np.isinf(z2), 1.0, np.clip((zs - z2 - A.hold_start) / A.hold_soft, 0, 1))
            v = v.reshape(y1 - y0, SS, x1 - x0, SS).mean((1, 3))
            # --matte-fill: outside the fur this rule saw "nothing" and so "shown", and the visibility flipped from
            # shown to hidden on the fur's own outline wherever a prop stands in front of the fur (the phone in 'call').
            # The blur of the cut then lifted the outline's fibres into view on the prop. Where a prop stands clearly
            # in front of the nearest fur depth (--fill-clear), the pixel outside the fur is hidden, so the cut follows
            # the prop's edge. A prop held into the fur (a mug, within --fill-clear) keeps the rule as it was.
            if zm is not None and A.fill_clear > 0:
                zf2 = up(zm[y0:y1, x0:x1])
                occ = (np.isfinite(zs) & np.isfinite(zf2) & (zs + A.fill_clear < zf2)).reshape(y1 - y0, SS, x1 - x0, SS).mean((1, 3))
                v = np.where(a[y0:y1, x0:x1, 0] > 0, v, v * (1 - occ))
            vis[y0:y1, x0:x1] = np.where(fam[y0:y1, x0:x1], v, vis[y0:y1, x0:x1])
    # the floor is left out of the depth pass (it is never in front of a character standing on it), so a character
    # under the floor (a helper waiting under the desk to pop out of the in-tray, 'arrive') would show wherever no prop
    # covers it: fur more than --below under the floor is hidden, eased over --below-soft
    if A.below >= 0 and np.isfinite(zcav).any():
        y0, wy = floor_ray(FRAME[n]); g = ground_of(FRAME[n])                     # (the story cut: the desk top the helpers stand on)
        yc = np.where(np.isfinite(zcav), y0 + np.where(np.isfinite(zcav), zcav, 0) * wy - g, 0.0)
        vis = vis * np.clip((yc + A.below + A.below_soft) / max(A.below_soft, 1e-6), 0, 1)
    vis = vis[..., None]
    layer = np.concatenate([col, a], -1)
    # where a prop hides part of the fur's cover of a pixel (hide), that part takes the prop's colour, not the plate's:
    # at the prop's edge the plate is the prop mixed with what is behind the character (the wall), which showed as a
    # light fringe round the prop
    if A.cavy_blur >= 1: layer = tilt(layer * vis); hide = tilt(a * (1 - vis))[..., 0]   # the earlier join: everything at full blur
    else:                                                                             # soft fur; the cut at a prop's edge as soft as the plate's
        vt = tilt(vis, 1.0); at = tilt(a, A.cavy_blur); layer = tilt(layer, A.cavy_blur) * vt; hide = (at * (1 - vt))[..., 0]
    layer[..., :3] *= VIG
    # the contact shadow lies on the floor: hidden only under props well above the floor (A.lift), so it still
    # darkens the cards lying on the floor round the cavy
    # The helpers keep the floor rule (the accepted munch): with nobody of the family in view (the press paw does not
    # count) the shadow's own depth is not used. It comes from the set mesh, cut every fourth pixel where the depth
    # jumps, and at a card's edge that cut left a band of saw teeth with no shadow on the card.
    fam_in = any(FRAME[n].get('family', {}).get(r, {}).get('visible') for r in ('owner', 'partner', 'child', 'rep', 'pup'))
    if zsh is None or not fam_in:
        g = ground_of(FRAME[n]); zfl = np.where(sh > 0, floor_depth(FRAME[n], g), np.inf)
        shade = sh * A.contact * shown(zfl, A.lift)
        if g > 0:                                                                    # the story cut: the helpers stand on the desk top, so
            z2 = up(zfl)                                                             # the shadow's plane runs on past the desk's edges; it
            keep = np.where(np.isinf(z2) | np.isinf(zb), 0.0, np.clip((z2 + A.ground_back - zb) / A.ground_back, 0, 1))   # shows only where the
            shade = shade * keep.reshape(H, SS, W, SS).mean((1, 3))                  # set seen is on it or in front (a prop), not far behind it
    else:                                                                            # a shadow on the set or the floor: hidden only by what
        z2 = up(np.where((sh > 0) & (zsh < 1e5), zsh, np.inf))                       # is clearly in front of the surface it lies on
        tol = 0.05 + 0.02 * np.where(np.isfinite(z2), z2, 0)
        v = np.where(np.isinf(zb) | np.isinf(z2), 1.0, np.clip((zb - z2 + tol) / tol, 0, 1))
        shade = sh * A.contact * v.reshape(H, SS, W, SS).mean((1, 3))
    hm = held_mask(n)                                                                # no contact shadow on a held mug or bowl: the set mesh
    if hm is not None: shade = shade * (1 - ndimage.gaussian_filter(ndimage.binary_dilation(hm, iterations=2).astype(np.float32), 1.0))   # carries them, and the half-size shadow fell on them in blocks
    shade = tilt(shade[..., None])[..., 0]
    # the prop's own colour at each pixel where it hides fur: the plate at the nearest pixel the prop covers whole
    # (all of the fur behind it hidden), at most --edge pixels away; elsewhere the plate itself
    src = None; hz = hide > 2e-3
    if hz.any():
        pure = (a[..., 0] > 0.5) & (vis[..., 0] < 0.01)
        ys, xs = np.nonzero(hz); r = A.edge + 2
        y0, y1, x0, x1 = max(ys.min() - r, 0), min(ys.max() + r + 1, H), max(xs.min() - r, 0), min(xs.max() + r + 1, W)
        if pure[y0:y1, x0:x1].any():
            dist, (iy, ix) = ndimage.distance_transform_edt(~pure[y0:y1, x0:x1], return_indices=True)
            yy, xx = np.mgrid[y0:y1, x0:x1]; ok = dist <= A.edge
            src = (slice(y0, y1), slice(x0, x1), np.where(ok, iy + y0, yy), np.where(ok, ix + x0, xx))
    return layer, a[..., 0], idx, vis[..., 0], shade, hide, src

def composite(n, expo):
    layer, a, idx, vis, shade, hide, src = cavy_layer(n, expo)
    plate = srgb_to_lin(rgb(f'{D}/plate/{n:04d}.png')) * (1 - shade[..., None])
    prop = plate.copy()
    if src is not None: sy, sx, iy, ix = src; prop[sy, sx] = plate[iy, ix]
    if A.debug:
        for k, im in (('vis', vis), ('hide', hide), ('a', a)): Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f'{COMP}/{n:04d}-{k}.png')
        Image.fromarray((lin_to_srgb(prop) * 255).astype(np.uint8)).save(f'{COMP}/{n:04d}-prop.png')
        Image.fromarray((lin_to_srgb(layer[..., :3] / np.maximum(layer[..., 3:4], 1e-3)) * 255).astype(np.uint8)).save(f'{COMP}/{n:04d}-fur.png')
    h = hide[..., None]                                                              # the fur's cover splits: shown (the cavy layer) and
    out = lin_to_srgb(layer[..., :3] + plate * (1 - layer[..., 3:4] - h) + prop * h)  # hidden (the prop's colour); the plate where no fur is
    if not A.no_overlay:                                                             # the story cut lays the captions on at assembly
        ov = rgba(f'{D}/overlay/{n:04d}.png'); oa = ov[..., 3:4]
        out = ov[..., :3] * oa + out * (1 - oa)
    img = (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(img).save(f'{COMP}/{n:04d}.png', compress_level=1)
    return img, layer, a, idx, vis

# ---------------- exposure from the floor ----------------
CALIB_AT = (-3.2, 0.0, -3.6)
def project(f, p):
    c = f['camera']; M = np.array(c['matrixWorld']).reshape(4, 4).T; v = np.linalg.inv(M) @ np.array([*p, 1.0])
    th = np.tan(np.radians(c['fov']) / 2); x = v[0] / -v[2] / (th * c['aspect']); y = v[1] / -v[2] / th
    return int((1 - y) / 2 * H), int((x + 1) / 2 * W)
def calibrate():
    c = read_exr(f'{D}/blender/calib.exr')[0]; n = st['frames'][0]['frame']
    plate = rgb(f'{D}/plate/{n:04d}.png')
    # bare, sunlit floor just left of where the cavies stop (no prop, no shadow there in the first frame)
    py, px = project(st['frames'][0], CALIB_AT); ys, xs = slice(py - 20, py + 20), slice(px - 30, px + 30)
    target = plate[ys, xs].reshape(-1, 3).mean(0)
    print(f'CALIB patch at pixel ({px}, {py}), plate spread {np.round(plate[ys, xs].reshape(-1, 3).std(0) * 255, 2)} (small: bare floor)')
    vig = VIG[ys, xs].mean()
    floor = c[ys, xs, :3].reshape(-1, 3).mean(0)
    lo, hi = 0.05, 20.0
    for _ in range(60):
        e = (lo * hi) ** 0.5
        got = lin_to_srgb(neutral((floor * e)[None])[0] * vig)
        lo, hi = (e, hi) if got.mean() < target.mean() else (lo, e)
    got = lin_to_srgb(neutral((floor * e)[None])[0] * vig)
    print(f'CALIB floor in plate (sRGB) {np.round(target * 255, 1)}, Blender floor at exposure {e:.3f} {np.round(got * 255, 1)}')
    return e

# Exposure 1.0 keeps the accepted coats. --calib reports (and uses) the exposure at which the Blender floor would
# match the browser floor; for munch that is about 1.5, which washes the coats out (see the README).
expo = calibrate() if A.calib else A.exposure
print('exposure', round(expo, 4))
frames = [int(x) for x in A.frames.split(',')] if A.frames else [f['frame'] for f in st['frames']]
missing = [n for n in frames if not os.path.exists(f'{CAV}/{n:04d}.exr')]
if missing: sys.exit(f'missing Blender frames: {missing[:10]} ({len(missing)})')

checks = []; t0 = time.time()
for k, n in enumerate(frames):
    img, layer, a, idx, vis = composite(n, expo)
    if A.check:
        mid = mask_ids(n); row = {'frame': n}
        # occlusion: a prop drawn over the cavy (prop in front) and the cavy drawn over a prop (prop behind)
        zb1 = browser_depth(n).reshape(H, SS, W, SS).min((1, 3))
        row['prop_in_front_px'] = int(((a > 0.5) & (vis < 0.5)).sum())
        row['prop_behind_px'] = int(((a > 0.5) & (vis > 0.99) & np.isfinite(zb1)).sum())
        lab = np.rint(idx).astype(int)
        # the index is one sample a pixel: fur edge pixels that read 0 take the nearest cavy's number
        if ((a > 0) & (lab == 0)).any():
            _, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); lab = np.where(lab == 0, lab[iy, ix], lab)
        for i in range(9):
            bm = mid == i + 1; ba = a * (lab == i + 1)
            if bm.sum() < 50 or ba.sum() < 50: continue
            yy, xx = np.mgrid[0:H, 0:W]
            cb = np.array([(yy * bm).sum() / bm.sum(), (xx * bm).sum() / bm.sum()])
            cbl = np.array([(yy * ba).sum() / ba.sum(), (xx * ba).sum() / ba.sum()])
            solid = ba > 0.5
            row[NAMES[i + 1]] = dict(offset_px=round(float(np.hypot(*(cbl - cb))), 2), dx=round(float(cbl[1] - cb[1]), 2), dy=round(float(cbl[0] - cb[0]), 2),
                                   iou=round(float((solid & bm).sum() / (solid | bm).sum()), 3), mask_covered=round(float((solid & bm).sum() / bm.sum()), 3),
                                   area_ratio=round(float(solid.sum() / bm.sum()), 3), hidden_by_props=round(float(1 - (vis * ba).sum() / max(ba.sum(), 1e-6)), 3))
        checks.append(row)
    if k % 20 == 0: print(f'frame {k + 1}/{len(frames)}  {time.time() - t0:.0f}s', flush=True)
print(f'JOIN {len(frames)} frames in {time.time() - t0:.1f}s ({(time.time() - t0) / len(frames):.2f}s a frame)')
if A.check: json.dump({'exposure': expo, 'frames': checks}, open(f'{D}/checks.json', 'w'), indent=1)

if A.mp4:
    n0 = frames[0]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(st['fps']), '-start_number', str(n0), '-i', f'{COMP}/%04d.png',
                    '-frames:v', str(len(frames)), '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', A.mp4], check=True)
    print('wrote', A.mp4)
