// Pictures for the owner's day: the child's drawing, the photos in the frame, the phone, the clock, the calendar.
// All drawn here on canvases, like the rest of the film. The family in them are the stand-in loaf shapes.
import { C, SERIF, SANS, canvasTex, rr, txt, rng } from './kit.js';

const f = (w, px, fam = SANS) => `${w} ${px}px ${fam}`;
const CLAY = { owner: '#b7a89b', partner: '#c9b4a3', child: '#d6c3b1', pup: '#9f9083' };

// a loaf with two dot eyes, as a flat picture
function loaf(ctx, x, y, w, h, col, o = {}) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.ink; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * w * 0.17, y - h * 0.72, Math.max(2, w * 0.05), 0, 7); ctx.fill(); }
  if (o.glasses) { ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, w * 0.03); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * w * 0.17, y - h * 0.72, w * 0.11, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x - w * 0.06, y - h * 0.72); ctx.lineTo(x + w * 0.06, y - h * 0.72); ctx.stroke(); }
  if (o.scarf) { ctx.fillStyle = C.wine; ctx.fillRect(x - w * 0.42, y - h * 0.46, w * 0.84, h * 0.08); }
}
function pup(ctx, x, y, s) {
  ctx.fillStyle = CLAY.pup; ctx.beginPath(); ctx.ellipse(x, y - s * 0.3, s * 0.55, s * 0.3, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.45, y - s * 0.55, s * 0.26, 0, 7); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x + s * 0.52, y - s * 0.6, s * 0.04, 0, 7); ctx.fill();
}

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

// The photo in the frame. 'old': the family without the owner (all the owner sees of them).
// 'new': the family at the park, the owner in it, the ball in the air.
export const photoTex = (kind) => canvasTex(480, 600, (ctx, w, h) => {
  const park = kind === 'new';
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, park ? '#cfe6f2' : '#efe6da'); g.addColorStop(1, park ? '#e8f2dc' : '#e2d6c6'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Pass 2: the figures fill the frame so the change reads at film size. Old: the partner and the child, a space in
  // the middle where the owner would be. New: the owner in the middle, the partner and the child either side.
  if (park) {
    ctx.fillStyle = '#bfe0a0'; ctx.fillRect(0, h * 0.68, w, h);
    ctx.fillStyle = '#8fcf9a'; for (const [x, y, r] of [[30, 200, 80], [-10, 260, 60], [90, 250, 60]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = C.limeDeep; ctx.beginPath(); ctx.arc(392, 110, 24, 0, 7); ctx.fill();
    loaf(ctx, 112, 560, 150, 250, CLAY.partner, { scarf: true }); loaf(ctx, 368, 560, 112, 170, CLAY.child);
    loaf(ctx, 240, 575, 190, 320, CLAY.owner, { glasses: true }); pup(ctx, 330, 590, 96);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, h * 0.68, w, h);
    loaf(ctx, 110, 560, 160, 270, CLAY.partner, { scarf: true }); loaf(ctx, 380, 560, 120, 180, CLAY.child); pup(ctx, 210, 590, 96);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 18; ctx.strokeRect(9, 9, w - 18, h - 18);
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
export const buttonTex = (a, b, bg, fg) => canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  txt(ctx, a, w / 2, 243, f(800, 74), fg, 'center');
  txt(ctx, b, w / 2, 323, f(800, 74), fg, 'center');
});
