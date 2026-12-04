"""Renders one shot of the film in fur, end to end, and can be stopped and run again (render group 1, 3 Dec 2026).

  python render_shot.py --shot after-morning [--chunk 16] [--mp4 <file>] [--strip <file>] [--frames 2405,2420]
  python render_shot.py --cut story --shot eat ...     (the story cut, 4 Dec 2026)

From this folder (showcase/film). For each chunk of frames not yet finished:
  1. browser passes (passes.mjs: plate, overlay, depth, mask, held) for those frames, in the job slots;
  2. Blender (blender/family_film.py --layer both: the fur and the contact layer from one scene build), under the GPU lock;
  3. the join (blender/join.py --check), in the job slots;
  4. each joined frame is checked (a whole 1920x1080 PNG), moved to out/final/<shot>/NNNN.png, and that frame's plates,
     depth, mask and EXRs are deleted.
The three stages overlap: the passes of the next chunk and the join of the last one run while Blender renders, so the
GPU is not left waiting on the browser or the join. The whole shot's state is exported first (state.json; its ear lag
and eating curves read neighbouring frames). A frame already in out/final/<shot>/ is skipped, so a stopped run picks up
where it left off; out/<shot>/ (the scratch) is removed when every frame is finished. Each chunk's timings and the
join's alignment numbers are appended to out/final/<shot>/log.jsonl; a flag (a character in the browser mask with no
fur over it, or fur well off its mask) is printed and logged, never fixed here.
--mp4 and --strip, once every frame is finished: the clip (no sound, as render.mjs encodes) and eight evenly spaced frames.
--cut story (4 Dec 2026): a shot of the story cut (src/shots.js). Its finished frames go to out/final-story/<shot>/ (never
out/final/, the old cut's), its scratch to out/story-work/<shot>/, and they carry no captions and no corner clock: no
overlay pass is made and the join leaves it off (join.py --no-overlay). assemble.py --cut story lays the overlay on.
"""
import argparse, json, os, queue, shutil, struct, subprocess, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
GPU_LOCK = ['python', 'C:/Users/Meow/oo-ml/gpu_lock.py', '--who', 'cavies-film blender', '--']
SLOTS = os.path.expanduser('~/.cavies/job_slots.py')
UV = ['uv', 'run', '--with', 'numpy', '--with', 'pillow', '--with', 'scipy', '--with', 'OpenEXR', 'python']

ap = argparse.ArgumentParser()
ap.add_argument('--shot', required=True); ap.add_argument('--chunk', type=int, default=16)
ap.add_argument('--mp4'); ap.add_argument('--strip'); ap.add_argument('--frames', help='only these frames (a trial)')
ap.add_argument('--keep', action='store_true', help='keep out/<shot>/ when done, and the passes and EXRs (to join again)')
ap.add_argument('--cut', default='old', choices=('old', 'story'), help='story: the story cut (no overlay on the frames; out/final-story/)')
A = ap.parse_args()
os.chdir(HERE)
STORY = A.cut == 'story'; CUTARG = ['--cut', 'story'] if STORY else []
if STORY: D = os.path.abspath(f'out/story-work/{A.shot}'); FINAL = os.path.abspath(f'out/final-story/{A.shot}')
else: D = os.path.abspath(f'out/{A.shot}'); FINAL = os.path.abspath(f'out/final/{A.shot}')
os.makedirs(D, exist_ok=True); os.makedirs(FINAL, exist_ok=True)
LOG = os.path.join(FINAL, 'log.jsonl'); lock = threading.Lock()
def log(**kw):
    with lock:
        with open(LOG, 'a') as f: f.write(json.dumps(dict(t=time.strftime('%Y-%m-%d %H:%M:%S'), **kw)) + '\n')
def say(*a, sep=' '):
    with lock: print(time.strftime('%H:%M:%S'), *a, sep=sep, flush=True)

def run(cmd, tag):
    """Run a command, keep its output; returns (seconds, seconds waited for the slot or the GPU, output lines)."""
    t0 = time.time(); waited = None; lines = []
    env = dict(os.environ, CAVIES_SLOTS_SAY_WAIT='1')
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', env=env)
    for ln in p.stdout:
        ln = ln.rstrip(); lines.append(ln)
        if ln.startswith('CAVIES-SLOT-WAITED:'): waited = float(ln.split(':')[1])
        if any(k in ln for k in ('Error', 'ERROR', 'Traceback', 'PAGE ERROR', 'FRAME ', 'JOIN ', 'waiting')): say(f'[{tag}]', ln[:200])
    p.wait()
    if p.returncode: say(f'[{tag}] FAILED ({p.returncode}):', *lines[-15:], sep='\n'); raise RuntimeError(f'{tag} failed')
    return time.time() - t0, waited or 0.0, lines

def slots(units, who, cmd): return ['python', SLOTS, '--who', who, '--units', str(units), '--'] + cmd

def png_ok(path):
    """A whole PNG of the film's size: the signature, the IHDR size and the IEND chunk at the end."""
    try:
        with open(path, 'rb') as f: head = f.read(24); f.seek(-12, 2); tail = f.read(12)
        return head[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II', head[16:24]) == (1920, 1080) and tail[4:8] == b'IEND'
    except OSError: return False

# ---- the whole shot's state (cheap; always fresh, so it matches the source) ----
t, w, _ = run(slots(4, 'cavies-film render', ['node', 'passes.mjs', '--shot', A.shot, '--dir', D, '--only', 'state'] + CUTARG), 'state')
st = json.load(open(f'{D}/state.json')); allf = [f['frame'] for f in st['frames']]
want = [int(x) for x in A.frames.split(',')] if A.frames else allf
todo = [n for n in want if not png_ok(f'{FINAL}/{n:04d}.png')]
say(f'{A.shot}: frames {allf[0]} to {allf[-1]} ({len(allf)}); finished {len(want) - len(todo)}, to do {len(todo)}')
chunks = [todo[i:i + A.chunk] for i in range(0, len(todo), A.chunk)]
fl = lambda ns: ','.join(map(str, ns))
PASSES = ('plate', 'depth', 'mask', 'held') if STORY else ('plate', 'overlay', 'depth', 'mask', 'held'); EXT = dict(plate='png', overlay='png', depth='f32', mask='rgba', held='rgba')
def scratch(n): return [f'{D}/{k}/{n:04d}.{EXT[k]}' for k in PASSES] + [f'{D}/blender/{n:04d}.exr', f'{D}/contact/{n:04d}.exr', f'{D}/comp/{n:04d}.png']

# ---- the three stages, overlapped ----
q_render, q_join = queue.Queue(maxsize=1), queue.Queue(maxsize=1); errors = []; T = dict(passes=0.0, blender=0.0, join=0.0, wait_gpu=0.0, wait_slots=0.0)
def put_end(q):
    while not errors:                     # wait for room (the next stage may still be busy), unless a stage has failed
        try: q.put(None, timeout=1); return
        except queue.Full: pass
def stage_passes():
    try:
        for ch in chunks:
            need = [n for n in ch if not all(os.path.exists(f'{D}/{k}/{n:04d}.{EXT[k]}') for k in PASSES)]
            if need:
                t, w, _ = run(slots(4, 'cavies-film render', ['node', 'passes.mjs', '--shot', A.shot, '--dir', D, '--only', ','.join(PASSES), '--frames', fl(need)] + CUTARG), 'passes')
                T['passes'] += t - w; T['wait_slots'] += w; log(stage='passes', frames=need, s=round(t, 1), waited=round(w, 1), per_frame=round((t - w) / len(need), 2))
            q_render.put(ch)
            if errors: return
    except Exception as e: errors.append(e)
    finally: put_end(q_render)
def stage_blender():
    try:
        while (ch := q_render.get()) is not None:
            need = [n for n in ch if not (os.path.exists(f'{D}/blender/{n:04d}.exr') and os.path.exists(f'{D}/contact/{n:04d}.exr'))]
            if need:
                t, w, lines = run(GPU_LOCK + [BLENDER, '-b', '-P', 'blender/family_film.py', '--', '--state', f'{D}/state.json', '--out', f'{D}/blender',
                                              '--contact-out', f'{D}/contact', '--layer', 'both', '--frames', fl(need)], 'blender')
                fr = [ln for ln in lines if ln.startswith('FRAME ')]; built = next((float(ln.split()[1][:-1]) for ln in lines if ln.startswith('BUILT')), 0.0)
                loop = next((float(ln.split('total ')[1].rstrip('s')) for ln in lines if ln.startswith('TIMES')), 0.0)
                w = max(0.0, t - built - loop - 4.0)    # the GPU lock's wait: the call's time less Blender's start (about 4 s), build and frames
                T['blender'] += t - w; T['wait_gpu'] += w
                log(stage='blender', frames=need, s=round(t, 1), waited=round(w, 1), built=built, per_frame=round((t - w) / len(need), 2), frame_lines=fr)
            q_join.put(ch)
            if errors: return
    except Exception as e: errors.append(e)
    finally: put_end(q_join)
def stage_join():
    try:
        while (ch := q_join.get()) is not None:
            t, w, _ = run(slots(2, 'cavies-film join', UV + ['blender/join.py', '--dir', D, '--frames', fl(ch), '--check'] + (['--no-overlay', '--matte-fill'] if STORY else [])), 'join')
            T['join'] += t - w; T['wait_slots'] += w
            chk = json.load(open(f'{D}/checks.json'))['frames']; flags = []
            byf = {f['frame']: f for f in st['frames']}
            for row in chk:
                fam = byf[row['frame']].get('family', {})
                for role in ('owner', 'partner', 'child', 'pup', 'paw'):
                    if not fam.get(role, {}).get('visible'): continue
                    r = row.get(role)
                    if r is None: flags.append(f"{row['frame']} {role}: no fur measured over its mask (off screen, hidden or missing)")
                    elif r['iou'] < 0.6 or r['offset_px'] > 25: flags.append(f"{row['frame']} {role}: iou {r['iou']}, offset {r['offset_px']} px")
            for n in ch:
                src = f'{D}/comp/{n:04d}.png'
                if not png_ok(src): raise RuntimeError(f'joined frame {n} is not a whole PNG')
                os.replace(src, f'{FINAL}/{n:04d}.png')
                for p in scratch(n):
                    if os.path.exists(p) and not A.keep: os.remove(p)
            for fl_ in flags: say('[check]', fl_)
            log(stage='join', frames=ch, s=round(t, 1), waited=round(w, 1), per_frame=round((t - w) / len(ch), 2), flags=flags, checks=chk)
            say(f'finished {ch[0]} to {ch[-1]}')
    except Exception as e: errors.append(e)

t_all = time.time()
th = [threading.Thread(target=f, daemon=True) for f in (stage_passes, stage_blender, stage_join)]
for x in th: x.start()
while any(x.is_alive() for x in th) and not errors: th[0].join(2); th[1].join(2); th[2].join(2)   # a failed stage stops the run (the threads are daemons)
if errors: say('STOPPED:', errors[0]); sys.exit(1)
n = len(todo)
if n:
    summ = dict(stage='shot', frames=n, wall_s=round(time.time() - t_all, 1), **{k: round(v, 1) for k, v in T.items()},
                per_frame={k: round(T[k] / n, 2) for k in ('passes', 'blender', 'join')}, wall_per_frame=round((time.time() - t_all) / n, 2))
    log(**summ); say('SHOT', json.dumps(summ))

left = [n for n in allf if not png_ok(f'{FINAL}/{n:04d}.png')]
if left: say(f'{len(left)} frames of the shot are not finished yet'); sys.exit(0 if A.frames else 1)
if not A.keep and not A.frames: shutil.rmtree(D, ignore_errors=True)
if A.mp4:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(st['fps']), '-start_number', str(allf[0]), '-i', f'{FINAL}/%04d.png',
                    '-frames:v', str(len(allf)), '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', A.mp4], check=True)
    say('wrote', A.mp4)
if A.strip:
    subprocess.run(UV + ['blender/sheets.py', '--evenstrip', A.strip, '--evenstrip-dir', FINAL, '--evenstrip-n', '8',
                         '--evenstrip-title', f'one-press-{"story-" if STORY else ""}fur-{A.shot} (frames {allf[0]} to {allf[-1]}), eight evenly spaced frames'], check=True)
    say('wrote', A.strip)
