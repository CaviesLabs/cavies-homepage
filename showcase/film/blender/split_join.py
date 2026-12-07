"""The split (story cut, shot 2): lays the two finished halves into one frame, as the page does (src/main.js, update).

  uv run --with numpy --with pillow python blender/split_join.py --left out/story-work/split-left --right out/story-work/split-right
      --left-fin out/story-work/split/left --right-fin out/story-work/split/right --out out/final-story/split --frames 146,212

Each half was rendered as a shot of its own, full frame (passes.mjs --half left|right, then the fur and the join, or the
plate alone where nobody is in it). For each frame: paper (the state's split.paper) over the whole frame; then each
half's middle columns (its split.crop: x 482, 956 wide) at its split.at, with its split.alpha, the right half first and
the left over it, as the page draws them (sRGB over sRGB, as a 2D canvas does). A half whose x falls between pixels is
resampled linearly across, as the canvas's drawImage does. A half with alpha 0 (the right half before it slides in)
need not exist. No captions: assemble.py lays the overlay (the corner clock) on, as for every story shot.
"""
import argparse, json, os
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
for k in ('left', 'right', 'left-fin', 'right-fin', 'out', 'frames'): ap.add_argument('--' + k, required=True)
A = ap.parse_args()
os.makedirs(A.out, exist_ok=True)
states = {h: {f['frame']: f['split'] for f in json.load(open(os.path.join(getattr(A, h), 'state.json')))['frames']} for h in ('left', 'right')}
fins = {'left': A.left_fin, 'right': A.right_fin}
W, H = 1920, 1080

def strip_at(img, crop, x):
    """The crop of img, placed at x (fractional) in a frame-wide layer; returns (layer, coverage), both W wide."""
    cx, cy, cw, ch = (int(round(v)) for v in crop)
    src = img[cy:cy + ch, cx:cx + cw].astype(np.float32)
    x0 = int(np.floor(x)); fr = x - x0
    layer = np.zeros((H, W + 1, 3), np.float32); cov = np.zeros((W + 1,), np.float32)
    ext = np.zeros((ch, cw + 1, 3), np.float32); ext[:, :cw] += src * (1 - fr); ext[:, 1:] += src * fr
    ce = np.zeros((cw + 1,), np.float32); ce[:cw] += 1 - fr; ce[1:] += fr
    a, b = max(0, x0), min(W + 1, x0 + cw + 1)
    if b > a:
        layer[cy:cy + ch, a:b] = ext[:, a - x0:b - x0]; cov[a:b] = ce[a - x0:b - x0]
    return layer[:, :W], cov[:W]

for n in [int(v) for v in A.frames.split(',')]:
    sl = states['left'][n]; paper = sl['paper'].lstrip('#')
    out = np.empty((H, W, 3), np.float32); out[:] = [int(paper[i:i + 2], 16) for i in (0, 2, 4)]
    for h in ('right', 'left'):                                                     # the left last, as the page draws them
        s = states[h][n]
        if s['alpha'] <= 0: continue
        img = np.asarray(Image.open(os.path.join(fins[h], f'{n:04d}.png')).convert('RGB'))
        layer, cov = strip_at(img, s['crop'], s['at'][0])
        a = (cov * s['alpha'])[None, :, None]
        # layer holds colour times coverage: over = colour * alpha + under * (1 - coverage * alpha)
        out = layer * s['alpha'] + out * (1 - a)
    Image.fromarray((np.clip(out, 0, 255) + 0.5).astype(np.uint8)).save(os.path.join(A.out, f'{n:04d}.png'))
print('split_join: wrote', A.frames)
