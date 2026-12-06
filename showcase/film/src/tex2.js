// Textures for the everyday-work beats: mail, the waiting list, a report, a spreadsheet, an invoice, the figures.
// Everything here is made up. Each animated texture has set(k) and redraws only when what it shows changes.
import { C, SERIF, SANS, canvasTex, rr, bar, txt, tick, clamp } from './kit.js';

const f = (w, px, fam = SANS) => `${w} ${px}px ${fam}`;
const LINE = '#d3d2c8';
const stepped = (tex, draw, steps) => { let cur = -1; tex.set = (k) => { const q = Math.round(clamp(k) * steps); if (q !== cur) { cur = q; tex.redraw(draw(q / steps)); } }; return tex; };

export const mailTex = (who, subject, initials, col) => canvasTex(900, 600, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.wine; ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(110, 150, 62, 0, 7); ctx.fill();
  txt(ctx, initials, 110, 168, f(800, 46), C.ink, 'center');
  txt(ctx, who, 200, 140, f(750, 50), C.ink); txt(ctx, 'to enquiries', 200, 190, f(500, 34), C.muted);
  txt(ctx, subject, 56, 320, f(400, 76, SERIF), C.ink);
  bar(ctx, 56, 380, 720, 22, LINE); bar(ctx, 56, 426, 560, 22, LINE);
  ctx.fillStyle = C.paper; rr(ctx, 56, 480, 330, 84, 22); ctx.fill(); ctx.fillStyle = C.wine; rr(ctx, 78, 500, 36, 44, 6); ctx.fill(); txt(ctx, 'attached', 134, 534, f(650, 32), C.ink);
});

// The waiting list: n = 0..3. Two documents arrive and are ticked; a reminder is drafted for the third.
export function waitingTex() {
  const rows = ['Drawings, rev C', 'Survey report', 'Owner’s letter'];
  const draw = (k) => (ctx, w, h) => {
    const n = Math.round(k * 3);
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    txt(ctx, 'Waiting on', 56, 104, f(400, 74, SERIF), C.ink);
    txt(ctx, 'J-0188', w - 56, 100, f(700, 40), C.muted, 'right');
    rows.forEach((r, i) => {
      const y = 170 + i * 126; const done = i < n && i < 2;
      ctx.fillStyle = done ? '#eef8cf' : C.paper; rr(ctx, 44, y, w - 88, 104, 24); ctx.fill();
      ctx.fillStyle = done ? C.lime : '#e3e2d9'; ctx.beginPath(); ctx.arc(104, y + 52, 32, 0, 7); ctx.fill();
      if (done) tick(ctx, 104, y + 52, 34, C.ink, 8);
      txt(ctx, r, 160, y + 66, f(650, 44), done ? C.ink : C.muted);
      if (done) txt(ctx, 'filed', w - 76, y + 66, f(700, 36), '#4c6610', 'right');
      if (i === 2 && n >= 3) { ctx.fillStyle = C.wine; rr(ctx, w - 400, y + 20, 340, 64, 32); ctx.fill(); txt(ctx, 'Reminder drafted', w - 230, y + 64, f(750, 34), '#ffffff', 'center'); }
    });
  };
  return stepped(canvasTex(1000, 580, draw(0)), draw, 3);
}

// A report filling in, section by section; each section is ticked when it has been checked.
export function reportTex() {
  const secs = ['1  Brief', '2  Analysis', '3  Findings', '4  Advice'];
  const draw = (k, sig = 0) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.wine; ctx.fillRect(60, 56, 60, 60); txt(ctx, 'Fernhill & Co', 138, 100, f(750, 34), C.ink);
    txt(ctx, 'Assessment report', 60, 206, f(400, 78, SERIF), C.ink); txt(ctx, 'J-0188 · 14 Harbour Lane', 60, 262, f(600, 32), C.muted);
    secs.forEach((s, i) => {
      const y = 300 + i * 168; const p = clamp(k * 4.6 - i);
      if (p <= 0) { ctx.strokeStyle = '#e3e2d9'; ctx.lineWidth = 4; ctx.setLineDash([14, 12]); rr(ctx, 60, y, w - 120, 146, 18); ctx.stroke(); ctx.setLineDash([]); return; }
      ctx.fillStyle = C.paper; rr(ctx, 60, y, w - 120, 146, 18); ctx.fill();
      txt(ctx, s, 88, y + 52, f(750, 36), C.ink);
      [0.92, 0.72].forEach((len, j) => { const q = clamp(p * 2.6 - j); if (q > 0) bar(ctx, 88, y + 78 + j * 28, (w - 300) * len * q, 15, LINE); });
      if (p >= 1) { ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(w - 118, y + 50, 30, 0, 7); ctx.fill(); tick(ctx, w - 118, y + 50, 32, C.ink, 8); }
    });
    // the sign-off: a line, and a signature drawn by the person's press
    const sy = 1040; txt(ctx, 'Signed off by', 60, sy - 40, f(600, 30), C.muted);
    ctx.strokeStyle = '#cfcec4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(60, sy + 40); ctx.lineTo(520, sy + 40); ctx.stroke();
    if (sig > 0) {
      ctx.save(); ctx.strokeStyle = C.wine; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([900 * sig, 2000]);
      ctx.beginPath(); ctx.moveTo(80, sy + 20); ctx.bezierCurveTo(110, sy - 70, 150, sy - 60, 140, sy + 10); ctx.bezierCurveTo(130, sy + 60, 190, sy - 40, 220, sy - 10);
      ctx.bezierCurveTo(250, sy + 20, 260, sy - 50, 300, sy - 20); ctx.bezierCurveTo(340, sy + 10, 360, sy - 30, 400, sy - 6); ctx.bezierCurveTo(430, sy + 10, 460, sy - 10, 500, sy - 26); ctx.stroke(); ctx.restore();
      if (sig >= 1) { ctx.fillStyle = C.lime; rr(ctx, w - 300, sy - 30, 240, 70, 35); ctx.fill(); txt(ctx, 'Signed off', w - 180, sy + 18, f(800, 34), C.ink, 'center'); }
    }
  };
  const tex = canvasTex(820, 1140, draw(0)); let cur = '';
  tex.set = (k, sig = 0) => { const a = Math.round(clamp(k) * 120), b = Math.round(clamp(sig) * 24); const key = a + ':' + b; if (key !== cur) { cur = key; tex.redraw(draw(a / 120, b / 24)); } };
  return tex;
}

// A calculation sheet: the cells fill row by row, and each row's check turns green.
// totals (the story cut, round 3): five rows and a totals row under them, the Result column summed
export function gridTex({ totals = false } = {}) {
  const cols = ['Item', 'Input', 'Factor', 'Result', 'Check'], rows = totals ? 5 : 6;
  const raw = (r, c) => (((r * 37 + c * 53 + 11) % 89) / 7 + 1.2).toFixed(2);
  // story fur r2 (totals): each result is its input times its factor, to two places, and the total is their sum
  // (they were made-up numbers: 12.77 from 10.34 and 5.20). The factors stay small so the digits are about as many.
  const fac = (r) => (((r * 29 + 13) % 17) / 10 + 0.6 + ((r * 7 + 3) % 9) / 100).toFixed(2);
  const hund = (s) => Math.round(Number(s) * 100);
  const val = (r, c) => !totals ? raw(r, c) : c === 1 ? raw(r, 1) : c === 2 ? fac(r) : (Math.round(hund(raw(r, 1)) * hund(fac(r)) / 100) / 100).toFixed(2);
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    txt(ctx, 'Calculation sheet', 50, 84, f(400, 60, SERIF), C.ink);
    const x0 = 50, y0 = 120, cw = (w - 100) / 5, rh = 84;
    ctx.fillStyle = C.wine; rr(ctx, x0, y0, w - 100, rh - 12, 14); ctx.fill();
    cols.forEach((c, i) => txt(ctx, c, x0 + i * cw + 24, y0 + 48, f(750, 32), '#ffffff'));
    const cells = k * (rows * 4 + 2);
    for (let r = 0; r < rows; r++) {
      const y = y0 + rh + r * rh;
      ctx.fillStyle = r % 2 ? C.white : C.paper; ctx.fillRect(x0, y - 8, w - 100, rh);
      txt(ctx, `Row ${r + 1}`, x0 + 24, y + 44, f(600, 32), C.muted);
      for (let c = 1; c < 4; c++) { if (cells > r * 4 + c) txt(ctx, val(r, c), x0 + c * cw + 24, y + 44, f(c === 3 ? 800 : 550, 34), C.ink); }
      const done = cells > r * 4 + 4;
      ctx.fillStyle = done ? C.lime : '#e9e8df'; rr(ctx, x0 + 4 * cw + 18, y + 2, cw - 44, rh - 26, 26); ctx.fill();
      if (done) { tick(ctx, x0 + 4 * cw + 60, y + 32, 26, C.ink, 7); txt(ctx, 'pass', x0 + 4 * cw + 90, y + 44, f(750, 30), C.ink); }
    }
    if (totals && cells > rows * 4 + 1) {
      const y = y0 + rh + rows * rh, sum = Array.from({ length: rows }, (_, r) => hund(val(r, 3))).reduce((a, b) => a + b, 0) / 100;
      ctx.fillStyle = C.ink; ctx.fillRect(x0, y - 8, w - 100, 4);
      txt(ctx, 'Total', x0 + 24, y + 44, f(800, 34), C.ink); txt(ctx, sum.toFixed(2), x0 + 3 * cw + 24, y + 44, f(800, 36), C.ink);
    }
    if (k >= 1) { ctx.fillStyle = C.lime; rr(ctx, x0, h - 108, w - 100, 78, 39); ctx.fill(); txt(ctx, 'All checks pass', w / 2, h - 56, f(800, 38), C.ink, 'center'); }
  };
  return stepped(canvasTex(1320, 880, draw(0)), draw, 60);
}

// An invoice writing itself.
export function invoiceTex() {
  const lines = [['Stage 1 report', '2,400'], ['Site visit', '650'], ['Drawings review', '900']];
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.wine; ctx.fillRect(56, 52, 56, 56); txt(ctx, 'Fernhill & Co', 128, 94, f(750, 32), C.ink);
    const n = k * 7;
    if (n > 0) { ctx.globalAlpha = clamp(n); txt(ctx, 'Invoice', 56, 216, f(400, 96, SERIF), C.ink); ctx.globalAlpha = 1; }
    if (n > 1) { ctx.fillStyle = C.lime; rr(ctx, 56, 244, 300, 62, 31); ctx.fill(); txt(ctx, 'INV-0231', 206, 288, f(800, 36), C.ink, 'center'); txt(ctx, 'J-0188 · Dana Whitlock', 380, 288, f(600, 30), C.muted); }
    lines.forEach(([a, b], i) => { if (n > 2 + i) { const y = 390 + i * 82; ctx.fillStyle = C.paper; rr(ctx, 56, y - 48, w - 112, 68, 14); ctx.fill(); txt(ctx, a, 80, y, f(600, 34), C.ink); txt(ctx, b, w - 80, y, f(700, 34), C.ink, 'right'); } });
    if (n > 5) { ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(56, 620); ctx.lineTo(w - 56, 620); ctx.stroke(); txt(ctx, 'Total', 80, 690, f(750, 40), C.ink); txt(ctx, '3,950', w - 80, 694, f(400, 64, SERIF), C.wine, 'right'); }
    if (n >= 7) { ctx.fillStyle = C.paper; rr(ctx, 56, 760, w - 112, 96, 20); ctx.fill(); ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(110, 808, 28, 0, 7); ctx.fill(); tick(ctx, 110, 808, 30, C.ink, 7); txt(ctx, 'Ready for you to send', 156, 820, f(700, 34), C.ink); }
  };
  return stepped(canvasTex(760, 920, draw(0)), draw, 70);
}

// The month's figures: the invoice is added and the bar grows.
export function figuresTex() {
  const draw = (k) => (ctx, w, h) => {
    ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
    txt(ctx, 'This month', 56, 104, f(400, 74, SERIF), C.ink);
    const rowsY = 170;
    [['Invoiced', 0.52 + 0.3 * k, C.wine], ['Paid', 0.34, C.limeDeep]].forEach(([name, v, col], i) => {
      const y = rowsY + i * 110; txt(ctx, name, 56, y + 44, f(700, 38), C.ink);
      ctx.fillStyle = '#e9e8df'; rr(ctx, 260, y + 8, w - 320, 50, 25); ctx.fill();
      ctx.fillStyle = col; rr(ctx, 260, y + 8, (w - 320) * v, 50, 25); ctx.fill();
    });
    const list = [['INV-0229', 'paid'], ['INV-0230', 'sent']]; if (k > 0.05) list.push(['INV-0231', 'new']);
    list.forEach(([a, b], i) => { const y = 410 + i * 62; const fresh = i === 2; if (fresh) { ctx.fillStyle = '#eef8cf'; rr(ctx, 44, y - 44, w - 88, 58, 16); ctx.fill(); } txt(ctx, a, 64, y, f(fresh ? 800 : 600, 36), C.ink); txt(ctx, b, w - 64, y, f(700, 34), fresh ? '#4c6610' : C.muted, 'right'); });
  };
  return stepped(canvasTex(1000, 580, draw(0)), draw, 40);
}

export const receiptTex = (seed) => canvasTex(300, 420, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  txt(ctx, 'RECEIPT', w / 2, 62, f(800, 34), C.ink, 'center');
  for (let i = 0; i < 6; i++) { bar(ctx, 30, 100 + i * 42, 130 + ((i * seed * 31) % 60), 14, LINE); bar(ctx, 220, 100 + i * 42, 50, 14, LINE); }
  ctx.fillStyle = C.ink; ctx.fillRect(30, 366, 240, 6);
});
export const tapeTex = () => canvasTex(180, 1280, (ctx, w, h) => {
  ctx.fillStyle = C.white; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { const v = ((i * 7919) % 900 + 100) / 10; txt(ctx, v.toFixed(1), w - 24, 50 + i * 41, f(650, 30), i % 5 === 4 ? C.wine : C.ink, 'right'); }
});
export const scribbleTex = (bg, seed) => canvasTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(57,41,45,.6)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(34, 56 + i * 46); ctx.bezierCurveTo(90, 36 + i * 46 + seed * 6, 150, 80 + i * 46 - seed * 5, 222 - ((i + seed) % 3) * 30, 54 + i * 46); ctx.stroke(); }
});
