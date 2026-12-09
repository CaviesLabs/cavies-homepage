// The services layout scene's plan (components/in-action/scenes/layout/textures.ts) is drawn by code, so every
// word's box and every line on it are known. This draws the plan again at every state the scene can show, for
// each answer (none yet, move the head, keep it with a note) and as the head slides, and holds it to one rule:
// no word touches another word, no line or shape runs through a word, and nothing is drawn over a word.
// The phone's two parts of the plan (its crop and its inset) are held to the same rule.
//   node --experimental-strip-types --test tests/in-action-plan.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import "./ts-hooks.mjs";
import { Replay } from "./canvas-replay.mjs";

const { drawSheet, drawInset, SHEET_PX, INSET_PX, CROP, CROP_PX, sheetKey } = await import("../components/in-action/scenes/layout/textures.ts");
const { heads, followed, movedTo } = await import("../lib/in-action/layout.ts");

/** Every sheet state the scene draws, as world.ts works it out from p, for one answer and one place of S-06. */
function states() {
  const seen = new Map();
  const at = heads[followed].x;
  const places = { none: [at], keep: [at], move: [at, 6.7, 6.9, 7.1, movedTo] };
  for (const answer of ["none", "move", "keep"])
    for (const s6x of places[answer])
      for (let p = 1; p <= 4.6; p += 0.005) {
        const st = {
          placed: p < 1.15 ? 0 : Math.min(heads.length, Math.floor(((p - 1.15) / 0.6) * heads.length * 2) / 2),
          setOut: p < 2.1,
          checked: p < 2.15 ? 0 : Math.round(Math.min(1, Math.max(0, (p - 2.15) / 0.65)) * 30) / 30,
          answer,
          s6x,
        };
        seen.set(sheetKey(st), st);
      }
  return [...seen.values()];
}

const all = states();

test("the plan's states are many", () => {
  assert.ok(all.length > 60, `${all.length} states`);
});

for (const [name, draw, size] of [
  ["the plan", (st) => drawSheet(st), SHEET_PX],
  ["the phone's inset", (st) => drawInset(st), INSET_PX],
  ["the phone's crop", (st) => drawInset(st, CROP), CROP_PX],
]) {
  test(`${name}: no word touches a word, a line or a shape, at every step and with either answer`, () => {
    const faults = [];
    for (const st of all) {
      const ctx = new Replay(size.w, size.h);
      draw(st)(ctx, size.w, size.h);
      for (const line of ctx.report()) faults.push(`[placed ${st.placed}, set-out ${st.setOut}, checked ${st.checked.toFixed(2)}, ${st.answer}, S-06 at ${st.s6x}] ${line}`);
    }
    const unique = [...new Set(faults.map((f) => f.replace(/^\[[^\]]*\] /, "")))];
    assert.equal(faults.length, 0, `${faults.length} faults in ${all.length} states; the distinct ones:\n${unique.join("\n")}\nfirst: ${faults[0]}`);
  });
}

// At Your step on a phone, the inset is the only part of the plan in view. With "keep" its words say a note
// is on the drawing, so the note is in the inset, whole (a word not wholly inside is left out of it).
test("the phone's inset: with keep, the note for the engineer is in it, whole", () => {
  const st = { placed: heads.length, setOut: false, checked: 1, answer: "keep", s6x: heads[followed].x };
  const ctx = new Replay(INSET_PX.w, INSET_PX.h);
  drawInset(st)(ctx, INSET_PX.w, INSET_PX.h);
  const note = ctx.words.filter((w) => /^N1/.test(w.s));
  assert.ok(note.length > 0, `no note in the inset; its words: ${ctx.words.map((w) => w.s).join(" | ")}`);
  for (const w of note) assert.ok(w.box[0] >= 0 && w.box[1] >= 0 && w.box[2] <= INSET_PX.w && w.box[3] <= INSET_PX.h, `"${w.s}" is cut by the inset's edge`);
});

// The title block's cells: each word keeps the cell's own margin, 24 px from its left line, from its right
// line too (the right ones end at the margin by alignment).
test("the title block: every word keeps its cell's margin", () => {
  const ctx = new Replay(SHEET_PX.w, SHEET_PX.h);
  drawSheet({ placed: 0, setOut: true, checked: 0, answer: "none", s6x: heads[followed].x })(ctx, SHEET_PX.w, SHEET_PX.h);
  const tx = SHEET_PX.w - 1000;
  const ty = SHEET_PX.h - 290;
  const cells = [0, 1].flatMap((r) => [0, 1].map((c) => [tx + c * 480, ty + r * 125, tx + (c + 1) * 480, ty + (r + 1) * 125]));
  const faults = [];
  for (const w of ctx.words) {
    const cell = cells.find((c) => w.box[0] >= c[0] - 2 && w.box[2] <= c[2] + 40 && w.box[1] >= c[1] - 2 && w.box[3] <= c[3] + 2);
    if (!cell) continue;
    const left = w.box[0] - cell[0];
    const right = cell[2] - w.box[2];
    if (left < 22 || right < 22) faults.push(`"${w.s}": ${Math.round(left)} px from its cell's left line, ${Math.round(right)} px from its right`);
  }
  assert.deepEqual(faults, []);
});

// The lab's floor at its first steps: each measuring point's name sits clear of every wall (P2's sat on the
// south-east corner).
test("the lab's floor: each measuring point's name is clear of the walls", async () => {
  const { drawFloor, FLOOR_PX, floorData } = await import("../components/in-action/scenes/lab/textures.ts");
  const K = FLOOR_PX.w / floorData.size[0];
  const wall = (r) => [r[0] * K, FLOOR_PX.h - r[3] * K, r[2] * K, FLOOR_PX.h - r[1] * K];
  const faults = [];
  for (const [marks, picked] of [[false, null], [true, null], [true, "FS1"], [true, "FS2"]]) {
    const ctx = new Replay(FLOOR_PX.w, FLOOR_PX.h);
    drawFloor(marks, picked)(ctx, FLOOR_PX.w, FLOOR_PX.h);
    for (const w of ctx.words.filter((x) => /^P\d$/.test(x.s)))
      for (const wl of floorData.walls) {
        const b = wall(wl.rect);
        const gap = Math.max(b[0] - w.box[2], w.box[0] - b[2], b[1] - w.box[3], w.box[1] - b[3]);
        if (gap < 12) faults.push(`${w.s} is ${Math.round(gap)} px from wall ${wl.id}`);
      }
  }
  assert.deepEqual([...new Set(faults)], []);
});

test("the playable scene: the demo's weight it shows is the file's own", async () => {
  const { statSync } = await import("node:fs");
  const { demo } = await import("../lib/in-action/playable.ts");
  const size = statSync(new URL(`../public${demo.file}`, import.meta.url)).size;
  assert.equal(size, demo.bytes, `the scene says ${demo.bytes} bytes; ${demo.file} is ${size}`);
});
