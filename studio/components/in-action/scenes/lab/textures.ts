// Scene "Draw a floor. Watch the fire run": everything drawn on a canvas. The floor is the model lab's own
// sample (sample.json, made by scripts/lab-sample.mjs from Emberline's sample_office.json), in lines of
// light on a 1 m grid; the checks are check.py's eight, by its names; the input file's lines are the lab's
// own writer's; the Out line is the lab's ASET against RSET, for the fire placed.
import type { FireId, Figures } from "@/lib/in-action/lab";
import { tick, type Ctx } from "../../kit";
import { L, font, tagPill, txt, wrap } from "../common";
import sample from "./sample.json";

export const floorData = sample.floor;
export const FLOOR_M = { w: floorData.size[0], h: floorData.size[1] };

// ---------- the floor: 75 px a metre ----------
export const FLOOR_PX = { w: 1800, h: 1200 };
const K = FLOOR_PX.w / FLOOR_M.w;
// y runs north in the model; the canvas runs down: north at the top
const X = (m: number) => m * K;
const Y = (m: number) => FLOOR_PX.h - m * K;
type Rect = number[];
const box = (ctx: Ctx, r: Rect) => ctx.fillRect(X(r[0]), Y(r[3]), (r[2] - r[0]) * K, (r[3] - r[1]) * K);
const outline = (ctx: Ctx, r: Rect) => ctx.strokeRect(X(r[0]), Y(r[3]), (r[2] - r[0]) * K, (r[3] - r[1]) * K);

/** Where a fire is marked, in canvas px (its centre). */
export const fireAt = Object.fromEntries(
  floorData.fires.map((f) => [f.id, { x: X((f.rect[0] + f.rect[2]) / 2), y: Y((f.rect[1] + f.rect[3]) / 2) }]),
) as Record<FireId, { x: number; y: number }>;

/** The floor: marks shows the two fire places (picked: the one placed, lit). In the run (run true) the floor
 * carries no words and no measuring points: the smoke lies over it, so its words go above the smoke
 * (drawLabel) and only the ones that matter stay. */
export function drawFloor(marks: boolean, picked: FireId | null, run = false) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    // the grid, every metre
    ctx.strokeStyle = "rgba(243,230,210,0.1)";
    ctx.lineWidth = 1.5;
    for (let x = 1; x < FLOOR_M.w; x++) {
      ctx.beginPath();
      ctx.moveTo(X(x), 0);
      ctx.lineTo(X(x), h);
      ctx.stroke();
    }
    for (let y = 1; y < FLOOR_M.h; y++) {
      ctx.beginPath();
      ctx.moveTo(0, Y(y));
      ctx.lineTo(w, Y(y));
      ctx.stroke();
    }
    // desks and furniture, outlined
    ctx.strokeStyle = "rgba(243,230,210,0.55)";
    ctx.lineWidth = 3;
    for (const b of floorData.blocks) outline(ctx, b.rect);
    // walls, solid light
    ctx.fillStyle = "rgba(246,232,212,0.92)";
    for (const wl of floorData.walls) box(ctx, wl.rect);
    // doors: a gap, marked lime where it is an exit
    for (const d of floorData.doors) {
      ctx.fillStyle = "#000";
      box(ctx, d.rect);
      ctx.fillStyle = d.exit ? L.lime : "rgba(255,197,126,0.8)";
      const r = d.rect;
      const horiz = r[2] - r[0] > r[3] - r[1];
      if (horiz) ctx.fillRect(X(r[0]), Y((r[1] + r[3]) / 2) - 3, (r[2] - r[0]) * K, 6);
      else ctx.fillRect(X((r[0] + r[2]) / 2) - 3, Y(r[3]), 6, (r[3] - r[1]) * K);
    }
    if (run) return;
    // exit labels, beside their doors, inside the floor (a door in an east or west wall: its label about 20 px
    // clear of the wall's line)
    for (const d of floorData.doors.filter((x) => x.exit)) {
      const r = d.rect;
      const cx = X((r[0] + r[2]) / 2);
      const cy = Y((r[1] + r[3]) / 2);
      const inside = cx > w / 2 ? -1 : 1;
      txt(ctx, "EXIT", cx + (r[2] - r[0] > r[3] - r[1] ? 0 : inside * 92), cy + (r[2] - r[0] > r[3] - r[1] ? 46 : 12), font(800, 50), L.lime, "center");
    }
    // measuring points
    for (const p of floorData.points) {
      ctx.fillStyle = L.amber;
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), 9, 0, 7);
      ctx.fill();
      // a point near an exit has its name under its dot, clear of the exit's label; one near a wall on its
      // right and the floor's edge below (P2, in the south-east corner) has it on the dot's left, level with it
      const nearExit = floorData.doors.some((d) => d.exit && Math.hypot((d.rect[0] + d.rect[2]) / 2 - p.x, (d.rect[1] + d.rect[3]) / 2 - p.y) < 1.8);
      const corner = p.x > FLOOR_M.w - 2 && p.y < 1.6;
      if (corner) txt(ctx, p.id, X(p.x) - 18, Y(p.y) + 19, font(800, 54), L.amber, "right");
      else txt(ctx, p.id, X(p.x) + 16, Y(p.y) + (nearExit ? 60 : -16), font(800, 54), L.amber);
    }
    // the two fire places
    if (marks) {
      for (const f of floorData.fires) {
        const id = f.id as FireId;
        const on = picked === id;
        const r = f.rect;
        ctx.save();
        if (!on) ctx.setLineDash([12, 9]);
        ctx.strokeStyle = on ? "#ff7a3a" : "rgba(255,122,58,0.85)";
        ctx.lineWidth = on ? 6 : 4;
        outline(ctx, r);
        ctx.restore();
        if (on) {
          ctx.fillStyle = "rgba(255,90,40,0.55)";
          box(ctx, r);
        }
        const c = fireAt[id];
        // the tag clear of the desks and the walls: FS1 in the aisle east of its desk pod, FS2 above its place
        // (under it is the east exit's label)
        const tone = on ? "#ff9a5a" : "rgba(255,154,90,0.9)";
        if (id === "FS1") tagPill(ctx, id, X(r[2] + 1.0), c.y - 44, tone, 48, "left");
        else tagPill(ctx, id, X(r[0]), Y(r[3]) - 14 - 48 * 1.85, tone, 48, "left");
      }
    }
  };
}

// ---------- the checks: check.py's eight, by its names ----------
// short rows, so the checks and the file stand large one above the other on a phone
export const CHECKS_PX = { w: 1000, h: 760 };
export function drawChecks(shown: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Checks", 52, 96, font(800, 60), L.text);
    txt(ctx, "Run on the floor", w - 52, 92, font(700, 48), L.text, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 128, w - 88, 2);
    sample.checks.forEach((c, i) => {
      const y = 196 + i * 72;
      const on = i < shown;
      txt(ctx, c.title, 52, y, font(800, 46), on ? L.text : "rgba(243,230,210,0.3)");
      if (on) {
        tick(ctx, w - 190, y - 15, 17, L.lime, 6);
        txt(ctx, c.status, w - 52, y, font(800, 44), L.lime, "right");
      }
    });
  };
}

// ---------- the input file: a few of its real lines ----------
// as dense as the checks: one line of the file each, cut short
export const FILE_PX = { w: 1000, h: 700 };
export function drawFile(id: FireId) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, `${id}_Sample_office_floor.fds`, 52, 92, font(800, 46), L.text);
    txt(ctx, "For FDS", w - 52, 88, font(700, 44), L.muted, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 124, w - 88, 2);
    const lines = (sample.fds as Record<string, string[]>)[id] ?? [];
    let y = 194;
    const mono = '700 44px "JetBrains Mono", "Cascadia Mono", Consolas, monospace';
    ctx.font = mono;
    for (const l of lines) {
      let line = l.replace(/\s+/g, " ").trim();
      if (ctx.measureText(line).width > w - 104) {
        while (line.length > 4 && ctx.measureText(`${line}…`).width > w - 104) line = line.slice(0, -1);
        line = `${line.trimEnd()}…`;
      }
      txt(ctx, line, 52, y, mono, line.startsWith("&") ? L.amber : L.muted);
      y += 62;
      if (y > h - 30) break;
    }
  };
}

// ---------- the run's clock, and the key to the smoke's colours ----------
export const CLOCK_PX = { w: 900, h: 470 };
/** The slice's colours, as the smoke shader draws them (world.ts): clear, amber as visibility falls, wine
 * under the limit. */
export const RAMP = { amber: "#ffa040", wine: "#f0285a" };
export function drawClock(id: FireId, t: number, out: number, total: number, scale: { max: number; limit: number }) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, `Run ${id}`, 48, 84, font(800, 54), L.text);
    txt(ctx, "FDS time", w - 48, 80, font(700, 52), L.text, "right");
    txt(ctx, `${Math.floor(t)} s`, 48, 214, font(800, 110), L.amber);
    txt(ctx, `${out} of ${total} out`, w - 48, 212, font(800, 54), out === total ? L.lime : L.text, "right");
    // the key: what the colour on the floor is, from the stored run, and the lab's own limit on it
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 254, w - 80, 2);
    txt(ctx, "Visibility at 2 m", 48, 320, font(800, 50), L.text);
    const x0 = 48;
    const x1 = w - 48;
    const y = 352;
    const X = (v: number) => x0 + (1 - v / scale.max) * (x1 - x0);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    const lim = 1 - scale.limit / scale.max;
    g.addColorStop(0, "rgba(255,160,64,0.06)");
    g.addColorStop(Math.max(0, lim - 0.01), RAMP.amber);
    g.addColorStop(Math.min(1, lim + 0.01), RAMP.wine);
    g.addColorStop(1, RAMP.wine);
    ctx.fillStyle = g;
    ctx.fillRect(x0, y, x1 - x0, 26);
    ctx.strokeStyle = "rgba(243,230,210,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, y, x1 - x0, 26);
    // the limit's mark, a tick down from the bar
    ctx.fillStyle = L.text;
    ctx.fillRect(X(scale.limit) - 2, y - 6, 4, 46);
    txt(ctx, `${scale.max} m`, x0, y + 92, font(700, 50), L.text);
    txt(ctx, `${scale.limit} m limit`, X(scale.limit), y + 92, font(800, 50), L.text, "center");
    txt(ctx, "0 m", x1, y + 92, font(700, 50), L.text, "right");
  };
}

// ---------- words above the smoke: an exit, the point that sets the time available ----------
/** A word on a dark plate of its own, so it reads over any colour of the smoke. */
export const LABEL_H = 96;
export function labelWidth(s: string) {
  // the plate as wide as its word at 50 px, and a margin (measured once, by a canvas, at build time)
  const c = document.createElement("canvas").getContext("2d")!;
  c.font = font(800, 50);
  return Math.ceil(c.measureText(s).width + 48);
}
export function drawLabel(s: string, tone: string) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(8,6,8,0.92)";
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, 18);
    ctx.fill();
    ctx.strokeStyle = tone;
    ctx.lineWidth = 3;
    ctx.stroke();
    txt(ctx, s, w / 2, h / 2 + 18, font(800, 50), tone, "center");
  };
}

// ---------- Out: the time available against the time needed, as the lab draws it ----------
export const OUT_PX = { w: 1800, h: 820 };
export const OUT_TALL_PX = { w: 1000, h: 1180 };
export function drawOut(id: FireId, f: Figures, tall: boolean) {
  return tall ? drawOutTall(id, f) : drawOutWide(id, f);
}
/** On a phone: the same line, narrower, its parts named under it. */
function drawOutTall(id: FireId, f: Figures) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, id, 52, 100, font(800, 64), L.text);
    const case_ = f.sensitivity ? `${f.closed.join(", ")} closed` : "Every exit open";
    txt(ctx, case_, w - 52, 96, font(700, 40), L.muted, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 132, w - 88, 2);
    const x0 = 52;
    const x1 = w - 52;
    const T = 250;
    const X = (t: number) => x0 + (t / T) * (x1 - x0);
    const y = 300;
    const bh = 80;
    let t = 0;
    const parts: [string, number, boolean][] = [
      ["Detection", f.detection, false],
      ["Pre-movement", f.premovement, false],
      ["Travel", f.travel, true],
    ];
    for (const [, d, travel] of parts) {
      const a = X(t);
      const b = X(t + d);
      ctx.fillStyle = travel ? "rgba(255,197,126,0.85)" : "rgba(243,230,210,0.22)";
      ctx.fillRect(a, y, b - a, bh);
      ctx.strokeStyle = travel ? L.amber : "rgba(243,230,210,0.85)";
      ctx.lineWidth = 3;
      ctx.strokeRect(a, y, b - a, bh);
      t += d;
    }
    const ax = X(f.aset);
    ctx.strokeStyle = L.wine;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ax, 200);
    ctx.lineTo(ax, y + bh + 30);
    ctx.stroke();
    txt(ctx, `ASET ${f.aset} s`, Math.min(ax + 12, w - 300), 236, font(800, 44), L.wine);
    ctx.fillStyle = "rgba(255,95,126,0.3)";
    ctx.fillRect(ax, y + bh + 14, X(f.rset) - ax, 22);
    // the parts, named under the line
    let yy = y + bh + 110;
    for (const [name, d] of parts) {
      txt(ctx, name, 52, yy, font(800, 46), L.text);
      txt(ctx, `${Math.round(d)} s`, w - 52, yy, font(800, 46), L.text, "right");
      yy += 66;
    }
    txt(ctx, "RSET, time needed", 52, yy, font(800, 46), L.text);
    txt(ctx, `${f.rset} s`, w - 52, yy, font(800, 46), L.text, "right");
    yy += 66;
    txt(ctx, `ASET, ${f.asetAt.quantity} at ${f.asetAt.point}`, 52, yy, font(800, 46), L.wine);
    txt(ctx, `${f.aset} s`, w - 52, yy, font(800, 46), L.wine, "right");
    yy += 92;
    wrap(ctx, `RSET is ${-f.gap} s after ASET.`, font(800, 54), w - 104).forEach((l, k) => txt(ctx, l, 52, yy + k * 66, font(800, 54), L.wine));
  };
}
function drawOutWide(id: FireId, f: Figures) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const case_ = f.sensitivity ? `${f.closed.join(", ")} closed` : "every exit open";
    txt(ctx, `${id}, ${case_}`, 60, 96, font(800, 56), L.text);
    if (f.sensitivity) tagPill(ctx, "sensitivity case", w - 60, 46, L.amber, 34);
    ctx.fillStyle = L.faint;
    ctx.fillRect(52, 130, w - 104, 2);
    // the scale: 0 to 250 s
    const x0 = 60;
    const x1 = w - 60;
    const T = 250;
    const X = (t: number) => x0 + (t / T) * (x1 - x0);
    const y = 330;
    const bh = 84;
    const parts: [string, number, string, boolean][] = [
      ["Detection", f.detection, "rgba(243,230,210,0.85)", true],
      ["Pre-movement", f.premovement, "rgba(243,230,210,0.85)", false],
      ["Travel", f.travel, L.amber, true],
    ];
    let t = 0;
    for (const [name, d, color, filled] of parts) {
      const a = X(t);
      const b = X(t + d);
      if (filled) {
        ctx.fillStyle = color === L.amber ? "rgba(255,197,126,0.85)" : "rgba(243,230,210,0.22)";
        ctx.fillRect(a, y, b - a, bh);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(a, y, b - a, bh);
      txt(ctx, name, a + 14, y - 22, font(800, 38), L.text);
      txt(ctx, `${Math.round(d)} s`, a + 14, y + 58, font(800, 40), color === L.amber ? "#000" : L.text);
      t += d;
    }
    // RSET at the bar's end; ASET, a wine line; the stretch where the time needed runs past it, wine
    const rx = X(f.rset);
    const ax = X(f.aset);
    ctx.fillStyle = "rgba(255,95,126,0.22)";
    ctx.fillRect(ax, y + bh + 26, rx - ax, 26);
    ctx.strokeStyle = L.wine;
    ctx.lineWidth = 4;
    // the line breaks round the row of the parts' names, so it crosses none of them
    ctx.beginPath();
    ctx.moveTo(ax, 170);
    ctx.lineTo(ax, y - 64);
    ctx.moveTo(ax, y - 6);
    ctx.lineTo(ax, y + bh + 70);
    ctx.stroke();
    txt(ctx, `ASET ${f.aset} s`, ax + 14, 208, font(800, 42), L.wine);
    txt(ctx, `RSET ${f.rset} s`, rx + 16, y + 58, font(800, 42), L.text);
    // the axis
    ctx.fillStyle = L.faint;
    ctx.fillRect(x0, y + bh + 96, x1 - x0, 2);
    for (let s = 0; s <= T; s += 50) txt(ctx, `${s}`, X(s), y + bh + 140, font(700, 34), L.muted, "center");
    txt(ctx, "seconds from ignition", x1, y + bh + 190, font(700, 34), L.muted, "right");
    // the lab's own sentence, in wine: the time needed runs past the time available
    const words = `RSET (${f.rset} s) is ${-f.gap} s after ASET (${f.aset} s, visibility at ${f.asetAt.point}).`;
    txt(ctx, words, 60, h - 60, font(800, 46), L.wine);
  };
}
