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
