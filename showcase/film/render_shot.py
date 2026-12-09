"""Renders one shot of the film in fur, end to end, and can be stopped and run again (render group 1, 3 Dec 2026).

  python render_shot.py --shot after-morning [--chunk 16] [--mp4 <file>] [--strip <file>] [--frames 2405,2420]
  python render_shot.py --cut story --shot eat ...     (the story cut, 4 Dec 2026)

From this folder (showcase/film). For each chunk of frames not yet finished:
  1. browser passes (passes.mjs: plate, overlay, depth, mask, held) for those frames, in the job slots;
  2. Blender (blender/family_film.py --layer both: the fur and the contact layer from one scene build), under the GPU lock, inside it in the job slots
     (`job_slots.py --who "cavies-film blender" --units 6`, at the queue's below-normal priority; 7 Dec 2026);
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

The fur pass of the story cut (5 Dec 2026), --cut story only:
- The split. `--shot split` renders each half as a shot of its own (passes.mjs --half left|right: that half's view, full
  frame), into out/story-work/split-<half>/ and its finished frames into out/story-work/split/<half>/, then lays the
  middle 956 columns of each into the frame as the page does (blender/split_join.py: paper, the left half at x 0, the
  right half at the state's split.at with its split.alpha) and writes out/final-story/split/NNNN.png like any shot. A
  right-half frame with alpha 0 is not drawn at all (it is paper).
- Plate-only frames. A frame with no fur in it (no helper and nobody of the family visible: the split's right half,
  the photo) is its plate: no Blender, no join.
- The button's shots (handover, press-one, go) keep their Blender layers (the EXRs, fur and contact) in
  <final>/<shot>/layers/, so a change of the button's cap (plate only) costs new browser passes and a join, not Blender:
  `--rejoin` takes every frame that has kept layers, draws its passes again and joins it over the finished frame.
  `--keep-layers` keeps them for any other shot.
- `--final-root <dir>`: the finished frames go to <dir>/<shot>/ (a trial: out/trial-story), not out/final-story.
- `--r9` (9 Dec 2026): the r9 cut, with yes and next (TREATMENT-4.md); the passes open the page with ?r9=1.
- `--stage passes|blender|join|finish` with `--no-queue`: one stage alone, its commands run as they are, not through the
  job slots or the GPU lock. So the trial of many shots waits once in each queue: one queued job runs the passes stage
  of every shot, one GPU lock the Blender stage of every shot, one queued job the joins (README, the fur pass). `all`
  (the default) is the overlapped pipeline above. `passes` also writes the whole shot's state.
"""
import argparse, json, os, queue, shutil, struct, subprocess, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
GPU_LOCK = ['python', 'C:/Users/Meow/oo-ml/gpu_lock.py', '--who', 'cavies-film blender', '--']
# (7 Dec 2026, the pipeline conductor: Blender ran at normal priority on about 6 processors outside the job queue.) Blender
# runs as the queue's own child inside the GPU lock: the lock outside, so a wait for the GPU holds no heavy slot
BLENDER_SLOTS = ['python', os.path.expanduser('~/.cavies/job_slots.py'), '--who', 'cavies-film blender', '--units', '6', '--']
SLOTS = os.path.expanduser('~/.cavies/job_slots.py')
UV = ['uv', 'run', '--with', 'numpy', '--with', 'pillow', '--with', 'scipy', '--with', 'OpenEXR', 'python']
FAM_ROLES = ('owner', 'partner', 'child', 'rep', 'pup', 'paw')
BUTTON_SHOTS = ('handover', 'press-one', 'go')          # the story cut: the shots whose plates a change of the button's cap changes

ap = argparse.ArgumentParser()
ap.add_argument('--shot', required=True); ap.add_argument('--chunk', type=int, default=16)
ap.add_argument('--mp4'); ap.add_argument('--strip'); ap.add_argument('--frames', help='only these frames (a trial): 805,812 or 1805-1975')
ap.add_argument('--keep', action='store_true', help='keep out/<shot>/ when done, and the passes and EXRs (to join again)')
ap.add_argument('--cut', default='old', choices=('old', 'story'), help='story: the story cut (no overlay on the frames; out/final-story/)')
ap.add_argument('--final-root', default=None, help='story: where the finished frames go (default out/final-story)')
ap.add_argument('--stage', default='all', choices=('all', 'passes', 'blender', 'join', 'finish'))
ap.add_argument('--no-queue', action='store_true', help='run the commands as they are (inside one queued job), not through the slots or the GPU lock')
ap.add_argument('--keep-layers', action='store_true', help='story: keep the Blender layers in <final>/<shot>/layers/ (on by default for the button shots)')
ap.add_argument('--rejoin', action='store_true', help='story: join again every frame whose Blender layers are kept (a new plate, the same fur)')
ap.add_argument('--r9', action='store_true', help='story: the r9 cut (TREATMENT-4.md: yes and next after send-one); the page opens with ?r9=1')
A = ap.parse_args()
os.chdir(HERE)
STORY = A.cut == 'story'; CUTARG = (['--cut', 'story'] + (['--r9'] if A.r9 else [])) if STORY else []
if A.r9 and not STORY: sys.exit('--r9 is for --cut story')
if STORY:
    ROOT = os.path.abspath(A.final_root or 'out/final-story')
    D = os.path.abspath(f'out/story-work/{A.shot}'); FINAL = os.path.join(ROOT, A.shot)
else: D = os.path.abspath(f'out/{A.shot}'); FINAL = os.path.abspath(f'out/final/{A.shot}')
KEEP_LAYERS = STORY and (A.keep_layers or A.shot in BUTTON_SHOTS); LAYERS = os.path.join(FINAL, 'layers')
os.makedirs(FINAL, exist_ok=True)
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

def slots(units, who, cmd): return cmd if A.no_queue else ['python', SLOTS, '--who', who, '--units', str(units), '--'] + cmd
def gpu(cmd): return cmd if A.no_queue else GPU_LOCK + BLENDER_SLOTS + cmd

def png_ok(path):
    """A whole PNG of the film's size: the signature, the IHDR size and the IEND chunk at the end."""
    try:
        with open(path, 'rb') as f: head = f.read(24); f.seek(-12, 2); tail = f.read(12)
        return head[:8] == b'\x89PNG\r\n\x1a\n' and struct.unpack('>II', head[16:24]) == (1920, 1080) and tail[4:8] == b'IEND'
    except OSError: return False
fl = lambda ns: ','.join(map(str, ns))
EXT = dict(plate='png', overlay='png', depth='f32', mask='rgba', held='rgba')
PASSES = ('plate', 'depth', 'mask', 'held') if STORY else ('plate', 'overlay', 'depth', 'mask', 'held')

class Unit:
    """What one Blender pipeline runs over: the shot, or one half of the split."""
    def __init__(self, half=None):
        self.half = half
        self.D = D if half is None else os.path.abspath(f'out/story-work/split-{half}')
        self.FIN = FINAL if half is None else os.path.abspath(f'out/story-work/split/{half}')
        self.arg = CUTARG + (['--half', half] if half else []); self.tag = half or A.shot
        os.makedirs(self.D, exist_ok=True); os.makedirs(self.FIN, exist_ok=True)
        self.st = None; self.byf = {}
    def load(self):
        self.st = json.load(open(f'{self.D}/state.json')); self.byf = {f['frame']: f for f in self.st['frames']}
    def fur(self, n):
        """A frame has fur in it: a helper or anybody of the family is visible (else it is its plate, story cut only)."""
        if not STORY: return True
        f = self.byf[n]
        return any(c.get('visible') for c in f.get('cavies', [])) or any(f.get('family', {}).get(r, {}).get('visible') for r in FAM_ROLES)
    def drawn(self, n):
        """The split's halves: a half not yet faded in (alpha 0) is paper, and is not drawn."""
        sp = self.byf[n].get('split'); return not (sp and sp.get('alpha', 1) <= 0)
    def scratch(self, n):
        return [f'{self.D}/{k}/{n:04d}.{EXT[k]}' for k in PASSES] + [f'{self.D}/blender/{n:04d}.exr', f'{self.D}/contact/{n:04d}.exr', f'{self.D}/comp/{n:04d}.png']
    def lay(self, kind, n): return os.path.join(LAYERS, kind, f'{n:04d}.exr')

    # ---- the stages, each on a list of frames ----
    def state(self):
        t, w, _ = run(slots(4, 'cavies-film render', ['node', 'passes.mjs', '--shot', A.shot, '--dir', self.D, '--only', 'state'] + self.arg), f'state {self.tag}')
        self.load(); log(stage='state', half=self.half, s=round(t, 1), waited=round(w, 1))
        return t, w
    def passes(self, ch):
        need = [n for n in ch if not all(os.path.exists(f'{self.D}/{k}/{n:04d}.{EXT[k]}') for k in (PASSES if self.fur(n) else ('plate',)))]
        if not need: return 0.0, 0.0
        only = PASSES if any(self.fur(n) for n in need) else ('plate',)
        t, w, _ = run(slots(4, 'cavies-film render', ['node', 'passes.mjs', '--shot', A.shot, '--dir', self.D, '--only', ','.join(only), '--frames', fl(need)] + self.arg), f'passes {self.tag}')
        log(stage='passes', half=self.half, frames=need, s=round(t, 1), waited=round(w, 1), per_frame=round((t - w) / len(need), 2))
        return t, w
    def blender(self, ch):
        for n in ch:                                                      # kept layers (the button shots): no Blender
            for kind in ('blender', 'contact'):
                src, dst = self.lay(kind, n), f'{self.D}/{kind}/{n:04d}.exr'
                if os.path.exists(src) and not os.path.exists(dst): os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(src, dst)
        need = [n for n in ch if self.fur(n) and not (os.path.exists(f'{self.D}/blender/{n:04d}.exr') and os.path.exists(f'{self.D}/contact/{n:04d}.exr'))]
        if not need: return 0.0, 0.0
        t, w, lines = run(gpu([BLENDER, '-b', '-P', 'blender/family_film.py', '--', '--state', f'{self.D}/state.json', '--out', f'{self.D}/blender',
                               '--contact-out', f'{self.D}/contact', '--layer', 'both', '--frames', fl(need)]), f'blender {self.tag}')
        fr = [ln for ln in lines if ln.startswith('FRAME ')]; built = next((float(ln.split()[1][:-1]) for ln in lines if ln.startswith('BUILT')), 0.0)
        loop = next((float(ln.split('total ')[1].rstrip('s')) for ln in lines if ln.startswith('TIMES')), 0.0)
        w_slot = w                                                        # the job queue's own wait (CAVIES-SLOT-WAITED), inside the lock's
        w = 0.0 if A.no_queue else max(0.0, t - built - loop - 4.0)       # the whole wait, the GPU lock's and the queue's: the call's time less Blender's start (about 4 s), build and frames
        log(stage='blender', half=self.half, frames=need, s=round(t, 1), waited=round(w, 1), waited_slots=round(w_slot, 1), built=built, per_frame=round((t - w) / len(need), 2), frame_lines=fr)
        return t, w
    def join(self, ch):
        t = w = 0.0; furs = [n for n in ch if self.fur(n)]; flags = []; chk = []
        if furs:
            t, w, _ = run(slots(2, 'cavies-film join', UV + ['blender/join.py', '--dir', self.D, '--frames', fl(furs), '--check'] + (['--no-overlay', '--matte-fill'] if STORY else [])), f'join {self.tag}')
            chk = json.load(open(f'{self.D}/checks.json'))['frames']
            for row in chk:
                fam = self.byf[row['frame']].get('family', {})
                for role in FAM_ROLES:
                    if not fam.get(role, {}).get('visible'): continue
                    r = row.get(role)
                    if r is None: flags.append(f"{row['frame']} {role}: no fur measured over its mask (off screen, hidden or missing)")
                    elif r['iou'] < 0.6 or r['offset_px'] > 25: flags.append(f"{row['frame']} {role}: iou {r['iou']}, offset {r['offset_px']} px")
        os.makedirs(f'{self.D}/comp', exist_ok=True)
        for n in ch:
            if not self.fur(n): shutil.copyfile(f'{self.D}/plate/{n:04d}.png', f'{self.D}/comp/{n:04d}.png')   # nobody in it: the plate is the frame
        return t, w, flags, chk
    def settle(self, ch):
        """Move each joined frame to its finished place; keep the layers where asked; delete the scratch."""
        for n in ch:
            src = f'{self.D}/comp/{n:04d}.png'
            if not png_ok(src): raise RuntimeError(f'joined frame {n} is not a whole PNG')
            os.replace(src, f'{self.FIN}/{n:04d}.png')
            if KEEP_LAYERS and self.fur(n):
                for kind in ('blender', 'contact'):
                    p = f'{self.D}/{kind}/{n:04d}.exr'
                    if os.path.exists(p): os.makedirs(os.path.dirname(self.lay(kind, n)), exist_ok=True); os.replace(p, self.lay(kind, n))
            for p in self.scratch(n):
                if os.path.exists(p) and not A.keep: os.remove(p)

    def pipeline(self, todo):
        """The three stages overlapped, in chunks (the default, --stage all)."""
        chunks = [todo[i:i + A.chunk] for i in range(0, len(todo), A.chunk)]
        q_render, q_join = queue.Queue(maxsize=1), queue.Queue(maxsize=1); errors = []; T = dict(passes=0.0, blender=0.0, join=0.0, wait_gpu=0.0, wait_slots=0.0)
        def put_end(q):
            while not errors:                     # wait for room (the next stage may still be busy), unless a stage has failed
                try: q.put(None, timeout=1); return
                except queue.Full: pass
        def stage_passes():
            try:
                for ch in chunks:
                    t, w = self.passes(ch); T['passes'] += t - w; T['wait_slots'] += w
                    q_render.put(ch)
                    if errors: return
            except Exception as e: errors.append(e)
            finally: put_end(q_render)
        def stage_blender():
            try:
                while (ch := q_render.get()) is not None:
                    t, w = self.blender(ch); T['blender'] += t - w; T['wait_gpu'] += w
                    q_join.put(ch)
                    if errors: return
            except Exception as e: errors.append(e)
            finally: put_end(q_join)
        def stage_join():
            try:
                while (ch := q_join.get()) is not None:
                    t, w, flags, chk = self.join(ch); T['join'] += t - w; T['wait_slots'] += w
                    self.settle(ch)
                    for fl_ in flags: say('[check]', fl_)
                    log(stage='join', half=self.half, frames=ch, s=round(t, 1), waited=round(w, 1), per_frame=round((t - w) / max(1, len(ch)), 2), flags=flags, checks=chk)
                    say(f'finished {self.tag} {ch[0]} to {ch[-1]}')
            except Exception as e: errors.append(e)
        t_all = time.time()
        th = [threading.Thread(target=f, daemon=True) for f in (stage_passes, stage_blender, stage_join)]
        for x in th: x.start()
        while any(x.is_alive() for x in th) and not errors: th[0].join(2); th[1].join(2); th[2].join(2)   # a failed stage stops the run (the threads are daemons)
        if errors: say('STOPPED:', errors[0]); sys.exit(1)
        n = len(todo)
        if n:
            summ = dict(stage='shot', half=self.half, frames=n, wall_s=round(time.time() - t_all, 1), **{k: round(v, 1) for k, v in T.items()},
                        per_frame={k: round(T[k] / n, 2) for k in ('passes', 'blender', 'join')}, wall_per_frame=round((time.time() - t_all) / n, 2))
            log(**summ); say('SHOT', json.dumps(summ))

SPLIT = STORY and A.shot == 'split'
units = [Unit('left'), Unit('right')] if SPLIT else [Unit()]

# ---- the whole shot's state (cheap; always fresh, so it matches the source), or the one the passes stage wrote ----
for u in units:
    if A.stage in ('all', 'passes') or not os.path.exists(f'{u.D}/state.json'): u.state()
    else: u.load()
allf = [f['frame'] for f in units[0].st['frames']]
def frames_arg(t):                                       # 805,812 or a range 1805-1975 (both ends in), or both
    out = []
    for x in t.split(','):
        a, _, b = x.partition('-'); out += list(range(int(a), int(b) + 1)) if b else [int(a)]
    return out
want = frames_arg(A.frames) if A.frames else allf
if A.rejoin:
    if not STORY: sys.exit('--rejoin is for the story cut')
    want = sorted(n for n in want if os.path.exists(os.path.join(LAYERS, 'blender', f'{n:04d}.exr')))
    say(f'{A.shot}: joining again {len(want)} frames from their kept layers')
    for n in want:
        for p in [f'{FINAL}/{n:04d}.png'] + [f'{u.FIN}/{n:04d}.png' for u in units if u.half]:
            if os.path.exists(p): os.remove(p)
todo = [n for n in want if not png_ok(f'{FINAL}/{n:04d}.png')]
say(f'{A.shot}: frames {allf[0]} to {allf[-1]} ({len(allf)}); finished {len(want) - len(todo)}, to do {len(todo)}')
per = {u.tag: [n for n in todo if u.drawn(n) and not png_ok(f'{u.FIN}/{n:04d}.png')] for u in units}

if A.stage == 'all':
    for u in units: u.pipeline(per[u.tag])
else:
    for u in units:
        ns = per[u.tag]
        if not ns: continue
        if A.stage == 'passes': u.passes(ns)
        elif A.stage == 'blender': u.blender(ns)
        elif A.stage == 'join':
            t, w, flags, chk = u.join(ns); u.settle(ns)
            for fl_ in flags: say('[check]', fl_)
            log(stage='join', half=u.half, frames=ns, s=round(t, 1), waited=round(w, 1), per_frame=round((t - w) / max(1, len(ns)), 2), flags=flags, checks=chk)
    if not (A.stage == 'finish' or (A.stage == 'join' and SPLIT)): say(f'stage {A.stage} done'); sys.exit(0)

# ---- the split: the halves laid into the frame ----
if SPLIT and todo:
    ready = [n for n in todo if all(png_ok(f'{u.FIN}/{n:04d}.png') or not u.drawn(n) for u in units)]
    if ready:
        t0 = time.time()
        subprocess.run(UV + ['blender/split_join.py', '--left', units[0].D, '--right', units[1].D, '--left-fin', units[0].FIN, '--right-fin', units[1].FIN,
                             '--out', FINAL, '--frames', fl(ready)], check=True)
        log(stage='split', frames=ready, s=round(time.time() - t0, 1)); say(f'split: laid {len(ready)} frames')

left = [n for n in allf if not png_ok(f'{FINAL}/{n:04d}.png')]
if left: say(f'{len(left)} frames of the shot are not finished yet'); sys.exit(0 if A.frames else 1)
if not A.keep and not A.frames:
    for u in units: shutil.rmtree(u.D, ignore_errors=True)
    if SPLIT: shutil.rmtree(os.path.abspath('out/story-work/split'), ignore_errors=True)
st = units[0].st
if A.mp4:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(st['fps']), '-start_number', str(allf[0]), '-i', f'{FINAL}/%04d.png',
                    '-frames:v', str(len(allf)), '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', A.mp4], check=True)
    say('wrote', A.mp4)
if A.strip:
    subprocess.run(UV + ['blender/sheets.py', '--evenstrip', A.strip, '--evenstrip-dir', FINAL, '--evenstrip-n', '8',
                         '--evenstrip-title', f'one-press-{"story-" if STORY else ""}fur-{A.shot} (frames {allf[0]} to {allf[-1]}), eight evenly spaced frames'], check=True)
    say('wrote', A.strip)
