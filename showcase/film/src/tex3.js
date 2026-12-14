// Pictures for the owner's day: the child's drawing, the photos in the frame, the phone, the clock, the calendar.
// All drawn here on canvases, like the rest of the film; the photos are Blender stills of the family (photoTex).
import { C, SERIF, SANS, canvasTex, rr, txt, rng } from './kit.js';

const f = (w, px, fam = SANS) => `${w} ${px}px ${fam}`;
// The child's drawing: crayon on white paper, the family holding paws under a sun. 'house': by the house (the first
// one, that ends up on the wall); 'park': under a tree with a ball in the air (the one after the day at the park).
// Pass 2: the strokes are about twice as thick and the figures filled, so it reads at film size.
export const drawingTex = (kind = 'house') => canvasTex(640, 480, (ctx, w, h) => {
  ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, w, h);
  const R = rng(3);
  const crayon = (col, lw, pts, fill) => { ctx.strokeStyle = col; ctx.lineWidth = lw * 1.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => { const jx = x + (R() - 0.5) * 6, jy = y + (R() - 0.5) * 6; i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); }); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.stroke(); };
  // sun
  crayon('#f2b33d', 10, Array.from({ length: 13 }, (_, i) => [540 + Math.cos(i / 12 * 7) * 44, 90 + Math.sin(i / 12 * 7) * 44]));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; crayon('#f2b33d', 7, [[540 + Math.cos(a) * 62, 90 + Math.sin(a) * 62], [540 + Math.cos(a) * 90, 90 + Math.sin(a) * 90]]); }
  if (kind === 'park') {
    crayon('#8a6d5c', 12, [[150, 410], [150, 250]]);
    crayon('#5fae6a', 10, Array.from({ length: 16 }, (_, i) => [150 + Math.cos(i / 15 * 6.5) * 95, 190 + Math.sin(i / 15 * 6.5) * 75]));
    crayon(C.limeDeep, 9, Array.from({ length: 10 }, (_, i) => [560 + Math.cos(i / 9 * 6.5) * 18, 250 + Math.sin(i / 9 * 6.5) * 18]));
    crayon('#9aa0a6', 4, [[470, 300], [500, 285], [530, 268]]);
  } else {
    crayon(C.wine, 9, [[70, 330], [70, 200], [160, 120], [250, 200], [250, 330], [70, 330]]);
    crayon(C.teal, 8, [[130, 330], [130, 260], [180, 260], [180, 330]]);
  }
  // ground
  crayon('#7cbf6b', 10, [[20, 420], [200, 410], [400, 424], [620, 414]]);
  // the family: big, big, small, and a dog
  const fig = (x, top, bot, col, rx = 36) => { crayon(col, 7, Array.from({ length: 15 }, (_, i) => [x + Math.cos(i / 14 * 6.6) * rx, (top + bot) / 2 + Math.sin(i / 14 * 6.6) * (bot - top) / 2]), col + '66'); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x - 11, top + 26, 6, 0, 7); ctx.arc(x + 11, top + 26, 6, 0, 7); ctx.fill(); };
  fig(320, 240, 410, '#8a6d5c', 40); fig(405, 255, 410, '#c07a5a'); fig(478, 315, 410, '#d9a04a', 28);
  crayon('#8a6d5c', 7, [[350, 340], [370, 340]]); crayon('#c07a5a', 7, [[430, 350], [445, 350]]);
  crayon('#6b5a4e', 8, [[520, 405], [600, 405], [600, 378], [520, 378], [520, 405]]); crayon('#6b5a4e', 7, [[600, 378], [618, 360]]);
  // a heart
  crayon(C.pink, 8, [[330, 140], [310, 120], [330, 100], [350, 120], [370, 100], [390, 120], [370, 140], [350, 165], [330, 140]]);
});

// The photo in the frame (render group 1, 3 Dec 2026). 'old': the family the owner only sees in a photo (the partner,
// the child and the puppy at the park). 'new': all of them at the park, the owner in the picture, the puppy with the
// ball. Both are Blender stills of the accepted family and puppy (blender/photo_stills.py, public/photo-old.jpg and
// photo-new.jpg, 768 x 960, the frame's 4 to 5), drawn here with the print's white border. loadPhotos() reads them
// before the film is ready (main.js), so every frame has them.
const PHOTOS = {};
export const loadPhotos = () => Promise.all(['old', 'new'].map((k) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => { PHOTOS[k] = im; res(); }; im.onerror = () => rej(new Error('photo ' + k)); im.src = `${import.meta.env.BASE_URL}photo-${k}.jpg`;
})));
export const photoTex = (kind) => canvasTex(768, 960, (ctx, w, h) => {
  const im = PHOTOS[kind === 'new' ? 'new' : 'old'];
  if (!im) throw new Error('photoTex before loadPhotos');
  ctx.drawImage(im, 0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 29; ctx.strokeRect(14.5, 14.5, w - 29, h - 29);
});

// The studio's mark (N1, 14 Dec 2026; kit files in public/): the avatar (paper symbol on the wine circle) for the phone's
// contact picture, the paper symbol alone for the button's cap. Read before the film is ready, like the photos.
let MARK = null, MARK_HD = null;
const loadImg = (name) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(name)); im.src = `${import.meta.env.BASE_URL}${name}`; });
// MARK_HD: kit symbol-paper-1024.png, drawn by its ink box (64, 96, 896 x 800 of the 1024 square)
const SYM = [64, 96, 896, 800];
export const loadMark = () => Promise.all([loadImg('mark-avatar.png'), loadImg('mark-symbol-paper.png')]).then(([a, b]) => { MARK = a; MARK_HD = b; });
// The phone's screen is lit (emissive), which lifts the kit's wine (#69313e) towards rose on screen. The avatar's texture is
// darkened to compensate (the art-director's read of 14 Dec): its wine goes to AVATAR_WINE and the paper symbol stays #f7f7f2,
// each pixel set by where its red sits between the kit's wine and paper. The screen's light is not changed.
const AVATAR_WINE = [0x4d, 0x0e, 0x1f], KIT_WINE_R = 0x69, KIT_PAPER = [0xf7, 0xf7, 0xf2];
const avatarForScreen = (px) => {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
  g.drawImage(MARK, 0, 0, px, px);
  const im = g.getImageData(0, 0, px, px), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const t = Math.min(1, Math.max(0, (d[i] - KIT_WINE_R) / (KIT_PAPER[0] - KIT_WINE_R)));
    for (let k = 0; k < 3; k++) d[i + k] = Math.round(AVATAR_WINE[k] + t * (KIT_PAPER[k] - AVATAR_WINE[k]));
  }
  g.putImageData(im, 0, 0); return c;
};
// The phone at 9:00 AM (round 3): the owner calls Cavies. The words sit in the middle of the screen, inside the film's
// sharp band; the time at the top and the red button at the bottom may go soft.
export const callTex = () => canvasTex(440, 800, (ctx, w, h) => {
  ctx.fillStyle = '#231a1e'; ctx.fillRect(0, 0, w, h);
  txt(ctx, '9:00', w / 2, 92, f(600, 44), '#cfc6c9', 'center');
  if (MARK) ctx.drawImage(avatarForScreen(196), w / 2 - 98, 250 - 98, 196, 196);   // the avatar, round, in the old picture's circle
  txt(ctx, 'Cavies Studio', w / 2, 430, f(400, 60, SERIF), '#f7f7f2', 'center');
  txt(ctx, 'Calling', w / 2, 498, f(700, 44), C.lime, 'center');
  ctx.fillStyle = '#e0574f'; ctx.beginPath(); ctx.arc(w / 2, 672, 54, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w / 2 - 24, 676); ctx.quadraticCurveTo(w / 2, 656, w / 2 + 24, 676); ctx.stroke();
});

// The phone: dark until it lights up with one message.
export function phoneTex() {
  let on = 0;
  const draw = (ctx, w, h) => {
    ctx.fillStyle = on ? '#2b2430' : '#141012'; ctx.fillRect(0, 0, w, h);
    if (!on) return;
    txt(ctx, '9:47', w / 2, 150, f(300, 110), '#f7f7f2', 'center');
    ctx.fillStyle = 'rgba(247,247,242,0.95)'; rr(ctx, 26, 250, w - 52, 300, 34); ctx.fill();
    ctx.fillStyle = C.pink; ctx.beginPath(); ctx.arc(84, 310, 30, 0, 7); ctx.fill();
    txt(ctx, 'Home', 130, 322, f(800, 38), C.ink);
    txt(ctx, "Dinner's", 50, 432, f(400, 64, SERIF), C.ink);
    txt(ctx, 'getting cold', 50, 506, f(400, 64, SERIF), C.ink);
  };
  const tex = canvasTex(440, 800, draw);
  tex.set = (k) => { const n = k > 0.5 ? 1 : 0; if (n !== on) { on = n; tex.redraw(); } };
  return tex;
}

export const clockTex = () => canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 250, 0, 7); ctx.fill();
  ctx.strokeStyle = C.wine; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(w / 2, h / 2, 240, 0, 7); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const r0 = i % 3 ? 196 : 172; ctx.strokeStyle = C.ink; ctx.lineWidth = i % 3 ? 8 : 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w / 2 + Math.sin(a) * r0, h / 2 - Math.cos(a) * r0); ctx.lineTo(w / 2 + Math.sin(a) * 214, h / 2 - Math.cos(a) * 214); ctx.stroke(); }
});

// A desk calendar page: a month word and a big day number.
export const calTex = (day, month = 'Tue') => canvasTex(400, 440, (ctx, w, h) => {
  ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.wine; ctx.fillRect(0, 0, w, 110);
  txt(ctx, month, w / 2, 80, f(800, 56), '#ffffff', 'center');
  txt(ctx, String(day), w / 2, 350, f(400, 230, SERIF), C.ink, 'center');
});

// A window's view: a soft sky with a low hill line. kind: morning, day, evening, dusk, night.
export const skyTex = (top, bottom, hill) => canvasTex(512, 512, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = hill; ctx.beginPath(); ctx.moveTo(0, h * 0.78); ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.6, h * 0.74); ctx.quadraticCurveTo(w * 0.85, h * 0.82, w, h * 0.7); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
});

// The press button's label, in the middle of the cap (Meow, 2 Dec 2026: "the 'new proposal' should be centered in
// the button"; pass 2 had it on the near half). The paw covers it only as it presses.
// Pass 5 (TREATMENT-3.md, "Pass 3"): the button has no words. Its cap carries the Cavies mark, large, upright (the cap's
// mesh is turned each frame so the mark's top is away from the camera). CAPS: A wine (the seat's pick), B cream, C lime.
// ring: a thin ring at the cap's edge, in the side's colour, so a light cap still has an edge on the wine side.
export const CAPS = {
  a: { top: C.wine, side: C.wine },
  b: { top: C.cream, side: C.wine, ring: C.wine },
  c: { top: C.lime, side: C.lime },
};
export const capTex = (kind = 'a') => canvasTex(1024, 1024, (ctx, w, h) => {
  const k = CAPS[kind] || CAPS.a;
  ctx.fillStyle = k.top; ctx.fillRect(0, 0, w, h);
  if (k.ring) { ctx.strokeStyle = k.ring; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 13, 0, 7); ctx.stroke(); }
  if (!MARK_HD) throw new Error('capTex before loadMark');
  // the symbol alone, flat, centred, its ink 60 % of the cap's width: paper on the wine cap (kit rules: paper on wine)
  const mw = w * 0.6, mh = mw * SYM[3] / SYM[2];
  let img = MARK_HD;
  if (kind !== 'a') {   // the sheet-only cream and lime caps: the symbol in ink, so it shows
    const c = document.createElement('canvas'); c.width = MARK_HD.width; c.height = MARK_HD.height; const g = c.getContext('2d');
    g.drawImage(MARK_HD, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#39292d'; g.fillRect(0, 0, c.width, c.height); img = c;
  }
  ctx.drawImage(img, SYM[0], SYM[1], SYM[2], SYM[3], (w - mw) / 2, (h - mh) / 2, mw, mh);
});
export const buttonTex = (a, b, bg, fg) => canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  txt(ctx, a, w / 2, 243, f(800, 74), fg, 'center');
  txt(ctx, b, w / 2, 323, f(800, 74), fg, 'center');
});
