"""The r9 film in fur (9 Dec 2026): its review pictures, captions on.

  python sheet_r9_fur.py --out <folder> [--png out/r9-fur-png] [--png-anim out/r9-png]

From this folder (showcase/film). The frames are assemble.py --cut story --r9 [--anim] --frames ... --png <png>; frames
already in a --png folder are used again. Writes into --out:
  one-press-story-fur-r9-sheet.jpg: the whole film, one frame a shot (the middle), 19 cells;
  story-fur-r9-shots/<yes|next>-strip.jpg: eight evenly spaced frames of each new shot, the first and last included;
  one-press-story-fur-r9-fixes.jpg, three rows: 1, the envelope in the animatic beside the fur film at the landing frame
    and at the last frame of next, the same crop; 2, the light running forward: send-one's last frame, the middle of yes,
    the middle of next, done's first frame; 3, all-night beside next at the frame where the envelope lands (0.7 s in).
"""
import argparse, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True)
ap.add_argument('--png', default='out/r9-fur-png'); ap.add_argument('--png-anim', default='out/r9-png')
A = ap.parse_args(); os.chdir(HERE)
try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit(subprocess.run(['uv', 'run', '--with', 'numpy', '--with', 'pillow', 'python', os.path.abspath(__file__)] + sys.argv[1:]).returncode)
js = "import('./src/shots.js').then(m => console.log(JSON.stringify(m.ORDER.map(s => [s.name, Math.round(s.a * 30), Math.round(s.b * 30) - 1]))))"
cut = json.loads(subprocess.run(['node', '-e', js, '--', '--cut', 'story', '--r9'], capture_output=True, text=True, check=True).stdout)
by = {n: (a, b) for n, a, b in cut}
mid = lambda n: (by[n][0] + by[n][1]) // 2
LAND = 21                                                                       # 0.7 s: the envelope lands (story.js)
L9, E9 = by['next'][0] + LAND, by['next'][1]
cells = [(f'{i + 1} {n}', (a + b) // 2) for i, (n, a, b) in enumerate(cut)]
strips = {n: [by[n][0] + round(k * (by[n][1] - by[n][0]) / 7) for k in range(8)] for n in ('yes', 'next')}
light = [('send-one, last frame', by['send-one'][1]), ('yes, middle', mid('yes')), ('next, middle', mid('next')), ('done, first frame', by['done'][0])]
pair = [('all-night, the envelope lands', by['all-night'][0] + LAND), ('next, the envelope lands', L9)]

def make(png, frames, extra):
    have = {int(f[:4]) for f in os.listdir(png)} if os.path.isdir(png) else set()
    need = sorted(set(frames) - have)
    if need: subprocess.run([sys.executable, 'assemble.py', '--cut', 'story', '--r9', *extra, '--frames', ','.join(map(str, need)), '--png', png], check=True)
make(A.png, [f for _, f in cells + light + pair] + [f for v in strips.values() for f in v] + [L9, E9], [])
make(A.png_anim, [L9, E9], ['--anim'])

def font(px):
    for f in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, px)
    return ImageFont.load_default()
def frame(png, f, box=None):
    im = Image.open(f'{png}/{f:04d}.png').convert('RGB'); return im.crop(box) if box else im

def sheet(rows, cols, w, h, title, path):
    """rows: lists of (label, picture); every cell w x h under a label bar."""
    lab, top, pad = 38, 64, 10
    n = sum((len(r) + cols - 1) // cols for r in rows)
    im = Image.new('RGB', (cols * (w + pad) + pad, top + n * (h + lab + pad)), (24, 24, 24)); d = ImageDraw.Draw(im)
    d.text((pad, 14), title, fill=(255, 255, 255), font=font(30)); y = top
    for r in rows:
        for i, (label, pic) in enumerate(r):
            x = pad + (i % cols) * (w + pad)
            if i and i % cols == 0: y += h + lab + pad
            d.text((x + 4, y + 6), label, fill=(235, 235, 235), font=font(22))
            im.paste(pic.resize((w, h), Image.LANCZOS), (x, y + lab))
        y += h + lab + pad
    im.save(path, quality=90); print('wrote', path, im.size)

os.makedirs(A.out, exist_ok=True)
sheet([[(f'{l}  frame {f}', frame(A.png, f)) for l, f in cells]], 5, 640, 360,
      'one-press story fur r9: the whole film, one frame a shot (the middle), captions on', os.path.join(A.out, 'one-press-story-fur-r9-sheet.jpg'))
sd = os.path.join(A.out, 'story-fur-r9-shots'); os.makedirs(sd, exist_ok=True)
for n, fs in strips.items():
    sheet([[(f'{n}  frame {f}', frame(A.png, f)) for f in fs]], 4, 768, 432,
          f'one-press story fur r9, {n} (frames {by[n][0]} to {by[n][1]}): eight evenly spaced frames, captions on', os.path.join(sd, f'{n}-strip.jpg'))
BOX = (700, 330, 1460, 758)                                                     # the envelope in both: the animatic's in the air, the fur's on the lid
sheet([[(f'animatic, next {L9} (lands)', frame(A.png_anim, L9, BOX)), (f'fur r9, next {L9} (lands)', frame(A.png, L9, BOX)),
        (f'animatic, next {E9} (last)', frame(A.png_anim, E9, BOX)), (f'fur r9, next {E9} (last)', frame(A.png, E9, BOX))],
       [(f'{l}  {f}', frame(A.png, f)) for l, f in light],
       [(f"{l}  {f}", frame(A.png, f)) for l, f in pair]], 4, 960, 540,
      'one-press story fur r9: 1, the envelope, animatic and fur (same crop); 2, the light running forward; 3, all-night and next as the envelope lands',
      os.path.join(A.out, 'one-press-story-fur-r9-fixes.jpg'))
