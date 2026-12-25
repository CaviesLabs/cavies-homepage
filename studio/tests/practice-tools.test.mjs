// The free tools' pages (lib/practice-tools.ts) and the line an enquiry link from one of them puts in the
// contact form (lib/tool-enquiry.ts).
import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const { enquiryLimits, prepareEnquiry } = await import("../lib/enquiry.ts");
const { parseScope, scopeService } = await import("../lib/project-scope.ts");
const { toolEnquiryHref, toolEnquiryLine, toolEnquiryLines } = await import("../lib/tool-enquiry.ts");
const { entries, enquiry, hub, toolHref, tools, toolsWithPages } = await import("../lib/practice-tools.ts");

test("each enquiry link picks Business systems and names its tool", () => {
  assert.equal(toolEnquiryHref("register"), "/contact?help=systems&tool=register");
  for (const [key, line] of Object.entries(toolEnquiryLines)) {
    const { search, pathname } = new URL(toolEnquiryHref(key), "https://cavies.studio");
    assert.equal(pathname, "/contact");
    assert.equal(scopeService(parseScope(search).help), "Business systems", key);
    assert.equal(toolEnquiryLine(search), line, key);
    assert.match(line, /^I was looking at [^.]+\.$/, key);
  }
});

test("a key that is not in the list adds nothing, and no text from the address comes through", () => {
  for (const search of [
    "", "?tool=", "?tool=unknown", "?tool=REGISTER", "?tool=register%20", "?tool=%3Cscript%3Ealert(1)%3C%2Fscript%3E",
    "?tool=Send+money+to", "?tool=constructor", "?tool=__proto__", "?tool=toString", "?tool=hasOwnProperty", "?tool=0", "?help=register",
  ]) {
    assert.equal(toolEnquiryLine(search), "", search);
  }
  // the first value counts, and only the list's own words come back
  assert.equal(toolEnquiryLine("?tool=evil&tool=register"), "");
  assert.equal(toolEnquiryLine("?tool=register&tool=evil"), toolEnquiryLines.register);
});

test("the enquiry checks the Worker shares accept a brief that starts with each line", () => {
  for (const line of Object.values(toolEnquiryLines)) {
    const brief = `${line}\n\nWe issue drawings every week.`;
    const result = prepareEnquiry({ name: "Test", email: "test@example.com", service: "Business systems", website: "", brief }, "studio@example.com");
    assert.ok(result.ok, line);
    assert.ok(result.draft.body.includes(brief));
    assert.ok(line.length < enquiryLimits.brief / 8, "it leaves the room to the visitor");
  }
});

test("the hub lists eleven, each with an enquiry line, and the one demo is last", () => {
  assert.equal(tools.length, 11);
  assert.equal(toolsWithPages.length, 5);
  assert.deepEqual(new Set([...tools.map((tool) => tool.folder), "tools"]), new Set(Object.keys(toolEnquiryLines)));
  assert.deepEqual(tools.filter((tool) => tool.demo).map((tool) => tool.folder), ["job-to-paid"]);
  assert.equal(tools.at(-1).folder, "job-to-paid");
  for (const tool of tools) assert.equal(toolHref(tool), `https://tools.cavies.studio/${tool.folder}/`);
});

test("each tool page has its pictures and its sample file, and links one other tool's page", () => {
  const slugs = toolsWithPages.map(({ page }) => page.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const { folder, page } of toolsWithPages) {
    for (const file of [page.screen.src, page.output.picture.src, page.output.sample.href])
      assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
    assert.match(page.output.sample.href, /\/sample-[^/]+$/, "the file's name says it is a sample");
    for (const picture of [page.screen, page.output.picture]) assert.match(picture.caption, /Sample data/);
    assert.ok(page.related !== folder && toolsWithPages.some((other) => other.folder === page.related), `related, ${folder}`);
    // a CSV is the tool's own bytes: its mark, its CRLF line ends and its first line that says it is a sample
    if (page.output.sample.href.endsWith(".csv")) {
      const text = readFileSync(new URL(`../public${page.output.sample.href}`, import.meta.url), "utf8");
      assert.match(text, /^\uFEFF"?Sample data\.[^\n]*\r\n/, page.output.sample.href);
      assert.doesNotMatch(text, /(?<!\r)\n/, "no line end was converted");
    }
  }
});

// Two of its six schedules read only their own subjects. Any other mark is "not read": no reason, not stopped.
test("the mark-up page does not promise a reason for every mark it leaves out", () => {
  const { page } = toolsWithPages.find(({ folder }) => folder === "markup-schedule");
  assert.ok(page.limits.includes("Doors and ramps, and rooms and areas, read only marks with the subject Door, Ramp or Room. Other marks are listed as not read, with no reason, and left out."));
  for (const words of [page.description, ...page.output.rows.map((row) => row.line)]) assert.doesNotMatch(words, /A mark it cannot place/);
});

test("the words keep the plan's rules", () => {
  const words = JSON.stringify({ tools, hub, entries, enquiry, lines: toolEnquiryLines });
  assert.doesNotMatch(words, /Microsoft|\bsmall\b|\u2014|iPhone|Safari|the only|\$\d/i);
});
