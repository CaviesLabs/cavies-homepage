// Every piece of text and interface in the 3D scene is drawn here, on canvases.
// The firm, the people, the address and the numbers are all made up.
import { C, SERIF, SANS, canvasTex, rr, bar, txt, tick, clamp } from './kit.js';

const f = (w, px, fam = SANS) => `${w} ${px}px ${fam}`;

export const emailTex = (when = '9:02 am') => canvasTex(1200, 800, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.wine; ctx.fillRect(0, 0, w, 110);
  txt(ctx, 'New message', 56, 72, f(700, 40), '#ffffff');
  ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(w - 80, 55, 18, 0, 7); ctx.fill();
  ctx.fillStyle = C.lilac; ctx.beginPath(); ctx.arc(110, 215, 54, 0, 7); ctx.fill();
  txt(ctx, 'DW', 110, 232, f(800, 40), C.ink, 'center');
  txt(ctx, 'Dana Whitlock', 190, 205, f(750, 44), C.ink);
  txt(ctx, `to enquiries · ${when}`, 190, 252, f(500, 30), C.muted);
  txt(ctx, 'Fee proposal, please:', 56, 370, f(400, 66, SERIF), C.ink);
  txt(ctx, '14 Harbour Lane', 56, 446, f(400, 66, SERIF), C.ink);
  bar(ctx, 56, 500, 980, 20, '#d3d2c8'); bar(ctx, 56, 544, 860, 20, '#d3d2c8'); bar(ctx, 56, 588, 620, 20, '#d3d2c8');
  const chip = (x, label) => { ctx.fillStyle = C.paper; rr(ctx, x, 664, 300, 84, 22); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = C.wine; rr(ctx, x + 22, 684, 36, 44, 6); ctx.fill(); txt(ctx, label, x + 78, 718, f(650, 30), C.ink); };
  chip(56, 'Plans.pdf'); chip(380, 'Brief.pdf');
});

// The story cut's one more enquiry (pass 2): a teal envelope, so it stands out on the white pile at night and is the
// same thing on top of the pile in the morning. Its words face the camera.
export const enquiryTex = () => canvasTex(1200, 800, (ctx, w, h) => {
  ctx.fillStyle = C.teal; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2a9e94'; ctx.lineWidth = 14; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(w / 2, h * 0.5); ctx.lineTo(w - 30, 30); ctx.stroke();
  ctx.fillStyle = '#ffffff'; rr(ctx, 120, 420, w - 240, 300, 34); ctx.fill();
  txt(ctx, 'New enquiry', w / 2, 610, f(800, 120), C.ink, 'center');
});

export const buttonTex = (label, bg, fg) => canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const parts = label.split('\n');
  parts.forEach((p, i) => txt(ctx, p, w / 2, h / 2 + 22 + (i - (parts.length - 1) / 2) * 78, f(800, 72), fg, 'center'));
});

export const folderLabelTex = (big, small) => canvasTex(640, 300, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  txt(ctx, big, 40, 140, f(800, 110), C.wine);
  txt(ctx, small, 42, 230, f(600, 50), C.ink);
});

export const tabTex = (label, bg = C.white, fg = C.ink) => canvasTex(400, 140, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  txt(ctx, label, w / 2, 96, f(750, 72), fg, 'center');
});

export const boardTex = () => canvasTex(1550, 900, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  txt(ctx, 'Pipeline', 50, 96, f(400, 78, SERIF), C.ink);
  const cols = ['New', 'Sent', 'Won'];
  cols.forEach((c, i) => {
    const x = 40 + i * 495;
    ctx.fillStyle = i === 2 ? '#e4f3b4' : '#e6e5dc'; rr(ctx, x, 130, 480, 740, 26); ctx.fill();
    txt(ctx, c, x + 30, 204, f(800, 58), i === 2 ? '#4c6610' : C.wine);
  });
});

export const tileTex = (title, sub, bg = C.white) => canvasTex(600, 220, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  if (title) { txt(ctx, title, 36, 112, f(800, 88), C.ink); txt(ctx, sub, 36, 178, f(600, 48), C.ink); }
  else { bar(ctx, 36, 60, 300, 32, '#c9c8be'); bar(ctx, 36, 128, 440, 28, '#d8d7ce'); }
});

// The proposal writes itself: k goes 0..1.
export function proposalTex() {
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.wine; ctx.fillRect(60, 60, 70, 70);
    txt(ctx, 'Fernhill & Co', 150, 110, f(750, 36), C.ink);
    const steps = 16; const n = k * steps;
    const show = (i) => clamp(n - i);
    if (show(0) > 0) { ctx.globalAlpha = show(0); txt(ctx, 'Fee proposal', 60, 250, f(400, 84, SERIF), C.ink); txt(ctx, 'P-0412 · 14 Harbour Lane', 60, 310, f(600, 34), C.muted); ctx.globalAlpha = 1; }
    const lines = [640, 600, 560, 620, 380, 0, 640, 590, 610, 300, 0];
    let y = 390;
    lines.forEach((len, i) => { if (len) { const s = show(i + 1); if (s > 0) bar(ctx, 60, y, len * s, 18, '#d3d2c8'); } y += len ? 40 : 24; });
    const s = show(13);
    if (s > 0) { ctx.globalAlpha = s; ctx.fillStyle = C.paper; rr(ctx, 60, y + 10, 640, 150, 18); ctx.fill(); txt(ctx, 'Scope and fee', 90, y + 70, f(750, 34), C.ink); bar(ctx, 90, y + 100, 380, 18, '#d3d2c8'); ctx.fillStyle = C.lime; rr(ctx, 520, y + 46, 150, 70, 16); ctx.fill(); ctx.globalAlpha = 1; }
  };
  const t = canvasTex(760, 1060, draw(0));
  t.set = (k) => t.redraw(draw(k));
  return t;
}

export function confirmTex(title, sub, btn, done, doneSub = sub) {
  const draw = (state) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = state ? C.lime : C.wine; ctx.fillRect(0, 0, 22, h);
    if (!state) {
      txt(ctx, title, 70, 130, f(400, 76, SERIF), C.ink);
      txt(ctx, sub, 72, 200, f(550, 40), C.muted);
      ctx.fillStyle = C.wine; rr(ctx, 70, 270, 330, 120, 60); ctx.fill();
      txt(ctx, btn, 235, 350, f(800, 54), '#ffffff', 'center');
      ctx.strokeStyle = C.line; ctx.lineWidth = 4; rr(ctx, 430, 270, 280, 120, 60); ctx.stroke();
      txt(ctx, 'Not yet', 570, 348, f(650, 44), C.muted, 'center');
    } else {
      ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(150, 240, 84, 0, 7); ctx.fill();
      tick(ctx, 150, 240, 84, C.ink, 18);
      txt(ctx, done, 280, 232, f(400, 82, SERIF), C.ink);
      txt(ctx, doneSub, 282, 296, f(550, 40), C.muted);
    }
  };
  const t = canvasTex(1000, 480, draw(0));
  let cur = 0;
  t.set = (s) => { if (s !== cur) { cur = s; t.redraw(draw(s)); } };
  return t;
}

// r9 (TREATMENT-4.md): the made-up client's reply under the Sent card ('yes'). Drawn at the Send card's scale (333 canvas
// px to a world unit), so its smallest line (44 px, the name) is larger than the Send card's smallest (40 px).
export const replyTex = () => canvasTex(1000, 360, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.teal; ctx.fillRect(0, 0, 22, h);
  ctx.fillStyle = C.lilac; ctx.beginPath(); ctx.arc(126, 112, 56, 0, 7); ctx.fill();
  txt(ctx, 'DW', 126, 130, f(800, 44), C.ink, 'center');
  txt(ctx, 'Dana Whitlock', 210, 128, f(750, 46), C.ink);
  txt(ctx, 'Accepted.', 70, 236, f(400, 70, SERIF), C.ink);
  txt(ctx, 'When can you start?', 70, 316, f(400, 70, SERIF), C.ink);
});

export const docTex = (title, seed = 1) => canvasTex(500, 700, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = [C.wine, C.teal, C.lilac, C.limeDeep][seed % 4]; ctx.fillRect(40, 40, 46, 46);
  txt(ctx, title, 40, 160, f(400, 58, SERIF), C.ink);
  let y = 210;
  for (let i = 0; i < 9; i++) { bar(ctx, 40, y, 420 - ((i * seed * 37) % 190), 14, '#d3d2c8'); y += 36; }
  if (seed % 2) { ctx.fillStyle = C.paper; rr(ctx, 40, y + 10, 420, 130, 14); ctx.fill(); }
});

export const noteTex = (bg) => canvasTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(57,41,45,.55)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(40, 80 + i * 48); ctx.bezierCurveTo(90, 60 + i * 48, 140, 104 + i * 48, 200 - i * 34, 78 + i * 48); ctx.stroke(); }
});

// Overnight status screen: k is overall progress 0..1 across five runs.
export function statusTex() {
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = '#231a1e'; ctx.fillRect(0, 0, w, h);
    txt(ctx, 'Overnight runs', 60, 110, f(400, 70, SERIF), '#f7f7f2');
    const run = Math.min(4, Math.floor(k * 5)); const done = k >= 1;
    txt(ctx, done ? 'All five done' : `Run ${run + 1} of 5`, w - 60, 108, f(700, 44), C.lime, 'right');
    for (let i = 0; i < 5; i++) {
      const y = 180 + i * 86; const p = clamp(k * 5 - i);
      txt(ctx, `Model ${i + 1}`, 60, y + 36, f(600, 38), '#cfc6c9');
      ctx.fillStyle = '#3b2d33'; rr(ctx, 270, y + 6, 560, 36, 18); ctx.fill();
      if (p > 0.02) { ctx.fillStyle = C.lime; rr(ctx, 270, y + 6, Math.max(36, 560 * p), 36, 18); ctx.fill(); }
      if (p >= 1) { tick(ctx, 890, y + 24, 34, C.lime, 8); txt(ctx, 'checked', 930, y + 38, f(600, 34), C.lime); }
      else if (p > 0) txt(ctx, `${Math.round(p * 100)}%`, 870, y + 38, f(600, 34), '#cfc6c9');
    }
  };
  const t = canvasTex(1200, 640, draw(0));
  t.set = (k) => t.redraw(draw(k));
  return t;
}

export const resultTex = (n) => canvasTex(500, 700, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  txt(ctx, `Results ${n}`, 40, 100, f(400, 62, SERIF), C.ink);
  ctx.strokeStyle = C.line; ctx.lineWidth = 4; ctx.strokeRect(40, 150, 420, 250);
  ctx.strokeStyle = C.wine; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= 12; i++) { const x = 50 + i * 33, y = 380 - (200 / (1 + Math.exp(-(i - 4 - n) * 0.9))); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  for (let i = 0; i < 5; i++) bar(ctx, 40, 450 + i * 40, 420 - i * 50, 14, '#d3d2c8');
});

export const stampTex = () => canvasTex(360, 360, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(180, 180, 170, 0, 7); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(180, 180, 146, 0, 7); ctx.stroke();
  tick(ctx, 180, 160, 120, C.ink, 22);
  txt(ctx, 'CHECKED', 180, 286, f(800, 40), C.ink, 'center');
});

export const zTex = () => canvasTex(128, 128, (ctx) => { ctx.clearRect(0, 0, 128, 128); txt(ctx, 'z', 64, 100, f(400, 120, SERIF), '#f7f7f2', 'center'); });

export const plateTex = (label) => canvasTex(1100, 190, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  txt(ctx, label, w / 2, 128, f(800, 84), C.ink, 'center');
});
