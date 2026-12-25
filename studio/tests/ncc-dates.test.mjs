// The data of the NCC 2025 dates page (lib/ncc-dates.ts): its rules hold, a broken row is caught, and a dated
// example on each side of every state's change gets the answer its source gives.
import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";

const { isQuestion, nccDates, optionLabel, optionOn, reportLine, sources, states, walk } = await import("../lib/ncc-dates.ts");
const { rowFaults } = await import("../lib/ncc-dates-check.ts");

const row = (code) => states.find((state) => state.code === code);
/** Walks a state with a day (for a question about a date) or the start of an option's words. */
function answer(code, ...given) {
  const picks = [];
  for (const entry of given) {
    const question = walk(row(code), picks).asked.at(-1).question;
    const pick = /^\d{4}-/.test(entry) ? optionOn(question, entry) : question.options.findIndex((option) => optionLabel(option).startsWith(entry));
    assert.ok(pick >= 0, `${code}: "${entry}" is an answer to "${question.ask}"`);
    picks.push(pick);
  }
  const { outcome } = walk(row(code), picks);
  assert.ok(outcome, `${code} ${given.join(", ")} has an answer`);
  return outcome;
}
/** Every way through a state's questions. */
function* ways(state, picks = []) {
  const { asked, outcome } = walk(state, picks);
  if (outcome) yield { picks, outcome, asked };
  else for (const k of asked.at(-1).question.options.keys()) yield* ways(state, [...picks, k]);
}
const all = states.flatMap((state) => [...ways(state)].map((way) => ({ state, ...way })));

test("the eight states and territories, each with a source and a date read on everything it says", () => {
  assert.deepEqual(states.map((state) => state.code), ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"]);
  assert.deepEqual(rowFaults(states, sources), []);
});

test("a row with no source, no date read, no reason or a gap in its days is a fault", () => {
  const broken = (change) => {
    const copy = structuredClone({ states, sources });
    change(copy);
    return rowFaults(copy.states, copy.sources).join("\n");
  };
  assert.match(broken((c) => (c.states[2].start.sources = [])), /QLD, the date: no source/);
  assert.match(broken((c) => delete c.sources.qldPage.read), /qldPage has no date read/);
  assert.match(broken((c) => (c.sources.qldPage.href = "https://example.com/ncc")), /qldPage is not a government address/);
  assert.match(broken((c) => delete c.states[1].start.why), /VIC, the date: not confirmed, with no reason/);
  assert.match(broken((c) => (c.states[1].start.status = "confirmed")), /VIC, the date: confirmed, but vicPage was read from an archive copy/);
  assert.match(broken((c) => (c.states[5].first.options[2].from = "2026-06-06")), /TAS: the days have a gap/);
  assert.match(rowFaults(states, sources, "2027-01-04").join("\n"), /nswPage was last read on 2026-12-26, before 2027-01-04/);
});

for (const [code, given, expected] of [
  ["NSW", ["A complying", "2025-07-28"], /^Depends/],
  ["NSW", ["A complying", "2025-07-29"], /^NCC 2022 Amendment 2$/],
  ["NSW", ["A complying", "2027-04-30"], /^NCC 2022 Amendment 2$/],
  ["NSW", ["A complying", "2027-05-01"], /^NCC 2025$/],
  ["NSW", ["A construction", "2027-04-30"], /^NCC 2022 Amendment 2$/],
  ["NSW", ["A construction", "2027-05-01"], /^NCC 2025$/],
  ["NSW", ["One of several"], /^Depends/],
  ["NSW", ["Remedial"], /^Depends/],
  ["VIC", ["No"], /^NCC 2025$/],
  ["VIC", ["Yes"], /^The edition in place when the project started/],
  ["VIC", ["It is hard"], /^Depends/],
  ["QLD", ["Already given"], /^NCC 2022$/],
  ["QLD", ["Applied for"], /^NCC 2022 can still be used$/],
  ["QLD", ["Not applied", "No"], /^NCC 2025$/],
  ["QLD", ["Not applied", "Yes"], /^Depends/],
  ["SA", ["Building", "All of it before 1 May 2027"], /^NCC 2022$/],
  ["SA", ["Building", "It runs across 1 May 2027"], /^Depends/],
  ["SA", ["Building", "All of it on or after 1 May 2027"], /^NCC 2025$/],
  ["SA", ["Plumbing", "All of it before 1 May 2026"], /^An edition before NCC 2025$/],
  ["SA", ["Plumbing", "All of it on or after 1 May 2026"], /^NCC 2025$/],
  ["WA", ["Most", "2026-04-30"], /^An edition before NCC 2025$/],
  ["WA", ["Most", "2026-05-01"], /^Either/],
  ["WA", ["Most", "2027-04-30"], /^Either/],
  ["WA", ["Most", "2027-05-01"], /^NCC 2025$/],
  ["WA", ["A new private swimming pool", "Yes"], /^Depends/],
  ["WA", ["A new private swimming pool", "No"], /^NCC 2025$/],
  ["WA", ["A school"], /^Depends/],
  ["TAS", ["2026-04-30"], /^An edition before NCC 2025$/],
  ["TAS", ["2026-05-01"], /^Depends/],
  ["TAS", ["2026-06-04"], /^Depends/],
  ["TAS", ["2026-06-05"], /^An edition before NCC 2025$/],
  ["TAS", ["2027-04-30"], /^An edition before NCC 2025$/],
  ["TAS", ["2027-05-01", "No"], /^NCC 2025$/],
  ["TAS", ["2027-05-01", "Yes"], /^Depends/],
  ["ACT", ["Yes"], /^Either/],
  ["ACT", ["No", "2026-04-30"], /^An edition before NCC 2025$/],
  ["ACT", ["No", "2026-05-01"], /^Either/],
  ["ACT", ["No", "2027-04-30"], /^Either/],
  ["ACT", ["No", "2027-05-01"], /^NCC 2025$/],
  ["NT", [], /^An edition before NCC 2025$/],
]) {
  test(`${code}, ${given.join(", ") || "no question"}: ${expected.source}`, () => assert.match(answer(code, ...given).answer, expected));
}

test("every way through is at most two questions, and its line to copy names the source and the day it was read", () => {
  assert.ok(all.length > 30);
  for (const { state, picks, outcome, asked } of all) {
    assert.ok(asked.length <= 2, state.code);
    const line = reportLine(state, picks);
    assert.ok(!line.includes("\n"), "one line");
    assert.ok(line.startsWith(`NCC edition, ${state.name}: ${outcome.answer}.`));
    for (const id of outcome.sources) assert.ok(line.includes(sources[id].href), `${state.code}: ${id}`);
    assert.match(line, /\(read \d+ [A-Z][a-z]+ 20\d\d/);
    assert.equal(/Not confirmed\.|Source could not be read\./.test(line), outcome.status !== "confirmed", line);
    assert.ok(!/undefined|\.\./.test(line), line);
  }
});

test("a rule that depends says who to ask", () => {
  for (const { outcome } of all) assert.equal(outcome.kind === "depends", outcome.answer === "Depends: ask your building surveyor or certifier");
});

test("the words give no verdict, no price and no count, and hold no em-dash", () => {
  const strings = [];
  const gather = (value) => {
    if (typeof value === "string") strings.push(value);
    else if (value && typeof value === "object") Object.values(value).forEach(gather);
  };
  // the sources' own titles are theirs, so they are left out
  gather({ nccDates, states });
  for (const words of strings) assert.doesNotMatch(words, /\bcompl(y|ies|iant|iance with)\b|\bapproved\b|\bsmall\b|\u2014|\$\d|\bcheapest|\bthe only\b|\busers\b/i, words);
  assert.ok(isQuestion(states[0].first));
  assert.ok(nccDates.description.length <= 160 && nccDates.title.length <= 65);
});
