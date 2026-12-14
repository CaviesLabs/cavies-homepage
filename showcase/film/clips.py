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
ap.add_argument('--clip', default='one-button', help='one-button, the-late-night, the-evening-back (r8 frames) or room-for-more (r9 frames)'); ap.add_argument('--name', default='r1')
ap.add_argument('--out', default=os.path.normpath(os.path.join(HERE, '../../../output/showcase-2026-12/clips')))
ap.add_argument('--frames', default=None, help='clip frame numbers (0 = the clip\'s first frame), with --png')
ap.add_argument('--png', default=None)
ap.add_argument('--no-sheet', action='store_true')
ap.add_argument('--pillcheck', action='store_true', help='per frame: does any word that shows sit outside its pill? (no render, no sound)')
ap.add_argument('--windows', default=None, help='write the clip\'s window x0 for every clip frame to this JSON file, and print each shot\'s first, last, fastest step and hold')
ap.add_argument('--combine', default=None, help='clips, comma separated: put their sheets (out/clips/<clip>-<name>-sheet.png) on one, <out>/clips-<name>-sheet.jpg')
A = ap.parse_args()
os.chdir(HERE)
try:
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
except ImportError:                                                            # plain python has no numpy: run again through uv
    sys.exit(subprocess.run(['uv', 'run', '--with', 'numpy', '--with', 'pillow', 'python', os.path.abspath(__file__)] + sys.argv[1:]).returncode)

if A.combine:                                                                  # one sheet for the round
    ims = [Image.open(f'out/clips/{c}-{A.name}-sheet.png').convert('RGB') for c in A.combine.split(',')]
    sh = Image.new('RGB', (max(i.width for i in ims), sum(i.height for i in ims)), (24, 24, 24)); y = 0
    for i in ims: sh.paste(i, (0, y)); y += i.height
    p = f'{A.out}/clips-{A.name}-sheet.jpg'; sh.save(p, quality=88); print('wrote', p, sh.size); sys.exit(0)

FPS, BEAT = 30, 0.57147
R9 = A.clip in ('room-for-more',)                                              # round 3: cut from the r9 film (19 shots, 116 beats), not r8
MIX = 'out/story/one-press-story-fur-r9.wav' if R9 else 'out/story/one-press-story-fur-r8.wav'   # the accepted film's mix, before its AAC
WORK = 'out/clips'
os.makedirs(WORK, exist_ok=True)

# ---- the film's cut and where each finished frame is ----
js = ("import('./src/shots.js').then(m => console.log(JSON.stringify(m.ORDER.map(s => [s.name, s.a, s.b, "
      "s.mid === undefined ? null : s.mid]))))")
SH = {n: dict(a=a, b=b, fa=round(a * FPS), fb=round(b * FPS) - 1, mid=mid)
      for n, a, b, mid in json.loads(subprocess.run(['node', '-e', js, '--', '--cut', 'story'] + (['--r9'] if R9 else []), capture_output=True, text=True, check=True).stdout)}
SRC_JSON = f'{WORK}/sources-r9.json' if R9 else f'{WORK}/sources.json'
subprocess.run([sys.executable, 'assemble.py', '--cut', 'story'] + (['--r9'] if R9 else []) + ['--sources', SRC_JSON], check=True)
SRC = {int(k): v for k, v in json.load(open(SRC_JSON)).items()}
def shot_of(n): return next(k for k, s in SH.items() if s['fa'] <= n <= s['fb'])

# ---- the clips ----
# Beat k of the film's music is at 0.1333 + k * BEAT s (shots.js), and it runs in four-beat bars from beat 0.
# one-button: beat 40 (the last beat of handover, a bar line) to beat 70 (the end of list-invoice), then the end card's
# last 6 beats (98 to 104). 70 and 98 sit at the same place in the bar (70 to 100, the seat's cut, would land half a bar
# off). 36 beats, 617 frames, 20.57 s.
# the-late-night (round 2): night-desk, split and all-night (beats 0 to 24), then the end card from beat 96 (a bar line,
# like 24). From 96 the lockup and "We build the systems." are in, "You make the calls." lands on 97 and the call to action
# on 99, as in the film, and the card is whole for the last 2.4 s. 32 beats, 553 frames, 18.43 s.
# the-evening-back (round 2): done, dinner, the photo and the whole end card (beats 77 to 104), the film's own ending, run
# on as in the film with no join. 27 beats, 463 frames, 15.43 s.
# room-for-more (round 3, from the r9 film): send-one from its first frame (beat 70, frame 1204), yes and next whole (to beat 89,
# frame 1529), then the end card from beat 109 (frame 1873) to the film's end (frame 1992, beat 116). 89 and 109 are the same place
# in the four-beat bar (both 1 in 4), so the join keeps the bar; the card is in from its beat 0 (106) and 109 is its beat 3, where
# "You make the calls." lands; the call to action lands on 111 and the card is whole for the last 2.3 s. 446 frames, 14.87 s.
CLIPS = {'one-button': [(690, 1203), (1684, 1786)],
         'room-for-more': [(1204, 1529), (1873, 1992)],
         'the-late-night': [(0, 415), (1650, 1786)],
         'the-evening-back': [(1324, 1786)]}
PARTS = CLIPS[A.clip]
FILM = [n for a, b in PARTS for n in range(a, b + 1)]                         # clip frame i shows film frame FILM[i]
AN_TURN = float(subprocess.run(['node', '-e', "import('./src/night.js').then(m => console.log(m.ALL_NIGHT_TURN))"], capture_output=True, text=True, check=True).stdout)
def part_of(n):
    s = shot_of(n)
    if s == 'split': return 'split, home' if n < SPLIT_AT else 'split, photo'
    if s == 'photo-end': return 'end card' if is_end(n) else 'photo'
    return s
def is_end(n): return shot_of(n) == 'photo-end' and n / FPS - SH['photo-end']['a'] >= SH['photo-end']['mid'] - 1e-6   # the end card, not the photo

# Each shot's window: the left edge x0 of a 1080 px window of the 1920 frame, as [(seconds into the shot, x0)], eased
# (smoothstep) between points. No zoom: the picture is the film's pixels. The end card's window is END_X in every clip.
END_X = 420
WINDOWS_BY = {'one-button': {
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
}, 'the-late-night': {
    'night-desk': [(0, 312)],                                                # the phone 294 to 519 and the face (to 1392) at the push's end: 1106 px,
                                                                             # so the phone's left rim loses about 18 px in the last frames; its words stay in
    'all-night': [(0, 680)],                                                 # the owner 744 to 1151, the pile and its teal card 1053 to
                                                                             # 1291, the window (moon, then sun) 1375 to 1755; the phone cut
}, 'the-evening-back': {
    'done': [(0, 640), (2.3, 640), (3.75, 190)],                             # at the desk: the "Overnight runs" screen 650 to 970, the helpers
                                                                             # 970 to 1655, the face and the wave 1000 to 1720; then a slow slide
                                                                             # left with the owner to the door (face 210 to 790 at 1436)
    'dinner': [(0, 410)],                                                    # the three faces 420 to 1490, the puppy 1165 to 1265
    'photo-end': [(0, 0)],                                                   # the photo frame 30 to 750
}}
WINDOWS_BY['room-for-more'] = {
    # the Sent card (80 to 947) and the two helpers (987 to about 1900) are 1820 px apart: one 1080 px window cannot hold both.
    # The clip opens on the helpers (840 to 1920), and the window glides left to the card as the paw comes in (1.7 s) and
    # the card turns to "Sent" (2.1 s); then it holds on the card to the cut.
    'send-one': [(0, 840), (0.1, 840), (1.5, 0)],
    # yes: the reply card (Dana Whitlock, Accepted., When can you start?) is at x 75 to 930 (its left edge drifts 81 to 60 over the
    # shot), the cheer is at 1000 to 1920. Hold on the reply while it lands and is read, then glide right to the helpers.
    # Pass b: the glide ends at 840 (was 700), where both helpers are whole (ginger 987 to 1453, teal 1413 to 1920) and the
    # Sent card's words are out of the frame (its "Lane" ends at 742); it then holds for the last 7 frames. The reply lands by film frame
    # 1349 (0.83 s into the shot) and is whole (window at or under the card's left edge, 73 at frame 1373) to 1373: 0.8 s. With
    # the film's own ease (smoothstep) those two and a 6 frame hold leave 1.27 s for 840 px: the fastest step is 33 px a frame
    # (30 would need 42 frames; there are 31 between 1373 and the hold). The whole helpers, the hold and the reply's time are kept.
    'yes': [(0, 0), (1.41, 0), (2.68, 840)],
    # next: owner (737 to 1118), envelope (855 to 1055), button (697 to 790), photo frame (1158 to 1368) and the three
    # helpers from where they start (355) to where they stop (1410) all fit in 1080 px: no slide.
    # A slow drift of 55 px over the shot (0.4 px a frame) keeps the first and the last frame's helpers inside (355 and 1410).
    'next': [(0, 335), (3.9, 390)],
}
WINDOWS = WINDOWS_BY[A.clip]
def window(n):
    if is_end(n): return END_X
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
# Round 2: each clip's captions. pill: on the film's dark pill in the square (the list, and any line on a dark or busy
# ground); otherwise plain ink on the film's scrim. em: the film's accent line (italic; lime on the pill, wine on paper).
# view 'photo': only on the photo, before photo-end's inner cut to the end card.
CAPS = {'one-button': [
    dict(shots=['press-one'], lines=[words('You press one button.', 0.3)]),
    dict(shots=['go'], lines=[words('The cavies do the rest.', 0.2)]),
    dict(shots=LIST, lines=[_lw[:3], _lw[3:]], list=True, top=True),       # top left: at the bottom its two lines met the helpers' chins
], 'the-late-night': [                                                         # all-night: the film's panel caption, one chip a line
    dict(shots=['all-night'], lines=[words('Work piling up?', 0.72), words('Life on hold?', AN_TURN)], em=[False, True], pill=True, top=True),
], 'the-evening-back': [
    dict(shots=['done'], lines=[words('No more late nights.', 0.75)]),
    dict(shots=['dinner'], lines=[words('No more', 0.35), words('skipped dinners.', 0.55)]),
    dict(shots=['photo-end'], view='photo', lines=[words('No more', 0.7), words('missed moments.', 0.92)], pill=True, top=True, right=True),
], 'room-for-more': [                                                          # round 3: the film's two new lines; send-one's own line is left out
    dict(shots=['yes'], lines=[words('Reply the same day.', 0.05)], pill=True, top=True),     # (the cards fill the bottom, and the helpers the right)
    dict(shots=['next'], lines=[words('Room for more clients.', 0.75)], pill=True, top=True),   # the film's panel caption, top left
]}[A.clip]
def cap_at(n):
    s = shot_of(n)
    for c in CAPS:
        if s in c['shots'] and not (c.get('view') == 'photo' and is_end(n)): return c, n / FPS - SH[c['shots'][0]]['a']
    return None, 0

SERIF_I = 'node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-italic.woff2'
ACCENT = (0x69, 0x31, 0x3e)
def draw_lines(img, lines, lt, px, x, y_top, lh=1.04, em=None):
    """The caption's words, each coming in as overlay.js has it: opacity and a lift of 0.35 em, out5 over 0.45 s.
    Round 2: drawn as a mask and laid on in ink, so the opacity shows (ImageDraw on the frame replaces pixels, so in
    round 1 the words popped in and only the lift moved). A whole word is drawn exactly as in round 1."""
    sp0 = font(SERIF, px).getlength(' ')
    for li, ln in enumerate(lines):
        it = bool(em and em[li]); f = font(SERIF_I if it else SERIF, px); sp = f.getlength(' ') if it else sp0
        mask = Image.new('L', img.size, 0); d = ImageDraw.Draw(mask); any_w = False
        cx = x; base = y_top + li * px * lh
        for w, t in ln:
            k = out5(seg(lt, t, t + 0.45))
            if k > 0: d.text((cx, base + (1 - k) * 0.35 * px), w, font=f, fill=round(255 * k), anchor='la'); any_w = True
            cx += f.getlength(w) + sp
        if any_w: img.paste(Image.new(img.mode, img.size, (ACCENT if it else FG) + ((255,) if img.mode == 'RGBA' else ())), (0, 0), mask)

# Pass b: the square's list line on the film's dark caption pill (style.css .cap.panel .chip: rgba(29, 23, 32, 0.82),
# padding 14 40 22, radius 30, shadow 0 10 34 rgba(0, 0, 0, 0.25), at 80 px type; here in proportion to PILL_PX), cream
# type. One pill a line, stacked, top left. Each pill comes in with its line's first word as in overlay.js (opacity and
# a lift of 0.2 em, out5 from 0.06 s before the word to 0.34 s after) and widens with each word as it lands.
PILL_PX, PILL_X, PILL_Y, PILL_GAP = 56, 36, 28, 12
PILL_BG = (29, 23, 32)
CAP_PILL_PX = 68                                                               # round 2: a short line on the pill (all-night, the photo)
def draw_pills(img, lines, lt, px, x, y, em=None, right=False, lead=None, stats=None):
    """right: x is the pills' right edge (each line set to the right, as the film's top right captions are).
    lead (round 3): a word's room in the pill is eased in over the `lead` seconds before the word starts to show, so the
    pill is never shorter than the words that show (round 2 widened it with the word's own fade, so a word fading in sat
    outside it). None: round 2's pill, unchanged (the three accepted clips).
    stats: a list; each word that shows adds (its opacity, how far its right edge is past the pill's, in px)."""
    k8 = px / 80; pt, pb, padx, rad = 14 * k8, 22 * k8, 40 * k8, round(30 * k8)
    f0 = font(SERIF, px); asc = f0.getmetrics()[0]; desc = f0.getmetrics()[1]
    lh = 1.04 * px; ch = pt + lh + pb; base_off = pt + (lh - asc - desc) / 2 + asc
    W, H = img.size; lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sh = Image.new('L', (W, H), 0)
    dl, ds = ImageDraw.Draw(lay), ImageDraw.Draw(sh); txt = []
    for li, ln in enumerate(lines):
        it = bool(em and em[li]); f = font(SERIF_I, px) if it else f0; sp = f.getlength(' ')
        w0 = ln[0][1]; kp = out5(seg(lt, w0 - 0.06, w0 + 0.34))
        if kp <= 0: continue
        x_l = x - 2 * padx - (sum(f.getlength(w) for w, _ in ln) + sp * (len(ln) - 1)) if right else x
        top = y + li * (ch + PILL_GAP) + (1 - kp) * 0.2 * px
        tw = 0.0; cx = x_l + padx; edges = []
        for j, (w, t) in enumerate(ln):
            kw = out5(seg(lt, t, t + 0.45))
            kg = 1 if j == 0 else (kw if lead is None else out5(seg(lt, t - lead, t)))
            tw += (f.getlength(w) + (sp if j else 0)) * kg
            if kw > 0: txt.append((cx, top + base_off + (1 - kw) * 0.35 * px, w, kw * kp, f, LIME if it else PAPER)); edges.append((kw * kp, cx + f.getlength(w)))
            cx += f.getlength(w) + sp
        box = (round(x_l), round(top), round(x_l + 2 * padx + tw), round(top + ch))
        if stats is not None: stats.extend((a, e - box[2]) for a, e in edges)
        dl.rounded_rectangle(box, rad, fill=PILL_BG + (round(255 * 0.82 * kp),))
        ds.rounded_rectangle((box[0], box[1] + round(10 * k8), box[2], box[3] + round(10 * k8)), rad, fill=round(255 * 0.25 * kp))
    if not txt: return
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); shadow.putalpha(sh.filter(ImageFilter.GaussianBlur(34 * k8 / 2)))
    img.alpha_composite(shadow); img.alpha_composite(lay)
    tl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(tl)       # its own layer: ImageDraw replaces pixels, it does not blend
    for tx, ty, w, a, f, col in txt: d.text((tx, ty), w, font=f, fill=col + (round(255 * a),), anchor='ls')
    img.alpha_composite(tl)

PILL_LEAD = 0.12 if R9 else None                                              # round 3's pill (see draw_pills); the older clips keep round 2's
def pill_call(img, c, lt, stats=None):
    if c.get('list'): return draw_pills(img, c['lines'], lt, PILL_PX, PILL_X, PILL_Y, lead=PILL_LEAD, stats=stats)
    return draw_pills(img, c['lines'], lt, CAP_PILL_PX, 1080 - PILL_X if c.get('right') else PILL_X, PILL_Y, em=c.get('em'), right=c.get('right'),
                      lead=PILL_LEAD, stats=stats)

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
MARK = Image.open('public/mark-symbol-ink.png').convert('RGBA')
MARK = MARK.crop(MARK.getchannel('A').getbbox())      # the kit's ink symbol cut to its ink box (448 x 400), no redrawing
def mark(px):
    """The old face's px-square box with the symbol in it: ink 72 % of the box tall, centred (as swap_clip_mark.py set it)."""
    ih = round(px * 0.72); iw = round(MARK.width * ih / MARK.height)
    m = MARK.resize((iw * 4, ih * 4), Image.LANCZOS).resize((iw, ih), Image.LANCZOS)
    box = Image.new('RGBA', (px, px), (0, 0, 0, 0)); box.alpha_composite(m, (round((px - iw) / 2), round((px - ih) / 2)))
    return box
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
    # round 2: each part lands on its beat of the card as overlay.js has it (word(): opacity and a lift of 0.35 em, out5):
    # the lockup at at(0) + 0.1, the four words of the pitch from at(1), 0.07 s apart, the second line at at(3). A part
    # that has landed is drawn exactly as in round 1 (there all three were in: the card started at beat 98).
    def faded(k, lift, draw):
        if k >= 1: draw(lay); return
        if k <= 0: return
        sub = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(sub)
        al = np.asarray(sub).copy(); al[..., 3] = (al[..., 3].astype(np.float32) * k).astype(np.uint8)
        lay.alpha_composite(Image.fromarray(al), (0, round((1 - k) * lift)))
    faded(out5(seg(lt, at(0) + 0.1, at(0) + 0.55)), 0.35 * 16, lambda L: lockup(L, 540, 40, 100, 54))   # .brand's em is the page's 16 px
    PITCH = 'We build the systems.'; fp = font(SERIF, 86); kw = [out5(seg(lt, at(1) + i * 0.07, at(1) + 0.45 + i * 0.07)) for i in range(4)]
    if min(kw) >= 1: ImageDraw.Draw(lay).text((540, 160), PITCH, font=fp, fill=FG, anchor='ma')
    else:
        x = 540 - fp.getlength(PITCH) / 2
        for w, k in zip(PITCH.split(' '), kw):
            faded(k, 0.35 * 86, lambda L, x=x, w=w: ImageDraw.Draw(L).text((x, 160), w, font=fp, fill=FG, anchor='la'))
            x += fp.getlength(w + ' ')
    faded(out5(seg(lt, at(3), at(3) + 0.45)), 0.35 * 56, lambda L: ImageDraw.Draw(L).text((540, 262), 'You make the calls.', font=font(SERIF, 56), fill=GREY, anchor='ma'))
    img.alpha_composite(lay)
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
# one-line captions: one size for the clip, the largest that fits, at most 86 (clip 2's); two-line captions: the largest
# that fits the band's width and height (two lines of 1.04 in its 156 px), at most 92 (clip 2's list: 73)
UP_PX = min([86] + [up_px(c['lines'], 104) for c in CAPS if len(c['lines']) == 1])
def up_px_of(c):
    if len(c['lines']) == 1: return UP_PX
    return min(up_px(c['lines'], 92), int((UP_CAP_BOTTOM - UP_CAP_TOP) / (1.04 * len(c['lines']))))

END_I = next((i for i, n in enumerate(FILM) if is_end(n)), len(FILM))         # the end card's first clip frame

# the split (round 2): its two halves are each the middle 956 px of their own view (story.js SPLIT: the home at x 0 to 955,
# a paper gutter, the photo at 964 to 1919 once it has slid in). No full-width frame of either half is kept, so the square
# shows them one after the other, each half whole across at 1080 / 956 = 113.0 %, cut on beat 11 (film frame 193): the
# home for 4 beats (the empty chair, the family waiting), the photo for 3 (three faces, no owner).
SPLIT_AT, SPLIT_W = 193, 956
SPLIT_HALF = {'home': (0, 70), 'photo': (964, 90)}                             # (x of the half, top of the 956 px crop)
def split_pic(full, n):
    hx, hy = SPLIT_HALF['home' if n < SPLIT_AT else 'photo']
    return full.crop((hx, hy, hx + SPLIT_W, hy + SPLIT_W)).resize((1080, 1080), Image.LANCZOS)
def split_side_by_side(full, xl=330, xr=150, y=0):
    """The other way tried (on the sheet only): the two halves side by side as 540 px windows, no zoom."""
    im = Image.new('RGB', (1080, 1080)); im.paste(full.crop((xl, y, xl + 540, y + 1080)), (0, 0)); im.paste(full.crop((964 + xr, y, 964 + xr + 540, y + 1080)), (540, 0))
    return im

def frame(i):
    """Clip frame i: (square, upright) as PIL RGB images."""
    n = FILM[i]
    full = Image.open(SRC[n]).convert('RGB')
    if shot_of(n) == 'split': pic = split_pic(full, n)
    else: x0 = window(n); pic = full.crop((x0, 0, x0 + 1080, 1080))
    if is_end(n): sq = end_card(pic, n); pic_up = sq
    else:
        pic_up = pic
        c, lt = cap_at(n); sq = pic
        if c and (c.get('list') or c.get('pill')):                            # pass b: the list's pill, no scrim; round 2: a line on a dark or busy ground
            sq = pic.convert('RGBA'); pill_call(sq, c, lt); sq = sq.convert('RGB')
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
    if c and not is_end(n):
        px = up_px_of(c)
        h = px * 1.04 * len(c['lines'])
        draw_lines(up, c['lines'], lt, px, UP_X, UP_CAP_TOP + (UP_CAP_BOTTOM - UP_CAP_TOP - h) / 2 - px * 0.08, em=c.get('em'))
    return sq, up.convert('RGB')

if A.pillcheck:                                                               # no render: the pill's geometry for every clip frame
    blank = Image.new('RGBA', (1080, 1080), (0, 0, 0, 0)); rows = {}
    for i, n in enumerate(FILM):
        c, lt = cap_at(n)
        if not c or is_end(n) or not (c.get('list') or c.get('pill')): continue
        st = []; pill_call(blank.copy(), c, lt, stats=st)
        for a, out in st:
            if out > 0.5:
                r = rows.setdefault(c['shots'][0], dict(any=[], seen=[], worst=0.0))
                if round(255 * a) >= 1: r['any'].append(i)
                if a >= 0.1: r['seen'].append(i)
                r['worst'] = max(r['worst'], out)
    print(f"{A.clip}: pill {'with lead ' + str(PILL_LEAD) + ' s' if PILL_LEAD else 'as round 2'}")
    for k, r in rows.items():
        a = sorted(set(r['any'])); v = sorted(set(r['seen']))
        print(f"  {k}: a word past its pill's right edge on {len(a)} frames (opacity at least 1/255; clip frames {a[:1]} to {a[-1:]}), "
              f"{len(v)} at opacity 0.1 or more; the furthest {r['worst']:.0f} px")
    if not rows: print('  no word past its pill on any frame')
    sys.exit(0)

if A.windows:
    xs = [window(n) if not is_end(n) else None for n in FILM]; json.dump(xs, open(A.windows, 'w'))
    for k, sh in SH.items():
        fr = [i for i, n in enumerate(FILM) if shot_of(n) == k and not is_end(n)]
        if not fr: continue
        w = [xs[i] for i in fr]; hold = next((j for j, x in enumerate(reversed(w)) if x != w[-1]), len(w))
        print(f"{k}: clip frames {fr[0]} to {fr[-1]} (film {FILM[fr[0]]} to {FILM[fr[-1]]}); x0 {w[0]} to {w[-1]}; fastest step {max([abs(b - a) for a, b in zip(w, w[1:])] or [0])} px; held at the end for {hold} frames")
    sys.exit(0)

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
# the start: 12 ms in, no click. the-evening-back starts on beat 77 in a quiet stretch where the last note is dying away
# (rms 0.034 at the cut, 0.019 by 0.15 s, then the swell into beat 78): 150 ms in, so it starts clean, not on half a note
XF = int(0.010 * sr); FIN = int({'the-evening-back': 0.150}.get(A.clip, 0.012) * sr)
pieces = []
for j, (a, b) in enumerate(PARTS):
    s0, s1 = round(a / FPS * sr), round((b + 1) / FPS * sr)
    p = mix[s0:s1 + (XF if j < len(PARTS) - 1 else 0)].copy()
    pieces.append(p)
outa = pieces[0]
outa[:FIN] *= np.sin(np.linspace(0, np.pi / 2, FIN))[:, None] ** 2           # the start (FIN above)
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
if TP0 + gain > -1.55 and R9:                                                  # round 3: the loudest hit would reach -1.2 dBTP at -16.0 LUFS; stay 0.05 under the brief's -1.5
    gain = -1.55 - TP0; print(f'gain held to {gain:+.2f} dB so that the true peak stays under -1.5 dBTP (-16.0 LUFS would need more)')
wav = f'{WORK}/{A.clip}-{A.name}.wav'; write_wav(wav, outa * 10 ** (gain / 20))
I1, TP1 = ebu(wav)
print(f'sound: the film\'s mix over these frames {I0} LUFS, {TP0} dBTP; gain {gain:+.2f} dB; now {I1} LUFS, {TP1} dBTP')
if TP1 > -1.5: sys.exit(f'true peak {TP1} over -1.5 dBTP: not written')
if abs(I1 + 16.0) > 0.5: sys.exit(f'loudness {I1} LUFS is more than 0.5 from -16: not written')
os.remove(raw)

# ---- the picture: both shapes in one pass ----
os.makedirs(A.out, exist_ok=True)
def enc(w, h, path):
    return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-framerate', str(FPS), '-i', '-',
                             '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '192k', '-t', f'{len(FILM) / FPS:.4f}', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
SQ_OUT, UP_OUT = f'{A.out}/{A.clip}-square-{A.name}.mp4', f'{A.out}/{A.clip}-upright-{A.name}.mp4'
t0 = time.time(); e1, e2 = enc(1080, 1080, SQ_OUT), enc(1080, 1920, UP_OUT)
SHEET_AT = {}                                                                 # for the sheet: one frame a part, its caption whole
for i in range(len(FILM)):
    sq, up = frame(i); e1.stdin.write(sq.tobytes()); e2.stdin.write(up.tobytes())
    SHEET_AT[part_of(FILM[i])] = i                                           # the part's last frame in the clip
e1.stdin.close(); e2.stdin.close()
if e1.wait() or e2.wait(): sys.exit('ffmpeg failed')
print(f'wrote {SQ_OUT} and {UP_OUT}: {len(FILM)} frames, {len(FILM) / FPS:.2f} s, in {time.time() - t0:.0f} s')
json.dump(dict(clip=A.clip, parts=PARTS, frames=len(FILM), seconds=round(len(FILM) / FPS, 3), windows=WINDOWS, square_px=[SQ_PX, PILL_PX],
               upright_px=sorted({up_px_of(c) for c in CAPS}), loudness_before=[I0, TP0], gain_db=round(gain, 2), loudness=[I1, TP1]),
          open(f'{WORK}/{A.clip}-{A.name}.json', 'w'), indent=1)

if A.no_sheet: sys.exit(0)
# ---- the sheet (written to out/clips; `--combine` puts the round's clips on one sheet): per shape one frame a part
# (its last frame in the clip: the caption whole), one upright with the apps' covered areas, the same frames at 390 px
# wide (true size, what a phone shows) and the square at full size; then each clip's own rows (round 2: the split's two
# ways, done's slide, the caption fade) ----
def label_font(px): return ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', px)
def at_film(n): return FILM.index(n)
picks = list(SHEET_AT.items())
rows = []                                                                      # (title, [(label, image)], cell w, cell h)
if A.clip != 'one-button':                                                     # (clip 2's full sheet is round 1's; its r2 sheet is the fade)
    shots = [frame(i) for _, i in picks]; lab = [f'{p}  clip {i}, film {FILM[i]}' for p, i in picks]
    cover = shots[-2][1].copy().convert('RGBA'); ov = Image.new('RGBA', cover.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    for box in ((0, 0, 1080, 250), (0, 1520, 1080, 1920), (950, 0, 1080, 1920)): od.rectangle(box, fill=(220, 30, 60, 90), outline=(220, 30, 60, 255), width=4)
    cover.alpha_composite(ov); cover = cover.convert('RGB')
    CW = 420
    rows += [('Square 1080x1080, one frame a part (its last frame in the clip), captions on', list(zip(lab, [s for s, _ in shots])), CW, CW),
             ('Upright 1080x1920, the same frames; last cell: the apps\' buttons cover the red areas (top 250, bottom 400, right 130)',
              list(zip(lab, [u for _, u in shots])) + [('covered areas', cover)], CW, round(CW * 1920 / 1080)),
             ('At 390 px wide, true size: what a phone shows (square)', list(zip(lab, [s for s, _ in shots])), 390, 390),
             ('At 390 px wide, true size: what a phone shows (upright)', list(zip(lab, [u for _, u in shots])), 390, 693),
             ('Square at full size, 1080 px', list(zip(lab, [s for s, _ in shots])), 1080, 1080)]
if A.clip == 'the-late-night':
    n = 243; full = Image.open(SRC[n]).convert('RGB')
    rows.append(('split: the two ways tried. Built: one half after the other, each whole across at 113.0 %, cut on beat 11. Not built: side by side as 540 px windows, no zoom (the chair or the family is cut, the photo frame is cut)',
                 [(f'built: the home, clip {at_film(192)}, film 192', frame(at_film(192))[0]), (f'built: the photo, clip {at_film(243)}, film 243', frame(at_film(243))[0]),
                  ('not built: side by side, film 243', split_side_by_side(full))], 540, 540))
if A.clip == 'the-evening-back':
    rows.append(('done: three frames across the slide (window 640 to 190, 2.3 to 3.75 s into the shot)',
                 [(f'clip {at_film(n)}, film {n}, window {window(n)}', frame(at_film(n))[0]) for n in (1394, 1416, 1436)], 540, 540))
if A.clip == 'one-button':
    fr = [719, 724, 728, 734]
    rows.append(('The fade, round 2: "You press one button." across its fade in (0.3 to 0.99 s into press-one), the square\'s bottom 360 px at full size',
                 [(f'clip {at_film(n)}, film {n}, {(n - SH["press-one"]["fa"]) / FPS:.2f} s into the shot', frame(at_film(n))[0].crop((0, 720, 1080, 1080))) for n in fr], 1080, 360))
if A.clip == 'room-for-more':
    for title, ns in (('send-one: the window opens on the helpers (840), glides left to the card as the paw comes in (0.1 to 1.5 s into the shot), then holds', (1204, 1229, 1249, 1274)),
                      ('yes (pass b): the window holds on the reply (0 to 1.41 s; it is whole to film 1373, 0.8 s after it lands), glides right to the helpers (1.41 to 2.68 s, 0 to 840; the fastest step is 33 px a frame), and holds at 840 for the last 6 frames. Film 1388 is the last frame of the second hop', (1350, 1373, 1388, 1409)),
                      ('next: the window drifts 55 px (335 to 390) over the shot; the owner, the envelope, the button and the three helpers all stay in', (1410, 1440, 1480, 1529))):
        rows.append((title, [(f'clip {at_film(n)}, film {n}, window {window(n)}', frame(at_film(n))[0]) for n in ns], 540, 540))
    rows.append(('next, pass b: clip frame 236 (film 1440) and the two frames each side, full size. "clients." fades in inside the pill, as the pill is widened ahead of each word',
                 [(f'clip {at_film(n)}, film {n}', frame(at_film(n))[0]) for n in range(1438, 1443)], 1080, 1080))
LAB, GAP = 40, 16
W = max(len(r[1]) * (r[2] + GAP) for r in rows) + GAP
H = 70 + sum(2 * LAB + r[3] + GAP for r in rows)
sheet = Image.new('RGB', (W, H), (24, 24, 24)); d = ImageDraw.Draw(sheet)
cut = ', then '.join(f'{a} to {b}' for a, b in PARTS)
d.text((GAP, 16), f'{A.clip} {A.name}: film frames {cut}; {len(FILM)} frames, {len(FILM) / FPS:.2f} s; sound {I1} LUFS, {TP1} dBTP', fill=(255, 255, 255), font=label_font(30))
y = 70
for title, cells, w, h in rows:
    d.text((GAP, y + 4), title, fill=(255, 255, 255), font=label_font(24)); y += LAB
    for k, (lab_k, im) in enumerate(cells):
        x = GAP + k * (w + GAP)
        d.text((x, y + 4), lab_k, fill=(220, 220, 220), font=label_font(18))
        sheet.paste(im.resize((w, h), Image.LANCZOS) if im.size != (w, h) else im, (x, y + LAB - 6))
    y += LAB + h + GAP
sp = f'{WORK}/{A.clip}-{A.name}-sheet.png'; sheet.save(sp); print('wrote', sp)
