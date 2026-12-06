"""The story cut's review pictures: the sheet and a strip for each shot (story fur r3, 6 Dec 2026).

  python sheet.py --name r3 --out <folder> [--png out/sheet-png] [--extra 1375,1376]

From this folder (showcase/film). The cut comes from src/shots.js (--cut story). The frames are the finished fur frames
with the overlay laid on, written by assemble.py --cut story --frames ... --png (its overlay pass runs in the job
slots); frames already in --png are used again, so delete that folder after a change of the overlay.
Writes into --out:
  one-press-story-fur-<name>-sheet.jpg: one frame a shot (the middle), in order, the photo-end photo's last frame
    (its caption complete), the end card's last frame, and the last frame of each shot beside the first of the next
    one for each pair in --cut-pairs (send-one,done: the cut made by taking 'overnight' out);
  story-fur-<name>-shots/<shot>-strip.jpg: 10 evenly spaced frames of each shot, the first and the last included.
--look also writes every shot's first and last frame, full size, into <png>/look/ (for checking by eye).
"""
import argparse, json, os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--name', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--png', default='out/sheet-png'); ap.add_argument('--cut-pairs', default='send-one,done')
ap.add_argument('--look', action='store_true')
A = ap.parse_args()
os.chdir(HERE)
try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:                                                            # plain python has no pillow: run again through uv
    sys.exit(subprocess.run(['uv', 'run', '--with', 'numpy', '--with', 'pillow', 'python', os.path.abspath(__file__)] + sys.argv[1:]).returncode)

js = ("import('./src/shots.js').then(m => console.log(JSON.stringify(m.ORDER.map(s => [s.name, Math.round(s.a * 30), "
      "Math.round(s.b * 30) - 1, s.mid === undefined ? null : Math.round((s.a + s.mid) * 30)]))))")
cut = json.loads(subprocess.run(['node', '-e', js, '--', '--cut', 'story'], capture_output=True, text=True, check=True).stdout)
by = {c[0]: c for c in cut}

cells = [(f'{i + 1} {n}', (a + b) // 2) for i, (n, a, b, _) in enumerate(cut)]
pe = by.get('photo-end')
if pe and pe[3]: cells.append(('photo-end (the photo, last frame: the line complete)', pe[3] - 1))
cells.append(('photo-end (end card, last frame)', cut[-1][2]))
pairs = [p.split(',') for p in A.cut_pairs.split(';') if p]
for x, y in pairs: cells += [(f'{x} (last frame), the cut', by[x][2]), (f'{y} (first frame), after the cut', by[y][1])]
strips = {n: [a + round(k * (b - a) / 9) for k in range(10)] for n, a, b, _ in cut}
look = sorted({f for n, a, b, _ in cut for f in (a, b)}) if A.look else []

need = sorted({f for _, f in cells} | {f for v in strips.values() for f in v} | set(look))
todo = [f for f in need if not os.path.exists(f'{A.png}/{f:04d}.png')]
if todo:
    subprocess.run([sys.executable, 'assemble.py', '--cut', 'story', '--frames', ','.join(map(str, todo)), '--png', A.png], check=True)

def font(px):
    for f in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, px)
    return ImageFont.load_default()

def grid(items, cols, w, h, title, path):
    """items: (label, frame). A label bar over each cell, a title bar on top."""
    lab, top = 34, 60; rows = (len(items) + cols - 1) // cols
    im = Image.new('RGB', (cols * w, top + rows * (h + lab)), (24, 24, 24)); d = ImageDraw.Draw(im)
    d.text((16, 12), title, fill=(255, 255, 255), font=font(30))
    for i, (label, f) in enumerate(items):
        x, y = (i % cols) * w, top + (i // cols) * (h + lab)
        d.text((x + 10, y + 5), f'{label}  frame {f}', fill=(235, 235, 235), font=font(21))
        im.paste(Image.open(f'{A.png}/{f:04d}.png').convert('RGB').resize((w, h), Image.LANCZOS), (x, y + lab))
    im.save(path, quality=88); print('wrote', path)

os.makedirs(A.out, exist_ok=True)
grid(cells, 4, 640, 360, f'one-press story fur {A.name}: one frame a shot (the middle), in order, captions on; the new line; the end card\'s last frame; the new cut',
     os.path.join(A.out, f'one-press-story-fur-{A.name}-sheet.jpg'))
sd = os.path.join(A.out, f'story-fur-{A.name}-shots'); os.makedirs(sd, exist_ok=True)
for i, (n, fs) in enumerate(strips.items()):
    grid([(f'{n}', f) for f in fs], 5, 768, 432, f'one-press story fur {A.name}, shot {i + 1} {n} (frames {fs[0]} to {fs[-1]}): 10 evenly spaced frames, captions on',
         os.path.join(sd, f'{n}-strip.jpg'))
if look:
    os.makedirs(f'{A.png}/look', exist_ok=True)
    for f in look: shutil.copyfile(f'{A.png}/{f:04d}.png', f'{A.png}/look/{f:04d}.png')
