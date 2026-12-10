// Scene "Every number shows its working": everything drawn on a canvas. Light on dark on the panes of
// glass (the inputs, the working, the check, the two walls); ink on paper for the report at Out. Every
// figure is the calculator page's own example or the port's sum of it (lib/in-action/radiation.ts).
import { fire, s1, s2, sill } from "@/lib/in-action/calc";
import { fluxAt, emittedFlux, g, parallel, registerSentence, short, sig, type ParallelResult } from "@/lib/in-action/radiation";
import { C, serif } from "../../kit";
import type { Ctx } from "../../kit";
import { L, font, tagPill, txt, wrap } from "../common";

type Pt = { x: number; y: number };

// ---------- the Thermal scale, the real tool's own (ui.js THERMAL_STOPS) ----------
const STOPS: [number, number[]][] = [
  [0, [0x2b, 0x2d, 0x7c]],
  [0.2, [0x1f, 0x78, 0xb4]],
  [0.42, [0x22, 0xa3, 0x9f]],
  [0.66, [0xf4, 0xc4, 0x30]],
  [0.84, [0xf2, 0x6b, 0x21]],
  [1, [0xd7, 0x26, 0x3d]],
];
export function thermal(t: number): number[] {
  const x = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  for (let k = 1; k < STOPS.length; k++) {
    const [t1, c1] = STOPS[k];
    if (x <= t1) {
      const [t0, c0] = STOPS[k - 1];
      const f = (x - t0) / (t1 - t0 || 1);
      return c0.map((v, i) => Math.round(v + (c1[i] - v) * f));
    }
  }
  return STOPS[STOPS.length - 1][1];
}
/** The tool's mapping: the criterion sits at 0.84 on the scale. */
const toThermal = (q: number) => q / (fire.criterion / 0.84);

// ---------- the inputs: six figures of light ----------
export const INPUT_PX = { w: 820, h: 1180 };
export type InputKey = "b" | "a" | "c" | "T" | "eps" | "crit";
const inputRows: { key: InputKey; label: string; value: (c: number) => string }[] = [
  { key: "b", label: "Width of the opening, b", value: () => `${short(s2.width)} m` },
  { key: "a", label: "Height of the opening, a", value: () => `${short(s2.height)} m` },
  { key: "c", label: "Separation, c", value: (c) => `${c.toFixed(2)} m` },
  { key: "T", label: "Temperature, T", value: () => `${fire.temperatureC} °C` },
  { key: "eps", label: "Emissivity, ε", value: () => `${fire.emissivity}` },
  { key: "crit", label: "Criterion, q crit", value: () => `${fire.criterion} kW/m²` },
];
const inputY = (i: number) => 230 + i * 158;
/** Where a thread leaves each figure: the pane's right edge, on the figure's line. */
export const inputAnchors = Object.fromEntries(inputRows.map((r, i) => [r.key, { x: INPUT_PX.w, y: inputY(i) + 40 }])) as Record<InputKey, Pt>;
export function drawInputs(c: number) {
  return (ctx: Ctx, w: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, INPUT_PX.h);
    txt(ctx, "Inputs", 48, 96, font(800, 58), L.text);
    txt(ctx, `Opening ${s2.ref}`, w - 48, 92, font(700, 48), L.text, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 128, w - 80, 2);
    inputRows.forEach((r, i) => {
      const y = inputY(i);
      // 54 px: 14 px or more where the pane stands aside on a laptop
      txt(ctx, r.label, 48, y, font(700, 54), L.muted);
      txt(ctx, r.value(c), 48, y + 80, font(800, 62), L.amber);
    });
  };
}

// ---------- the working: the tool's nine lines, in its order ----------
export const WORK_PX = { w: 1160, h: 1560 };
const LABEL_F = font(700, 42);
const EXPR_F = font(700, 42);
const VALUE_F = font(800, 46);
/** Which inputs each line of the working uses (a thread ties them). */
export const uses: InputKey[][] = [["T"], ["eps"], ["a", "c"], ["b", "c"], [], [], [], ["crit"], ["crit"]];
/** Where each line's thread arrives: the pane's left edge, on its label. Filled as the pane is drawn. */
export const workAnchors: Pt[] = uses.map(() => ({ x: 0, y: 0 }));
const valueOf = (v: number | string | null, unit: string) => {
  if (typeof v === "string") return v;
  if (v === null) return "–";
  return unit && unit !== "-" ? `${sig(v)} ${unit}` : sig(v);
};
/** shown: how many lines are written (0 to 9); r: the sums for your wall where it is now. */
export function drawWorking(r: ParallelResult, shown: number, title = "Working") {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, title, 52, 96, font(800, 58), L.text);
    txt(ctx, `for ${s2.ref}`, w - 52, 92, font(700, 42), L.muted, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(44, 128, w - 88, 2);
    let y = 200;
    r.steps.forEach((s, i) => {
      workAnchors[i] = { x: 0, y: y - 14 };
      const lines = wrap(ctx, s.expression, EXPR_F, w - 104);
      const check = i === 7;
      const ok = r.meets;
      // a long label goes onto two lines rather than under its value
      ctx.font = VALUE_F;
      const room = w - 104 - (check ? 200 : ctx.measureText(valueOf(s.value, s.unit)).width) - 28;
      const heads = wrap(ctx, s.label, LABEL_F, room);
      y += (heads.length - 1) * 48;
      if (i < shown) {
        heads.forEach((head, k) => txt(ctx, head, 52, y - (heads.length - 1 - k) * 48, LABEL_F, L.muted));
        if (check) tagPill(ctx, ok ? "meets" : "exceeds", w - 52, y - 50, ok ? L.lime : "#ff8aa0", 46);
        else txt(ctx, valueOf(s.value, s.unit), w - 52, y, VALUE_F, i === 6 ? (ok ? L.lime : L.wine) : L.amber, "right");
        lines.forEach((line, k) => txt(ctx, line, 52, y + 56 + k * 52, EXPR_F, check ? (ok ? L.lime : L.wine) : L.text));
      }
      y += 56 + lines.length * 52 + 34;
    });
  };
}

// ---------- the check: your wall, where it is now ----------
export const CHECK_PX = { w: 1000, h: 640 };
export function drawCheck(r: ParallelResult, c: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "Your wall", 48, 92, font(800, 56), L.text);
    txt(ctx, `Opening ${s2.ref}`, w - 48, 88, font(700, 48), L.text, "right");
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 124, w - 80, 2);
    txt(ctx, "Separation, c", 48, 200, font(700, 48), L.muted);
    txt(ctx, `${c.toFixed(2)} m`, 48, 280, font(800, 72), L.amber);
    txt(ctx, "Received flux, q", 520, 200, font(700, 48), L.muted);
    const ok = r.meets;
    txt(ctx, `${r.flux.toFixed(1)} kW/m²`, 520, 280, font(800, 72), ok ? L.lime : L.wine);
    ctx.fillStyle = L.faint;
    ctx.fillRect(40, 340, w - 80, 2);
    const line = `q ${ok ? "≤" : ">"} ${g(fire.criterion)} kW/m²`;
    txt(ctx, line, 48, 430, font(800, 56), ok ? L.lime : L.wine);
    // inside the pane, off its rim's glow
    tagPill(ctx, ok ? "meets" : "exceeds", w - 90, 372, ok ? L.lime : "#ff8aa0", 46);
    txt(ctx, `Meets from ${(r.separationForCriterionRounded ?? 0).toFixed(2)} m`, 48, 540, font(700, 48), L.muted);
  };
}

// ---------- the two walls ----------
/** Your wall, as the tool's heat map draws it: the length and height of parallel_field's own default for
 * this opening (b + 2 max(c, 2 m) long at the page's separation, up to sill + a + max(1 m, a/2)). */
export const WALL = { length: 8, height: sill + s2.height + Math.max(1, s2.height / 2) };
export const WALL_PX = { w: 768, h: Math.round((768 * WALL.height) / WALL.length) };
const GRID = { nx: 192, nz: Math.round((192 * WALL.height) / WALL.length) };
/** The heat map: the flux at each point of your wall on the Thermal scale, the criterion as a light line,
 * the opening's outline dashed where it faces. No words: the check says the figures. */
export function drawHeat(c: number) {
  const E = emittedFlux(fire.temperatureC, fire.emissivity);
  return (ctx: Ctx, w: number, h: number) => {
    const { nx, nz } = GRID;
    const q: number[] = new Array(nx * nz);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = -WALL.length / 2 + ((i + 0.5) / nx) * WALL.length;
        const z = WALL.height - ((j + 0.5) / nz) * WALL.height;
        q[j * nx + i] = fluxAt(x, z, s2.width, s2.height, sill, c, E);
      }
    const off = document.createElement("canvas");
    off.width = nx;
    off.height = nz;
    const o = off.getContext("2d")!;
    const img = o.createImageData(nx, nz);
    for (let k = 0; k < nx * nz; k++) {
      const [r, gg, b] = thermal(toThermal(q[k]));
      // light on dark glass: the colour as light, a little under full so the rim stays the brightest
      img.data[k * 4] = r * 0.9;
      img.data[k * 4 + 1] = gg * 0.9;
      img.data[k * 4 + 2] = b * 0.9;
      img.data[k * 4 + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, w, h);
    // the criterion: where the flux crosses it, a light line
    ctx.fillStyle = "#fbf7ef";
    const cw = w / nx;
    const ch = h / nz;
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = q[j * nx + i] > fire.criterion;
        const right = i + 1 < nx && q[j * nx + i + 1] > fire.criterion !== a;
        const down = j + 1 < nz && q[(j + 1) * nx + i] > fire.criterion !== a;
        if (right || down) ctx.fillRect(i * cw + cw / 2 - 1.5, j * ch + ch / 2 - 1.5, 3, 3);
      }
    // the opening opposite, dashed
    const X = (x: number) => ((x + WALL.length / 2) / WALL.length) * w;
    const Z = (z: number) => (1 - z / WALL.height) * h;
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "rgba(251,247,239,0.7)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(X(-s2.width / 2), Z(sill + s2.height), X(s2.width / 2) - X(-s2.width / 2), Z(sill) - Z(sill + s2.height));
    ctx.restore();
  };
}

/** The opening's wall: dark, with the opening glowing at the top of the Thermal scale. */
export const EMIT = { length: 8, height: 3.2 };
export const EMIT_PX = { w: 768, h: Math.round((768 * EMIT.height) / EMIT.length) };
export function drawEmitter(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const X = (x: number) => ((x + EMIT.length / 2) / EMIT.length) * w;
  const Z = (z: number) => (1 - z / EMIT.height) * h;
  const x0 = X(-s2.width / 2);
  const x1 = X(s2.width / 2);
  const y0 = Z(sill + s2.height);
  const y1 = Z(sill);
  const grd = ctx.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 10, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.7);
  grd.addColorStop(0, "#ffb070");
  grd.addColorStop(0.5, "#f26b21");
  grd.addColorStop(1, "#d7263d");
  ctx.fillStyle = grd;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // the wall's courses, faint
  ctx.strokeStyle = "rgba(243,230,210,0.10)";
  ctx.lineWidth = 2;
  for (let z = 0.4; z < EMIT.height; z += 0.4) {
    ctx.beginPath();
    ctx.moveTo(0, Z(z));
    ctx.lineTo(w, Z(z));
    ctx.stroke();
  }
}

// ---------- the report, as paper: the tool's table and sentence ----------
export const PAPER_PX = { w: 1040, h: 1000 };
/** The table and the sentence for the page's two openings, with S2 where the visitor left your wall. */
export function drawReport(c: number) {
  return (ctx: Ctx, w: number, h: number) => {
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, w, h);
    txt(ctx, "For your report", 56, 104, serif(66), C.ink);
    ctx.fillStyle = C.line;
    ctx.fillRect(50, 136, w - 100, 3);
    const rows = [s1, { ...s2, separation: c }].map((o) => ({ ...o, r: parallel(o.width, o.height, o.separation, fire) }));
    const cols = [56, 150, 470, 660, 790];
    const head = font(800, 34);
    ["Ref.", "Opening", "b × a (m)", "c (m)", "q (kW/m²)"].forEach((s, i) => txt(ctx, s, cols[i], 200, head, C.ink));
    ctx.fillStyle = C.line;
    ctx.fillRect(50, 224, w - 100, 2);
    let y = 286;
    const cell = font(700, 36);
    rows.forEach((o) => {
      const desc = wrap(ctx, o.description, cell, 290);
      txt(ctx, o.ref, cols[0], y, font(800, 36), C.ink);
      desc.forEach((d, k) => txt(ctx, d, cols[1], y + k * 46, cell, C.ink));
      txt(ctx, `${short(o.width)} × ${short(o.height)}`, cols[2], y, cell, C.ink);
      txt(ctx, o.separation.toFixed(2), cols[3], y, cell, C.ink);
      txt(ctx, o.r.flux.toFixed(1), cols[4], y, font(800, 36), C.ink);
      const res = `${o.r.meets ? "Meets" : "Exceeds"} ${g(fire.criterion)} kW/m²`;
      txt(ctx, res, cols[2], y + 46, font(800, 34), o.r.meets ? "#2f450b" : C.wine);
      y += Math.max(desc.length, 2) * 46 + 40;
      ctx.fillStyle = C.line;
      ctx.fillRect(50, y - 40, w - 100, 2);
    });
    const sentence = registerSentence(
      rows.map((o) => ({ ref: o.ref, width: o.width, height: o.height, separation: o.separation })),
      fire,
    );
    y += 30;
    wrap(ctx, sentence, font(700, 38), w - 112).forEach((line, k) => txt(ctx, line, 56, y + k * 52, font(700, 38), C.inkDeep));
    txt(ctx, "Example values from the calculator page", 56, h - 56, font(800, 36), C.ink);
  };
}
