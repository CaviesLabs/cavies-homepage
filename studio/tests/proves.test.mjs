import assert from "node:assert/strict";
import test from "node:test";
import "./ts-hooks.mjs";

// Every entry on /work (the case studies, the past collaborations and the films) carries one line that
// says what it proves: it begins "We can", it is at most 110 characters, it holds no em-dash and no digit,
// and no two are the same.
// lib/work.ts stops the build on the same rules; this reads the data the page reads.
const { workEntries, provesMaxLength } = await import("../lib/work.ts");
const { allProjects } = await import("../lib/projects.ts");
const { workflowFilms } = await import("../lib/workflow-demo.ts");

test("every piece on /work has a proves line", () => {
  assert.equal(workEntries.length, allProjects.length + workflowFilms.length);
  for (const e of workEntries) assert.equal(typeof e.proves, "string", `${e.name} has a line`);
});

test('each line begins "We can" and is at most 110 characters', () => {
  assert.equal(provesMaxLength, 110);
  for (const e of workEntries) {
    assert.ok(e.proves.startsWith("We can "), `${e.name}: ${e.proves}`);
    assert.ok(e.proves.length <= 110, `${e.name}: ${e.proves.length} characters`);
    assert.ok(!e.proves.includes("\u2014"), `${e.name}: no em-dash`);
    assert.ok(!/\d/.test(e.proves), `${e.name}: no digit`);
  }
});

test("no two lines are the same", () => {
  const lines = workEntries.map((e) => e.proves);
  assert.equal(new Set(lines).size, lines.length);
});
