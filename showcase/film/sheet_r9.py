"""The r9 animatic's sheet (TREATMENT-4.md, 9 Dec 2026): the two new shots in place, captions on.

  python sheet_r9.py --out <folder> [--png out/r9-png]

From this folder (showcase/film). The frames are assemble.py --cut story --r9 --frames ... --png <png> (r8's fur frames
and the browser's clean frames of yes and next, the overlay laid on; `--anim` since the fur of 9 Dec). Writes one-press-story-r9-animatic-sheet.jpg:
send-one's last frame, six frames of yes, six of next, done's first frame, in order; under them all-night beside next at
the frame where the envelope lands (0.7 s into each shot), the same size.
"""
import argparse, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); ap.add_argument('--png', default='out/r9-png')
A = ap.parse_args(); os.chdir(HERE)
try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit(subprocess.run(['uv', 'run', '--with', 'numpy', '--with', 'pillow', 'python', os.path.abspath(__file__)] + sys.argv[1:]).returncode)
js = "import('./src/shots.js').then(m => console.log(JSON.stringify(Object.fromEntries(m.ORDER.map(s => [s.name, [Math.round(s.a * 30), Math.round(s.b * 30) - 1]])))))"
cut = json.loads(subprocess.run(['node', '-e', js, '--', '--cut', 'story', '--r9'], capture_output=True, text=True, check=True).stdout)
six = lambda a, b: [round(a + (b - a) * i / 5) for i in range(6)]
row = [('send-one', cut['send-one'][1])] + [('yes', n) for n in six(*cut['yes'])] + [('next', n) for n in six(*cut['next'])] + [('done', cut['done'][0])]
LAND = 21                                                                       # 0.7 s: the envelope lands (story.js)
pair = [('all-night', cut['all-night'][0] + LAND), ('next', cut['next'][0] + LAND)]
need = sorted({n for _, n in row + pair} - {int(f[:4]) for f in (os.listdir(A.png) if os.path.isdir(A.png) else []) if f.endswith('.png')})
if need: subprocess.run(['python', 'assemble.py', '--cut', 'story', '--r9', '--anim', '--frames', ','.join(map(str, need)), '--png', A.png], check=True)
try: font = ImageFont.truetype('segoeuib.ttf', 30)
except OSError: font = ImageFont.load_default()
TW, TH, COLS, LAB, PAD = 640, 360, 7, 44, 12
BW, BH = 1280, 720
W = COLS * TW + (COLS + 1) * PAD
rows = (len(row) + COLS - 1) // COLS
H = 70 + rows * (TH + LAB + PAD) + LAB + BH + 2 * PAD
sheet = Image.new('RGB', (W, H), '#1b1b1d'); d = ImageDraw.Draw(sheet)
d.text((PAD, 18), 'one-press story r9 animatic: send-one, yes (6 frames), next (6 frames), done; under them all-night and next as the envelope lands', fill='#f2f2f2', font=font)
y0 = 70
for i, (name, n) in enumerate(row):
    x, y = PAD + (i % COLS) * (TW + PAD), y0 + (i // COLS) * (TH + LAB + PAD)
    d.text((x, y + 6), f'{name}  frame {n}', fill='#f2f2f2', font=font)
    sheet.paste(Image.open(f'{A.png}/{n:04d}.png').convert('RGB').resize((TW, TH), Image.LANCZOS), (x, y + LAB))
y = y0 + rows * (TH + LAB + PAD)
for i, (name, n) in enumerate(pair):
    x = PAD + i * (BW + PAD)
    d.text((x, y + 6), f'{name}  frame {n} (0.7 s in: the envelope lands)', fill='#f2f2f2', font=font)
    sheet.paste(Image.open(f'{A.png}/{n:04d}.png').convert('RGB').resize((BW, BH), Image.LANCZOS), (x, y + LAB))
os.makedirs(A.out, exist_ok=True)
out = os.path.join(A.out, 'one-press-story-r9-animatic-sheet.jpg'); sheet.save(out, quality=90); print('wrote', out, sheet.size)
