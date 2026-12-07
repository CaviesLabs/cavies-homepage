"""The short clips, cut from the accepted film's own frames (clips round 1, 8 Dec 2026).

  python clips.py [--clip one-button] [--name r1] [--out <folder>]
  python clips.py --frames 700,760 --png <dir>          # a few clip frames as PNGs (both shapes), no film

From this folder (showcase/film). Nothing here renders: the picture is the film's finished frames without captions
(assemble.py --sources says where each is read from), the sound is the film's own mix (out/story/one-press-story-fur-
r8.wav). For each clip frame: a 1080 px wide window of the 1920x1080 frame, placed shot by shot (WINDOWS), with the
film's own caption lines laid on again in the film's type (DM Serif Display, Manrope) at a size a phone can read.
Two shapes: square 1080x1080 (captions on the film's scrim, bottom left; the list top left on the film's dark pill) and upright 1080x1920 (the same square
picture, the caption and the mark in a paper band above it). The end card is set again for the square from its parts.
The sound: the film's mix for the same frames, joined at the cut with a 10 ms crossfade, a short fade in at the start,
then one linear gain to -16 LUFS (checked: true peak under -1.5 dBTP). The accepted film and its commands are not
touched. Writes <out>/<clip>-square-<name>.mp4, <out>/<clip>-upright-<name>.mp4 and <out>/<clip>-<name>-sheet.jpg.
"""
import argparse, json, math, os, subprocess, sys, time, wave

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--clip', default='one-button'); ap.add_argument('--name', default='r1')
ap.add_argument('--out', default=os.path.normpath(os.path.join(HERE, '../../../output/showcase-2026-12/clips')))
ap.add_argument('--frames', default=None, help='clip frame numbers (0 = the clip\'s first frame), with --png')
ap.add_argument('--png', default=None)
ap.add_argument('--no-sheet', action='store_true')
A = ap.parse_args()
os.chdir(HERE)
try:
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
except ImportError:                                                            # plain python has no numpy: run again through uv
    sys.exit(subprocess.run(['uv', 'run', '--with', 'numpy', '--with', 'pillow', 'python', os.path.abspath(__file__)] + sys.argv[1:]).returncode)

FPS, BEAT = 30, 0.57147
MIX = 'out/story/one-press-story-fur-r8.wav'                                  # the accepted film's mix, before its AAC
WORK = 'out/clips'
os.makedirs(WORK, exist_ok=True)

# ---- the film's cut and where each finished frame is ----
js = ("import('./src/shots.js').then(m => console.log(JSON.stringify(m.ORDER.map(s => [s.name, s.a, s.b, "
      "s.mid === undefined ? null : s.mid]))))")
SH = {n: dict(a=a, b=b, fa=round(a * FPS), fb=round(b * FPS) - 1, mid=mid)
      for n, a, b, mid in json.loads(subprocess.run(['node', '-e', js, '--', '--cut', 'story'], capture_output=True, text=True, check=True).stdout)}
SRC_JSON = f'{WORK}/sources.json'
subprocess.run([sys.executable, 'assemble.py', '--cut', 'story', '--sources', SRC_JSON], check=True)
SRC = {int(k): v for k, v in json.load(open(SRC_JSON)).items()}
def shot_of(n): return next(k for k, s in SH.items() if s['fa'] <= n <= s['fb'])

# ---- the clips ----
# one-button: beat 40 (the last beat of handover, a bar line) to beat 70 (the end of list-invoice), then the end card's
# last 6 beats (98 to 104). The music runs in four-beat bars from beat 0; 70 and 98 sit at the same place in the bar
# (70 to 100, the seat's cut, would land half a bar off). 36 beats, 617 frames, 20.57 s.
CLIPS = {'one-button': [(690, 1203), (1684, 1786)]}
PARTS = CLIPS[A.clip]
FILM = [n for a, b in PARTS for n in range(a, b + 1)]                         # clip frame i shows film frame FILM[i]

# Each shot's window: the left edge x0 of a 1080 px window of the 1920 frame, as [(seconds into the shot, x0)], eased
# (smoothstep) between points. No zoom: the picture is the film's pixels.
WINDOWS = {
    'handover': [(0, 345)],                                                  # pass b (was 140): the owner's head 980 to 1410 whole, the
                                                                             # rep's eye at 435 to 475, the small helpers 800 to 1180
    'press-one': [(0, 380)],                                                 # the card, the button and the paw's pad whole
    'go': [(0, 0), (1.9, 250)],                                              # follows the three as they run in
    'list-draft': [(0, 60)],
    'list-file': [(0, 140)],                                                 # helper 130 to 620, folder 610 to 1240
    'list-report': [(0, 110)],
    'list-sheet': [(0, 100), (1.0, 100), (2.0, 180)],                        # helper 140 to 620, sheet 600 to 1390: both whole do not fit;
                                                                             # the face stays whole, the Check column is cut at its right
    'list-invoice': [(0, 110)],
    'photo-end': [(0, 420)],
}
def window(n):
    pts = WINDOWS[shot_of(n)]; t = n / FPS - SH[shot_of(n)]['a']
    if t <= pts[0][0]: return pts[0][1]
    for (t0, x0), (t1, x1) in zip(pts, pts[1:]):
        if t <= t1: k = (t - t0) / (t1 - t0); k = k * k * (3 - 2 * k); return round(x0 + (x1 - x0) * k)
    return pts[-1][1]

# ---- the type: the film's fonts and colours (src/style.css), its word timing (src/overlay.js) ----
SERIF = 'node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2'
SANS = 'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'
FG, SCRIM, PAPER, GREY, LIME, LIME2 = (0x39, 0x29, 0x2d), (0xee, 0xee, 0xe7), (0xf7, 0xf7, 0xf2), (0x68, 0x61, 0x5f), (0xdc, 0xf5, 0x9b), (0xa9, 0xd6, 0x3f)
_fc = {}
def font(path, px, wght=None):
    k = (path, px, wght)
    if k not in _fc:
        f = ImageFont.truetype(path, px)
        if wght: f.set_variation_by_axes([wght])
        _fc[k] = f
    return _fc[k]
clamp = lambda x: max(0.0, min(1.0, x))
seg = lambda t, a, b: clamp((t - a) / (b - a))
out5 = lambda k: 1 - (1 - k) ** 5
back = lambda k: 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2
bump = lambda t, a, b: math.sin(seg(t, a, b) * math.pi)

LIST = ['list-draft', 'list-file', 'list-report', 'list-sheet', 'list-invoice']
STEP = 0.08
# A caption: the shots it is on, its lines as [(word, seconds after the first shot's start)]. The film's lines, the
# film's times; the list line (one line in the film) is set on two lines here.
def words(text, t0): return [(w, t0 + i * STEP) for i, w in enumerate(text.split(' '))]
_lw = [(w, SH[n]['a'] - SH[LIST[0]]['a'] + 0.08) for w, n in zip('Proposals. Filing. Reports. Spreadsheets. Invoices.'.split(' '), LIST)]
CAPS = [
    dict(shots=['press-one'], lines=[words('You press one button.', 0.3)]),
    dict(shots=['go'], lines=[words('The cavies do the rest.', 0.2)]),
    dict(shots=LIST, lines=[_lw[:3], _lw[3:]], list=True, top=True),       # top left: at the bottom its two lines met the helpers' chins
]                                                                              # pass b: in the square, on the film's dark pill (below)
def cap_at(n):
    s = shot_of(n)
    for c in CAPS:
        if s in c['shots']: return c, n / FPS - SH[c['shots'][0]]['a']
    return None, 0

def draw_lines(img, lines, lt, px, x, y_top, lh=1.04):
    """The caption's words, each coming in as overlay.js has it: opacity and a lift of 0.35 em, out5 over 0.45 s."""
    f = font(SERIF, px); d = ImageDraw.Draw(img); sp = f.getlength(' ')
    for li, ln in enumerate(lines):
        cx = x; base = y_top + li * px * lh
        for w, t in ln:
            k = out5(seg(lt, t, t + 0.45))
            if k > 0: d.text((cx, base + (1 - k) * 0.35 * px), w, font=f, fill=FG + (round(255 * k),), anchor='la')
            cx += f.getlength(w) + sp

# Pass b: the square's list line on the film's dark caption pill (style.css .cap.panel .chip: rgba(29, 23, 32, 0.82),
# padding 14 40 22, radius 30, shadow 0 10 34 rgba(0, 0, 0, 0.25), at 80 px type; here in proportion to PILL_PX), cream
# type. One pill a line, stacked, top left. Each pill comes in with its line's first word as in overlay.js (opacity and
# a lift of 0.2 em, out5 from 0.06 s before the word to 0.34 s after) and widens with each word as it lands.
PILL_PX, PILL_X, PILL_Y, PILL_GAP = 56, 36, 28, 12
PILL_BG = (29, 23, 32)
def draw_pills(img, lines, lt, px, x, y):
    k8 = px / 80; pt, pb, padx, rad = 14 * k8, 22 * k8, 40 * k8, round(30 * k8)
    f = font(SERIF, px); sp = f.getlength(' '); asc = f.getmetrics()[0]; desc = f.getmetrics()[1]
    lh = 1.04 * px; ch = pt + lh + pb; base_off = pt + (lh - asc - desc) / 2 + asc
    W, H = img.size; lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sh = Image.new('L', (W, H), 0)
    dl, ds = ImageDraw.Draw(lay), ImageDraw.Draw(sh); txt = []
    for li, ln in enumerate(lines):
        w0 = ln[0][1]; kp = out5(seg(lt, w0 - 0.06, w0 + 0.34))
        if kp <= 0: continue
        top = y + li * (ch + PILL_GAP) + (1 - kp) * 0.2 * px
        tw = 0.0; cx = x + padx
        for j, (w, t) in enumerate(ln):
            kw = out5(seg(lt, t, t + 0.45))
            tw += (f.getlength(w) + (sp if j else 0)) * (1 if j == 0 else kw)
            if kw > 0: txt.append((cx, top + base_off + (1 - kw) * 0.35 * px, w, kw * kp))
            cx += f.getlength(w) + sp
        box = (x, round(top), round(x + 2 * padx + tw), round(top + ch))
        dl.rounded_rectangle(box, rad, fill=PILL_BG + (round(255 * 0.82 * kp),))
        ds.rounded_rectangle((box[0], box[1] + round(10 * k8), box[2], box[3] + round(10 * k8)), rad, fill=round(255 * 0.25 * kp))
    if not txt: return
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); shadow.putalpha(sh.filter(ImageFilter.GaussianBlur(34 * k8 / 2)))
    img.alpha_composite(shadow); img.alpha_composite(lay)
    tl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(tl)       # its own layer: ImageDraw replaces pixels, it does not blend
    for tx, ty, w, a in txt: d.text((tx, ty), w, font=f, fill=PAPER + (round(255 * a),), anchor='ls')
    img.alpha_composite(tl)

def text_w(lines, px):f = font(SERIF, px); return max(sum(f.getlength(w) for w, _ in ln) + f.getlength(' ') * (len(ln) - 1) for ln in lines)

# square: captions bottom left, 56 px in, the film's scrim (a paper ellipse from the corner) behind them
SQ_PX, SQ_LIST_PX, SQ_X, SQ_BOTTOM = 76, 66, 56, 56
def scrim(w, h, box_w, box_h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((xx / box_w) ** 2 + ((h - yy) / box_h) ** 2)
    return np.clip((0.72 - d) / (0.72 - 0.38), 0, 1) * 0.85
SCRIM_A = scrim(1080, 1080, 1100, 470)
SCRIM_T = np.flipud(scrim(1080, 1080, 1100, 430))                              # .scrim.tl: from the top left corner

# the end card, set again for the square from its parts (overlay.js, style.css .end.p4.u6): the lockup (the mark and
# cavies.studio), "We build the systems.", "You make the calls.", the lime call to action; the three helpers are the
# frame's own. Each lands on its beat of the card as in the film; from beat 98 only the call to action is still to land.
MARK = Image.open('public/organization-logo.png').convert('RGBA')
def mark(px):
    m = MARK.resize((px, px), Image.LANCZOS); r = round(px * 0.22)
    mask = Image.new('L', (px * 4, px * 4), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, px * 4 - 1, px * 4 - 1), r * 4, fill=255)
    m.putalpha(Image.fromarray(np.minimum(np.asarray(m.getchannel('A')), np.asarray(mask.resize((px, px), Image.LANCZOS)))))
    return m
def lockup(img, cx, y, px_mark, px_word, align='center', x=None):
    """The mark and 'cavies.studio' (cavies in 800, .studio in 500, all ink: u6)."""
    m = mark(px_mark); fb, fr = font(SANS, px_word, 800), font(SANS, px_word, 500)
    gap = round(px_mark * 0.2); w = px_mark + gap + fb.getlength('cavies') + fr.getlength('.studio')
    x0 = round(cx - w / 2) if align == 'center' else x
    img.alpha_composite(m, (x0, y)); d = ImageDraw.Draw(img); ty = y + px_mark / 2
    d.text((x0 + px_mark + gap, ty), 'cavies', font=fb, fill=FG, anchor='lm')
    d.text((x0 + px_mark + gap + fb.getlength('cavies'), ty), '.studio', font=fr, fill=FG, anchor='lm')
    return x0 + w

CTA_PX = 70
def cta_sprite():
    f = font(SANS, CTA_PX, 800); tw = f.getlength('Get your time back now')
    pw, ph = round(tw + 2 * 70), round(CTA_PX * 1.36 + 56); pad = 70
    im = Image.new('RGBA', (pw + 2 * pad, ph + 2 * pad + 20), (0, 0, 0, 0))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 22, pad + pw, pad + ph + 22), ph // 2, fill=FG + (82,))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(24)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((pad + 2, pad + 14, pad + pw - 2, pad + ph + 14), ph // 2, fill=LIME2 + (255,))     # 0 16px 0 -2px #a9d63f
    d.rounded_rectangle((pad, pad, pad + pw, pad + ph), ph // 2, fill=LIME + (255,), outline=FG + (255,), width=4)
    d.text((pad + pw / 2, pad + ph / 2 - 3), 'Get your time back now', font=f, fill=(0x2b, 0x1d, 0x21), anchor='mm')
    return im, (pad + pw / 2, pad + ph / 2), ph
CTA, CTA_C, CTA_H = cta_sprite()
CTA_TOP = 392
END_GRAD = np.clip((0.78 - np.arange(1080) / 1080) / 0.2, 0, 1)[:, None]   # .end.p4: paper to 58 %, clear by 78 %

def end_card(sq, n):
    pe = SH['photo-end']; lt = n / FPS - pe['a'] - pe['mid']; at = lambda k: k * BEAT
    a = np.asarray(sq).astype(np.float32); a = a * (1 - END_GRAD[..., None]) + np.array(PAPER, np.float32) * END_GRAD[..., None]
    img = Image.fromarray(a.round().astype(np.uint8)).convert('RGBA')
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
    lockup(lay, 540, 40, 100, 54)
    d = ImageDraw.Draw(lay)
    d.text((540, 160), 'We build the systems.', font=font(SERIF, 86), fill=FG, anchor='ma')
    d.text((540, 262), 'You make the calls.', font=font(SERIF, 56), fill=GREY, anchor='ma')
    img.alpha_composite(lay)                                                   # (in the film all three are in by beat 97.8)
    kc = seg(lt, at(5), at(5) + 0.5)
    if kc > 0:
        s = 0.86 + 0.14 * back(kc) + 0.035 * bump(lt, at(6), at(6) + 0.5)
        sp = CTA.resize((round(CTA.width * s), round(CTA.height * s)), Image.LANCZOS)
        al = np.asarray(sp).copy(); al[..., 3] = (al[..., 3].astype(np.float32) * out5(kc)).astype(np.uint8); sp = Image.fromarray(al)
        cy = CTA_TOP + CTA_H / 2 + (1 - out5(kc)) * 0.4 * CTA_PX
        img.alpha_composite(sp, (round(540 - CTA_C[0] * s), round(cy - CTA_C[1] * s)))
    return img.convert('RGB')

# upright: the band above the picture (the apps cover y < 250, y > 1520 and x > 950)
# the seat's start: mark 260 to 330, caption 360 to 520, picture 540 to 1620. Changed: the picture 40 px higher (500 to 1580), so the
# end card's helpers' faces stay above the apps' bottom 400; the caption band 336 to 492; the lockup a little larger
UP_PIC_Y, UP_X, UP_MARK_Y, UP_MARK, UP_WORD = 500, 64, 262, 60, 44
UP_CAP_TOP, UP_CAP_BOTTOM, UP_RIGHT = 336, 492, 950 - 24
def up_px(lines, want):
    px = want
    while text_w(lines, px) > UP_RIGHT - UP_X: px -= 1
    return px
UP_PX = min(up_px(c['lines'], 104 if not c.get('list') else 92) for c in CAPS if not c.get('list'))
UP_LIST_PX = up_px(CAPS[2]['lines'], 92)

END_I = next((i for i, n in enumerate(FILM) if shot_of(n) == 'photo-end'), len(FILM))   # the end card's first clip frame

def frame(i):
    """Clip frame i: (square, upright) as PIL RGB images."""
    n = FILM[i]; x0 = window(n)
    full = Image.open(SRC[n]).convert('RGB')
    pic = full.crop((x0, 0, x0 + 1080, 1080))
    if shot_of(n) == 'photo-end': sq = end_card(pic, n); pic_up = sq
    else:
        pic_up = pic
        c, lt = cap_at(n); sq = pic
        if c and c.get('list'):                                               # pass b: the pill, no scrim
            sq = pic.convert('RGBA'); draw_pills(sq, c['lines'], lt, PILL_PX, PILL_X, PILL_Y); sq = sq.convert('RGB')
        elif c:
            a = np.asarray(pic).astype(np.float32); al = (SCRIM_T if c.get('top') else SCRIM_A)[..., None]
            sq = Image.fromarray((a * (1 - al) + np.array(SCRIM, np.float32) * al).round().astype(np.uint8)).convert('RGBA')
            px = SQ_LIST_PX if c.get('list') else SQ_PX
            draw_lines(sq, c['lines'], lt, px, SQ_X, SQ_BOTTOM - px * 0.12 if c.get('top') else 1080 - SQ_BOTTOM - px * 1.04 * len(c['lines']))
            sq = sq.convert('RGB')
    up = Image.new('RGBA', (1080, 1920), PAPER + (255,))
    up.paste(pic_up, (0, UP_PIC_Y))
    # pass b: the band's lockup fades out over the last half beat before the end card, whose own lockup is then the only one
    ka = clamp((END_I - i) / FPS / (BEAT / 2))
    if ka > 0:
        lay = Image.new('RGBA', up.size, (0, 0, 0, 0)); lockup(lay, 0, UP_MARK_Y, UP_MARK, UP_WORD, align='left', x=UP_X)
        if ka < 1: lay.putalpha(Image.fromarray((np.asarray(lay.getchannel('A')).astype(np.float32) * ka).astype(np.uint8)))
        up.alpha_composite(lay)
    c, lt = cap_at(n)
    if c and shot_of(n) != 'photo-end':
        px = UP_LIST_PX if c.get('list') else UP_PX
        h = px * 1.04 * len(c['lines'])
        draw_lines(up, c['lines'], lt, px, UP_X, UP_CAP_TOP + (UP_CAP_BOTTOM - UP_CAP_TOP - h) / 2 - px * 0.08)
    return sq, up.convert('RGB')

if A.frames:
    os.makedirs(A.png, exist_ok=True)
    for i in map(int, A.frames.split(',')):
        sq, up = frame(i); sq.save(f'{A.png}/sq-{i:04d}.png'); up.save(f'{A.png}/up-{i:04d}.png')
    print(f'wrote {len(A.frames.split(","))} frames of each shape to {A.png} (film frames {[FILM[int(i)] for i in A.frames.split(",")]})'); sys.exit(0)

# ---- the sound: the film's mix for the same frames ----
def read_wav(p):
    with wave.open(p) as w: sr, ch = w.getframerate(), w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, ch)
    return sr, x.astype(np.float32) / 32768
sr, mix = read_wav(MIX)
XF = int(0.010 * sr); FIN = int(0.012 * sr)
pieces = []
for j, (a, b) in enumerate(PARTS):
    s0, s1 = round(a / FPS * sr), round((b + 1) / FPS * sr)
    p = mix[s0:s1 + (XF if j < len(PARTS) - 1 else 0)].copy()
    pieces.append(p)
outa = pieces[0]
outa[:FIN] *= np.sin(np.linspace(0, np.pi / 2, FIN))[:, None] ** 2           # the start: 12 ms in, no click
for p in pieces[1:]:                                                          # each join: 10 ms equal power crossfade, at the cut
    k = np.linspace(0, 1, XF)[:, None]
    tail = outa[-XF:] * np.cos(k * np.pi / 2); p = p.copy(); p[:XF] = p[:XF] * np.sin(k * np.pi / 2) + tail
    outa = np.concatenate([outa[:-XF], p])
n_samp = round(len(FILM) / FPS * sr); outa = outa[:n_samp]
assert len(outa) == n_samp, (len(outa), n_samp)
def write_wav(p, x):
    with wave.open(p, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 32767 / 32768) * 32768).round().astype(np.int16).tobytes())
raw = f'{WORK}/{A.clip}-raw.wav'; write_wav(raw, outa)
def ebu(p):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    t = r[r.rfind('Summary:'):]; import re
    return float(re.search(r'I:\s*(-?[\d.]+) LUFS', t).group(1)), float(re.search(r'Peak:\s*(-?[\d.]+|-inf) dBFS', t).group(1))
I0, TP0 = ebu(raw); gain = -16.0 - I0
wav = f'{WORK}/{A.clip}-{A.name}.wav'; write_wav(wav, outa * 10 ** (gain / 20))
I1, TP1 = ebu(wav)
print(f'sound: the film\'s mix over these frames {I0} LUFS, {TP0} dBTP; gain {gain:+.2f} dB; now {I1} LUFS, {TP1} dBTP')
if TP1 > -1.5: sys.exit(f'true peak {TP1} over -1.5 dBTP: not written')
os.remove(raw)

# ---- the picture: both shapes in one pass ----
os.makedirs(A.out, exist_ok=True)
def enc(w, h, path):
    return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-framerate', str(FPS), '-i', '-',
                             '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '192k', '-t', f'{len(FILM) / FPS:.4f}', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
SQ_OUT, UP_OUT = f'{A.out}/{A.clip}-square-{A.name}.mp4', f'{A.out}/{A.clip}-upright-{A.name}.mp4'
t0 = time.time(); e1, e2 = enc(1080, 1080, SQ_OUT), enc(1080, 1920, UP_OUT)
SHEET_AT = {}                                                                 # for the sheet: one frame a shot, its caption whole
for i in range(len(FILM)):
    sq, up = frame(i); e1.stdin.write(sq.tobytes()); e2.stdin.write(up.tobytes())
    SHEET_AT[shot_of(FILM[i])] = i                                           # the shot's last frame in the clip
    if i in SHEET_AT.values(): pass
e1.stdin.close(); e2.stdin.close()
if e1.wait() or e2.wait(): sys.exit('ffmpeg failed')
print(f'wrote {SQ_OUT} and {UP_OUT}: {len(FILM)} frames, {len(FILM) / FPS:.2f} s, in {time.time() - t0:.0f} s')
json.dump(dict(clip=A.clip, parts=PARTS, frames=len(FILM), seconds=round(len(FILM) / FPS, 3), windows=WINDOWS, square_px=[SQ_PX, PILL_PX],
               upright_px=[UP_PX, UP_LIST_PX], loudness_before=[I0, TP0], gain_db=round(gain, 2), loudness=[I1, TP1]),
          open(f'{WORK}/{A.clip}-{A.name}.json', 'w'), indent=1)

if A.no_sheet: sys.exit(0)
# ---- the sheet: per shape one frame a shot (its last frame in the clip: the caption whole), one upright with the
# apps' covered areas, and the same frames at 390 px wide, true size (what a phone shows) ----
picks = [(s, i) for s, i in SHEET_AT.items()]
shots = [frame(i) for _, i in picks]
def label_font(px): return ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', px)
CW = 420; LAB = 40; GAP = 16
cover = shots[3][1].copy().convert('RGBA'); ov = Image.new('RGBA', cover.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
for box in ((0, 0, 1080, 250), (0, 1520, 1080, 1920), (950, 0, 1080, 1920)): od.rectangle(box, fill=(220, 30, 60, 90), outline=(220, 30, 60, 255), width=4)
cover.alpha_composite(ov); cover = cover.convert('RGB')
rows = [('Square 1080x1080, one frame a shot (its last frame in the clip), captions on', [s for s, _ in shots], CW, CW),
        ('Upright 1080x1920, the same frames; last cell: the apps\' buttons cover the red areas (top 250, bottom 400, right 130)', [u for _, u in shots] + [cover], CW, round(CW * 1920 / 1080)),
        ('At 390 px wide, true size: what a phone shows (square)', [s for s, _ in shots], 390, 390),
        ('At 390 px wide, true size: what a phone shows (upright)', [u for _, u in shots], 390, 693)]
# pass b: the five list frames and the opening frame of the square at full size, so the pill and the faces can be read
full = [(0, frame(0)[0])] + [(i, sq) for (s, i), (sq, _) in zip(picks, shots) if s in LIST]
rows.append(('Square at full size, 1080 px: the opening frame and the five list frames (the pill: DM Serif %d px, cream on the film\'s dark pill)' % PILL_PX,
             [im for _, im in full], 1080, 1080))
FULL_LAB = [f'{shot_of(FILM[i])}  clip {i}, film {FILM[i]}' for i, _ in full]
W = max(len(r[1]) * (r[2] + GAP) for r in rows) + GAP
H = 70 + sum(LAB + r[3] + LAB + GAP for r in rows)
sheet = Image.new('RGB', (W, H), (24, 24, 24)); d = ImageDraw.Draw(sheet)
d.text((GAP, 16), f'{A.clip} {A.name}: film frames {PARTS[0][0]} to {PARTS[0][1]}, then {PARTS[1][0]} to {PARTS[1][1]}; {len(FILM)} frames, {len(FILM) / FPS:.2f} s; sound {I1} LUFS, {TP1} dBTP', fill=(255, 255, 255), font=label_font(30))
y = 70
for title, ims, w, h in rows:
    d.text((GAP, y + 4), title, fill=(255, 255, 255), font=label_font(24)); y += LAB
    for k, im in enumerate(ims):
        x = GAP + k * (w + GAP)
        lab = FULL_LAB[k] if w == 1080 else f'{picks[k][0]}  clip {picks[k][1]}, film {FILM[picks[k][1]]}' if k < len(picks) else 'covered areas'
        d.text((x, y + 4), lab, fill=(220, 220, 220), font=label_font(18))
        sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + LAB - 6))
    y += LAB + h + GAP
sp = f'{A.out}/{A.clip}-{A.name}-sheet.jpg'; sheet.save(sp, quality=90); print('wrote', sp)
