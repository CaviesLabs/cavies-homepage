// Reads the finished build (out/): scripts/build-cf.mjs runs this last, so a build that breaks one of these
// rules fails, and so does the deploy that asked for it. While the switch in lib/held-pages.ts is off, the page
// of NCC 2025 dates is nowhere in the build; once it is on, the page is complete and its sources were read again.
import "./ts-hooks.mjs";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const { mayStayUnopened, nccDatesOn, readAgainFrom } = await import("../lib/held-pages.ts");
const { nccDates, nccDatesPath, sources, states, unread } = await import("../lib/ncc-dates.ts");
const { quotes } = await import("../lib/ncc-dates-quotes.ts");
const { rowFaults, sourceFaults } = await import("../lib/ncc-dates-check.ts");

const out = new URL("../out/", import.meta.url);
const slug = nccDatesPath.split("/").at(-1);
const files = existsSync(out) ? readdirSync(out, { recursive: true }).map((file) => file.replaceAll("\\", "/")) : [];
const read = (file) => readFileSync(new URL(file, out), "utf8");
const page = `${nccDatesPath.slice(1)}.html`;

test("the build is there to be read", () => {
  assert.ok(files.filter((file) => file.endsWith(".html")).length > 30, "run npm run build:cf");
  assert.ok(files.includes("sitemap.xml") && files.includes("practices/tools.html"));
});

test("the NCC 2025 dates: every row has a source, and every source its date read and the words read that day", () => {
  assert.equal(states.length, 8);
  assert.deepEqual(rowFaults({ states, sources, unread }), []);
  assert.deepEqual(sourceFaults({ sources, unread, quotes }), []);
});

if (!nccDatesOn) {
  test("switched off: the build has no NCC 2025 dates page", () => {
    assert.deepEqual(files.filter((file) => file.includes(slug)), []);
  });

  test("switched off: the sitemap has no NCC 2025 dates entry", () => {
    assert.ok(!read("sitemap.xml").includes(slug));
  });

  test("switched off: nothing in the build links to the NCC 2025 dates page or holds its words", () => {
    // one sentence of every state too: a part of the page could come out without its address or its lead
    const kept = [slug, nccDates.link, nccDates.lead, ...states.map(({ rule }) => rule.words)];
    assert.equal(kept.length, 11);
    const text = files.filter((file) => /\.(html|txt|js|json|xml|css)$/.test(file));
    const found = text.filter((file) => {
      const words = read(file).replace(/&#x27;|&#39;/g, "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
      return kept.some((sentence) => words.includes(sentence));
    });
    assert.deepEqual(found, []);
  });
} else {
  test("switched on: every source was opened again, or is allowed by name not to be", () => {
    assert.deepEqual(sourceFaults({ sources, unread, quotes }, { readFrom: readAgainFrom, mayStayUnopened }), []);
  });

  test("switched on: the page is built, can be indexed, and has its own title, description and address", () => {
    assert.ok(files.includes(page), page);
    const html = read(page);
    assert.ok(html.includes(`<title>${nccDates.title} | Cavies Studio</title>`));
    assert.ok(html.includes(`<meta name="description" content="${nccDates.description}"`));
    assert.ok(html.includes(`<link rel="canonical" href="https://cavies.studio${nccDatesPath}"`));
    if (process.env.SITE_NOINDEX !== "1") assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/);
  });

  test("switched on: the sitemap and the tools hub lead to it", () => {
    assert.ok(read("sitemap.xml").includes(`<loc>https://cavies.studio${nccDatesPath}</loc>`));
    assert.ok(read("practices/tools.html").includes(`href="${nccDatesPath}"`));
  });
}
