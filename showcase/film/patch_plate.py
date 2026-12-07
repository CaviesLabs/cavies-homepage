"""A plate change laid into finished frames without Blender, where it can be proven exact (fur r6, 7 Dec 2026).

  uv run --with numpy --with pillow --with scipy python patch_plate.py --shot handshake --old <dir>/plate --new <dir>/plate
      --final out/final-r4/handshake --out out/final-r6/handshake [--reach 8] [--json <f>]

For each frame: the pixels where the new plate differs from the old one (any channel, any amount) are the change.
The fur's and contact shadow's reach is every pixel where the finished frame differs from its own old plate (the join
lays the fur and darkens the plate under the contact shadow there; everywhere else it writes the plate through), grown
by --reach pixels. The frame is patched only when no changed pixel is in that reach (`under` = 0): the finished frame
with the new plate's pixels at the change, and nothing else touched. A frame with no change is not written (it is read
from where it was). A frame with `under` > 0 is not written and is listed: that shot needs its fur again.
Prints per frame: changed pixels, the reach's size, changed pixels under it; and the shot's totals.
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument('--shot', required=True); ap.add_argument('--old', required=True); ap.add_argument('--new', required=True)
ap.add_argument('--final', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--reach', type=int, default=8); ap.add_argument('--json', default=None); ap.add_argument('--dry', action='store_true')
A = ap.parse_args()
rd = lambda p: np.asarray(Image.open(p).convert('RGB'), np.int16)
frames = sorted(int(f[:4]) for f in os.listdir(A.new) if f.endswith('.png'))
rows = []; bad = []
for n in frames:
    old, new, fin = rd(f'{A.old}/{n:04d}.png'), rd(f'{A.new}/{n:04d}.png'), rd(f'{A.final}/{n:04d}.png')
    ch = (old != new).any(-1)
    fur = (fin != old).any(-1)
    reach = ndimage.binary_dilation(fur, iterations=A.reach) if A.reach > 0 else fur
    under = int((ch & reach).sum())
    row = dict(frame=n, changed=int(ch.sum()), fur=int(fur.sum()), reach=int(reach.sum()), under=under)
    if ch.any():
        ys, xs = np.nonzero(ch); row['box'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    if ch.any() and under == 0 and not A.dry:
        out = fin.copy(); out[ch] = new[ch]
        assert ((out != fin).any(-1) & ~ch).sum() == 0                                # nothing else touched
        os.makedirs(A.out, exist_ok=True); Image.fromarray(out.astype(np.uint8)).save(f'{A.out}/{n:04d}.png')
        row['written'] = True
    if under: bad.append(n)
    rows.append(row); print(json.dumps(row))
tot = dict(shot=A.shot, frames=len(rows), changed_frames=sum(1 for r in rows if r['changed']), changed_px=sum(r['changed'] for r in rows),
           under_px=sum(r['under'] for r in rows), frames_under=bad, written=sum(1 for r in rows if r.get('written')), reach=A.reach)
print('TOTAL', json.dumps(tot))
if A.json: json.dump(dict(total=tot, rows=rows), open(A.json, 'w'))
sys.exit(1 if bad else 0)
