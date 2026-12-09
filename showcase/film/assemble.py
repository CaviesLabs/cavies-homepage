"""Joins the finished fur frames of every shot into the silent film (render group C, 3 Dec 2026).

  python assemble.py [--out out/one-press-fur-silent.mp4] [--check]
  python assemble.py --cut story [--out out/story/one-press-story-fur-silent.mp4] [--check]
  python assemble.py --cut story --frames 126,1416 --png <dir> [--src <dir>]

From this folder (showcase/film). The cut comes from src/shots.js (through node, so it is the film's own): each shot's
frames at 30 fps. First the check: every frame number from 0 to the last is in out/final/<shot>/NNNN.png exactly once,
in the folder of the shot that src/shots.js gives it, and each is a whole 1920x1080 PNG. Any fault is printed and
nothing is encoded. Then the frames are piped to ffmpeg in order and encoded as the driver's clips are (x264, crf 15,
preset slow, yuv420p, faststart). --check only checks. The sound is added after, with sound.mjs (README, "Run it").

--cut story (4 Dec 2026): the story cut's frames are in out/final-story/<shot>/ and carry no captions and no corner
clock (render_shot.py --cut story). Here the browser draws the overlay again for every frame (passes.mjs --only overlay,
in the job slots, into out/story-overlay/, removed after) and it is laid on each finished frame exactly as join.py lays
it (sRGB over sRGB, on top of the tone mapping, the vignette and the tilt-shift), then the film is encoded. So a caption
whose wording changes in the code costs a new assembly (minutes), not Blender. --frames with --png writes only those
frames, overlaid, as PNGs (a trial sheet, a check) and skips the whole-film check; --src reads the finished frames from
one flat folder of NNNN.png instead (to compare with another join).
The story cut's kept shots are read at their round 2 frame numbers (KEPT, below; the fur pass, 5 Dec 2026), and the
check asks only that each frame of the cut is there, whole, where it is read from.
"""
import argparse, json, os, re, shutil, struct, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--cut', default='old', choices=('old', 'story'))
ap.add_argument('--out', default=None); ap.add_argument('--check', action='store_true')
ap.add_argument('--frames', default=None, help='story: only these frames (with --png)')
ap.add_argument('--png', default=None, help='story: write the overlaid frames as PNGs into this folder, no film')
ap.add_argument('--src', default=None, help='story: read the finished frames from this flat folder of NNNN.png')
ap.add_argument('--keep-overlay', action='store_true', help='story: keep out/story-overlay/ after')
ap.add_argument('--r9', action='store_true', help='story: the r9 cut in fur (TREATMENT-4.md): every frame from out/final-r9/<shot>/')
ap.add_argument('--anim', action='store_true', help='with --r9: the r9 animatic as it was made: r8 with yes and next from out/r9-anim/')
ap.add_argument('--link', action='store_true', help='with --r9: hard-link the 17 r8 shots\' frames into out/final-r9/<shot>/ at their r9 numbers, then stop')
ap.add_argument('--sources', default=None, help='write {frame: finished frame path} as JSON to this file and stop (clips.py)')
A = ap.parse_args()
os.chdir(HERE)
STORY = A.cut == 'story'
FINAL = 'out/final-story' if STORY else 'out/final'
OUT = A.out or ('out/story/one-press-story-r9-animatic-silent.mp4' if A.r9 and A.anim else 'out/story/one-press-story-fur-r9-silent.mp4' if A.r9 else 'out/story/one-press-story-fur-silent.mp4' if STORY else 'out/one-press-fur-silent.mp4')
if A.r9 and not STORY: sys.exit('--r9 is for --cut story')
if (A.anim or A.link) and not A.r9: sys.exit('--anim and --link go with --r9')

def png_ok(path):
    """A whole PNG of the film's size: the signature, the IHDR size and the IEND chunk at the end."""
    try:
        with open(path, 'rb') as f: head = f.read(24); f.seek(-12, 2); tail = f.read(12)
        return head[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II', head[16:24]) == (1920, 1080) and tail[4:8] == b'IEND'
    except OSError: return False

# the cut, from the film's own module: [name, first frame, last frame]
js = ("import('./src/shots.js').then(m => console.log(JSON.stringify("
      "m.ORDER.map(s => [s.name, Math.round(s.a * 30), Math.round(s.b * 30) - 1, s.was === undefined ? null : Math.round(s.was * 30), "
      "s.mid === undefined ? null : Math.round((s.a + s.mid) * 30), s.stored === undefined ? null : Math.round(s.stored * 30), "
      "s.wasB === undefined ? null : Math.round(s.wasB * 30) - 1]))))")
cut = json.loads(subprocess.run(['node', '-e', js, '--'] + (['--cut', 'story'] if STORY else []), capture_output=True, text=True, check=True).stdout)
last = cut[-1][2]
# The story cut's kept shots (fur pass, 5 Dec 2026): their fur frames were rendered on 4 Dec, when the story cut was
# round 2, and are named by round 2's frame numbers. Each kept shot is posed at its round 2 time (`was` in shots.js), so
# frame n of today's cut is the frame n - (a - was) in its folder. night-desk has not moved. press-one is not kept (its
# plate changed in pass 5) and is rendered at today's numbers; so is the end card of photo-end (from its inner cut on:
# it was rebuilt and grew in pass 4); only its photo, before the inner cut, is read from round 2's frames.
KEPT = ('night-desk', 'send-one', 'dinner', 'photo-end') if STORY else ()
# Fur r4 (Meow's eight notes, 7 Dec 2026): 104 beats. Nine shots are rendered again, at today's frame numbers, into
# out/final-r4/<shot>/ (never over r3's frames in out/final-story/, which slice 2 and the kept shots still need). The
# kept shots are posed at the time their frames were made (`was` in shots.js) and read from out/final-story/ at
# n - (a - was): the call, the five list shots, send-one and the photo of photo-end; the end card through `stored`.
R4 = ('night-desk', 'split', 'all-night', 'handshake', 'handover', 'press-one', 'go', 'done', 'dinner') if STORY else ()
R4_ROOT = 'out/final-r4'
# Fur r5 (Meow's two notes on r4, 7 Dec 2026): the cut is r4's. Three shots are rendered again, at today's numbers, into
# out/final-r5/<shot>/: split (its left half; the right half is drawn again as it was), done and dinner. The other six
# r4 shots are read from out/final-r4/ and the kept shots from out/final-story/, as r4 read them.
R5 = ('split', 'done', 'dinner') if STORY else ()
R5_ROOT = 'out/final-r5'
# and handover's first frames, joined again from r4's kept Blender layers (join.py hides a helper still inside the case):
# 604 to 665, the frames with a helper still deep in the case (the last one rises out of it from 666), from
# out/final-r5/handover/; the rest of handover from out/final-r4/
R5_FRAMES = set(range(604, 666)) if STORY else set()
# Fur r6 (Meow's note on r5, the leaning sheet through the box, 7 Dec 2026; and the results cards in done): read from
# out/final-r6/<shot>/. all-night and handshake rendered again whole, night-desk's frames 0 to 52 (the sheet leaves
# the frame by 51), handover joined again whole from kept layers (604 to 665 r5's, 666 to 706 r4's), and done's 53
# frames whose plate changed (a results card in flight) joined again from r5's kept layers. The rest as r5 read it.
R6 = ('all-night', 'handshake', 'handover') if STORY else ()
R6_FRAMES = (set(range(0, 53)) | set(range(1340, 1357)) | set(range(1372, 1390)) | set(range(1405, 1423))) if STORY else set()
R6_ROOT = 'out/final-r6'
# Fur r7 (the check of things through things, 8 Dec 2026): read from out/final-r7/<shot>/, at today's frame numbers (no
# shift, kept shots included). go and send-one rendered again whole; handover 604 to 631 (the rep's paws at rest, the
# case down), list-draft 864 to 874 (the enquiry's flight round the sheet), done 1375 to 1443 (the owner's way to the
# door, the chair, and the fur without its floor clamp in the hops). The rest as r6 read it.
R7 = ('go', 'send-one') if STORY else ()
R7_FRAMES = (set(range(604, 632)) | set(range(864, 875)) | set(range(1375, 1444))) if STORY else set()
R7_ROOT = 'out/final-r7'
# Fur r8 (two small faults of r7, 8 Dec 2026): send-one rendered again whole (the pair 0.04 right, clear of the
# caption's full stop), read from out/final-r8/send-one/ at today's frame numbers. The rest as r7 read it.
R8 = ('send-one',) if STORY else ()
R8_ROOT = 'out/final-r8'
if STORY: KEPT = ('call', 'list-draft', 'list-file', 'list-report', 'list-sheet', 'list-invoice', 'send-one', 'photo-end')
# Fur r3 (6 Dec 2026): 'overnight' was cut, so the shots after it start 7 beats (120 frames) earlier. Their finished
# frames keep their round 2 numbers on disk (nothing renamed): `stored` in shots.js is where each was numbered from, and
# frame n is read from n - (a - stored). done whole, and photo-end's end card (its photo is read through `was`, above).
owner, shift = {}, {}
for name, a, b, was, mid, stored, wasB in cut:
    for n in range(a, b + 1):
        owner[n] = name
        if name in R4: continue                                                # rendered again at today's numbers
        if name in KEPT and (mid is None or n < mid):
            shift[n] = a - was if was is not None else 0
            # r4: on today's grid list-file and list-sheet are one frame longer than when they were rendered (69 frames,
            # were 68): their last frame reads the last stored one again (a one-frame hold; the picture is unchanged)
            if STORY and was is not None and mid is None and n - shift[n] > wasB: shift[n] = n - wasB
        elif stored is not None: shift[n] = a - stored
def src_of(n):
    if owner[n] in R8: return f'{R8_ROOT}/{owner[n]}/{n:04d}.png'
    if owner[n] in R7 or n in R7_FRAMES: return f'{R7_ROOT}/{owner[n]}/{n:04d}.png'
    return f'{R6_ROOT if owner[n] in R6 or n in R6_FRAMES else R5_ROOT if owner[n] in R5 or n in R5_FRAMES else R4_ROOT if owner[n] in R4 else FINAL}/{owner[n]}/{n - shift.get(n, 0):04d}.png'
# r9 (TREATMENT-4.md, 9 Dec 2026): the animatic of two new shots, yes and next, between send-one and done. Every other shot
# is r8's finished frame, read through r8's own sources above (src_of) at its r8 number: frame n of a shot in the r9 cut is
# its r8 frame a8 + (n - a9). The new shots are the browser's own frames without captions (passes.mjs --only clean, into
# out/r9-anim/<shot>/clean/). A shot one frame longer on the r9 grid than on r8's holds its last r8 frame (counted below).
# Without --r9 nothing here runs and the story cut is assembled exactly as r8.
# r9 in fur (9 Dec 2026): every frame of the r9 cut is read from out/final-r9/<shot>/NNNN.png at its r9 number: yes and next
# rendered there (render_shot.py --r9 --final-root out/final-r9), the 17 other shots hard links to their r8 frames
# (--link makes them, from src_r9's r8 sources). --anim reads the animatic's own sources, as it was made.
R9_NEW, R9_ANIM, R9_ROOT, held = ('yes', 'next'), 'out/r9-anim', 'out/final-r9', 0
names = owner
if A.r9:
    cut9 = json.loads(subprocess.run(['node', '-e', js, '--', '--cut', 'story', '--r9'], capture_output=True, text=True, check=True).stdout)
    at8 = {c[0]: (c[1], c[2]) for c in cut}
    at9 = {}
    for name, a, b, *_ in cut9:
        for n in range(a, b + 1): at9[n] = (name, a)
    names = {n: v[0] for n, v in at9.items()}
    def src_r8(n):
        name, a = at9[n]
        if name in R9_NEW: return f'{R9_ANIM}/{name}/clean/{n:04d}.png'
        a8, b8 = at8[name]; return src_of(min(max(a8 + n - a, a8), b8))
    src_r9 = src_r8 if A.anim else (lambda n: f'{R9_ROOT}/{at9[n][0]}/{n:04d}.png')
    if A.link:
        made = same = 0
        for n, (name, a) in sorted(at9.items()):
            if name in R9_NEW: continue
            dst, sr = src_r9(n), src_r8(n); os.makedirs(os.path.dirname(dst), exist_ok=True)
            if os.path.exists(dst):
                if not os.path.samefile(dst, sr): sys.exit(f'{dst} is there and is not {sr}')
                same += 1; continue
            os.link(sr, dst); made += 1
        print(f'r9 links: {made} made, {same} already there'); sys.exit(0)
    held = sum(1 for n, (name, a) in at9.items() if name not in R9_NEW and at8[name][0] + n - a > at8[name][1])
    last, cut = cut9[-1][2], cut9
src = (lambda n: f'{A.src}/{n:04d}.png') if A.src else src_r9 if A.r9 else src_of
if A.sources:                                                                  # the clips (clips.py): where each frame is read from, no check
    with open(A.sources, 'w') as f: json.dump({n: src(n) for n in range(0, last + 1)}, f)
    sys.exit(0)

if A.frames:                                                                   # a few frames only (a trial): each must be there
    frames = [int(x) for x in A.frames.split(',')]
    faults = [f'frame {n}: not a whole 1920x1080 PNG at {src(n)}' for n in frames if not png_ok(src(n))]
    print(f'{len(frames)} frames asked for; faults: {len(faults)}')
elif STORY:                                                                    # each frame from its own source; other files in a folder
    frames = list(range(0, last + 1))                                          # (an earlier round's frames, kept layers) are left alone
    faults = [f'frame {n} ({names[n]}): not a whole 1920x1080 PNG at {src(n)}' for n in frames if not png_ok(src(n))]
    if A.r9: print(f'r9: {len(cut)} shots, frames 0 to {last} ({last + 1}); ' + (f'yes and next from {R9_ANIM}, the rest from the r8 frames ({held} held)' if A.anim else f'every frame from {R9_ROOT} (the 17 r8 shots linked, {held} held)') + f'; faults: {len(faults)}')
    else: print(f'{len(cut)} shots, frames 0 to {last} ({last + 1}), {sum(1 for v in shift.values() if v)} of them read from other numbers; faults: {len(faults)}')
else:
    frames = list(range(0, last + 1))
    faults, seen = [], {}
    for name, a, b, *_ in cut:
        d = f'{FINAL}/{name}'
        if not os.path.isdir(d): faults.append(f'{name}: no folder'); continue
        for f in os.listdir(d):
            m = re.fullmatch(r'(\d{4})\.png', f)
            if not m: continue
            n = int(m.group(1)); seen.setdefault(n, []).append(name)
            if owner.get(n) != name: faults.append(f'{name}/{f}: frame {n} belongs to {owner.get(n)}')
    for n in frames:
        where = seen.get(n, [])
        if len(where) != 1: faults.append(f'frame {n}: in {len(where)} folders {where}')
        elif not png_ok(f'{FINAL}/{owner[n]}/{n:04d}.png'): faults.append(f'frame {n}: not a whole 1920x1080 PNG')
    print(f'{len(cut)} shots, frames 0 to {last} ({last + 1}); faults: {len(faults)}')
for x in faults[:50]: print('  ', x)
if faults: sys.exit(1)
if A.check: sys.exit(0)

if not STORY:
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT],
                          stdin=subprocess.PIPE)
    for n in frames:
        with open(src(n), 'rb') as f: ff.stdin.write(f.read())
    ff.stdin.close()
    if ff.wait(): sys.exit('ffmpeg failed')
    print('wrote', OUT); sys.exit(0)

# ---- the story cut: the overlay, drawn again, laid on each frame ----
try:
    import numpy as np
    from PIL import Image
except ImportError:                                                            # plain python has no numpy: run again through uv
    sys.exit(subprocess.run(['uv', 'run', '--with', 'numpy', '--with', 'pillow', 'python', os.path.abspath(__file__)] + sys.argv[1:]).returncode)
import time
OV = os.path.abspath('out/r9-overlay' if A.r9 else 'out/story-overlay'); t0 = time.time()
need = [n for n in frames if not os.path.exists(f'{OV}/overlay/{n:04d}.png')]
if need:
    subprocess.run(['python', os.path.expanduser('~/.cavies/job_slots.py'), '--who', 'cavies-film render', '--units', '4', '--',
                    'node', 'passes.mjs', '--cut', 'story', *(['--r9'] if A.r9 else []), '--shot', cut[0][0], '--dir', OV, '--only', 'overlay', '--frames', ','.join(map(str, need))], check=True)
t1 = time.time(); print(f'overlay drawn for {len(need)} frames in {t1 - t0:.1f}s')

def overlaid(n):
    """join.py's last step: the captions (sRGB, straight alpha) over the finished frame (sRGB)."""
    img = np.asarray(Image.open(src(n)).convert('RGB'))
    ov = np.asarray(Image.open(f'{OV}/overlay/{n:04d}.png').convert('RGBA'))
    if not ov[..., 3].any(): return img
    ov = ov.astype(np.float32) / 255; oa = ov[..., 3:4]
    out = ov[..., :3] * oa + img.astype(np.float32) / 255 * (1 - oa)
    return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)

if A.png:
    os.makedirs(A.png, exist_ok=True)
    for n in frames: Image.fromarray(overlaid(n)).save(f'{A.png}/{n:04d}.png')
    print(f'wrote {len(frames)} frames to {A.png}')
else:
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1920x1080', '-framerate', '30', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT],
                          stdin=subprocess.PIPE)
    for n in frames: ff.stdin.write(overlaid(n).tobytes())
    ff.stdin.close()
    if ff.wait(): sys.exit('ffmpeg failed')
    print('wrote', OUT)
print(f'laid on and written in {time.time() - t1:.1f}s')
if not A.keep_overlay and not A.frames and not A.r9: shutil.rmtree(OV, ignore_errors=True)   # r9: out/r9-overlay is kept (the animatic's and the fur's)
