// The data of the NCC 2025 dates page (lib/ncc-dates.ts): its rules hold, a broken row is caught, and a dated
// example on each side of every state's change gets the answer its source gives.
import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import test from "node:test";

const { isQuestion, nccDates, optionLabel, optionOn, reasonOf, reportLine, sources, states, statusOf, unread, walk } = await import("../lib/ncc-dates.ts");
const { quotes } = await import("../lib/ncc-dates-quotes.ts");
const { rowFaults, sourceFaults } = await import("../lib/ncc-dates-check.ts");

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
  assert.deepEqual(rowFaults({ states, sources, unread }), []);
  assert.deepEqual(sourceFaults({ sources, unread, quotes }), []);
});

/** The faults of the data after a change to a copy of it; `once` is what a public page also has to meet. */
const broken = (change, once) => {
  const data = structuredClone({ states, sources, unread, quotes });
  change(data);
  return [...rowFaults(data), ...sourceFaults(data, once)].join("\n");
};

test("a row with no source, no reason or a gap in its days is a fault", () => {
  assert.match(broken((c) => (c.states[2].start.sources = [])), /QLD, the date: no source/);
  assert.match(broken((c) => delete c.states[2].rule.gap), /QLD, the rule: not confirmed, with no reason/);
  assert.match(broken((c) => (c.states[1].start.status = "confirmed")), /VIC, the date: confirmed, but vicPage was read from an archive copy/);
  assert.match(broken((c) => (c.states[7].start = { ...c.states[7].start, status: "confirmed" })), /NT, the date: confirmed, but ntPage was not read/);
  assert.match(broken((c) => (c.states[5].first.options[2].from = "2026-06-06")), /TAS: the days have a gap/);
});

test("a source with no date read, or whose words were read on another day, is a fault", () => {
  assert.match(broken((c) => delete c.sources.qldPage.read), /qldPage has no date read/);
  assert.match(broken((c) => (c.sources.qldPage.href = "https://example.com/ncc")), /qldPage is not a government address/);
  assert.match(broken((c) => delete c.quotes.qldPage), /qldPage has no words quoted from it/);
  // a new date alone does not pass for a new reading
  assert.match(broken((c) => (c.sources.qldPage.read = "2027-01-05")), /qldPage has the date read 2027-01-05, but its words were read on 2026-12-26/);
});

test("a public page needs every source opened on or after the day, or allowed by name with a reason", () => {
  const readFrom = "2027-01-04";
  const reread = (c, day = "2027-01-05") => {
    for (const id of Object.keys(c.sources)) [c.sources[id].read, c.quotes[id].on] = [day, day];
    for (const id of Object.keys(c.unread)) c.unread[id].tried = day;
  };
  const names = [...Object.keys(sources).filter((id) => sources[id].copy), ...Object.keys(unread)];
  const allow = Object.fromEntries(names.map((id) => [id, "it refused the studio browser too"]));

  const early = broken((c) => reread(c, "2027-01-03"), { readFrom, mayStayUnopened: allow }).split("\n");
  assert.equal(early.length, Object.keys(sources).length + Object.keys(unread).length);
  for (const fault of early) assert.match(fault, /was last read on 2027-01-03, before 2027-01-04/);

  const still = broken((c) => reread(c), { readFrom, mayStayUnopened: {} }).split("\n");
  assert.deepEqual(still.map((fault) => fault.split(" ")[0]), names);
  for (const fault of still) assert.match(fault, /is still (an archive copy|unread)$/);

  assert.equal(broken((c) => reread(c), { readFrom, mayStayUnopened: allow }), "");
  assert.match(broken((c) => reread(c), { readFrom, mayStayUnopened: { ...allow, abcb: " " } }), /abcb may stay unopened, with no reason/);
  assert.match(broken((c) => reread(c), { readFrom, mayStayUnopened: { ...allow, qldPage: "x" } }), /qldPage may stay unopened, but it was opened/);
});

test("the reason is made from how each page was read, not from a fixed sentence", () => {
  const vic = states[1].start;
  assert.match(reasonOf(vic), /We could not open Victoria's page on 26 December 2026, and read a copy saved on 20 August 2026\. That page was last updated on 7 April 2026, before NCC 2025 started\./);
  assert.match(reasonOf(answer("SA", "Building", "It runs")), /We could not open South Australia's page on 26 December 2026, and read a copy saved on 2 March 2026, before NCC 2025 started\./);
  assert.match(reasonOf(answer("TAS", "2026-06-05")), /We could not open Tasmania's own page on 26 December 2026, and found no copy\./);
  const [saved, day] = [sources.vicPage.copy, sources.vicPage.read];
  try {
    delete sources.vicPage.copy;
    assert.doesNotMatch(reasonOf(vic), /Victoria's page/, "opened: nothing left to say about it");
    Object.assign(sources.vicPage, { copy: saved, read: "2027-01-05" });
    assert.match(reasonOf(vic), /Victoria's page on 5 January 2027/);
  } finally {
    Object.assign(sources.vicPage, { copy: saved, read: day });
  }
});

for (const [code, given, expected] of [
  ["NSW", ["A complying", "2025-07-28"], /^Depends/],
  ["NSW", ["A complying", "2025-07-29"], /^NCC 2022 Amendment 2$/],
  ["NSW", ["A complying", "2027-04-30"], /^NCC 2022 Amendment 2$/],
  ["NSW", ["A complying", "2027-05-01"], /^NCC 2025$/],
  ["NSW", ["A construction", "2027-04-30"], /^NCC 2022 Amendment 2, for most applications$/],
  ["NSW", ["A construction", "2027-05-01"], /^NCC 2025$/],
  ["NSW", ["One of several"], /^Depends/],
  ["NSW", ["Remedial"], /^Depends/],
  ["VIC", ["No"], /^NCC 2025$/],
  ["VIC", ["Yes"], /^The edition in place when the project started/],
  ["VIC", ["It is hard"], /^Depends/],
  ["QLD", ["Already given"], /^The edition it was approved under can still be used$/],
  ["QLD", ["Applied for"], /^NCC 2022 can still be used$/],
  ["QLD", ["Not applied", "No"], /^NCC 2025$/],
  ["QLD", ["Not applied", "Yes"], /^Depends/],
  ["SA", ["Building", "All of it before 1 May 2027"], /^An edition before NCC 2025$/],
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
  ["TAS", ["2026-06-05"], /^Depends/],
  ["TAS", ["2027-04-30"], /^Depends/],
  ["TAS", ["2027-05-01", "No"], /^NCC 2025$/],
  ["TAS", ["2027-05-01", "Yes"], /^Depends/],
  ["ACT", ["2026-04-30"], /^An edition before NCC 2025$/],
  ["ACT", ["2026-05-01"], /^Either/],
  ["ACT", ["2027-04-30"], /^Either/],
  ["ACT", ["2027-05-01", "Yes"], /^Either/],
  ["ACT", ["2027-05-01", "No"], /^NCC 2025$/],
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
    for (const note of outcome.notes ?? []) assert.ok(line.includes(note), line);
    assert.equal(/Not confirmed\./.test(line), outcome.status !== "confirmed", line);
    if (outcome.status !== "confirmed" || outcome.about) assert.ok(line.includes(`${statusOf(outcome)}. ${reasonOf(outcome)}`.trim()), line);
    assert.ok(line.endsWith("General information, not advice."), line);
    assert.ok(!/undefined|\.\./.test(line), line);
  }
});

test("only what a source says about NCC 2025 itself is confirmed", () => {
  const sure = all.filter(({ outcome }) => outcome.status === "confirmed").map(({ state, outcome }) => `${state.code}${outcome.about ? `, ${outcome.about}` : ""}`);
  assert.deepEqual([...new Set(sure)], ["QLD, The date", "WA"]);
  assert.match(reportLine(row("QLD"), [2, 0]), / The date: confirmed\. Source: /);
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
  gather({ nccDates, states, reasons: all.map(({ outcome }) => reasonOf(outcome)) });
  for (const words of strings) assert.doesNotMatch(words, /\bcompl(y|ies|iant|iance with)\b|\bapproved\b(?! under)|\bsmall\b|\u2014|\$\d|\bcheapest|\bthe only\b|\busers\b/i, words);
  assert.ok(isQuestion(states[0].first));
  assert.ok(nccDates.description.length <= 160 && nccDates.title.length <= 65);
});
