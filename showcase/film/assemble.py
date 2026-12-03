"""Joins the finished fur frames of every shot into the silent film (render group C, 3 Dec 2026).

  python assemble.py [--out out/one-press-fur-silent.mp4] [--check]

From this folder (showcase/film). The cut comes from src/shots.js (through node, so it is the film's own): each shot's
frames at 30 fps. First the check: every frame number from 0 to the last is in out/final/<shot>/NNNN.png exactly once,
in the folder of the shot that src/shots.js gives it, and each is a whole 1920x1080 PNG. Any fault is printed and
nothing is encoded. Then the frames are piped to ffmpeg in order and encoded as the driver's clips are (x264, crf 15,
preset slow, yuv420p, faststart). --check only checks. The sound is added after, with sound.mjs (README, "Run it").
"""
import argparse, json, os, re, struct, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--out', default='out/one-press-fur-silent.mp4'); ap.add_argument('--check', action='store_true')
A = ap.parse_args()
os.chdir(HERE)

def png_ok(path):
    """A whole PNG of the film's size: the signature, the IHDR size and the IEND chunk at the end."""
    try:
        with open(path, 'rb') as f: head = f.read(24); f.seek(-12, 2); tail = f.read(12)
        return head[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II', head[16:24]) == (1920, 1080) and tail[4:8] == b'IEND'
    except OSError: return False

# the cut, from the film's own module: [name, first frame, last frame]
js = ("import('./src/shots.js').then(m => console.log(JSON.stringify("
      "m.ORDER.map(s => [s.name, Math.round(s.a * 30), Math.round(s.b * 30) - 1]))))")
cut = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
last = cut[-1][2]
owner = {}
for name, a, b in cut:
    for n in range(a, b + 1): owner[n] = name

faults, seen = [], {}
for name, a, b in cut:
    d = f'out/final/{name}'
    if not os.path.isdir(d): faults.append(f'{name}: no folder'); continue
    for f in os.listdir(d):
        m = re.fullmatch(r'(\d{4})\.png', f)
        if not m: continue
        n = int(m.group(1)); seen.setdefault(n, []).append(name)
        if owner.get(n) != name: faults.append(f'{name}/{f}: frame {n} belongs to {owner.get(n)}')
for n in range(0, last + 1):
    where = seen.get(n, [])
    if len(where) != 1: faults.append(f'frame {n}: in {len(where)} folders {where}')
    elif not png_ok(f'out/final/{owner[n]}/{n:04d}.png'): faults.append(f'frame {n}: not a whole 1920x1080 PNG')
print(f'{len(cut)} shots, frames 0 to {last} ({last + 1}); faults: {len(faults)}')
for x in faults[:50]: print('  ', x)
if faults: sys.exit(1)
if A.check: sys.exit(0)

os.makedirs(os.path.dirname(os.path.abspath(A.out)), exist_ok=True)
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
                       '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', A.out],
                      stdin=subprocess.PIPE)
for n in range(0, last + 1):
    with open(f'out/final/{owner[n]}/{n:04d}.png', 'rb') as f: ff.stdin.write(f.read())
ff.stdin.close()
if ff.wait(): sys.exit('ffmpeg failed')
print('wrote', A.out)
