// Scene "A plan becomes a services layout": everything drawn on a canvas. The sheet is the open office of
// the menu's made-up plan, redrawn at 1:50 in grey lines of light, with the heads, their tags, their
// setting-out dimensions and the checks drawn on it as the scene goes. At Out the set is ink on paper.
// Every name and number is made up; the rule is a sample rule (lib/in-action/layout.ts).
import { followed, heads, measured, project, question, room, rule, ruleText, sheets } from "@/lib/in-action/layout";
import { C, serif, tick, type Ctx } from "../../kit";
import { L, font, rr, txt as write, wrap } from "../common";

/** While an inset is drawn: the part of the sheet it shows, in sheet px. A word not wholly inside it is
 * left out, so the inset never shows a word cut at its edge. */
let inset: [number, number, number, number] | null = null;
function txt(ctx: Ctx, s: string, x: number, y: number, f: string, color: string, align: CanvasTextAlign = "left") {
  if (inset) {
    ctx.font = f;
    const m = ctx.measureText(s);
    const l = align === "center" ? x - m.width / 2 : align === "right" ? x - m.width : x;
    const top = y - m.actualBoundingBoxAscent;
    const bottom = y + m.actualBoundingBoxDescent;
    if (l < inset[0] + 4 || l + m.width > inset[2] - 4 || top < inset[1] + 4 || bottom > inset[3] - 4) return;
  }
  write(ctx, s, x, y, f, color, align);
}

// ---------- the sheet: 1:50, 200 px a metre ----------
export const SHEET_PX = { w: 2200, h: 1340 };
const K = 200;
const OX = 160;
const OY = 200;
const X = (m: number) => OX + m * K;
const Y = (m: number) => OY + m * K;
const EXT = 0.25;
const INT = 0.1;
/** The level 1 openings on the north wall, as on the menu's plan (EL-001 and EL-002). */
const NORTH = [
  { x: 0.49, w: 1.8 },
  { x: 4.06, w: 2.4 },
];
const DOOR = { a: 1.4, b: 2.32 }; // D01, office to corridor

export type SheetState = {
  /** Heads placed so far (0 to 6), and the newest one's share drawn (0 to 1). */
  placed: number;
  /** The setting-out dimensions shown (they give way to the checks). */
  setOut: boolean;
  /** Checks shown so far, 0 to 1 of the list. */
  checked: number;
  /** S-06: as placed, moved, or kept with a note. */
  answer: "none" | "move" | "keep";
  /** S-06's place along x (it slides when moved). */
  s6x: number;
};
export const sheetKey = (s: SheetState) => `${s.placed}|${s.setOut}|${Math.round(s.checked * 40)}|${s.answer}|${s.s6x.toFixed(2)}`;

type Pal = { bg: string; plan: string; faint: string; head: string; dim: string; text: string; ok: string; bad: string; note: string; label: string };
const LIGHT: Pal = {
  bg: "#000",
  plan: "rgba(243,230,210,0.5)",
  faint: "rgba(243,230,210,0.18)",
  head: L.amber,
  dim: "rgba(255,197,126,0.85)",
  text: L.text,
  ok: L.lime,
  bad: L.wine,
  note: L.amber,
  label: "#000",
};
const INK: Pal = {
  bg: C.white,
  plan: "rgba(57,41,45,0.55)",
  faint: "rgba(57,41,45,0.2)",
  head: C.markup,
  dim: C.markup,
  text: C.ink,
  ok: "#3f5a12",
  bad: C.wine,
  note: C.markup,
  label: C.white,
};

/** A value on a gap in its line: an opaque box behind it, so no line runs through a word. In a part of the
 * sheet that leaves the value out, it draws nothing and returns 0 (its mark is left out too). */
function value(ctx: Ctx, s: string, x: number, y: number, size: number, color: string, pal: Pal) {
  ctx.font = font(800, size);
  const w = ctx.measureText(s).width + 18;
  if (inset && (x - w / 2 < inset[0] + 4 || x + w / 2 > inset[2] - 4 || y - size * 0.78 < inset[1] + 4 || y + size * 0.72 > inset[3] - 4)) return 0;
  ctx.fillStyle = pal.label;
  rr(ctx, x - w / 2, y - size * 0.78, w, size * 1.5, 8);
  ctx.fill();
  txt(ctx, s, x, y + size * 0.34, font(800, size), color, "center");
  return w;
}
function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, lw = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
/** A dimension between two points: the line, its ends, and its value in a gap in the middle. */
function dim(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, s: string, color: string, pal: Pal, size = 32, mark: "" | "ok" | "bad" = "") {
  line(ctx, x0, y0, x1, y1, color, 3);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  for (const [x, y] of [
    [x0, y0],
    [x1, y1],
  ]) {
    // a short slash at each end, as a drawing's dimension has
    line(ctx, x - Math.cos(ang + 0.8) * 12, y - Math.sin(ang + 0.8) * 12, x + Math.cos(ang + 0.8) * 12, y + Math.sin(ang + 0.8) * 12, color, 3);
  }
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const w = value(ctx, s, mx, my, size, mark === "bad" ? pal.bad : color, pal);
  if (!w) return;
  if (mark === "ok") tick(ctx, mx + w / 2 + 20, my - 2, 14, pal.ok, 5);
  if (mark === "bad") {
    ctx.strokeStyle = pal.bad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(mx + w / 2 + 22, my - 2, 15, 0, 7);
    ctx.stroke();
    // the "!" drawn as a stroke and a dot (a symbol, not a word)
    ctx.fillStyle = pal.bad;
    ctx.fillRect(mx + w / 2 + 20, my - 11, 4, 11);
    ctx.fillRect(mx + w / 2 + 20, my + 3, 4, 4);
  }
}

/** The room: walls, the north openings, the door to the corridor, the corridor beyond, faint desks. */
function drawRoom(ctx: Ctx, pal: Pal, scale = 1) {
  const W = room.w;
  const D = room.d;
  ctx.fillStyle = pal.plan;
  const wall = (x: number, y: number, w: number, h: number) => ctx.fillRect(X(x), Y(y), w * K, h * K);
  let x0 = -EXT;
  for (const o of NORTH) {
    wall(x0, -EXT, o.x - x0, EXT);
    x0 = o.x + o.w;
  }
  wall(x0, -EXT, W + EXT - x0, EXT);
  wall(-EXT, 0, EXT, D + INT + 0.6);
  wall(W, 0, EXT, D + INT + 0.6);
  wall(0, D, DOOR.a, INT);
  wall(DOOR.b, D, 7.18 - DOOR.b, INT);
  wall(7.18, D, W - 7.18, INT);
  // windows: three thin lines in each opening
  for (const o of NORTH)
    for (const t of [0.15, 0.5, 0.85]) line(ctx, X(o.x), Y(-EXT * (1 - t)), X(o.x + o.w), Y(-EXT * (1 - t)), pal.plan, 2);
  // the door: its leaf and its swing, into the corridor
  line(ctx, X(DOOR.a), Y(D + INT), X(DOOR.a), Y(D + INT + DOOR.b - DOOR.a), pal.plan, 3);
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = pal.plan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(X(DOOR.a), Y(D + INT), (DOOR.b - DOOR.a) * K, 0, Math.PI / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // the corridor, cut by a break line
  const by = Y(D + INT + 0.6);
  ctx.strokeStyle = pal.faint;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X(-EXT - 0.3), by);
  ctx.lineTo(X(3.9), by);
  ctx.lineTo(X(4.05), by - 22);
  ctx.lineTo(X(4.25), by + 22);
  ctx.lineTo(X(4.4), by);
  ctx.lineTo(X(W + EXT + 0.3), by);
  ctx.stroke();
  txt(ctx, "CORRIDOR", X(5.6), Y(D + INT + 0.42), font(800, 46 * scale), pal.text, "center");
  // desks, faint
  ctx.strokeStyle = pal.faint;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) ctx.strokeRect(X(0.6 + i * 2.0), Y(1.5), 1.6 * K, 0.8 * K);
  // inside the third desk's outline, between the two rows' check values and clear of every dimension line
  // (tests/in-action-plan.test.mjs holds every word clear of every line)
  txt(ctx, "OPEN OFFICE", X(5.4), Y(1.7) + 14, font(800, 40 * scale), pal.text, "center");
}

/** The title block and the scale bar, bottom right and bottom left. */
function drawTitle(ctx: Ctx, w: number, h: number, pal: Pal, no: string, title: string) {
  const tx = w - 1000;
  const ty = h - 290;
  ctx.strokeStyle = pal.text;
  ctx.lineWidth = 3;
  ctx.strokeRect(tx, ty, 960, 250);
  line(ctx, tx + 480, ty, tx + 480, ty + 250, pal.text, 2);
  line(ctx, tx, ty + 125, tx + 960, ty + 125, pal.text, 2);
  txt(ctx, project.firm, tx + 24, ty + 56, font(800, 40), pal.text);
  txt(ctx, "Made-up firm and plan", tx + 24, ty + 106, font(700, 40), pal.text);
  // the project's name keeps the cell's 24 px margin on both sides: its type steps down until it fits
  let nameSize = 40;
  ctx.font = font(700, nameSize);
  while (nameSize > 30 && ctx.measureText(project.name).width > 480 - 48) ctx.font = font(700, --nameSize);
  txt(ctx, project.name, tx + 24, ty + 200, font(700, nameSize), pal.text);
  txt(ctx, title, tx + 504, ty + 76, font(800, 40), pal.text);
  txt(ctx, no, tx + 504, ty + 200, font(800, 40), pal.text);
  txt(ctx, `${project.scale}`, tx + 936, ty + 200, font(700, 40), pal.text, "right");
  // a scale bar: 0 to 2 m
  const sx = 120;
  const sy = h - 90;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? pal.bg : pal.text;
    ctx.fillRect(sx + i * K * 0.5, sy, K * 0.5, 14);
  }
  ctx.strokeStyle = pal.text;
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy, K * 2, 14);
  txt(ctx, "0", sx, sy - 14, font(700, 40), pal.text, "center");
  txt(ctx, "1", sx + K, sy - 14, font(700, 40), pal.text, "center");
  txt(ctx, "2 m", sx + 2 * K, sy - 14, font(700, 40), pal.text, "center");
}

const at = (i: number, s6x: number) => ({ ...heads[i], x: i === followed ? s6x : heads[i].x });

/** A head: a ring and a cross, and its tag. */
function drawHead(ctx: Ctx, id: string, x: number, y: number, color: string, k: number, pal: Pal, size = 34, left = false) {
  const r = 24 * Math.min(1, k * 1.6);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(X(x), Y(y), r, 0, 7);
  ctx.stroke();
  line(ctx, X(x) - r * 0.7, Y(y), X(x) + r * 0.7, Y(y), color, 3);
  line(ctx, X(x), Y(y) - r * 0.7, X(x), Y(y) + r * 0.7, color, 3);
  if (k > 0.5) {
    ctx.font = font(800, size);
    const w = ctx.measureText(id).width + 20;
    ctx.fillStyle = pal.label;
    // beside the head, on the side away from its setting-out dimension
    const tx = left ? X(x) - 30 - w : X(x) + 30;
    rr(ctx, tx, Y(y) - 62, w, size * 1.4, 8);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    txt(ctx, id, tx + w / 2, Y(y) - 62 + size * 1.02, font(800, size), color, "center");
  }
}

/** The checks, in the order they are drawn: head to head, then head to wall. */
type Check = { a: [number, number]; b: [number, number]; d: number; kind: "head" | "wall"; head: number[] };
function checks(s6x: number): Check[] {
  const h = (i: number) => at(i, s6x);
  const out: Check[] = [];
  const pair = (i: number, j: number) => {
    const a = h(i);
    const b = h(j);
    out.push({ a: [a.x, a.y], b: [b.x, b.y], d: Math.hypot(a.x - b.x, a.y - b.y), kind: "head", head: [i, j] });
  };
  pair(0, 1);
  pair(1, 2);
  pair(3, 4);
  pair(4, 5);
  pair(0, 3);
  pair(1, 4);
  pair(2, 5);
  const wall = (i: number, side: "w" | "e" | "n" | "s") => {
    const a = h(i);
    const b: [number, number] = side === "w" ? [0, a.y] : side === "e" ? [room.w, a.y] : side === "n" ? [a.x, 0] : [a.x, room.d];
    out.push({ a: [a.x, a.y], b, d: Math.hypot(a.x - b[0], a.y - b[1]), kind: "wall", head: [i] });
  };
  wall(0, "w");
  wall(3, "w");
  wall(2, "e");
  for (const i of [0, 1, 2]) wall(i, "n");
  for (const i of [3, 4, 5]) wall(i, "s");
  wall(5, "e");
  return out;
}
export const checkCount = checks(heads[followed].x).length;
/** For each check, in the order drawn, whether it fails the sample rule (the scene's sounds read it). */
export const checkFails = (s6x: number) => checks(s6x).map((c) => c.d > (c.kind === "head" ? rule.spacing : rule.wall) + 1e-9);

/** Where a check's value sits: off the heads, on its line. */
function checkLine(c: Check): [number, number, number, number] {
  const [ax, ay] = c.a;
  const [bx, by] = c.b;
  if (c.kind === "head" && ay === by) {
    // along a row: above row 1, below row 2... both inside the room, clear of the tags
    const off = ay < 1.5 ? 0.42 : -0.42;
    return [X(ax), Y(ay + off), X(bx), Y(by + off)];
  }
  if (c.kind === "head" && ax === bx) return [X(ax - 0.34), Y(ay), X(bx - 0.34), Y(by)];
  if (c.kind === "head") return [X(ax), Y(ay), X(bx), Y(by)];
  if (ay === by) return [X(ax), Y(ay), X(bx), Y(by)];
  return [X(ax + 0.3), Y(ay), X(bx + 0.3), Y(by)];
}

/** The sheet at a moment of the scene, light on dark (or ink on paper with ink true). */
/** The part of the sheet round S-06 a phone shows at Your step, as its own pane. */
export const INSET: [number, number, number, number] = [1240, 560, 2140, 940];
export const INSET_PX = { w: INSET[2] - INSET[0], h: INSET[3] - INSET[1] };
/** The part a phone shows from In to Checked: the room's east end and the whole title block, as its own
 * pane, so no word is cut by the phone's edge (a word not wholly inside is left out; the rule is wrapped
 * to fit, in a band of its own above the sheet, clear of the pane's lit rim). */
export const CROP: [number, number, number, number] = [1000, -70, 2172, 1320];
export const CROP_PX = { w: CROP[2] - CROP[0], h: CROP[3] - CROP[1] };
export function drawInset(st: SheetState, part: [number, number, number, number] = INSET) {
  return (ctx: Ctx) => {
    inset = part;
    ctx.save();
    ctx.translate(-part[0], -part[1]);
    try {
      drawSheet(st)(ctx, SHEET_PX.w, SHEET_PX.h);
    } finally {
      ctx.restore();
      inset = null;
    }
  };
}

export function drawSheet(st: SheetState, ink = false) {
  return (ctx: Ctx, w: number, h: number) => {
    const pal = ink ? INK : LIGHT;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    // the sheet's border (a part of the sheet on its own pane has the pane's rim instead)
    if (!inset) {
      ctx.strokeStyle = pal.faint;
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 30, w - 60, h - 60);
    }
    drawRoom(ctx, pal);
    drawTitle(ctx, w, h, pal, `${project.plan} rev ${project.rev}`, project.sheet);
    // the sample rule, above the room, once the checks start
    if (st.checked > 0) {
      if (inset && inset[1] < 0)
        // a part of the sheet that holds its top: the rule wrapped to the part's width, above the room
        wrap(ctx, ruleText, font(800, 40), inset[2] - inset[0] - 48).forEach((l, k) => txt(ctx, l, inset![0] + 24, 30 + k * 46, font(800, 40), pal.ok));
      else txt(ctx, ruleText, 64, 112, font(800, 40), pal.ok);
    }
    const s6x = st.s6x;
    // the checks: lime ticks along the dimensions; one fails, in wine
    const list = checks(s6x);
    const shown = Math.round(st.checked * list.length);
    list.slice(0, shown).forEach((c) => {
      const bad = c.d > (c.kind === "head" ? rule.spacing : rule.wall) + 1e-9;
      const [x0, y0, x1, y1] = checkLine(c);
      dim(ctx, x0, y0, x1, y1, c.d.toFixed(2), bad ? pal.bad : pal.dim, pal, 40, bad ? "bad" : "ok");
    });
    // the heads, and as each is placed, its two setting-out dimensions to the nearest walls
    for (let i = 0; i < Math.ceil(st.placed); i++) {
      const k = Math.min(1, st.placed - i);
      const p = at(i, s6x);
      const failing = i === followed && st.answer === "none" && st.checked >= 1;
      const color = failing ? pal.bad : i === followed && st.answer === "move" && st.checked >= 1 ? pal.ok : pal.head;
      if (st.setOut && k >= 1) {
        const toW = p.x;
        const toE = room.w - p.x;
        const toN = p.y;
        const toS = room.d - p.y;
        const ex = toW <= toE ? 0 : room.w;
        const ey = toN <= toS ? 0 : room.d;
        const oy = toN <= toS ? -0.3 : 0.3; // the x dimension runs just off the head's row, on the wall's side
        // a head in the middle of its row is set out from the head before it, so no two dimensions share a line
        const prev = Math.min(toW, toE) > rule.wall * 1.5 && i % 3 > 0 ? at(i - 1, s6x) : null;
        if (prev) dim(ctx, X(prev.x), Y(p.y + oy), X(p.x), Y(p.y + oy), (p.x - prev.x).toFixed(2), pal.dim, pal, 40);
        else dim(ctx, X(ex), Y(p.y + oy), X(p.x), Y(p.y + oy), Math.min(toW, toE).toFixed(2), pal.dim, pal, 40);
        dim(ctx, X(p.x + 0.3), Y(ey), X(p.x + 0.3), Y(p.y), Math.min(toN, toS).toFixed(2), pal.dim, pal, 40);
      }
      drawHead(ctx, heads[i].id, p.x, p.y, color, k, pal, 40, room.w - p.x < p.x);
    }
    if (st.answer === "keep") {
      // the note for the engineer, on the drawing: under the room, between the door's swing and the title
      // block, clear of the corridor's name
      const lines = wrap(ctx, question.note, font(700, 40), 500);
      const bx = X(2.4);
      const by = Y(room.d + INT + 0.6) + 30;
      ctx.fillStyle = pal.label;
      rr(ctx, bx, by, 540, 44 + lines.length * 44, 10);
      ctx.fill();
      ctx.strokeStyle = pal.note;
      ctx.lineWidth = 3;
      ctx.stroke();
      lines.forEach((l, k) => txt(ctx, l, bx + 20, by + 50 + k * 44, font(700, 40), pal.note));
      // the phone's inset shows only the room's east end round S-06: the note, short, inside it, between
      // S-06's wall dimension and the room's south wall (where the setting-out dimensions are gone), so the
      // note its words name is in view
      if (inset === INSET && !st.setOut) {
        const short = ["N1: S-06 kept,", "for the engineer"];
        const nw = 330;
        const nh = 24 + short.length * 42;
        const nx = X(room.w) - 22 - nw;
        const ny = Y(room.d) - 14 - nh;
        ctx.fillStyle = pal.label;
        rr(ctx, nx, ny, nw, nh, 10);
        ctx.fill();
        ctx.strokeStyle = pal.note;
        ctx.lineWidth = 3;
        ctx.stroke();
        short.forEach((l, k) => txt(ctx, l, nx + 18, ny + 46 + k * 42, font(700, 34), pal.note));
      }
    }
  };
}

// ---------- Out: the set as paper ----------
export const PAPER_PX = { w: 1400, h: 990 };
const paperHead = (ctx: Ctx, w: number, h: number, no: string, title: string) => {
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  txt(ctx, no, 64, 120, font(800, 72), C.ink);
  txt(ctx, title, 64, 196, serif(64), C.ink);
  ctx.fillStyle = C.line;
  ctx.fillRect(56, 232, w - 112, 4);
  txt(ctx, project.name, 64, h - 64, font(800, 48), C.ink);
};
/** The room as a small schematic on paper, its heads with their tags: sx, sy is the room's top left. */
function schematic(ctx: Ctx, sx: number, sy: number, k: number, s6x: number, answer: SheetState["answer"], tags = true) {
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(sx, sy, room.w * k, room.d * k);
  heads.forEach((hd, i) => {
    const x = sx + (i === followed ? s6x : hd.x) * k;
    const y = sy + hd.y * k;
    const color = i === followed && answer === "keep" ? C.wine : "#1f4580"; // darker than the markup blue: its small tags read on white paper
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, 7);
    ctx.stroke();
    if (tags) txt(ctx, hd.id, x, y - 34, font(800, 48), color, "center");
  });
}
/** FS-201, the layout. */
export function drawLayoutPaper(s6x: number, answer: SheetState["answer"]) {
  return (ctx: Ctx, w: number, h: number) => {
    paperHead(ctx, w, h, sheets[0].no, sheets[0].title);
    schematic(ctx, 120, 340, 130, s6x, answer);
    if (answer === "keep") txt(ctx, "N1: S-06 kept, for the engineer", 120, 860, font(800, 48), C.wine);
    else txt(ctx, "Six heads, every check passing", 120, 860, font(800, 48), "#2f450b");
  };
}
/** FS-202, the legend and typical details. */
export function drawLegendPaper(ctx: Ctx, w: number, h: number) {
  paperHead(ctx, w, h, sheets[1].no, sheets[1].title);
  ctx.strokeStyle = C.markup;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(120, 330, 24, 0, 7);
  ctx.stroke();
  txt(ctx, "Sprinkler head", 180, 346, font(800, 52), C.ink);
  line(ctx, 96, 440, 150, 440, C.markup, 5);
  txt(ctx, "Setting-out dimension, m", 180, 456, font(800, 52), C.ink);
  // a typical detail: a pendant head under the ceiling
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 5;
  line(ctx, 100, 620, 700, 620, C.ink, 6);
  line(ctx, 400, 560, 400, 700, C.markup, 8);
  ctx.beginPath();
  ctx.moveTo(370, 700);
  ctx.lineTo(430, 700);
  ctx.lineTo(400, 740);
  ctx.closePath();
  ctx.fillStyle = C.markup;
  ctx.fill();
  txt(ctx, "Typical detail: head below ceiling", 100, 830, font(800, 48), C.ink);
}
/** FS-203, the notes. */
export function drawNotesPaper(answer: SheetState["answer"]) {
  return (ctx: Ctx, w: number, h: number) => {
    paperHead(ctx, w, h, sheets[2].no, sheets[2].title);
    const notes = [ruleText, "Read with FS-201 and FS-202.", answer === "keep" ? "N1: S-06 kept over the rule, for the engineer to confirm." : "All heads within the sample rule."];
    let y = 320;
    notes.forEach((n, i) => {
      const lines = wrap(ctx, `${i + 1}. ${n}`, font(700, 46), w - 180);
      lines.forEach((l, k) => txt(ctx, l, 72, y + k * 60, font(700, 46), i === 2 && answer === "keep" ? C.wine : C.ink));
      y += lines.length * 60 + 34;
    });
  };
}
/** The second file: the source plan, each measured length and area as a measurement. */
export function drawMeasuredPaper(ctx: Ctx, w: number, h: number) {
  paperHead(ctx, w, h, "Second file", measured.title);
  const k = 110;
  const sx = 140;
  const sy = 360;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(sx, sy, room.w * k, room.d * k);
  // a measurement: a length along the top, a length down the side, and the area
  ctx.strokeStyle = C.markup;
  ctx.lineWidth = 5;
  line(ctx, sx, sy - 40, sx + room.w * k, sy - 40, C.markup, 5);
  value(ctx, `${room.w.toFixed(2)} m`, sx + (room.w * k) / 2, sy - 40, 46, C.markup, INK);
  line(ctx, sx + room.w * k + 40, sy, sx + room.w * k + 40, sy + room.d * k, C.markup, 5);
  txt(ctx, `${room.d.toFixed(2)} m`, sx + room.w * k + 60, sy + (room.d * k) / 2 + 16, font(800, 46), C.markup);
  ctx.fillStyle = "rgba(47,98,168,0.1)";
  ctx.fillRect(sx, sy, room.w * k, room.d * k);
  txt(ctx, `${(room.w * room.d).toFixed(1)} m²`, sx + (room.w * k) / 2, sy + (room.d * k) / 2 + 18, font(800, 56), C.markup, "center");
  txt(ctx, `${project.plan} rev ${project.rev}`, w - 64, 120, font(800, 52), C.ink, "right");
}
