// Every piece of text and paperwork in the scene, drawn on canvases.
// The drawing, the names and the numbers are made up. The layout of the cards, the
// export columns and the words of the checks follow Emberline's opening review pilot.
import {
  confirmations,
  draftWords,
  openings,
  reviewer,
  sheetName,
  stoppedWords,
  type Opening,
} from "@/lib/in-action/drawing";
import {
  C,
  bar,
  cross,
  font,
  rr,
  serif,
  tick,
  txt,
  type Ctx,
} from "../../kit";

// ---------- the drawing sheet ----------
// A made-up north elevation at 1 px = 7 mm on a 2048 x 1448 sheet (A-series proportion).
export const SHEET_PX = { w: 2048, h: 1448 };
const MM = 1 / 7;

type Rect = { x: number; y: number; w: number; h: number };

/** Where each opening is drawn on the sheet, in sheet pixels. */
export const openingRects: Rect[] = (() => {
  const place: Record<string, [number, number, number]> = {
    // x, y of the top, drawn height (mm) when the export has none
    "EL-001": [290, 420, 0],
    "EL-002": [800, 400, 0],
    "EL-003": [300, 1180 - 2400 * MM, 0],
    "EL-004": [1010, 930, 1200],
  };
  return openings.map((o) => {
    const [x, y, drawn] = place[o.id];
    return { x, y, w: o.width * MM, h: (o.height ?? drawn) * MM };
  });
})();
export const isDoor = (i: number) => openings[i].id === "EL-003";

/** The area of each opening's markups (the opening, its dimensions and its tag). */
export const markupRects: Rect[] = openingRects.map((r) => {
  const x0 = Math.min(r.x - 70, r.x + r.w / 2 + 60 - 270);
  const x1 = Math.max(r.x + r.w + 180, r.x + r.w / 2 + 60 + 270);
  return { x: x0, y: r.y - 150, w: x1 - x0, h: r.h + 250 };
});

/** The crop that goes on each card: the opening with a margin, in the card's proportion. */
export const cropRects: Rect[] = openingRects.map((r) => {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 - 30;
  const w = Math.max(r.w + 220, (r.h + 200) * 2.07);
  const h = w / 2.07;
  return { x: cx - w / 2 + 40, y: cy - h / 2, w, h };
});

/** The drawing's colours: ink on paper for the crops, light on dark for the sheet in the scene. */
type Pal = { bg: string | null; ink: string; muted: string; wall: string; course: string; glass: string; door: string; hatch: string; bars: string };
const PAPER_PAL: Pal = {
  bg: C.white,
  ink: C.ink,
  muted: C.muted,
  wall: "#f1ece3",
  course: "rgba(57,41,45,.10)",
  glass: "#e9eef0",
  door: "#efe9de",
  hatch: "rgba(57,41,45,.28)",
  bars: C.bars,
};
const LIGHT_PAL: Pal = {
  bg: null,
  ink: "rgba(246,232,212,0.95)",
  muted: "rgba(246,232,212,0.55)",
  wall: "rgba(246,232,212,0.035)",
  course: "rgba(246,232,212,0.10)",
  glass: "rgba(246,232,212,0.06)",
  door: "rgba(246,232,212,0.05)",
  hatch: "rgba(246,232,212,0.30)",
  bars: "rgba(246,232,212,0.22)",
};
let pal = PAPER_PAL;

function drawWindow(ctx: Ctx, r: Rect) {
  ctx.fillStyle = pal.glass;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(r.x + 12, r.y + 12, r.w - 24, r.h - 24);
  const panes = r.w > 300 ? 3 : 2;
  for (let i = 1; i < panes; i++) {
    const x = r.x + (r.w * i) / panes;
    ctx.beginPath();
    ctx.moveTo(x, r.y + 12);
    ctx.lineTo(x, r.y + r.h - 12);
    ctx.stroke();
  }
  // glass hatch
  ctx.strokeStyle = pal.hatch;
  ctx.lineWidth = 2;
  for (let i = 0; i < panes; i++) {
    const x0 = r.x + (r.w * i) / panes;
    ctx.beginPath();
    ctx.moveTo(x0 + 26, r.y + r.h * 0.62);
    ctx.lineTo(x0 + r.w / panes * 0.55, r.y + 28);
    ctx.moveTo(x0 + 40, r.y + r.h * 0.82);
    ctx.lineTo(x0 + r.w / panes * 0.75, r.y + 40);
    ctx.stroke();
  }
  // sill
  ctx.fillStyle = pal.ink;
  ctx.fillRect(r.x - 14, r.y + r.h, r.w + 28, 9);
}

function drawDoor(ctx: Ctx, r: Rect) {
  ctx.fillStyle = pal.door;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(r.x + 22, r.y + 26, r.w - 44, r.h * 0.38);
  ctx.strokeRect(r.x + 22, r.y + r.h * 0.5, r.w - 44, r.h * 0.42);
  ctx.beginPath();
  ctx.arc(r.x + r.w - 22, r.y + r.h * 0.47, 6, 0, 7);
  ctx.fillStyle = pal.ink;
  ctx.fill();
}

function sheetWith(ctx: Ctx, w: number, h: number) {
  if (pal.bg) {
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
  }
  // borders
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, w - 112, h - 112);
  // grid references
  ctx.font = font(600, 22);
  ctx.fillStyle = pal.muted;
  ctx.textAlign = "center";
  for (let i = 0; i < 8; i++) ctx.fillText(String(i + 1), 140 + i * 250, 50);
  // facade
  const fx = 220;
  const fw = 1240;
  const top = 380;
  const ground = 1180;
  ctx.fillStyle = pal.wall;
  ctx.fillRect(fx, top, fw, ground - top);
  // brick courses
  ctx.strokeStyle = pal.course;
  ctx.lineWidth = 1.5;
  for (let y = top + 14; y < ground; y += 14) {
    ctx.beginPath();
    ctx.moveTo(fx, y);
    ctx.lineTo(fx + fw, y);
    ctx.stroke();
  }
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(fx, top, fw, ground - top);
  // parapet and roof
  ctx.lineWidth = 4;
  ctx.strokeRect(fx - 16, top - 34, fw + 32, 34);
  // floor line
  ctx.setLineDash([24, 14]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx - 80, 790);
  ctx.lineTo(fx + fw + 80, 790);
  ctx.stroke();
  ctx.setLineDash([]);
  txt(ctx, "LEVEL 1", fx + fw + 30, 780, font(700, 24), pal.muted);
  txt(ctx, "GROUND", fx + fw + 30, ground - 10, font(700, 24), pal.muted);
  // ground line
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(110, ground);
  ctx.lineTo(1600, ground);
  ctx.stroke();
  ctx.strokeStyle = pal.hatch;
  ctx.lineWidth = 2;
  for (let x = 120; x < 1600; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, ground + 4);
    ctx.lineTo(x - 18, ground + 26);
    ctx.stroke();
  }
  // openings
  openings.forEach((_, i) => {
    if (isDoor(i)) drawDoor(ctx, openingRects[i]);
    else drawWindow(ctx, openingRects[i]);
  });
  // label
  txt(ctx, "NORTH ELEVATION", fx, ground + 150, font(800, 40), pal.ink);
  txt(ctx, "1:100", fx + 380, ground + 150, font(600, 32), pal.muted);
  // title block
  const tx = w - 470;
  const ty = h - 290;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(tx, ty, 414, 234);
  ctx.beginPath();
  ctx.moveTo(tx, ty + 70);
  ctx.lineTo(tx + 414, ty + 70);
  ctx.moveTo(tx, ty + 170);
  ctx.lineTo(tx + 414, ty + 170);
  ctx.stroke();
  txt(ctx, "SAMPLE PROJECT", tx + 22, ty + 48, font(800, 30), pal.ink);
  txt(ctx, "North elevation", tx + 22, ty + 124, serif(46), pal.ink);
  txt(ctx, `Drawing ${sheetName} · Rev P1`, tx + 22, ty + 158, font(600, 24), pal.muted);
  txt(ctx, "Made-up drawing", tx + 22, ty + 212, font(700, 26), pal.muted);
  // notes column
  txt(ctx, "NOTES", w - 470, 140, font(800, 26), pal.ink);
  for (let i = 0; i < 6; i++) bar(ctx, w - 470, 170 + i * 36, 380 - ((i * 53) % 150), 12, pal.bars);
}

/** The drawing as it is printed: ink on paper (the crops on the panes and in the report). */
export function drawSheet(ctx: Ctx, w: number, h: number) {
  pal = PAPER_PAL;
  sheetWith(ctx, w, h);
}
/** The drawing in the scene: its lines in light on a dark sheet. */
export function drawSheetLight(ctx: Ctx, w: number, h: number) {
  pal = LIGHT_PAL;
  sheetWith(ctx, w, h);
  pal = PAPER_PAL;
}

function arrowHead(ctx: Ctx, x: number, y: number, ang: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(ang - 0.4) * s, y - Math.sin(ang - 0.4) * s);
  ctx.lineTo(x - Math.cos(ang + 0.4) * s, y - Math.sin(ang + 0.4) * s);
  ctx.closePath();
  ctx.fill();
}

/** light: the label is light on a gap in the lines (no box), and the tag is an outline. */
type MarkPal = { line: string; label: string; tag: string; tagText: string; light: boolean };
const MARK_PAPER: MarkPal = { line: C.markup, label: C.white, tag: C.markup, tagText: "#ffffff", light: false };
/** The markups in light, for the drawing in the scene and the crops on the panes. */
const MARK_LIGHT: MarkPal = { line: "#ffe3bd", label: "#000000", tag: "#ffe3bd", tagText: "#ffe3bd", light: true };
let mp = MARK_PAPER;

/** The boxes of the labels and tags already placed on this drawing of the markups: a label that would
 * touch one moves along (down, or up for a tag) until it is clear. */
let placed: Rect[] = [];
const touches = (a: Rect) => placed.some((b) => a.x < b.x + b.w + 6 && b.x < a.x + a.w + 6 && a.y < b.y + b.h + 6 && b.y < a.y + a.h + 6);
function clear(r: Rect, dy: number, dx = 0) {
  for (let n = 0; n < 40 && touches(r); n++) {
    r.y += dy;
    r.x += dx;
  }
  placed.push(r);
  return r;
}
function dimLabel(ctx: Ctx, s: string, x: number, y: number, move = 0) {
  // large enough to read on a phone when the camera rests on the sheet
  ctx.font = font(800, 42);
  const tw = ctx.measureText(s).width + 26;
  if (move) y = clear({ x: x - tw / 2, y: y - 31, w: tw, h: 62 }, move).y + 31;
  else placed.push({ x: x - tw / 2, y: y - 31, w: tw, h: 62 });
  if (mp.light) {
    // a gap in the lines (dark on the dark sheet), so the value reads as light and not as a box
    ctx.fillStyle = "#000";
    rr(ctx, x - tw / 2, y - 31, tw, 62, 9);
    ctx.fill();
  } else {
    ctx.fillStyle = mp.label;
    rr(ctx, x - tw / 2, y - 31, tw, 62, 9);
    ctx.fill();
    ctx.strokeStyle = mp.line;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  txt(ctx, s, x, y + 15, font(800, 42), mp.line, "center");
}

/** The markups, as a PDF markup tool leaves them: dimension lines, values and an issue tag. */
export function drawMarkups(ctx: Ctx, w: number, h: number) {
  mp = MARK_PAPER;
  marksWith(ctx, w, h);
}
/** The same markups drawn in light, for the scene. */
export function drawMarkupsLight(ctx: Ctx, w: number, h: number) {
  mp = MARK_LIGHT;
  marksWith(ctx, w, h);
  mp = MARK_PAPER;
}
function marksWith(ctx: Ctx, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  placed = [];
  openings.forEach((o: Opening, i) => {
    const r = openingRects[i];
    ctx.strokeStyle = mp.line;
    ctx.fillStyle = mp.line;
    ctx.lineWidth = 3.5;
    // width, above the opening
    const y = r.y - 42;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y - 8);
    ctx.lineTo(r.x, y - 16);
    ctx.moveTo(r.x + r.w, r.y - 8);
    ctx.lineTo(r.x + r.w, y - 16);
    ctx.moveTo(r.x, y);
    ctx.lineTo(r.x + r.w, y);
    ctx.stroke();
    arrowHead(ctx, r.x, y, Math.PI, 18);
    arrowHead(ctx, r.x + r.w, y, 0, 18);
    dimLabel(ctx, `${o.width} mm`, r.x + r.w / 2, y);
    // height, to the right
    if (o.height !== null) {
      const x = r.x + r.w + 44;
      ctx.beginPath();
      ctx.moveTo(r.x + r.w + 10, r.y);
      ctx.lineTo(x + 16, r.y);
      ctx.moveTo(r.x + r.w + 10, r.y + r.h);
      ctx.lineTo(x + 16, r.y + r.h);
      ctx.moveTo(x, r.y);
      ctx.lineTo(x, r.y + r.h);
      ctx.stroke();
      arrowHead(ctx, x, r.y, -Math.PI / 2, 18);
      arrowHead(ctx, x, r.y + r.h, Math.PI / 2, 18);
      dimLabel(ctx, `${o.height} mm`, x + 8, r.y + r.h / 2);
    }
    // distance to the boundary, as a callout under the sill
    ctx.strokeStyle = mp.line;
    ctx.fillStyle = mp.line;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(r.x + r.w * 0.5, r.y + r.h + 14);
    ctx.lineTo(r.x + r.w * 0.5 + 24, r.y + r.h + 36);
    ctx.stroke();
    ctx.setLineDash([]);
    dimLabel(ctx, `to boundary ${o.boundary} mm`, r.x + r.w * 0.5 + 60, r.y + r.h + 64, 8);
    // issue tag
    const tag = clear({ x: r.x - 10, y: r.y - 138, w: 184, h: 56 }, 0, -10);
    const tx = tag.x;
    const ty = tag.y;
    rr(ctx, tx, ty, 184, 56, 28);
    if (mp.light) {
      ctx.strokeStyle = mp.tag;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.fillStyle = mp.tag;
      ctx.fill();
    }
    txt(ctx, o.id, tx + 92, ty + 41, font(800, 38), mp.tagText, "center");
  });
}

// ---------- the export ----------
export const EXPORT_PX = { w: 1024, h: 1100 };
const exportRows = openings.flatMap((o) => {
  const n = o.id.slice(3);
  const rows = [[o.id, "Opening width", String(o.width), "mm", `mk-w-${n}`]];
  if (o.height !== null)
    rows.push([o.id, "Opening height", String(o.height), "mm", `mk-h-${n}`]);
  rows.push([o.id, "Boundary distance", String(o.boundary), "mm", `mk-b-${n}`]);
  return rows;
});
const ROW = 72;
export const exportRowCount = exportRows.length;

// Light on dark: what glows on a pane of glass. The canvas is black; the shader takes it as light.
const L = {
  text: "#f3e6d2",
  muted: "rgba(243,230,210,0.8)",
  faint: "rgba(243,230,210,0.22)",
  amber: "#ffc57e",
  lime: "#dcf59b",
  wine: "#ff5f7e",
};

/** The export, in light: it lies far off in the dark at In. */
export function drawExport(rowsShown: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "markups.csv", 40, 72, font(800, 44), L.text);
    txt(ctx, "Exported from the PDF", w - 40, 70, font(600, 28), L.muted, "right");
    const cols = [40, 200, 520, 660, 770];
    const head = ["Issue ID", "Role", "Value", "Unit", "Markup ID"];
    head.forEach((s, i) => txt(ctx, s, cols[i], 160, font(800, 28), L.muted));
    ctx.fillStyle = L.faint;
    ctx.fillRect(30, 180, w - 60, 2);
    exportRows.forEach((row, r) => {
      const y = 236 + r * ROW;
      ctx.globalAlpha = r < rowsShown ? 1 : 0.0;
      row.forEach((s, i) =>
        txt(ctx, s, cols[i], y, font(i === 0 ? 800 : 600, 30), i === 0 ? L.amber : L.text),
      );
      ctx.globalAlpha = 1;
    });
    // EL-004 has no height row
    if (rowsShown >= exportRows.length) {
      const y = 236 + exportRows.length * ROW + 10;
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = L.wine;
      ctx.lineWidth = 2;
      ctx.strokeRect(34, y - 44, w - 68, 66);
      ctx.setLineDash([]);
      txt(ctx, "No valid height for EL-004", 52, y, font(700, 28), L.wine);
    }
  };
}

// ---------- the panes ----------
// One pane of light per opening: its crop, its three numbers (large, so they read on a phone)
// and the four checks as lamps. At the visitor's step the lamps give way to what one press
// stands for. The band at the foot says approved or stopped.
export const PANE_PX = { w: 768, h: 1152 };
export const checkNames = ["Role", "Units", "Duplicates", "Values"];
/** checks: how many of the four have run; review: the visitor's step has begun. */
export type CardState = { checks: number; approved: boolean; review: boolean };
/** The centre of check lamp k on the pane, in pane pixels. */
export const lampAt = (k: number) => ({ x: 64 + (k % 2) * 352, y: 916 + Math.floor(k / 2) * 72 });

/** Splits a line into lines no wider than max at the given font. */
function wrap(ctx: Ctx, s: string, f: string, max: number) {
  ctx.font = f;
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function box(ctx: Ctx, x: number, y: number, on: boolean) {
  rr(ctx, x, y, 44, 44, 9);
  if (on) {
    ctx.fillStyle = L.lime;
    ctx.fill();
    tick(ctx, x + 22, y + 22, 28, "#000", 5.5);
  } else {
    ctx.strokeStyle = L.muted;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** A pane of glass: the crop drawn in the same light as the drawing, the numbers as glowing figures
 * (amber; lime once approved; wine where stopped), the checks as lamps. The canvas is black: the
 * glass shader takes what is drawn here as light. sheet and marks are the drawing in light. */
export function drawPane(
  i: number,
  sheet: HTMLCanvasElement,
  marks: HTMLCanvasElement,
  s: CardState,
) {
  const o = openings[i];
  const stopped = o.height === null;
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const done = s.checks >= 4;
    const failed = stopped && done;
    const figure = s.approved ? L.lime : L.amber;
    txt(ctx, o.id, 40, 94, font(800, 74), L.text);
    // the state, as a line of light in an outline
    const label = s.approved
      ? "Approved"
      : done
        ? stopped
          ? "Needs attention"
          : "Pending review"
        : s.checks > 0
          ? "Checking"
          : "Read";
    const tone = s.approved ? L.lime : failed ? L.wine : done ? L.amber : L.muted;
    ctx.font = font(800, 36);
    const pw = ctx.measureText(label).width + 44;
    rr(ctx, w - 40 - pw, 44, pw, 56, 28);
    ctx.strokeStyle = tone;
    ctx.lineWidth = 3;
    ctx.stroke();
    // the words lighter than the outline, so they read on a wine pane too
    txt(ctx, label, w - 40 - pw / 2, 85, font(800, 36), failed ? "#ffc2cd" : tone === L.amber ? "#ffe0a6" : tone === L.muted ? L.text : tone, "center");
    // the crop the tool matched from the PDF markup, in the drawing's own light
    const c = cropRects[i];
    const cx = 40;
    const cy = 124;
    const cw = w - 80;
    const ch = cw / 2.07;
    ctx.save();
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.clip();
    ctx.drawImage(sheet, c.x, c.y, c.w, c.h, cx, cy, cw, ch);
    ctx.drawImage(marks, c.x, c.y, c.w, c.h, cx, cy, cw, ch);
    ctx.restore();
    ctx.strokeStyle = L.faint;
    ctx.lineWidth = 2.5;
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.stroke();
    txt(ctx, "Matched from PDF annotation", cx, cy + ch + 44, font(600, 30), L.muted);
    // the three numbers, as figures of light
    let y = cy + ch + 152;
    const row = (k: string, v: string, bad = false) => {
      txt(ctx, k, 40, y - 8, font(700, 36), L.muted);
      txt(ctx, v, w - 40, y, font(800, 100), bad ? L.wine : figure, "right");
      y += 112;
    };
    row("Width", `${o.width} mm`);
    row("Height", o.height === null ? "missing" : `${o.height} mm`, o.height === null);
    row("Boundary", `${o.boundary} mm`);
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 868, w - 80, 2);
    if (s.review && !stopped) {
      // what one press stands for
      let cyk = 896;
      confirmations.forEach((line) => {
        box(ctx, 40, cyk, s.approved);
        const lines = wrap(ctx, line, font(700, 36), w - 150);
        lines.forEach((l, n) => txt(ctx, l, 104, cyk + 34 + n * 42, font(700, 36), L.text));
        cyk += lines.length * 42 + 22;
      });
    } else {
      // the four checks, as lamps
      checkNames.forEach((name, k) => {
        const { x, y: ly } = lampAt(k);
        const shown = k < s.checks;
        const fail = stopped && k === 3 && shown;
        ctx.beginPath();
        ctx.arc(x, ly, 17, 0, 7);
        if (shown) {
          ctx.fillStyle = fail ? L.wine : L.lime;
          ctx.fill();
          if (fail) cross(ctx, x, ly, 14, "#000", 4.5);
          else tick(ctx, x, ly, 20, "#000", 4.5);
        } else {
          ctx.strokeStyle = L.faint;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        txt(ctx, name, x + 34, ly + 16, font(700, 46), shown ? (fail ? L.wine : L.text) : L.muted);
      });
    }
    // a line of light at the foot says approved or stopped
    if (s.approved || failed) {
      const tone2 = s.approved ? L.lime : L.wine;
      ctx.fillStyle = tone2;
      // above the press, which sits on the pane's foot
      txt(ctx, s.approved ? `Approved by ${reviewer}` : stoppedWords, 40, h - 72, font(800, s.approved ? 38 : 35), s.approved ? tone2 : "#ffc2cd");
    }
  };
}

// ---------- what comes out ----------
export const PAGE_PX = { w: 760, h: 1075 };

function draftStamp(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6;
  rr(ctx, -10, -70, 672, 132, 14);
  ctx.stroke();
  txt(ctx, "DRAFT", 14, 22, font(800, 72), C.ink);
  txt(ctx, "requires engineering", 244, -12, font(800, 38), C.inkDeep);
  txt(ctx, "verification", 244, 34, font(800, 38), C.inkDeep);
  ctx.restore();
}

export function drawCover(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.ink;
  ctx.fillRect(60, 60, 60, 60);
  // ink on paper, large enough to read on a phone at rest
  txt(ctx, "SAMPLE PROJECT", 140, 106, font(800, 44), C.inkDeep);
  txt(ctx, "Boundary openings", 56, 300, serif(84), C.ink);
  txt(ctx, "Evidence package", 60, 384, font(800, 52), C.inkDeep);
  txt(ctx, "draft-report.docx", 60, 474, font(800, 46), C.inkDeep);
  txt(ctx, `Reviewer: ${reviewer}`, 60, 536, font(800, 46), C.inkDeep);
  txt(ctx, "No calculations", 60, 598, font(800, 46), C.inkDeep);
  for (let i = 0; i < 4; i++) bar(ctx, 60, 660 + i * 40, 600 - ((i * 71) % 220), 16, C.bars);
  draftStamp(ctx, 76, 950);
}

export function drawTablePage(
  rows: number,
  sheet: HTMLCanvasElement,
  marks: HTMLCanvasElement,
) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Openings", 60, 130, serif(76), C.ink);
    txt(ctx, "DRAFT", w - 60, 124, font(800, 54), C.inkDeep, "right");
    const cols = [350, 350];
    txt(ctx, "Crop", 60, 212, font(800, 52), C.inkDeep);
    txt(ctx, "Measurements", cols[0] - 10, 212, font(800, 52), C.inkDeep);
    ctx.fillStyle = C.line;
    ctx.fillRect(50, 228, w - 100, 3);
    for (let r = 0; r < 3; r++) {
      const y = 250 + r * 200;
      if (r >= rows) {
        ctx.strokeStyle = "#e7e5dc";
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.strokeRect(56, y + 10, w - 112, 176);
        ctx.setLineDash([]);
        continue;
      }
      const o = openings[r];
      const c = cropRects[r];
      ctx.drawImage(sheet, c.x, c.y, c.w, c.h, 60, y + 20, 270, 130);
      ctx.drawImage(marks, c.x, c.y, c.w, c.h, 60, y + 20, 270, 130);
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.strokeRect(60, y + 20, 270, 130);
      txt(ctx, o.id, 60, y + 192, font(800, 46), C.inkDeep);
      txt(ctx, `W ${o.width} mm`, cols[1], y + 60, font(800, 50), C.inkDeep);
      txt(ctx, `H ${o.height} mm`, cols[1], y + 114, font(800, 50), C.inkDeep);
      txt(ctx, `B ${o.boundary} mm`, cols[1], y + 168, font(800, 50), C.inkDeep);
    }
    // the wine mark says it is held back; the words stay dark so they read
    ctx.fillStyle = C.wine;
    ctx.fillRect(34, h - 160, 10, 110);
    txt(ctx, "Excluded: EL-004,", 60, h - 124, font(800, 50), C.inkDeep);
    txt(ctx, "needs attention", 60, h - 62, font(800, 50), C.inkDeep);
  };
}

export const REGISTER_PX = { w: 1000, h: 700 };
export function drawRegister(rows: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e7eedc";
    ctx.fillRect(0, 0, w, 100);
    txt(ctx, "Input register", 40, 66, font(800, 40), C.ink);
    txt(ctx, "input-register.xlsx", w - 40, 64, font(700, 34), C.ink, "right");
    const cols = [40, 250, 480, 720];
    ["Issue ID", "Width (m)", "Height (m)", "Boundary (m)"].forEach((s, i) =>
      txt(ctx, s, cols[i], 170, font(800, 28), C.muted),
    );
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    for (let r = 0; r <= 4; r++) {
      ctx.beginPath();
      ctx.moveTo(30, 190 + r * 90);
      ctx.lineTo(w - 30, 190 + r * 90);
      ctx.stroke();
    }
    cols.slice(1).forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x - 20, 120);
      ctx.lineTo(x - 20, 550);
      ctx.stroke();
    });
    const m = (mm: number | null) => String((mm ?? 0) / 1000);
    for (let r = 0; r < Math.min(rows, 3); r++) {
      const o = openings[r];
      const y = 250 + r * 90;
      txt(ctx, o.id, cols[0], y, font(800, 34), C.ink);
      txt(ctx, m(o.width), cols[1], y, font(700, 34), C.ink);
      txt(ctx, m(o.height), cols[2], y, font(700, 34), C.ink);
      txt(ctx, m(o.boundary), cols[3], y, font(700, 34), C.ink);
    }
    txt(ctx, "Values only. No calculation results.", 40, h - 60, font(600, 28), C.muted);
  };
}

export const RECORD_PX = { w: 760, h: 1000 };
export const recordLines = [
  "Sources kept: the CSV and the PDF, hashes recorded",
  "Four openings read from the export",
  "EL-004 needs attention: missing valid height",
  `EL-001 approved by ${reviewer}`,
  `EL-002 approved by ${reviewer}`,
  `EL-003 approved by ${reviewer}`,
  "Excluded from the package: EL-004",
  "Draft package made: report, register, audit and three crops",
];
export function drawRecord(lines: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Record of what was done", 50, 110, serif(58), C.ink);
    txt(ctx, "audit.json", 50, 162, font(700, 36), C.ink);
    ctx.fillStyle = C.line;
    ctx.fillRect(40, 190, w - 80, 3);
    recordLines.slice(0, lines).forEach((s, i) => {
      const y = 254 + i * 90;
      const bad = s.includes("EL-004");
      ctx.fillStyle = bad ? C.wine : C.ink;
      ctx.beginPath();
      ctx.arc(66, y - 12, 9, 0, 7);
      ctx.fill();
      // wrap long lines once
      ctx.font = font(700, 30);
      let a = "";
      let b = "";
      for (const word of s.split(" ")) {
        if (!b && ctx.measureText(`${a} ${word}`).width < w - 160) a = a ? `${a} ${word}` : word;
        else b = b ? `${b} ${word}` : word;
      }
      txt(ctx, a, 96, y, font(700, 30), bad ? C.wine : C.ink);
      if (b) txt(ctx, b, 96, y + 38, font(600, 28), C.muted);
    });
    txt(ctx, draftWords, 50, h - 30, font(700, 24), C.muted);
  };
}

// ---------- the tabs at Out ----------
export const TAB_PX = { w: 640, h: 240 };
/** A small tab of dark glass: a paper's name in light, and its file (large: it is small on a phone). */
export function drawTab(title: string, file: string) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, title, 40, 104, font(800, 72), "#f3e6d2");
    txt(ctx, file, 40, 190, font(700, 52), "rgba(243,230,210,0.86)");
  };
}
