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
} from "@/lib/in-action";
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
} from "./kit";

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

function drawWindow(ctx: Ctx, r: Rect) {
  ctx.fillStyle = "#e9eef0";
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = C.ink;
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
  ctx.strokeStyle = "rgba(57,41,45,.28)";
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
  ctx.fillStyle = C.ink;
  ctx.fillRect(r.x - 14, r.y + r.h, r.w + 28, 9);
}

function drawDoor(ctx: Ctx, r: Rect) {
  ctx.fillStyle = "#efe9de";
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(r.x + 22, r.y + 26, r.w - 44, r.h * 0.38);
  ctx.strokeRect(r.x + 22, r.y + r.h * 0.5, r.w - 44, r.h * 0.42);
  ctx.beginPath();
  ctx.arc(r.x + r.w - 22, r.y + r.h * 0.47, 6, 0, 7);
  ctx.fillStyle = C.ink;
  ctx.fill();
}

export function drawSheet(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  // borders
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, w - 112, h - 112);
  // grid references
  ctx.font = font(600, 22);
  ctx.fillStyle = C.muted;
  ctx.textAlign = "center";
  for (let i = 0; i < 8; i++) ctx.fillText(String(i + 1), 140 + i * 250, 50);
  // facade
  const fx = 220;
  const fw = 1240;
  const top = 380;
  const ground = 1180;
  ctx.fillStyle = "#f1ece3";
  ctx.fillRect(fx, top, fw, ground - top);
  // brick courses
  ctx.strokeStyle = "rgba(57,41,45,.10)";
  ctx.lineWidth = 1.5;
  for (let y = top + 14; y < ground; y += 14) {
    ctx.beginPath();
    ctx.moveTo(fx, y);
    ctx.lineTo(fx + fw, y);
    ctx.stroke();
  }
  ctx.strokeStyle = C.ink;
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
  txt(ctx, "LEVEL 1", fx + fw + 30, 780, font(700, 24), C.muted);
  txt(ctx, "GROUND", fx + fw + 30, ground - 10, font(700, 24), C.muted);
  // ground line
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(110, ground);
  ctx.lineTo(1600, ground);
  ctx.stroke();
  ctx.strokeStyle = "rgba(57,41,45,.35)";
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
  txt(ctx, "NORTH ELEVATION", fx, ground + 150, font(800, 40), C.ink);
  txt(ctx, "1:100", fx + 380, ground + 150, font(600, 32), C.muted);
  // title block
  const tx = w - 470;
  const ty = h - 290;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(tx, ty, 414, 234);
  ctx.beginPath();
  ctx.moveTo(tx, ty + 70);
  ctx.lineTo(tx + 414, ty + 70);
  ctx.moveTo(tx, ty + 170);
  ctx.lineTo(tx + 414, ty + 170);
  ctx.stroke();
  txt(ctx, "SAMPLE PROJECT", tx + 22, ty + 48, font(800, 30), C.ink);
  txt(ctx, "North elevation", tx + 22, ty + 124, serif(46), C.ink);
  txt(ctx, `Drawing ${sheetName} · Rev P1`, tx + 22, ty + 158, font(600, 24), C.muted);
  txt(ctx, "Made-up drawing", tx + 22, ty + 212, font(700, 26), C.muted);
  // notes column
  txt(ctx, "NOTES", w - 470, 140, font(800, 26), C.ink);
  for (let i = 0; i < 6; i++) bar(ctx, w - 470, 170 + i * 36, 380 - ((i * 53) % 150), 12, C.bars);
}

function arrowHead(ctx: Ctx, x: number, y: number, ang: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(ang - 0.4) * s, y - Math.sin(ang - 0.4) * s);
  ctx.lineTo(x - Math.cos(ang + 0.4) * s, y - Math.sin(ang + 0.4) * s);
  ctx.closePath();
  ctx.fill();
}

function dimLabel(ctx: Ctx, s: string, x: number, y: number) {
  // large enough to read on a phone when the camera rests on the sheet
  ctx.font = font(800, 42);
  const tw = ctx.measureText(s).width + 26;
  ctx.fillStyle = C.white;
  rr(ctx, x - tw / 2, y - 31, tw, 62, 9);
  ctx.fill();
  ctx.strokeStyle = C.markup;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  txt(ctx, s, x, y + 15, font(800, 42), C.markup, "center");
}

/** The markups, as a PDF markup tool leaves them: dimension lines, values and an issue tag. */
export function drawMarkups(ctx: Ctx, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  openings.forEach((o: Opening, i) => {
    const r = openingRects[i];
    ctx.strokeStyle = C.markup;
    ctx.fillStyle = C.markup;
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
    ctx.strokeStyle = C.markup;
    ctx.fillStyle = C.markup;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(r.x + r.w * 0.5, r.y + r.h + 14);
    ctx.lineTo(r.x + r.w * 0.5 + 24, r.y + r.h + 36);
    ctx.stroke();
    ctx.setLineDash([]);
    dimLabel(ctx, `to boundary ${o.boundary} mm`, r.x + r.w * 0.5 + 60, r.y + r.h + 64);
    // issue tag
    const tx = r.x - 10;
    const ty = r.y - 138;
    ctx.fillStyle = C.markup;
    rr(ctx, tx, ty, 184, 56, 28);
    ctx.fill();
    txt(ctx, o.id, tx + 92, ty + 41, font(800, 38), "#ffffff", "center");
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

export function drawExport(rowsShown: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.ink;
    ctx.fillRect(0, 0, w, 96);
    txt(ctx, "markups.csv", 40, 64, font(800, 40), C.paper);
    txt(ctx, "Exported from the PDF", w - 40, 62, font(600, 28), "#cdbfc2", "right");
    const cols = [40, 200, 520, 660, 770];
    const head = ["Issue ID", "Role", "Value", "Unit", "Markup ID"];
    head.forEach((s, i) => txt(ctx, s, cols[i], 160, font(800, 28), C.muted));
    ctx.fillStyle = C.line;
    ctx.fillRect(30, 180, w - 60, 3);
    exportRows.forEach((row, r) => {
      const y = 236 + r * ROW;
      ctx.globalAlpha = r < rowsShown ? 1 : 0.0;
      if (r % 2 === 0) {
        ctx.fillStyle = "#f2f0e8";
        ctx.fillRect(30, y - 46, w - 60, ROW);
      }
      row.forEach((s, i) =>
        txt(ctx, s, cols[i], y, font(i === 0 ? 800 : 600, 30), i === 0 ? C.markup : C.ink),
      );
      ctx.globalAlpha = 1;
    });
    // EL-004 has no height row
    if (rowsShown >= exportRows.length) {
      const y = 236 + exportRows.length * ROW + 10;
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 2;
      ctx.strokeRect(34, y - 44, w - 68, 66);
      ctx.setLineDash([]);
      txt(ctx, "No valid height for EL-004", 52, y, font(700, 28), C.muted);
    }
  };
}

// ---------- the cards ----------
export const CARD_PX = { w: 640, h: 960 };
export const checkNames = ["Role", "Units", "Duplicates", "Values"];
/** checks: how many of the four have run; review: the visitor's step has begun. */
export type CardState = { checks: number; approved: boolean; review: boolean };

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
  ctx.fillStyle = on ? C.lime : C.white;
  rr(ctx, x, y, 38, 38, 8);
  ctx.fill();
  ctx.strokeStyle = on ? C.limeDeep : "#a7a19c";
  ctx.lineWidth = 3;
  ctx.stroke();
  if (on) tick(ctx, x + 19, y + 19, 24, C.ink, 5);
}

export function drawCard(
  i: number,
  sheet: HTMLCanvasElement,
  marks: HTMLCanvasElement,
  s: CardState,
) {
  const o = openings[i];
  const stopped = o.height === null;
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    txt(ctx, o.id, 40, 96, font(800, 76), C.ink);
    // status pill
    const done = s.checks >= 4;
    const label = s.approved
      ? "Approved"
      : done
        ? stopped
          ? "Needs attention"
          : "Pending review"
        : s.checks > 0
          ? "Checking"
          : "Read";
    const bg = s.approved ? C.lime : done && stopped ? C.wine : "#ecebe3";
    const fg = done && stopped && !s.approved ? "#ffffff" : C.ink;
    ctx.font = font(800, 28);
    const pw = ctx.measureText(label).width + 36;
    ctx.fillStyle = bg;
    rr(ctx, w - 40 - pw, 46, pw, 52, 26);
    ctx.fill();
    txt(ctx, label, w - 40 - pw / 2, 82, font(800, 28), fg, "center");
    // the crop the tool matched from the PDF markup
    const c = cropRects[i];
    const cx = 40;
    const cy = 124;
    const cw = w - 80;
    const ch = cw / 2.07;
    ctx.save();
    rr(ctx, cx, cy, cw, ch, 14);
    ctx.clip();
    ctx.fillStyle = C.white;
    ctx.fillRect(cx, cy, cw, ch);
    ctx.drawImage(sheet, c.x, c.y, c.w, c.h, cx, cy, cw, ch);
    ctx.drawImage(marks, c.x, c.y, c.w, c.h, cx, cy, cw, ch);
    ctx.restore();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 3;
    rr(ctx, cx, cy, cw, ch, 14);
    ctx.stroke();
    txt(ctx, "Matched from PDF annotation", cx, cy + ch + 38, font(600, 26), C.muted);
    // values: large, so the numbers read on a phone
    let y = cy + ch + 104;
    const row = (k: string, v: string, bad = false) => {
      txt(ctx, k, 40, y, font(700, 38), C.muted);
      txt(ctx, v, w - 40, y, font(800, 58), bad ? C.wine : C.ink, "right");
      y += 66;
    };
    row("Width", `${o.width} mm`);
    row("Height", o.height === null ? "missing" : `${o.height} mm`, o.height === null);
    row("Boundary", `${o.boundary} mm`);
    y -= 16;
    if (s.review && !stopped) {
      // what one press stands for, each on up to two lines
      let cyk = y;
      confirmations.forEach((line) => {
        box(ctx, 40, cyk, s.approved);
        const lines = wrap(ctx, line, font(700, 34), w - 136);
        lines.forEach((l, n) => txt(ctx, l, 96, cyk + 31 + n * 40, font(700, 34), C.ink));
        cyk += lines.length * 40 + 24;
      });
    } else {
      // the four checks, two by two
      checkNames.forEach((name, k) => {
        const col = k % 2;
        const rowY = y + Math.floor(k / 2) * 58;
        const x = 40 + col * 284;
        const shown = k < s.checks;
        const fail = stopped && k === 3;
        ctx.fillStyle = !shown ? "#f1f0e9" : fail ? "#f3e3e6" : "#eef6d6";
        rr(ctx, x, rowY, 272, 48, 12);
        ctx.fill();
        if (shown) {
          if (fail) cross(ctx, x + 30, rowY + 24, 20, C.wine, 6);
          else tick(ctx, x + 30, rowY + 24, 28, C.limeDeep, 6);
        }
        txt(ctx, name, x + 58, rowY + 35, font(700, 29), shown ? (fail ? C.wine : C.ink) : "#9b9490");
      });
    }
    // the band at the foot
    if (s.approved) {
      ctx.fillStyle = C.lime;
      ctx.fillRect(0, h - 66, w, 66);
      txt(ctx, `Approved by ${reviewer}`, 40, h - 21, font(800, 32), C.ink);
    } else if (stopped && done) {
      ctx.fillStyle = C.wine;
      ctx.fillRect(0, h - 66, w, 66);
      txt(ctx, stoppedWords, 40, h - 21, font(800, 32), "#ffffff");
    }
  };
}

// ---------- the reviewer's plate ----------
export const PLATE_PX = { w: 1024, h: 256 };
export function drawPlate(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, w, h);
  txt(ctx, "REVIEWER", 48, 72, font(800, 32), C.lime);
  txt(ctx, reviewer, 48, 168, serif(100), C.paper);
  txt(ctx, "Any change clears an approval", 48, 222, font(600, 30), "#cdbfc2");
}

// ---------- what comes out ----------
export const PAGE_PX = { w: 760, h: 1075 };

function draftStamp(ctx: Ctx, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6;
  rr(ctx, -10, -70, 600, 132, 14);
  ctx.stroke();
  txt(ctx, "DRAFT", 14, 0, font(800, 64), C.ink);
  txt(ctx, "requires engineering", 250, -12, font(700, 28), C.ink);
  txt(ctx, "verification", 250, 24, font(700, 28), C.ink);
  ctx.restore();
}

export function drawCover(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.ink;
  ctx.fillRect(60, 60, 60, 60);
  txt(ctx, "SAMPLE PROJECT", 140, 102, font(800, 30), C.ink);
  txt(ctx, "Boundary openings", 60, 320, serif(78), C.ink);
  txt(ctx, "Evidence package", 60, 390, font(700, 38), C.muted);
  txt(ctx, "draft-report.docx", 60, 450, font(600, 30), C.muted);
  txt(ctx, `Reviewer: ${reviewer}`, 60, 500, font(600, 30), C.muted);
  txt(ctx, "No calculations", 60, 550, font(600, 30), C.muted);
  for (let i = 0; i < 5; i++) bar(ctx, 60, 640 + i * 40, 600 - ((i * 71) % 220), 16, C.bars);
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
    txt(ctx, "Openings", 60, 130, serif(70), C.ink);
    txt(ctx, "DRAFT", w - 60, 120, font(800, 34), C.ink, "right");
    const cols = [360, 360];
    txt(ctx, "Crop", 60, 210, font(800, 28), C.muted);
    txt(ctx, "Measurements", cols[0], 210, font(800, 28), C.muted);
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
      txt(ctx, o.id, 60, y + 184, font(800, 28), C.ink);
      txt(ctx, `W ${o.width} mm`, cols[1], y + 56, font(800, 32), C.ink);
      txt(ctx, `H ${o.height} mm`, cols[1], y + 102, font(800, 32), C.ink);
      txt(ctx, `B ${o.boundary} mm`, cols[1], y + 148, font(800, 32), C.ink);
    }
    txt(ctx, "Excluded: EL-004, needs attention", 60, h - 80, font(700, 28), C.wine);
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
    txt(ctx, "input-register.xlsx", w - 40, 64, font(600, 28), C.muted, "right");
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
    txt(ctx, "audit.json", 50, 160, font(600, 28), C.muted);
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
