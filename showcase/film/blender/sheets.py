"""Review pictures for a joined shot.

  uv run --with numpy --with pillow --with scipy --with OpenEXR python blender/sheets.py --dir out/munch
      --frames 340,360,380,400,430,460 --compare <file.jpg> --align <file.jpg> [--crops <file.jpg> --crop-frames 400,430]

--compare: the six moments, the film as it is now (film/) above, the joined frame (comp/) below.
--align: crops round the cavies: the Blender cavy (green) over the browser cavy's outline (magenta), with each
centroid (white cross: browser, black cross: Blender). Numbers are in checks.json (join.py --check).
--crops: the joined frame cropped round each cavy at full size, to check by eye which way round cavy and props are.
--strip <file.jpg> --strip-files a.png,b.png,... --strip-labels "one|two|..." --strip-box x0,y0,x1,y1: the same box cut from each
picture at full size (no scaling), side by side and labelled (for fur at different blurs, or paws before and after).
--verify [--mp4 file]: every frame of the shot is there, the captions match the film, and the clip's frame count and rate.
"""
import argparse, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import OpenEXR

ap = argparse.ArgumentParser(allow_abbrev=False); ap.add_argument('--dir', default='out/munch'); ap.add_argument('--frames', default='')
ap.add_argument('--compare'); ap.add_argument('--align'); ap.add_argument('--crops'); ap.add_argument('--crop-frames')
A, _ = ap.parse_known_args(); D = A.dir; frames = [int(x) for x in A.frames.split(',') if x]
W, H = 1920, 1080

def exr(n, src='blender'):
    with OpenEXR.File(f'{D}/{src}/{n:04d}.exr', separate_channels=True) as f:
        ch = {k: v.pixels for p in f.parts for k, v in p.channels.items()}
    return ch['cavies.Combined.A'], ch['cavies.Object Index.X']
def mask(n): return np.fromfile(f'{D}/mask/{n:04d}.rgba', np.uint8).reshape(H, W, 4)[::-1, :, :3] > 127
def label(n, t):
    d = ImageDraw.Draw(n); d.rectangle((0, 0, 9 + 8 * len(t), 18), fill=(0, 0, 0)); d.text((5, 3), t, fill=(255, 255, 255))

if A.compare:
    w, h = 640, 360; sheet = Image.new('RGB', (w * len(frames), h * 2), (20, 20, 20))
    for i, n in enumerate(frames):
        for r, sub in enumerate(('film', 'comp')):
            im = Image.open(f'{D}/{sub}/{n:04d}.png').convert('RGB').resize((w, h), Image.LANCZOS)
            label(im, f'{"now" if r == 0 else "Blender cavies"}  frame {n}'); sheet.paste(im, (i * w, r * h))
    if len(frames) > 3:                                                              # two rows of three pairs read better
        half = (len(frames) + 1) // 2; top = sheet.crop((0, 0, w * half, h * 2)); bot = sheet.crop((w * half, 0, w * len(frames), h * 2))
        sheet = Image.new('RGB', (w * half, h * 4), (20, 20, 20)); sheet.paste(top, (0, 0)); sheet.paste(bot, (0, h * 2))
    sheet.save(A.compare, quality=88); print('wrote', A.compare)

if A.align:
    tiles = []
    for n in frames:
        a, idx = exr(n); m = mask(n); plate = np.asarray(Image.open(f'{D}/plate/{n:04d}.png').convert('L'), np.float32) / 255
        ys, xs = np.nonzero(m.any(-1) | (a > 0.05)); y0, y1, x0, x1 = max(0, ys.min() - 30), min(H, ys.max() + 30), max(0, xs.min() - 30), min(W, xs.max() + 30)
        base = np.repeat((0.35 + 0.5 * plate)[..., None], 3, -1)
        g = np.array([0.15, 0.75, 0.3]); base = base * (1 - 0.65 * a[..., None]) + g * 0.65 * a[..., None]
        edge = np.zeros((H, W), bool)
        for i in range(3): edge |= m[..., i] & ~ndimage.binary_erosion(m[..., i], iterations=2)
        base[edge] = [0.95, 0.1, 0.75]
        im = Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
        lab = np.rint(idx).astype(int)
        for i in range(3):
            bm = m[..., i]; ba = a * (lab == i + 1)
            if bm.sum() < 50 or ba.sum() < 50: continue
            yy, xx = np.mgrid[0:H, 0:W]
            for (cy, cx), col in (((yy[bm].mean(), xx[bm].mean()), (255, 255, 255)), (((yy * ba).sum() / ba.sum(), (xx * ba).sum() / ba.sum()), (0, 0, 0))):
                d.line((cx - 9, cy, cx + 9, cy), fill=col, width=3); d.line((cx, cy - 9, cx, cy + 9), fill=col, width=3)
        im = im.crop((x0, y0, x1, y1)); label(im, f'frame {n}'); tiles.append(im)
    tw = 900; tiles = [t.resize((tw, int(t.height * tw / t.width)), Image.LANCZOS) for t in tiles]
    cols = 2; rows = (len(tiles) + 1) // cols; th = max(t.height for t in tiles)
    sheet = Image.new('RGB', (tw * cols, th * rows), (20, 20, 20))
    for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * tw, (i // cols) * th))
    sheet.save(A.align, quality=88); print('wrote', A.align)

if A.crops:
    tiles = []
    for n in [int(x) for x in A.crop_frames.split(',')]:
        m = mask(n); comp = Image.open(f'{D}/comp/{n:04d}.png').convert('RGB'); film = Image.open(f'{D}/film/{n:04d}.png').convert('RGB')
        for i in range(3):
            if m[..., i].sum() < 50: continue
            ys, xs = np.nonzero(m[..., i]); cy, cx = int(ys.mean()), int(xs.mean()); box = (max(0, cx - 170), max(0, cy - 150), min(W, cx + 170), min(H, cy + 150))
            pair = Image.new('RGB', ((box[2] - box[0]) * 2, box[3] - box[1]))
            pair.paste(film.crop(box), (0, 0)); pair.paste(comp.crop(box), (box[2] - box[0], 0)); label(pair, f'frame {n} cavy {i}: now | joined'); tiles.append(pair)
    tw = max(t.width for t in tiles); th = max(t.height for t in tiles); cols = 2; rows = (len(tiles) + 1) // cols
    sheet = Image.new('RGB', (tw * cols, th * rows), (20, 20, 20))
    for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * tw, (i // cols) * th))
    sheet.save(A.crops, quality=90); print('wrote', A.crops)

# ---------------- a strip of full-size crops ----------------
ap4 = argparse.ArgumentParser(add_help=False, allow_abbrev=False)
for k in ('--strip', '--strip-files', '--strip-labels', '--strip-box'): ap4.add_argument(k)
S, _ = ap4.parse_known_args()
if S.strip:
    x0, y0, x1, y1 = [int(v) for v in S.strip_box.split(',')]
    files = S.strip_files.split(','); labels = S.strip_labels.split('|')
    sheet = Image.new('RGB', ((x1 - x0) * len(files) + 4 * (len(files) - 1), y1 - y0), (20, 20, 20))
    for i, (f_, l_) in enumerate(zip(files, labels)):
        im = Image.open(f_).convert('RGB').crop((x0, y0, x1, y1)); label(im, l_); sheet.paste(im, (i * (x1 - x0 + 4), 0))
    sheet.save(S.strip, quality=93); print('wrote', S.strip)

# ---------------- frames and captions: the joined shot against the film as it is ----------------
ap2 = argparse.ArgumentParser(add_help=False, allow_abbrev=False); ap2.add_argument('--verify', action='store_true'); ap2.add_argument('--mp4')
V, _ = ap2.parse_known_args()
if V.verify:
    import glob, os, subprocess
    st = json.load(open(f'{D}/state.json')); want = [f['frame'] for f in st['frames']]
    got = sorted(int(os.path.basename(p)[:4]) for p in glob.glob(f'{D}/comp/*.png'))
    film = sorted(int(os.path.basename(p)[:4]) for p in glob.glob(f'{D}/film/*.png'))
    print(f'VERIFY frames: shot {want[0]}..{want[-1]} ({len(want)}), joined {len(got)}, film {len(film)}, missing {sorted(set(want) - set(got))}')
    worst = 0; px = 0
    for n in want:
        ov = np.asarray(Image.open(f'{D}/overlay/{n:04d}.png').convert('RGBA'), np.int16); solid = ov[..., 3] >= 254
        if not solid.any(): continue
        a = np.asarray(Image.open(f'{D}/comp/{n:04d}.png').convert('RGB'), np.int16); b = np.asarray(Image.open(f'{D}/film/{n:04d}.png').convert('RGB'), np.int16)
        worst = max(worst, int(np.abs(a - b)[solid].max())); px += int(solid.sum())
    print(f'VERIFY captions: {px} solid caption pixels over the shot, largest difference joined vs film {worst} (of 255)')
    if V.mp4:
        r = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames,r_frame_rate,width,height,duration', '-of', 'json', V.mp4], capture_output=True, text=True)
        print('VERIFY mp4', json.loads(r.stdout)['streams'][0])

# ---------------- alignment numbers, with fur (blender/) and without (nofur/, cavy_film.py --nofur) ----------------
ap3 = argparse.ArgumentParser(add_help=False, allow_abbrev=False); ap3.add_argument('--align-numbers', action='store_true'); W3, _ = ap3.parse_known_args()
if W3.align_numbers:
    yy, xx = np.mgrid[0:H, 0:W]; table = {}
    for src in ('blender', 'nofur'):
        rows = []
        for n in frames:
            a, idx = exr(n, src); m = mask(n); lab = np.rint(idx).astype(int)
            if ((a > 0) & (lab == 0)).any():
                _, (iy, ix) = ndimage.distance_transform_edt(lab == 0, return_indices=True); lab = np.where(lab == 0, lab[iy, ix], lab)
            for i in range(3):
                bm = m[..., i]; ba = a * (lab == i + 1)
                if bm.sum() < 50 or ba.sum() < 50: continue
                cb = np.array([yy[bm].mean(), xx[bm].mean()]); cl = np.array([(yy * ba).sum() / ba.sum(), (xx * ba).sum() / ba.sum()]); solid = ba > 0.5
                bot_b = yy[bm].max(); bot_l = yy[solid].max() if solid.any() else -1
                rows.append(dict(frame=n, cavy=i, dx=round(float(cl[1] - cb[1]), 2), dy=round(float(cl[0] - cb[0]), 2), offset=round(float(np.hypot(*(cl - cb))), 2),
                                 iou=round(float((solid & bm).sum() / (solid | bm).sum()), 3), area=round(float(solid.sum() / bm.sum()), 3), bottom_dy=int(bot_l - bot_b)))
        table[src] = rows
        off = [r['offset'] for r in rows]; print(f'ALIGN {src}: {len(rows)} cavy-frames, centroid offset mean {np.mean(off):.2f} px, max {np.max(off):.2f} px, '
                                                  f'mean dx {np.mean([r["dx"] for r in rows]):.2f}, mean dy {np.mean([r["dy"] for r in rows]):.2f}, IoU mean {np.mean([r["iou"] for r in rows]):.3f}, '
                                                  f'area ratio mean {np.mean([r["area"] for r in rows]):.3f}, lowest row Blender minus browser mean {np.mean([r["bottom_dy"] for r in rows]):.1f} px')
    json.dump(table, open(f'{D}/align.json', 'w'), indent=1)

# ---------------- a labelled grid of whole frames (a pose sheet) and an even strip of a clip ----------------
ap5 = argparse.ArgumentParser(add_help=False, allow_abbrev=False)
for k in ('--grid', '--grid-files', '--grid-labels', '--grid-title', '--grid-cols', '--grid-cell', '--evenstrip', '--evenstrip-dir', '--evenstrip-n', '--evenstrip-title'): ap5.add_argument(k)
G, _ = ap5.parse_known_args()
def _font(px):
    from PIL import ImageFont
    for f_ in ('C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/arial.ttf'):
        try: return ImageFont.truetype(f_, px)
        except Exception: pass
    return ImageFont.load_default()
def _tiles(files, labels, cols, cw, ch, title, out):
    """Cells of cw x ch (each frame scaled whole), a label bar over each, a title over all."""
    f1, f2 = _font(int(ch * 0.045) + 8), _font(int(ch * 0.05) + 10); gap = 10
    bar = int((int(ch * 0.045) + 8) * 1.6) + 6; tt = int((int(ch * 0.05) + 10) * 1.6) + 12     # tall enough for the text's ascent and descent
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cw + (cols + 1) * gap, tt + rows * (ch + bar + gap) + gap), (245, 241, 234)); d = ImageDraw.Draw(sheet)
    d.text((gap, 6), title, fill=(50, 30, 34), font=f2)
    for i, (f_, l_) in enumerate(zip(files, labels)):
        x = gap + (i % cols) * (cw + gap); y = tt + (i // cols) * (ch + bar + gap)
        d.rectangle((x, y, x + cw - 1, y + bar - 1), fill=(122, 47, 58)); d.text((x + 10, y + bar // 2), l_, fill=(255, 255, 255), font=f1, anchor='lm')
        sheet.paste(Image.open(f_).convert('RGB').resize((cw, ch), Image.LANCZOS), (x, y + bar))
    sheet.save(out, quality=90); print('wrote', out, sheet.size)
if G.grid:
    cw, ch = [int(v) for v in (G.grid_cell or '960x540').split('x')]
    _tiles(G.grid_files.split(','), G.grid_labels.split('|'), int(G.grid_cols or 2), cw, ch, G.grid_title or '', G.grid)
if G.evenstrip:
    import glob, os
    fs = sorted(glob.glob(f'{G.evenstrip_dir}/*.png')); k = int(G.evenstrip_n or 8)
    pick = [fs[round(i * (len(fs) - 1) / (k - 1))] for i in range(k)]
    _tiles(pick, [f'frame {os.path.basename(p)[:4]}' for p in pick], 4, 480, 270, G.evenstrip_title or '', G.evenstrip)
