// The menu's drawing: a made-up level 1 plan of the building in the drawing scene, in the same lines of
// light as its elevation, with each drawing field's markups on it and the pane that shows three things
// read off them. Also the panes of the menu's other frames (a kind of work's examples).
// Every room, size and mark here is made up. 1 px = 10 mm on a 2048 x 1448 sheet.
import { openings } from "@/lib/in-action/drawing";
import { drawingFields as fields } from "@/lib/in-action/fields";
import { font, rr, serif, txt, type Ctx } from "../../kit";
const write = txt;

export const PLAN_PX = { w: 2048, h: 1448 };
/** The markups are drawn at half the sheet's size: they are lines and large type. */
export const MARKS_SCALE = 0.5;

// The building, in millimetres inside its outer walls; north is up. The sheet's origin for (0, 0).
const OX = 330;
const OY = 520;
const px = (mm: number) => mm / 10;
const X = (mm: number) => OX + px(mm);
const Y = (mm: number) => OY + px(mm);
const W = 8880; // inside width
const D = 7600; // inside depth
const EXT = 250;
const INT = 100;

type R = { x: number; y: number; w: number; h: number };
/** Rooms, inside faces, millimetres. */
const ROOMS: Record<string, R & { name: string }> = {
  office: { x: 0, y: 0, w: 8880, h: 3400, name: "OPEN OFFICE" },
  corridor: { x: 0, y: 3500, w: 7180, h: 1200, name: "CORRIDOR" },
  stair: { x: 7280, y: 3500, w: 1600, h: 1200, name: "" },
  meeting: { x: 0, y: 4800, w: 3380, h: 2800, name: "MEETING" },
  kitchen: { x: 3480, y: 4800, w: 2600, h: 2800, name: "KITCHEN" },
  wc: { x: 6180, y: 4800, w: 2700, h: 2800, name: "ACCESSIBLE WC" },
};
/** The level 1 openings on the north wall: EL-001 and EL-002, as on the elevation. */
const NORTH = [
  { id: "EL-001", x: 490, w: 1800 },
  { id: "EL-002", x: 4060, w: 2400 },
];
/** Doors: on a wall at x or y, from a to b along it, swinging into the room on side s. */
const DOORS = [
  { id: "D01", wall: "h", at: 3400, a: 1400, b: 2320, s: 1 }, // office to corridor
  { id: "D02", wall: "h", at: 4800, a: 1200, b: 2120, s: 1 }, // meeting
  { id: "D03", wall: "h", at: 4800, a: 4200, b: 5120, s: 1 }, // kitchen
  { id: "D04", wall: "h", at: 4800, a: 6560, b: 7410, s: 1 }, // accessible WC, 850 clear
];
const RISER = { x: 7380, y: 3600 }; // the riser cupboard by the stair

type Pal = { ink: string; muted: string; faint: string; fill: string };
const LIGHT: Pal = {
  ink: "rgba(246,232,212,0.95)",
  muted: "rgba(246,232,212,0.88)",
  faint: "rgba(246,232,212,0.16)",
  fill: "rgba(246,232,212,0.04)",
};

function wallRect(ctx: Ctx, r: R) {
  ctx.fillRect(X(r.x), Y(r.y), px(r.w), px(r.h));
}

/** The plan, its lines in light on a dark sheet. */
/** The plan; with names false, its lines only: in a field's view the field's markups are the only
 * words on it, so the thread to the field's pane crosses none of the plan's. */
export const planDrawer = (names: boolean, scale = 1) => (ctx: Ctx, w: number, h: number) => {
  const P = LIGHT;
  // the plan's words in full ink; on a phone, larger (scale), so they read at its size
  const sized = (f: string) => (scale === 1 ? f : f.replace(/(\d+(?:\.\d+)?)px/, (_, n) => `${Math.round(Number(n) * scale)}px`));
  const txt: typeof write = names
    ? (c, s, x, y, f, color, align) => write(c, s, x, y, sized(f), scale !== 1 ? "#fff4e4" : color === P.muted ? P.ink : color, align)
    : () => {};
  // borders and the title block, as on the elevation
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, w - 112, h - 112);
  ctx.font = font(600, 22);
  ctx.fillStyle = P.muted;
  ctx.textAlign = "center";
  // the grid numbers outside the border's two lines, so none sits on a line
  for (let i = 0; i < 8; i++) ctx.fillText(String(i + 1), 140 + i * 250, 32);
  ctx.textAlign = "left";

  // the site boundary, north of the building, and the north arrow
  ctx.strokeStyle = P.muted;
  ctx.lineWidth = 3;
  ctx.setLineDash([40, 12, 8, 12]);
  ctx.beginPath();
  ctx.moveTo(X(-2200), Y(-EXT - 3600));
  ctx.lineTo(X(W + 2200), Y(-EXT - 3600));
  ctx.stroke();
  ctx.setLineDash([]);
  txt(ctx, "SITE BOUNDARY", X(W + 300), Y(-EXT - 3600) - 18, font(700, 24), P.muted);
  const nx = X(W + 1700);
  const ny = Y(-1500);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(nx, ny, 46, 0, 7);
  ctx.moveTo(nx, ny + 40);
  ctx.lineTo(nx, ny - 60);
  ctx.moveTo(nx - 16, ny - 34);
  ctx.lineTo(nx, ny - 60);
  ctx.lineTo(nx + 16, ny - 34);
  ctx.stroke();
  txt(ctx, "N", nx, ny - 76, font(800, 30), P.ink, "center");

  // floor fill and the walls (solid light)
  ctx.fillStyle = P.fill;
  ctx.fillRect(X(-EXT), Y(-EXT), px(W + 2 * EXT), px(D + 2 * EXT));
  ctx.fillStyle = P.ink;
  // outer walls, with the north openings left out
  let x0 = -EXT;
  for (const o of NORTH) {
    wallRect(ctx, { x: x0, y: -EXT, w: o.x - x0, h: EXT });
    x0 = o.x + o.w;
  }
  wallRect(ctx, { x: x0, y: -EXT, w: W + EXT - x0, h: EXT });
  wallRect(ctx, { x: -EXT, y: D, w: W + 2 * EXT, h: EXT });
  wallRect(ctx, { x: -EXT, y: 0, w: EXT, h: D });
  wallRect(ctx, { x: W, y: 0, w: EXT, h: D });
  // inner walls, with the doors left out
  const hWall = (y: number, a: number, b: number) => {
    const gaps = DOORS.filter((d) => d.at === y).sort((p, q) => p.a - q.a);
    let s = a;
    for (const g of gaps) {
      if (g.a > s) wallRect(ctx, { x: s, y, w: g.a - s, h: INT });
      s = g.b;
    }
    if (b > s) wallRect(ctx, { x: s, y, w: b - s, h: INT });
  };
  hWall(3400, 0, 7180);
  wallRect(ctx, { x: 7180, y: 3400, w: 1700, h: INT });
  hWall(4700, 0, W);
  wallRect(ctx, { x: 3380, y: 4800, w: INT, h: D - 4800 });
  wallRect(ctx, { x: 6080, y: 4800, w: INT, h: D - 4800 });
  wallRect(ctx, { x: 7180, y: 3500, w: INT, h: 1200 });
  // windows: three thin lines in the gap
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  for (const o of NORTH) {
    for (const t of [0.15, 0.5, 0.85]) {
      ctx.beginPath();
      ctx.moveTo(X(o.x), Y(-EXT * (1 - t)));
      ctx.lineTo(X(o.x + o.w), Y(-EXT * (1 - t)));
      ctx.stroke();
    }
  }
  // doors: a leaf and its swing
  ctx.lineWidth = 2.5;
  for (const d of DOORS) {
    const y = Y(d.at + INT);
    const r = px(d.b - d.a);
    ctx.beginPath();
    ctx.moveTo(X(d.a), y);
    ctx.lineTo(X(d.a), y + r);
    ctx.stroke();
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(X(d.a), y, r, 0, Math.PI / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // the door's name beside the tip of its swing, clear of the leaf, the arc and the wall
    // the door ids (and the stair's UP) are too small to read at a phone's size: drawn only at full size
    if (scale === 1) txt(ctx, d.id, X(d.b) + 8, y + 30, font(700, 20), P.ink);
  }
  // the stair: treads and an arrow
  ctx.strokeStyle = P.muted;
  ctx.lineWidth = 2;
  const st = ROOMS.stair;
  // the treads break round the word, so it touches no line
  for (let i = 1; i < 8; i++) {
    const x = X(st.x + (st.w * i) / 8);
    ctx.beginPath();
    ctx.moveTo(x, Y(st.y));
    ctx.lineTo(x, Y(st.y + st.h * 0.3));
    ctx.moveTo(x, Y(st.y + st.h * 0.72));
    ctx.lineTo(x, Y(st.y + st.h));
    ctx.stroke();
  }
  if (scale === 1) txt(ctx, "UP", X(st.x + st.w / 2), Y(st.y + st.h / 2) + 10, font(700, 22), P.ink, "center");
  // fixtures: the WC pan, the basin, the kitchen sink and bench
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.5;
  const wc = ROOMS.wc;
  rr(ctx, X(wc.x + wc.w - 760), Y(wc.y + 1300), px(700), px(420), 40);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(X(wc.x + wc.w - 760) - 14, Y(wc.y + 1510), 30, 22, 0, 0, 7);
  ctx.stroke();
  rr(ctx, X(wc.x + 300), Y(wc.y + wc.h - 520), px(560), px(420), 30);
  ctx.stroke();
  const k = ROOMS.kitchen;
  ctx.strokeRect(X(k.x), Y(k.y + k.h - 650), px(k.w), px(650));
  rr(ctx, X(k.x + 900), Y(k.y + k.h - 560), px(800), px(460), 14);
  ctx.stroke();
  // the meeting table and the office desks, faint
  ctx.strokeStyle = P.faint;
  ctx.lineWidth = 2;
  const m = ROOMS.meeting;
  rr(ctx, X(m.x + 700), Y(m.y + 900), px(2000), px(1000), 20);
  ctx.stroke();
  for (let i = 0; i < 4; i++) ctx.strokeRect(X(600 + i * 2000), Y(1500), px(1600), px(800));
  // room names
  // room names, each where no line or fixture is: the office's above its desks, the meeting room's
  // under its table, the WC's on two lines in its free corner, right of its basin and under its pan
  const at = (r: R, fy: number) => [X(r.x + r.w / 2), Y(r.y + r.h * fy) + 11] as const;
  // the office's and the corridor's off centre, clear of the markups that sit on their middles
  txt(ctx, ROOMS.office.name, X(1300), Y(884) + 11, font(800, 30), P.muted, "center");
  txt(ctx, ROOMS.corridor.name, X(5200), Y(4100) + 11, font(800, 30), P.muted, "center");
  txt(ctx, ROOMS.meeting.name, ...at(ROOMS.meeting, 0.88), font(800, 30), P.muted, "center");
  // larger on a phone: the kitchen's name lower, clear of its door, and the WC's further from its wall
  txt(ctx, ROOMS.kitchen.name, ...at(ROOMS.kitchen, scale === 1 ? 0.42 : 0.52), font(800, 30), P.muted, "center");
  const wcX = X(scale === 1 ? 7990 : 7700);
  txt(ctx, "ACCESSIBLE", wcX, Y(6950), font(800, 24), P.muted, "center");
  txt(ctx, "WC", wcX, Y(7250), font(800, 24), P.muted, "center");
  // grid lines A to C, 1 to 3
  ctx.setLineDash([22, 10, 4, 10]);
  ctx.strokeStyle = P.faint;
  ctx.lineWidth = 1.5;
  [-EXT, 1740, 7140, W + EXT].forEach((g, i) => {
    if (i === 0 || i === 3) return;
    ctx.beginPath();
    ctx.moveTo(X(g), Y(-EXT - 600));
    ctx.lineTo(X(g), Y(D + EXT + 500));
    ctx.stroke();
  });
  ctx.setLineDash([]);
  // the overall dimensions
  ctx.strokeStyle = P.muted;
  ctx.lineWidth = 2;
  const dy = Y(D + EXT + 300);
  ctx.beginPath();
  ctx.moveTo(X(-EXT), dy);
  ctx.lineTo(X(W + EXT), dy);
  ctx.stroke();
  txt(ctx, `${W + 2 * EXT}`, X(W / 2), dy + 36, font(700, 24), P.muted, "center");
  // label and title block: far enough left that at every size the camera takes it whole into the
  // frame (at 1902 by 1425 it was cut by the frame's right edge)
  // (on a phone, drawn larger, it stays wholly out of the frame where it was)
  const tx = scale === 1 ? w - 680 : w - 470;
  txt(ctx, "LEVEL 1 PLAN", tx, h - 380, font(800, 40), P.ink);
  txt(ctx, "1:100", tx + 300, h - 380, font(600, 32), P.muted);
  const ty = h - 330; // the block stays inside the sheet's border
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(tx, ty, 414, 262);
  ctx.beginPath();
  ctx.moveTo(tx, ty + 70);
  ctx.lineTo(tx + 414, ty + 70);
  ctx.moveTo(tx, ty + 190);
  ctx.lineTo(tx + 414, ty + 190);
  ctx.stroke();
  txt(ctx, "SAMPLE PROJECT", tx + 22, ty + 48, font(800, 30), P.ink);
  txt(ctx, "Level 1 plan", tx + 22, ty + 116, serif(42), P.ink);
  txt(ctx, "Drawing DEMO-A102 · Rev P1", tx + 22, ty + 168, font(600, 24), P.muted);
  txt(ctx, "Made-up drawing", tx + 22, ty + 236, font(700, 26), P.muted);
  txt(ctx, "LEGEND", w - 470, 140, font(800, 26), P.ink);
  ["W2 wall type", "L1 luminaire", "SD supply diffuser", "CW cold water"].forEach((s, i) =>
    txt(ctx, s, w - 470, 190 + i * 40, font(600, 24), P.muted),
  );
};
export const drawPlanLight = planDrawer(true);

// ---------- the fields' markups, in light ----------
const MARK = "#ffe3bd";
function arrow(ctx: Ctx, x: number, y: number, ang: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(ang - 0.4) * s, y - Math.sin(ang - 0.4) * s);
  ctx.lineTo(x - Math.cos(ang + 0.4) * s, y - Math.sin(ang + 0.4) * s);
  ctx.closePath();
  ctx.fill();
}
/** A value: light on a gap in the lines, as on the elevation. */
function label(ctx: Ctx, s: string, x: number, y: number, size = 34) {
  ctx.font = font(800, size);
  const tw = ctx.measureText(s).width + 22;
  // opaque: no line shows through behind the value
  ctx.fillStyle = "#000";
  rr(ctx, x - tw / 2, y - size * 0.75, tw, size * 1.5, 8);
  ctx.fill();
  txt(ctx, s, x, y + size * 0.36, font(800, size), MARK, "center");
}
/** A dimension line between two points, its value in the middle. */
function dim(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, s: string, size = 34) {
  ctx.strokeStyle = MARK;
  ctx.fillStyle = MARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const ang = Math.atan2(y2 - y1, x2 - x1);
  arrow(ctx, x2, y2, ang, 16);
  arrow(ctx, x1, y1, ang + Math.PI, 16);
  label(ctx, s, (x1 + x2) / 2, (y1 + y2) / 2, size);
}
function tag(ctx: Ctx, s: string, x: number, y: number) {
  ctx.font = font(800, 30);
  const tw = ctx.measureText(s).width + 36;
  ctx.strokeStyle = MARK;
  ctx.lineWidth = 3;
  rr(ctx, x - tw / 2, y - 26, tw, 52, 26);
  // opaque, as a value's box: the glow under a lit field's markups does not show through
  ctx.fillStyle = "#000";
  ctx.fill();
  ctx.stroke();
  txt(ctx, s, x, y + 11, font(800, 30), MARK, "center");
}
function outline(ctx: Ctx, r: R) {
  ctx.strokeStyle = MARK;
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 10]);
  ctx.strokeRect(X(r.x) + 6, Y(r.y) + 6, px(r.w) - 12, px(r.h) - 12);
  ctx.setLineDash([]);
}
function dot(ctx: Ctx, x: number, y: number, r = 12) {
  ctx.fillStyle = MARK;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}

/** Where each field's markups centre, in sheet pixels: the thread runs from here to the pane. */
export const fieldAnchor: { x: number; y: number }[] = [
  { x: X(4440), y: Y(1700) }, // architectural: the open office
  { x: X(6980), y: Y(4800) }, // access: D04
  { x: X(1390), y: Y(-EXT - 1800) }, // fire: EL-001
  { x: X(1690), y: Y(4750) }, // acoustic: the meeting room wall
  { x: X(4440), y: Y(1100) }, // electrical
  { x: X(6800), y: Y(5600) }, // plumbing
  { x: X(4440), y: Y(2300) }, // mechanical
  { x: X(4440), y: Y(3450) }, // structural: B2
];

/** Where each field's thread leaves its markups, in sheet pixels: an end or an edge of them, so the
 * thread crosses none of their own words on its way to the pane. */
export const threadFrom: { x: number; y: number }[] = [
  { x: X(4440) + 190, y: Y(1700) + 92 }, // architectural: the open office's tag, its corner
  fieldAnchor[1], // access
  { x: X(2710) + 80, y: Y(-EXT - 1000) }, // fire: EL-001's tag, its right end
  { x: X(3380), y: Y(4750) }, // acoustic: the wall, its east end
  { x: X(7380), y: Y(2500) }, // electrical: the circuit's corner
  fieldAnchor[5], // plumbing
  fieldAnchor[6], // mechanical
  { x: X(7140) + 20, y: Y(3450) }, // structural: the beam's east end
];

/** Field i's markups, in light, on a clear canvas the size of the sheet times MARKS_SCALE. */
export function drawFieldMarks(i: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(MARKS_SCALE, MARKS_SCALE);
    ctx.strokeStyle = MARK;
    ctx.fillStyle = MARK;
    const f = fields[i].name;
    const o = ROOMS.office;
    if (f === "Architectural") {
      outline(ctx, o);
      const cx = X(o.x + o.w / 2);
      const cy = Y(o.y + o.h / 2);
      ctx.fillStyle = "#000";
      rr(ctx, cx - 190, cy - 92, 380, 184, 16);
      ctx.fill();
      ctx.strokeStyle = MARK;
      ctx.lineWidth = 3;
      ctx.stroke();
      txt(ctx, "Open office", cx, cy - 34, font(800, 40), MARK, "center");
      txt(ctx, "30.2 m²", cx, cy + 18, font(800, 40), MARK, "center");
      txt(ctx, "CH 2700", cx, cy + 68, font(800, 34), MARK, "center");
      dim(ctx, X(0), Y(-EXT - 380), X(W), Y(-EXT - 380), "8880");
      dim(ctx, X(-EXT - 380), Y(0), X(-EXT - 380), Y(o.h), "3400");
    } else if (f === "Access") {
      const d = DOORS[3];
      const y = Y(d.at + INT);
      // in the corridor, off the WC's name
      // the corridor's outline first, so no line of it crosses a value
      outline(ctx, ROOMS.corridor);
      dim(ctx, X(d.a), y - 117, X(d.b), y - 117, "850 clear", 28);
      // latch side: the clear wall beside the door's latch edge
      dim(ctx, X(d.b), y - 70, X(d.b + 530), y - 70, "530", 30);
      tag(ctx, "D04", X(d.a - 420), y + 150);
      // the corridor's clear width
      const c = ROOMS.corridor;
      dim(ctx, X(3000), Y(c.y), X(3000), Y(c.y + c.h), "1200", 32);
    } else if (f === "Fire") {
      const op = openings[0];
      const n = NORTH[0];
      dim(ctx, X(n.x), Y(-EXT - 200), X(n.x + n.w), Y(-EXT - 200), `${op.width}`);
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(n.x + n.w / 2), Y(-EXT - 420));
      ctx.lineTo(X(n.x + n.w / 2), Y(-EXT - 3600) + 6);
      ctx.stroke();
      ctx.setLineDash([]);
      arrow(ctx, X(n.x + n.w / 2), Y(-EXT - 3600) + 6, -Math.PI / 2, 18);
      label(ctx, `to boundary ${op.boundary}`, X(n.x + n.w / 2), Y(-EXT - 2000));
      label(ctx, `H ${op.height}`, X(n.x + n.w / 2), Y(600));
      tag(ctx, op.id, X(n.x + n.w + 420), Y(-EXT - 1000));
    } else if (f === "Acoustic") {
      const y = Y(4700) + px(INT) / 2;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(X(0), y);
      ctx.lineTo(X(3380), y);
      ctx.stroke();
      dim(ctx, X(0), y + 120, X(3380), y + 120, "3380");
      // the wall type's tag
      const tx = X(2600);
      const ty = y - 110;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.lineTo(tx + Math.cos(a) * 46, ty + Math.sin(a) * 46);
      }
      ctx.closePath();
      ctx.stroke();
      txt(ctx, "W2", tx, ty + 12, font(800, 32), MARK, "center");
      label(ctx, "Rw 45", tx - 230, ty, 32);
    } else if (f === "Electrical") {
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 3; c++) {
          const x = X(1500 + c * 2940);
          const y = Y(900 + r * 1600);
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 40, y - 14, 80, 28);
          txt(ctx, "L1", x, y - 26, font(800, 24), MARK, "center");
        }
      // the circuit: a line joining them, and its tag
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(X(1500), Y(900));
      ctx.lineTo(X(7380), Y(900));
      ctx.lineTo(X(7380), Y(2500));
      ctx.lineTo(X(1500), Y(2500));
      ctx.stroke();
      ctx.setLineDash([]);
      tag(ctx, "DB1-L3", X(4440), Y(1700));
      // the switch by D01
      const s = DOORS[0];
      dot(ctx, X(s.b + 150), Y(3350), 10);
      label(ctx, "S 1100", X(s.b + 420), Y(3150), 28);
    } else if (f === "Plumbing") {
      const wc = ROOMS.wc;
      const k = ROOMS.kitchen;
      const pts = [
        { x: X(wc.x + wc.w - 400), y: Y(wc.y + 1510) },
        { x: X(wc.x + 580), y: Y(wc.y + wc.h - 310) },
        { x: X(k.x + 1300), y: Y(k.y + k.h - 330) },
      ];
      pts.forEach((p, n) => {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 30, 0, 7);
        ctx.stroke();
        txt(ctx, String(n + 1), p.x, p.y + 11, font(800, 30), MARK, "center");
      });
      // the cold water run from the riser
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 8, 4, 8]);
      ctx.beginPath();
      ctx.moveTo(X(RISER.x), Y(RISER.y));
      ctx.lineTo(X(RISER.x), Y(4750));
      ctx.lineTo(X(k.x + 1300), Y(4750));
      ctx.lineTo(X(k.x + 1300), pts[2].y - 30);
      ctx.moveTo(X(wc.x + 580), Y(4750));
      ctx.lineTo(X(wc.x + 580), pts[1].y - 30);
      ctx.moveTo(X(wc.x + wc.w - 400), Y(4750));
      ctx.lineTo(X(wc.x + wc.w - 400), pts[0].y - 30);
      ctx.stroke();
      ctx.setLineDash([]);
      dot(ctx, X(RISER.x), Y(RISER.y), 14);
      label(ctx, "CW DN20", X(5300), Y(4750) - 60, 28);
      label(ctx, "6.4 m", X(4300), Y(4750) + 60, 28);
    } else if (f === "Mechanical") {
      // the supply duct along the office, and its diffusers
      const y = Y(1700);
      ctx.lineWidth = 3;
      ctx.strokeRect(X(840), y - 15, px(7200), 30);
      for (let n = 0; n < 4; n++) {
        const x = X(1500 + n * 1960);
        ctx.strokeRect(x - 30, y + 70, 60, 60);
        ctx.beginPath();
        ctx.moveTo(x - 30, y + 70);
        ctx.lineTo(x + 30, y + 130);
        ctx.moveTo(x + 30, y + 70);
        ctx.lineTo(x - 30, y + 130);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y + 15);
        ctx.lineTo(x, y + 70);
        ctx.stroke();
        txt(ctx, "SD", x, y + 170, font(800, 22), MARK, "center");
      }
      label(ctx, "300 x 200", X(2700), y - 70, 30);
      dim(ctx, X(840), Y(300), X(8040), Y(300), "7.2 m", 30);
    } else if (f === "Structural") {
      const y = Y(3450);
      ctx.lineWidth = 5;
      ctx.setLineDash([30, 10]);
      ctx.beginPath();
      ctx.moveTo(X(1740), y);
      ctx.lineTo(X(7140), y);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const g of [1740, 7140]) {
        ctx.fillStyle = MARK;
        ctx.fillRect(X(g) - 16, y - 16, 32, 32);
      }
      tag(ctx, "B2", X(2500), y - 70);
      label(ctx, "310UB40.4", X(4440), y - 70, 30);
      dim(ctx, X(1740), y + 110, X(7140), y + 110, "5400", 30);
    }
    ctx.restore();
  };
}

// ---------- the field's pane ----------
export const FIELD_PX = { w: 900, h: 780 };
const L = {
  text: "#f3e6d2",
  muted: "rgba(243,230,210,0.82)",
  faint: "rgba(243,230,210,0.22)",
  amber: "#ffc57e",
};
/** On a phone: the same pane, wide and short, each thing's label and figure on one row, so the pane takes
 * less of the frame's height (the field's examples need it) and its words stay 12 px or more. */
export const FIELD_TALL_PX = { w: 1120, h: 600 };
function drawFieldPaneTall(i: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const f = fields[i];
    txt(ctx, f.name, 44, 92, font(800, 70), L.text);
    txt(ctx, "Read off the plan", w - 44, 88, font(700, 44), L.muted, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 124, w - 88, 2);
    let y = 222;
    (f.things ?? []).forEach((t) => {
      txt(ctx, t.label, 44, y, font(700, 44), L.muted);
      txt(ctx, t.value, w - 44, y + 4, font(800, 72), L.amber, "right");
      y += 104;
    });
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, h - 84, w - 88, 2);
    txt(ctx, "Example on sample data", 44, h - 30, font(700, 44), L.muted);
  };
}
/** A pane of glass for field i: its name, and three things read off its markups, as figures of light. */
export function drawFieldPane(i: number, tall = false) {
  if (tall) return drawFieldPaneTall(i);
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const f = fields[i];
    // the smallest words are 44 px of the pane: 12 px or more on a phone, where the pane is shown
    // most of the frame's width
    txt(ctx, f.name, 44, 92, font(800, 70), L.text);
    txt(ctx, "Read off the plan", 44, 150, font(700, 44), L.muted);
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 180, w - 88, 2);
    let y = 244;
    (f.things ?? []).forEach((t) => {
      txt(ctx, t.label, 44, y, font(700, 44), L.muted);
      txt(ctx, t.value, 44, y + 90, font(800, 84), L.amber);
      y += 160;
    });
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, h - 84, w - 88, 2);
    txt(ctx, "Example on sample data", 44, h - 30, font(700, 44), L.muted);
  };
}

// ---------- a kind of work's frame ----------
export const EXAMPLE_PX = { w: 900, h: 560 };
/** A pane of glass for one example of a kind of work: the field's name, the example's line in the
 * serif, and its tag. Light on dark, as every pane before paper. On a phone (`bare`) the line only: three
 * panes in a column leave the name and the tag at about 6 px there, and the navbar names the field. */
export function drawExamplePane(field: string, line: string, tag: string, bare = false) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (!bare) {
      txt(ctx, field.toUpperCase(), 48, 82, font(800, 40), L.text);
      ctx.fillStyle = L.faint;
      ctx.fillRect(48, 112, w - 96, 2);
    }
    // the line, wrapped to the pane
    ctx.font = serif(76);
    const words = line.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && ctx.measureText(next).width > w - 96) {
        lines.push(cur);
        cur = word;
      } else cur = next;
    }
    if (cur) lines.push(cur);
    // (bare: the line a little lower, in the pane's middle third)
    lines.slice(0, 3).forEach((l, k) => txt(ctx, l, 48, (bare ? 170 : 210) + k * 86, serif(76), L.text));
    if (bare) return;
    ctx.fillStyle = L.faint;
    ctx.fillRect(48, h - 92, w - 96, 2);
    // 40 px: about 12.5 px on the screen at 1440 x 900 with three panes in the row (32 read 10.2)
    txt(ctx, tag, 48, h - 40, font(700, 40), L.amber);
  };
}
