// The /in-action calculator scene's numbers are the real tool's: lib/in-action/radiation.ts is a port of
// Emberline's parallel radiant heat calculator (src/emberline/calc/radiation.py, `parallel` and the
// report's sentence of `parallel_register`). This test holds it to what the Python engine returned for
// twelve input sets (tests/fixtures/radiation-parallel.json; its header has the command that made it).
// The port may differ by no more than the tool's own rounding: the figures the tool shows (q to 0.1,
// φ to 0.0001, the separation that meets the criterion rounded up to 0.01 m, the working to six
// significant figures) must read the same, and so must every line of the working and the sentence.
//   node --experimental-strip-types --test tests/radiation-port.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fixed, parallel, registerSentence, sig } from "../lib/in-action/radiation.ts";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/radiation-parallel.json", import.meta.url), "utf8"));

test("the fixture has twelve input sets from the engine", () => {
  assert.equal(fixture.cases.length, 12);
  assert.match(fixture.header, /radiation-fixture\.py/);
});

for (const [n, c] of fixture.cases.entries()) {
  const i = c.inputs;
  test(`case ${n + 1}: ${i.width} x ${i.height} m at ${i.separation} m, ${i.temperature_c} C, ε ${i.emissivity}, ${i.criterion} kW/m²`, () => {
    const r = parallel(i.width, i.height, i.separation, { temperatureC: i.temperature_c, emissivity: i.emissivity, criterion: i.criterion });
    assert.equal(fixed(r.flux, 1), fixed(c.flux, 1), "q as the tool shows it");
    assert.equal(fixed(r.viewFactor, 4), fixed(c.view_factor, 4), "φ as the tool shows it");
    assert.equal(r.meets, c.meets, "the check");
    assert.equal(r.separationForCriterionRounded, c.separation_for_criterion_rounded, "c_crit, rounded up to 0.01 m");
    assert.equal(r.steps.length, c.steps.length, "the working's lines");
    r.steps.forEach((s, k) => {
      const e = c.steps[k];
      assert.equal(s.label, e.label);
      assert.equal(s.symbol, e.symbol);
      assert.equal(s.expression, e.expression, `the expression of "${e.label}"`);
      assert.equal(s.unit, e.unit);
      assert.equal(typeof e.value === "number" ? sig(s.value) : s.value, typeof e.value === "number" ? sig(e.value) : e.value, `the value of "${e.label}"`);
    });
  });
}

for (const g of fixture.register) {
  test(`the report's sentence with S2 at ${g.s2_separation} m`, () => {
    const rows = [
      { ref: "S1", width: 2.2, height: 1.0, separation: 4.56 },
      { ref: "S2", width: 3.5, height: 1.1, separation: g.s2_separation },
    ];
    assert.equal(registerSentence(rows, { temperatureC: 860, emissivity: 0.9, criterion: 20 }), g.conclusion);
  });
}
