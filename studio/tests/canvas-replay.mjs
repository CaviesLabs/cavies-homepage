// A stand-in for a canvas's 2D context that keeps a record instead of pixels: where each word went and what
// was drawn on and around it. The page's canvases are drawn by code (components/in-action/scenes/*/textures.ts),
// so a test can draw one again here and ask of every word: does it touch another word, does a line or a shape
// run through it, does anything drawn after it cover it.
//
// The record is a grid of 2 px cells. Each cell knows the last thing painted on it (0 for the background) and
// the word whose box covers it. A plate (a fill in the sheet's own background colour, as a value's box or a
// tag's pill) clears what is under it. A word's width is the sum of its letters' advances in the page's
// sans (Manrope), as a browser measured them (tests/fixtures/manrope-widths.json, from
// scripts/canvas-widths.mjs); a monospace word is 0.6 em a letter.
import { readFileSync } from "node:fs";

const CELL = 2;
const widths = JSON.parse(readFileSync(new URL("./fixtures/manrope-widths.json", import.meta.url), "utf8"));
function emWidth(s, weight, mono) {
  if (mono) return s.length * 0.6;
  const table = widths[[400, 500, 600, 700, 800].reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a))];
  let w = 0;
  for (const ch of s) w += (table[ch] ?? table.M) / 1000;
  return w;
}
const weightOf = (font) => Number((font.match(/(?:^|\s)([1-9]00)\s/) || [0, 400])[1]);
const sizeOf = (font) => Number((font.match(/(\d+(?:\.\d+)?)px/) || [0, 16])[1]);

export class Replay {
  constructor(w, h, { background = ["#000", "#000000"] } = {}) {
    this.width = w;
    this.height = h;
    this.canvas = { width: w, height: h };
    this.gw = Math.ceil(w / CELL);
    this.gh = Math.ceil(h / CELL);
    this.paint = new Int32Array(this.gw * this.gh);
    this.word = new Int32Array(this.gw * this.gh).fill(-1);
    this.ops = [null];
    this.words = [];
    this.faults = [];
    this.background = background.map((c) => c.toLowerCase());
    this.font = "16px sans-serif";
    this.fillStyle = "#000";
    this.strokeStyle = "#000";
    this.lineWidth = 1;
    this.textAlign = "left";
    this.textBaseline = "alphabetic";
    this.globalAlpha = 1;
    this.lineCap = "butt";
    this.lineJoin = "miter";
    this.m = [1, 0, 0, 1, 0, 0];
    this.stack = [];
    this.path = [];
  }
  // ---------- state ----------
  save() {
    this.stack.push({ m: this.m.slice(), font: this.font, fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, textAlign: this.textAlign, globalAlpha: this.globalAlpha });
  }
  restore() {
    const s = this.stack.pop();
    if (s) Object.assign(this, s);
  }
  translate(x, y) {
    const m = this.m;
    m[4] += m[0] * x + m[2] * y;
    m[5] += m[1] * x + m[3] * y;
  }
  scale(x, y) {
    const m = this.m;
    m[0] *= x;
    m[1] *= x;
    m[2] *= y;
    m[3] *= y;
  }
  setTransform(a, b, c, d, e, f) {
    this.m = [a, b, c, d, e, f];
  }
  resetTransform() {
    this.m = [1, 0, 0, 1, 0, 0];
  }
  getTransform() {
    const [a, b, c, d, e, f] = this.m;
    return { a, b, c, d, e, f };
  }
  setLineDash() {}
  createLinearGradient() {
    return { addColorStop() {} };
  }
  createRadialGradient() {
    return { addColorStop() {} };
  }
  clip() {}
  drawImage() {}
  measureText(s) {
    const px = sizeOf(this.font);
    const width = emWidth(String(s), weightOf(this.font), /mono|Consolas/i.test(this.font)) * px;
    return { width, actualBoundingBoxAscent: px * 0.72, actualBoundingBoxDescent: px * 0.2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
  }
  // ---------- paths ----------
  pt(x, y) {
    const m = this.m;
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  }
  beginPath() {
    this.path = [];
  }
  moveTo(x, y) {
    this.path.push([this.pt(x, y)]);
  }
  lineTo(x, y) {
    if (!this.path.length) this.path.push([]);
    this.path[this.path.length - 1].push(this.pt(x, y));
  }
  closePath() {
    const sp = this.path[this.path.length - 1];
    if (sp && sp.length) sp.push(sp[0].slice());
  }
  quadraticCurveTo(cx, cy, x, y) {
    const sp = this.path[this.path.length - 1];
    const m = this.m;
    // the start, back in the canvas's own units
    const det = m[0] * m[3] - m[1] * m[2];
    const [sx, sy] = sp[sp.length - 1];
    const lx = (m[3] * (sx - m[4]) - m[2] * (sy - m[5])) / det;
    const ly = (-m[1] * (sx - m[4]) + m[0] * (sy - m[5])) / det;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const u = 1 - t;
      sp.push(this.pt(u * u * lx + 2 * u * t * cx + t * t * x, u * u * ly + 2 * u * t * cy + t * t * y));
    }
  }
  arc(x, y, r, a0, a1) {
    const n = 40;
    const pts = [];
    const span = Math.min(Math.PI * 2, a1 - a0);
    for (let i = 0; i <= n; i++) pts.push(this.pt(x + Math.cos(a0 + (span * i) / n) * r, y + Math.sin(a0 + (span * i) / n) * r));
    if (this.path.length && this.path[this.path.length - 1].length === 0) this.path[this.path.length - 1].push(...pts);
    else this.path.push(pts);
  }
  rect(x, y, w, h) {
    this.moveTo(x, y);
    this.lineTo(x + w, y);
    this.lineTo(x + w, y + h);
    this.lineTo(x, y + h);
    this.closePath();
  }
  // ---------- painting ----------
  op(kind, color, box) {
    this.ops.push({ kind, color: String(color), box: box.map((v) => Math.round(v)) });
    return this.ops.length - 1;
  }
  isPlate(color) {
    return this.background.includes(String(color).toLowerCase()) && this.globalAlpha >= 0.99;
  }
  mark(cells, id, plate) {
    const hit = new Set();
    for (const i of cells) {
      if (this.word[i] >= 0) hit.add(this.word[i]);
      this.paint[i] = plate ? 0 : id;
    }
    for (const w of hit) {
      const o = this.ops[id];
      this.faults.push({ word: this.words[w].s, what: `${plate ? "a plate" : `a ${o.kind}`} in ${o.color} is drawn over it`, at: o.box });
    }
  }
  cellsOfBox(x0, y0, x1, y1) {
    const out = [];
    const c0 = Math.max(0, Math.floor(x0 / CELL));
    const c1 = Math.min(this.gw - 1, Math.floor((x1 - 1e-6) / CELL));
    const r0 = Math.max(0, Math.floor(y0 / CELL));
    const r1 = Math.min(this.gh - 1, Math.floor((y1 - 1e-6) / CELL));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push(r * this.gw + c);
    return out;
  }
  fillRect(x, y, w, h) {
    const a = this.pt(x, y);
    const b = this.pt(x + w, y + h);
    const box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    // the whole canvas in its background: a fresh start
    if (box[0] <= 0 && box[1] <= 0 && box[2] >= this.width && box[3] >= this.height && this.isPlate(this.fillStyle)) {
      this.paint.fill(0);
      this.word.fill(-1);
      this.words = [];
      return;
    }
    const id = this.op("filled box", this.fillStyle, box);
    this.mark(this.cellsOfBox(...box), id, this.isPlate(this.fillStyle));
  }
  clearRect(x, y, w, h) {
    const a = this.pt(x, y);
    const b = this.pt(x + w, y + h);
    const box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    for (const i of this.cellsOfBox(...box)) {
      this.paint[i] = 0;
      this.word[i] = -1;
    }
  }
  strokeRect(x, y, w, h) {
    this.beginPath();
    this.rect(x, y, w, h);
    this.stroke();
  }
  fill() {
    const pts = this.path.flat();
    if (!pts.length) return;
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const id = this.op("filled shape", this.fillStyle, box);
    this.mark(this.cellsOfBox(...box), id, this.isPlate(this.fillStyle));
  }
  stroke() {
    const hw = Math.max(0.75, (this.lineWidth * Math.hypot(this.m[0], this.m[1])) / 2);
    const cells = new Set();
    const pts = this.path.flat();
    if (!pts.length) return;
    for (const sp of this.path)
      for (let i = 0; i + 1 < sp.length; i++) {
        const [ax, ay] = sp[i];
        const [bx, by] = sp[i + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL / 2)));
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n;
          const y = ay + ((by - ay) * k) / n;
          for (const c of this.cellsOfBox(x - hw, y - hw, x + hw, y + hw)) cells.add(c);
        }
      }
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const id = this.op("line", this.strokeStyle, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
    this.mark(cells, id, false);
  }
  fillText(s, x, y) {
    s = String(s);
    if (!s.trim()) return;
    const px = sizeOf(this.font);
    const width = this.measureText(s).width;
    const left = this.textAlign === "center" ? x - width / 2 : this.textAlign === "right" || this.textAlign === "end" ? x - width : x;
    // the letters' own height: capitals and tall letters, and a tail where one hangs below the line
    const tall = /[A-Z0-9bdfhklt()!?/]/.test(s);
    const tail = /[gjpqy,()]/.test(s);
    const top = y - px * (tall ? 0.72 : 0.52);
    const bottom = y + px * (tail ? 0.2 : 0.02);
    const a = this.pt(left, top);
    const b = this.pt(left + width, bottom);
    // a px in from each side: a line that only grazes a word's box does not touch its letters
    const box = [Math.min(a[0], b[0]) + 1, Math.min(a[1], b[1]) + 1, Math.max(a[0], b[0]) - 1, Math.max(a[1], b[1]) - 1];
    const n = this.words.length;
    this.words.push({ s, box, color: String(this.fillStyle), px });
    const under = new Set();
    const words = new Set();
    for (const i of this.cellsOfBox(...box)) {
      if (this.paint[i]) under.add(this.paint[i]);
      if (this.word[i] >= 0) words.add(this.word[i]);
      this.word[i] = n;
    }
    for (const id of under) {
      const o = this.ops[id];
      this.faults.push({ word: s, what: `a ${o.kind} in ${o.color} runs under it`, at: o.box });
    }
    for (const w of words) this.faults.push({ word: s, what: `it touches the word "${this.words[w].s}"`, at: this.words[w].box.map((v) => Math.round(v)) });
  }
  /** The faults, one line each. */
  report() {
    return this.faults.map((f) => `"${f.word}": ${f.what} (at ${f.at.join(",")})`);
  }
}
