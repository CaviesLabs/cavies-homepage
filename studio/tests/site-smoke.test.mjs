import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { launchBrowser } from "./browser.mjs";
import { nccDatesOn } from "../lib/held-pages.ts";

const base = process.env.SITE_TEST_URL || "http://127.0.0.1:3100";
const canonicalOrigin = "https://cavies.studio";
// The test Worker is a noindex build (SITE_NOINDEX=1): the deploy step sets SITE_TEST_NOINDEX=1 and the
// crawl then expects noindex on every page, where against production it expects none.
const expectNoindex = process.env.SITE_TEST_NOINDEX === "1";
const htmlByPath = new Map();
const request = (path, options) => fetch(new URL(path, base), options);
const attribute = (tag, name) =>
  tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const gamePages = [
  "/games/oddly-orderly",
  "/games/oddly-orderly/press",
  "/games/oddly-orderly/privacy",
  "/games/oddly-orderly/support",
];
const textOf = (html) =>
  html
    .replace(/<!--.*?-->/gs, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
const formatBytes = (bytes) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${Math.round(bytes / 1000)} KB`;
const structuredGraph = (html) =>
  [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
    ),
  ].flatMap((match) => JSON.parse(match[1])["@graph"] ?? []);

// Taken off the site on 10 December 2026; their old addresses redirect to /work.
const removedProjects = [
  "dexpaid",
  "loosecoins",
  "reply-guy",
  "detourist",
  "launchreceipt",
];

// The three department pages (slice 2 of the revamp, 11 Dec 2026): each address is one constant in
// lib/menu.ts; their titles, h1s and the lobby card each one opens from.
const departmentPages = [
  { path: "/business-systems", id: "consulting", name: "Business systems", title: "Business systems: software and workflows | Cavies Studio" },
  { path: "/games", id: "games", name: "Games", h1: "Games you can play today.", title: "Games and playable ads | Cavies Studio" },
  { path: "/apps", id: "apps", name: "Websites and apps", title: "Websites and apps: design and frontend engineering | Cavies Studio" },
];
// The free tools' pages, written out by hand: each tool's folder at tools.cavies.studio, its page, its title,
// the two pictures it shows and the sample file it gives (with how that file starts).
const toolPages = [
  {
    folder: "register", path: "/practices/tools/drawing-register", title: "Drawing register from file names, free in your browser",
    pictures: ["drawing-register.webp", "drawing-register-transmittal.webp"], sample: "sample-drawing-register.xlsx", starts: "PK",
  },
  {
    folder: "review-comments", path: "/practices/tools/drawing-review-comments", title: "Drawing review comments, tracked to the next revision",
    pictures: ["drawing-review-comments.webp", "drawing-review-comments-sheet.webp"], sample: "sample-drawing-review-comments.csv", starts: "\uFEFF\"Sample data.",
  },
  {
    folder: "fee-proposal", path: "/practices/tools/fee-proposal", title: "Engineering fee proposal: hours by stage to a one-page letter",
    pictures: ["fee-proposal.webp", "fee-proposal-letter.webp"], sample: "sample-fee-stage-table.csv", starts: "\uFEFF\"Sample data.",
  },
  {
    folder: "variations", path: "/practices/tools/variations", title: "Consultant variation notice and register",
    pictures: ["variation-notice.webp", "variation-register.webp"], sample: "sample-variation-register.csv", starts: "\uFEFF\"Sample data.",
  },
  {
    folder: "markup-schedule", path: "/practices/tools/markup-schedule", title: "Marked-up PDF drawing to a counted schedule in Excel",
    pictures: ["markup-schedule.webp", "markup-schedule-excel.webp"], sample: "sample-mark-up-schedule.xlsx", starts: "PK",
  },
];
const toolPaths = toolPages.map((page) => page.path);
// Pages with the site's menu (In action has its own stage, and the footer only)
const menuPages = ["/", "/work", "/work/reai", "/work/oddly-orderly", "/contact", "/playable-ads", "/services/business-websites", "/practices", "/practices/tools", ...toolPaths, "/games/oddly-orderly", "/privacy", ...departmentPages.map((d) => d.path)];
const navOf = (html, label) => html.match(new RegExp(`<nav[^>]*aria-label="${label}"[^>]*>([\\s\\S]*?)</nav>`))?.[1] ?? "";

await test("public sitemap retains the portfolio and includes both new pages", async () => {
  const response = await request("/sitemap.xml");
  assert.equal(response.status, 200);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.equal(new Set(urls).size, urls.length, "no duplicate sitemap URLs");
  assert.ok(urls.includes(`${canonicalOrigin}/services/business-websites`));
  assert.ok(urls.includes(`${canonicalOrigin}/practices`), "/practices in sitemap");
  // the free tools: the hub and each tool's page, with the pictures it shows
  for (const [path, pictures] of [
    ["/practices/tools", ["/practices/tools/drawing-register.webp"]],
    ...toolPages.map((page) => [page.path, page.pictures.map((file) => `/practices/tools/${file}`)]),
  ]) {
    const entry = xml.match(new RegExp(`<url>\\s*<loc>${canonicalOrigin}${path}</loc>[\\s\\S]*?</url>`))?.[0] ?? "";
    assert.deepEqual([...entry.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map((m) => m[1]), pictures.map((src) => canonicalOrigin + src), `${path} in sitemap with its pictures`);
  }
  assert.ok(urls.includes(`${canonicalOrigin}/contact`));
  assert.ok(urls.includes(`${canonicalOrigin}/playable-ads`));
  assert.ok(urls.includes(`${canonicalOrigin}/privacy`), "/privacy in sitemap");
  for (const path of gamePages) {
    assert.ok(urls.includes(`${canonicalOrigin}${path}`), `${path} in sitemap`);
  }
  // the workflow films' list and their five pages (slice 4: Meow's 4a, the films are indexable)
  for (const path of ["/workflow", "/workflow/office", "/workflow/fire", "/workflow/fire-services", "/workflow/architectural", "/workflow/access"]) {
    assert.ok(urls.includes(`${canonicalOrigin}${path}`), `${path} in sitemap`);
  }
  assert.equal(urls.filter((url) => url.includes("/work/")).length, 26);
  for (const slug of removedProjects) {
    assert.ok(
      !urls.includes(`${canonicalOrigin}/work/${slug}`),
      `${slug} is out of the sitemap`,
    );
  }
  const titles = new Set();
  const descriptions = new Set();
  for (const url of urls) {
    assert.equal(new URL(url).origin, canonicalOrigin);
    const path = new URL(url).pathname;
    const page = await request(path);
    assert.equal(page.status, 200, path);
    const html = await page.text();
    htmlByPath.set(path, html);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    assert.ok(title, `${path} has a title`);
    assert.ok(!titles.has(title), `${path} has a distinct title`);
    titles.add(title);
    const descriptionTag = html.match(/<meta name="description"[^>]*>/)?.[0];
    const description = attribute(descriptionTag || "", "content");
    assert.ok(description, `${path} has a description`);
    assert.ok(
      !descriptions.has(description),
      `${path} has a distinct description`,
    );
    descriptions.add(description);
    const canonicalTag = html.match(/<link rel="canonical"[^>]*>/)?.[0];
    assert.equal(
      new URL(attribute(canonicalTag || "", "href")).href,
      new URL(url).href,
      path,
    );
    const openGraphTag = html.match(/<meta property="og:url"[^>]*>/)?.[0];
    assert.equal(
      new URL(attribute(openGraphTag || "", "content")).href,
      new URL(url).href,
      path,
    );
    assert.equal(
      (html.match(/<h1(?:\s|>)/g) || []).length,
      1,
      `${path} has one H1`,
    );
    assert.equal(
      /<meta name="robots" content="[^"]*noindex/.test(html),
      expectNoindex,
      `${path} ${expectNoindex ? "is a noindex page on the test Worker" : "is indexable"}`,
    );
    for (const json of html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
    )) {
      assert.doesNotThrow(() => JSON.parse(json[1]), `${path} JSON-LD parses`);
    }
  }
});

await test("the home page is the lobby: its departments lead on, its three offers follow, it keeps verification", () => {
  const html = htmlByPath.get("/");
  // Work with us (#pricing): one card for each department's offer, in order, each paid as its page says
  // and each leading to its page (Meow's 15a and 16a, 11 Dec 2026)
  const pricing = html.match(/<section[^>]*id="pricing"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.equal(textOf(pricing.match(/<h2[\s\S]*?<\/h2>/)?.[0] ?? ""), "Work with us.", "the section's title");
  const cards = [...pricing.matchAll(/<article[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.deepEqual(
    cards.map((card) => textOf(card.match(/<h3[\s\S]*?<\/h3>/)?.[0] ?? "")),
    ["Business systems", "Websites and apps", "Playable ads"],
    "the three cards, in order",
  );
  for (const [card, paid, page, help] of [
    [cards[0], "Monthly Tailored quote", "/business-systems", "systems"],
    [cards[1], "Monthly Tailored quote", "/apps", "apps"],
    [cards[2], "Fixed price Quoted in a day", "/playable-ads", "ads"],
  ]) {
    const price = card.match(/<div class="plan-price">[\s\S]*?<\/div>/)?.[0] ?? "";
    assert.equal([...price.matchAll(/<span>([\s\S]*?)<\/span>/g)].map((m) => textOf(m[1])).join(" "), paid, `${page}: paid`);
    assert.ok(card.includes(`href="${page}"`), `the card leads to ${page}`);
    assert.ok(card.includes(`href="/contact?help=${help}"`), `the card opens the enquiry with ${help}`);
  }
  // the Business systems card's three lines follow the three steps of "How a job runs" (pass b, 11 Dec 2026)
  assert.deepEqual(
    [...cards[0].matchAll(/<li[\s\S]*?<\/li>/g)].map((m) => textOf(m[0]).replace(/^↳\s*/, "")),
    ["Priorities agreed before kickoff", "Reports, jobs, invoices and customer replies", "You make the calls"],
    "the Business systems card's three lines",
  );
  assert.match(html, /href="\/#pricing"[^>]*>Work with us<\/a>/, "the footer's link to the section reads Work with us");
  assert.doesNotMatch(textOf(html), /Monthly plans|Security audit|Product UI/i, "no old offer on the lobby");
  assert.ok(html.includes('href="/contact"'));
  assert.ok(html.includes('name="google-site-verification"'));
  // one h1, the line
  const h1s = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/g)].map((m) => textOf(m[0]));
  assert.deepEqual(h1s, ["We build the systems. You make the calls."], "one h1, the headline");
  // the three departments: each card's "Enter the department" leads to its page, its second link stays,
  // and the directory's rows still lead to the cards
  for (const name of ["Business systems", "Games", "Websites and apps"]) assert.ok(textOf(html).includes(name), name);
  for (const { path, id } of departmentPages) {
    const card = html.match(new RegExp(`<article[^>]*data-tone="${id}"[\\s\\S]*?</article>`))?.[0] ?? "";
    assert.match(card, new RegExp(`href="${path}"[^>]*>Enter the department`), `the ${id} card enters ${path}`);
    assert.ok(html.includes(`href="#${id}"`), `the directory's row leads to #${id}`);
  }
  for (const href of ["/in-action", "/playable-ads", "#work"]) {
    assert.ok(html.includes(`href="${href}"`), `the lobby still links ${href}`);
  }
  // every anchor the site links or redirects to lands on the lobby
  for (const id of ["main", "consulting", "games", "apps", "work", "pricing", "scope", "contact"]) {
    assert.match(html, new RegExp(`id="${id}"`), `#${id} is on the home page`);
  }
});

await test("the home page's top goes straight to the point: the sentence, two actions, the ways to start, then the departments", () => {
  // the first section only (Meow, 12 Dec 2026): the top, then the three department rows
  const top = htmlByPath.get("/").match(/<section[^>]*aria-labelledby="lobby-title"[\s\S]*?<\/section>/)?.[0] ?? "";
  const text = textOf(top);
  assert.ok(
    text.includes("Business systems, games, websites and apps, for businesses in Australia and worldwide. Tell us what you need and a person replies within one business day."),
    "the sentence",
  );
  assert.match(top, /<a[^>]*href="\/contact"[^>]*>Send what you have/, "Send what you have leads to /contact");
  assert.match(top, /<a[^>]*href="\/work"[^>]*>See the work/, "See the work leads to /work");
  const ways = top.match(/<h2[^>]*>Ways to start<\/h2>[\s\S]*?<\/ol>/)?.[0] ?? "";
  assert.ok(ways, "the heading Ways to start, with its list");
  assert.deepEqual(
    [...ways.matchAll(/<li[\s\S]*?<\/li>/g)].map((m) =>
      [...m[0].matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((s) => textOf(s[1])).join(" | "),
    ),
    [
      "A written reply | Free | What we would build first, and why.",
      "A call or a quick demo | Free | Ask for one in your message.",
      "A scoped job | Quoted up front | The scope and the fee are agreed before kickoff.",
    ],
    "three rows, smallest first: name, value and line together",
  );
  const firstRow = top.search(/<a[^>]*data-dept=/);
  assert.ok(firstRow > 0 && top.indexOf("Ways to start") < firstRow, "the ways to start come before the first department row");
  assert.ok(top.indexOf("Send what you have") < firstRow, "the actions come before the first department row");
  // the big rows are an index (Meow, 13 Dec 2026, "36a"): number, name and arrow. The sentence and the picture
  // are said once, in the card.
  const html = htmlByPath.get("/");
  const list = top.match(/<ol[^>]*aria-label="Departments"[\s\S]*?<\/ol>/)?.[0] ?? "";
  assert.ok(list, 'the list named "Departments"');
  assert.ok(!/<img|<picture|<video|background-image/.test(list), "the department rows hold no picture");
  assert.equal((list.match(/<li[\s>]/g) ?? []).length, 3, "three rows");
  const lines = {
    consulting: "Software and workflows built around how your business already runs.",
    games: "Our own games, and playable ads for other studios' games.",
    apps: "Websites, product interfaces and apps, designed and built.",
  };
  for (const [id, line] of Object.entries(lines)) {
    assert.ok(!textOf(list).includes(line), `the ${id} row holds no sentence`);
    const card = html.match(new RegExp(`<article[^>]*data-tone="${id}"[\\s\\S]*?</article>`))?.[0] ?? "";
    assert.ok(textOf(card).includes(line), `the ${id} sentence is still in its card`);
  }
});

await test("the pages this revamp touched carry no em-dash, their structured data included", () => {
  const paths = ["/", "/practices", "/practices/tools", ...toolPaths, "/work", "/business-systems", "/games", "/apps", "/workflow", "/workflow/office"];
  for (const path of paths) {
    const html = htmlByPath.get(path);
    assert.ok(html, `${path} is in the sitemap`);
    assert.ok(!html.includes("\u2014"), `${path} has no em-dash`);
  }
});

// Every page of the export (out/), where the check above reads only some. Left out, on purpose: /in-action
// (the showcase seat's page and data) and the three demo ads under playable-ads/demos/, which are dropped-in
// bundles whose script holds a dash in a pattern, not copy.
await test("no HTML file of the export holds an em-dash, apart from /in-action and the demo ads", () => {
  const exportRoot = new URL("../out/", import.meta.url);
  const found = readdirSync(exportRoot, { recursive: true })
    .map((rel) => rel.replaceAll("\\", "/"))
    .filter((rel) => rel.endsWith(".html") && !rel.startsWith("in-action") && !rel.startsWith("playable-ads/demos/"));
  assert.ok(found.length > 30, "the export is built (run npm run build:cf first)");
  const dirty = found.filter((rel) => readFileSync(new URL(rel, exportRoot), "utf8").includes("\u2014"));
  assert.deepEqual(dirty, [], "pages with an em-dash");
});

const lobbyHrefs = [
  "/work/beigman-engineering",
  "/work/reai",
  "/work/emberline",
  "/work/oddly-orderly",
  "/workflow/office",
  "/work/all-brain-no-luck",
  "/work/browser-games",
  "/workflow/fire",
];

await test("the lobby's reel is the short cut of eight, in order, then All work", () => {
  const html = htmlByPath.get("/");
  const reel = html.match(/<section[^>]*id="work"[\s\S]*?<\/section>/)?.[0] ?? "";
  // two films stand where Butterpaw (retired) and Amoeba (shut down) stood (Meow, 25 Dec 2026)
  const hrefs = [...new Set([...reel.matchAll(/href="(\/work(?:flow)?\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
  assert.deepEqual(hrefs, lobbyHrefs);
  assert.equal(reel.split("Sample data, with made-up names and values").length - 1, 2, "both films say their data is made up");
  const list = structuredGraph(html).find((n) => n["@type"] === "WebPage").mainEntity;
  assert.deepEqual(
    list.itemListElement.map((i) => [i.position, i.url]),
    lobbyHrefs.map((href, k) => [k + 1, canonicalOrigin + href]),
    "the home page's JSON-LD names the same eight",
  );
  assert.deepEqual(
    list.itemListElement.filter((i) => i.item).map((i) => [i.position, i.item["@type"]]),
    [[5, "CreativeWork"], [8, "CreativeWork"]],
    "the two films",
  );
  assert.match(reel, /href="\/work"[^>]*>All work/, "All work leads to /work");
});

await test("the target page's addresses are gone", async () => {
  for (const path of ["/lobby", "/lobby/b"]) {
    const response = await request(path, { redirect: "manual" });
    assert.equal(response.status, 404, path);
    await response.arrayBuffer();
  }
});

// The home page's top in colour (Meow, 13 Dec 2026, "38a 39a"): top A of the target, the wine panel. Its
// addresses /top/a, /top/b and /top/c are gone. The dark theme came with it (lib/theme.ts).
await test("the home page's top is the wine panel: it holds the headline, both actions and the ways to start", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
  await page.goto(new URL("/", base).href);
  await page.waitFor(`document.readyState === "complete"`);
  const panel = await page.evaluate(`(() => {
    // the nearest box round the headline that is painted wine (#69313e)
    let box = document.querySelector("h1#lobby-title");
    while (box && getComputedStyle(box).backgroundColor !== "rgb(105, 49, 62)") box = box.parentElement;
    if (!box) return null;
    const text = (el) => (el?.textContent ?? "").replace(/\\s+/g, " ").trim();
    return {
      headline: !!box.querySelector("h1#lobby-title"),
      send: text(box.querySelector('a[href="/contact"]')).startsWith("Send what you have"),
      seeWork: text(box.querySelector('a[href="/work"]')).startsWith("See the work"),
      ways: [...box.querySelectorAll("h2")].some((h) => text(h) === "Ways to start"),
      rows: !!box.querySelector("a[data-dept]"),
    };
  })()`);
  assert.ok(panel, "a box painted wine holds the headline");
  assert.deepEqual(panel, { headline: true, send: true, seeWork: true, ways: true, rows: false }, "the panel holds the headline, both actions and the card, and not the rows");
  await page.close();
});

await test("the dark theme is on in both builds: the home page's head has the color-scheme and theme-color metas, and the switch's stored-choice script; only a test build reads ?theme=", async () => {
  const html = await (await request("/")).text();
  const head = html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? "";
  assert.ok(head, "the home page has a head");
  const colorScheme = /<meta name="color-scheme"/.test(head);
  // the head script (lib/theme.ts): it sets data-theme from the stored choice in every build
  const themeScript = head.match(/<script[^>]*>([^<]*data-theme[^<]*)<\/script>/)?.[1] ?? "";
  assert.ok(themeScript.includes(`localStorage.getItem("cavies-theme")`), "the head script reads the switch's stored choice");
  const queryTheme = /location\.search|URLSearchParams/.test(themeScript);
  if (expectNoindex) {
    // a test build (SITE_NOINDEX=1) keeps the dark theme on the pages that are done, and ?theme=
    assert.ok(colorScheme, "a test build: the home page opts in to dark");
    assert.ok(queryTheme, "a test build: ?theme= works");
  } else {
    // lib/theme.ts, darkThemeInProduction is on (Meow, 13 Dec 2026, "40a"): the home page follows the
    // visitor's system or the switch, and ?theme= stays a test-build aid
    assert.ok(/<meta name="color-scheme" content="light dark"/.test(head), "a production build: the color-scheme meta");
    assert.equal(head.match(/<meta name="theme-color"/g)?.length ?? 0, 2, "a production build: two theme-color metas, light and dark");
    assert.ok(!queryTheme, "a production build: no ?theme= handling");
    assert.ok(!/[?&]theme=|location\.search|URLSearchParams/.test(head), "a production build: nothing in the head reads the address");
  }
});

// The dark theme, page by page (lib/theme.ts). Every page opts in, apart from the ones named here: the In
// action stage (dark already, its own look) and the four Oddly Orderly pages (the game's own light look).
// A page added later that forgets `viewport = darkReady` fails the first check on the test Worker.
const lightOnlyPages = ["/in-action", ...gamePages];
const optsInToDark = (html) => /<meta name="color-scheme" content="light dark"/.test(html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? "");

await test("every page in the sitemap, and the 404 page, opts in to dark on both builds, apart from the named light ones", async () => {
  assert.ok(htmlByPath.size > 0, "the sitemap crawl stored its pages");
  const notFound = await (await request("/a-page-that-is-not-here")).text();
  const pages = [...htmlByPath, ["(the 404 page)", notFound]];
  for (const path of lightOnlyPages) assert.ok(htmlByPath.has(path), `${path}, named as light only, is in the sitemap`);
  for (const [path, html] of pages) {
    // the same on a production build and a test build, now that darkThemeInProduction is on
    const expected = !lightOnlyPages.includes(path);
    assert.equal(optsInToDark(html), expected, expected ? `${path} opts in to dark` : `${path} has no color-scheme meta`);
  }
});

// The studio's mark N1 (14 Dec 2026): the kit's lockup, inline in the words' colour, in the header (34 px) and
// in the footer (27 px), each in a link named "Cavies Studio home"; the old face PNG on no page.
const svgTags = (html) => [...html.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
const lockupIn = (part, height) =>
  svgTags(part).some(
    (tag) =>
      attribute(tag, "viewBox") === "-10 0 180 34" &&
      attribute(tag, "height") === String(height) &&
      attribute(tag, "fill") === "currentColor" &&
      attribute(tag, "aria-hidden") === "true",
  );

await test("the header and the footer carry the kit's lockup inline, and no page shows the old face", () => {
  for (const path of menuPages) {
    const html = htmlByPath.get(path);
    assert.ok(html, `${path} was crawled`);
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
    const homeLink = (part) => part.match(/<a[^>]*aria-label="Cavies Studio home"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? "";
    assert.ok(lockupIn(homeLink(header), 34), `${path}: the header's home link holds the lockup at 34 px`);
    assert.ok(lockupIn(homeLink(footer), 27), `${path}: the footer's home link holds the lockup at 27 px`);
  }
  for (const [path, html] of htmlByPath) {
    assert.ok(!html.includes("cavies-mark.png"), `${path} does not show the old face`);
  }
});

// The old face's file is gone (14 Dec 2026): a missing file answers with the site's 404 page, not a PNG.
await test("the old face's file is gone from the site", async () => {
  const gone = await request("/brand/cavies-mark.png");
  assert.notEqual(gone.status, 200, "/brand/cavies-mark.png no longer answers 200");
  assert.ok(!(gone.headers.get("content-type") ?? "").startsWith("image/png"), "and is not a PNG");
  await gone.arrayBuffer();
});

// The header on a phone (14 Dec 2026): the 34 px lockup did not fit the row below about 455 px and the page
// scrolled sideways. Below 480 px the lockup is 27 px tall (or the symbol alone at the narrowest), and the
// row fits: no sideways scroll, the menu button inside the screen.
await test("the header's mark: the lockup at 34 px from 480 px, at 27 px at 390 px, and the phone row fits with no sideways scroll", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const markJs = `(() => { const svg = [...document.querySelectorAll('header a[aria-label="Cavies Studio home"] svg')].find((s) => s.getClientRects().length); const r = svg.getBoundingClientRect(); return [svg.getAttribute("viewBox"), Math.round(r.height)]; })()`;
  for (const [width, mark] of [[1440, ["-10 0 180 34", 34]], [480, ["-10 0 180 34", 34]], [390, ["-10 0 180 34", 27]]]) {
    const page = await browser.newPage({ width, height: 740, reducedMotion: true });
    await page.goto(new URL("/", base).href);
    await page.waitFor(`document.readyState === "complete"`);
    assert.deepEqual(await page.evaluate(markJs), mark, `the header's mark at ${width}`);
    await page.close();
  }
  for (const width of [320, 360, 390, 414]) {
    const page = await browser.newPage({ width, height: 740, reducedMotion: true });
    await page.goto(new URL("/", base).href);
    await page.waitFor(`document.readyState === "complete"`);
    const fit = await page.evaluate(`(() => ({ sideways: document.documentElement.scrollWidth > innerWidth, menuInside: document.querySelector('header summary[aria-label="Menu"]').getBoundingClientRect().right <= innerWidth }))()`);
    assert.deepEqual(fit, { sideways: false, menuInside: true }, `/ at ${width}`);
    await page.close();
  }
});

// The tab and app icons (the kit's favicon set) and the web manifest, linked from every page's head.
const iconLinks = [
  ["icon", "/favicon.ico", "image/"],
  ["icon", "/icon-192.png", "image/png"],
  ["icon", "/icon-512.png", "image/png"],
  ["apple-touch-icon", "/apple-touch-icon.png", "image/png"],
  ["manifest", "/manifest.webmanifest", "application/manifest+json"],
];

await test("every page's head links the tab icons and the manifest, each answers 200 with its type, and the manifest names both app icons", async () => {
  const notFound = await (await request("/a-page-that-is-not-here")).text();
  for (const [path, html] of [...htmlByPath, ["(the 404 page)", notFound]]) {
    const links = [...(html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? "").matchAll(/<link\b[^>]*>/g)].map((m) => m[0]);
    for (const [rel, href] of iconLinks) {
      assert.ok(
        links.some((tag) => attribute(tag, "rel") === rel && attribute(tag, "href")?.split("?")[0] === href),
        `${path} links ${href} as ${rel}`,
      );
    }
  }
  for (const [, href, type] of [...iconLinks, ["icon", "/icon.svg", "image/svg+xml"]]) {
    const response = await request(href);
    assert.equal(response.status, 200, href);
    assert.ok(response.headers.get("content-type")?.startsWith(type), `${href} is ${type} (${response.headers.get("content-type")})`);
  }
  const manifest = await (await request("/manifest.webmanifest")).json();
  assert.equal(manifest.name, "Cavies Studio");
  assert.equal(manifest.short_name, "Cavies");
  for (const size of ["192x192", "512x512"]) {
    const icon = manifest.icons.find((i) => i.sizes === size);
    assert.ok(icon, `the manifest names the ${size} icon`);
    assert.equal(icon.purpose, "any maskable", `${size} is any maskable`);
    assert.equal((await request(icon.src)).status, 200, icon.src);
  }
});

// The browser in these checks asks for light (tests/browser.mjs). This one asks for dark, as a visitor whose
// system is dark: the pages that opted in are dark on both builds. The Oddly Orderly game page did not opt
// in and keeps its light ground (Meow, 13 Dec 2026, "41a").
await test("a browser set to dark: the home page and /privacy are dark, and the Oddly Orderly game page stays light, on both builds", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const grounds = { "/": "rgb(31, 22, 25)", "/privacy": "rgb(31, 22, 25)", "/games/oddly-orderly": "rgb(247, 247, 242)" };
  for (const [path, ground] of Object.entries(grounds)) {
    const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
    await page.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-reduced-motion", value: "reduce" },
        { name: "prefers-color-scheme", value: "dark" },
      ],
    });
    await page.goto(new URL(path, base).href);
    await page.waitFor(`document.readyState === "complete"`);
    assert.equal(await page.evaluate(`matchMedia("(prefers-color-scheme: dark)").matches`), true, "the browser asks for dark");
    assert.equal(await page.evaluate(`getComputedStyle(document.body).backgroundColor`), ground, `${path}: the body's ground`);
    await page.close();
  }
});

// The light and dark switch (Meow, 13 Dec 2026; components/theme-switch.tsx): in the header only (none in the
// footer) of every page that opted in to dark. A press flips the page and keeps the choice under one key;
// a press back to the system's theme removes the key. None on the game pages or /in-action, none without
// JavaScript. The browser here asks for light (tests/browser.mjs).
await test("the light and dark switch: a press flips the page, the choice holds on reload and on the next page, a press back to the system's theme forgets it", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const light = "rgb(247, 247, 242)";
  const dark = "rgb(31, 22, 25)";
  const state = `(() => {
    const shown = (el) => !!el && el.getBoundingClientRect().width > 0;
    const header = document.querySelector("header > button[aria-label^='Switch to']");
    const footer = document.querySelector("footer button[aria-label^='Switch to']");
    let stored = "(blocked)";
    try { stored = localStorage.getItem("cavies-theme"); } catch {}
    return {
      ground: getComputedStyle(document.body).backgroundColor,
      stored,
      header: shown(header) ? header.getAttribute("aria-label") : null,
      footer: footer ? footer.getAttribute("aria-label") : null,
      bar: [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content),
    };
  })()`;
  const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
  const ready = () => page.waitFor(`document.readyState === "complete" && !!document.querySelector("header > button[aria-label^='Switch to']")`);
  await page.goto(new URL("/", base).href);
  await ready();
  await page.waitFor(`document.querySelector("header > button").getAttribute("aria-label") === "Switch to dark theme"`);
  assert.deepEqual(await page.evaluate(state), { ground: light, stored: null, header: "Switch to dark theme", footer: null, bar: ["#f7f7f2", "#1f1619"] }, "before a press: light, no stored choice, a switch in the header and none in the footer");

  // a press with the keyboard: Tab to the header's switch, Enter
  await page.evaluate(`document.querySelector("header > button").focus()`);
  await page.press("Enter");
  assert.deepEqual(await page.evaluate(state), { ground: dark, stored: "dark", header: "Switch to light theme", footer: null, bar: ["#1f1619", "#1f1619"] }, "a press: dark at once, the bar colour too, kept");

  await page.goto(new URL("/", base).href);
  await ready();
  assert.equal((await page.evaluate(state)).ground, dark, "the choice holds on a reload");
  await page.evaluate(`document.querySelector('header a[href="/contact"]').click()`);
  await page.waitFor(`location.pathname === "/contact" && document.readyState === "complete"`);
  await page.waitFor(`document.querySelector("header > button")?.getAttribute("aria-label") === "Switch to light theme"`);
  // the link puts the new page's metas in the head with their own values: the phone's bar must stay dark too
  const linked = await page.evaluate(state);
  assert.equal(linked.ground, dark, "the choice holds on the next page, reached by a link");
  // Next can leave a third theme-color meta in the head after a link (it did on 7843fc0 too): every one is read
  assert.deepEqual([...new Set(linked.bar)], ["#1f1619"], "and the bar colour holds on the page reached by a link: every theme-color meta is dark");
  await page.goto(new URL("/privacy", base).href);
  await ready();
  assert.equal((await page.evaluate(state)).ground, dark, "and on a page opened by its address");

  // a press back to light, the system's theme, from the header: the stored choice is removed
  await page.evaluate(`document.querySelector("header > button[aria-label^='Switch to']").click()`);
  const back = await page.evaluate(state);
  assert.equal(back.ground, light, "a press back: light at once");
  assert.equal(back.stored, null, "a press back to the system's theme removes the stored key");

  // storage blocked: the press still works for the page, and nothing throws
  await page.evaluate(`(() => {
    window.__switchErrors = 0;
    addEventListener("error", () => window.__switchErrors++);
    Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
    document.querySelector("header > button").click();
  })()`);
  assert.equal(await page.evaluate(`getComputedStyle(document.body).backgroundColor`), dark, "storage blocked: the press still flips the page");
  assert.equal(await page.evaluate(`window.__switchErrors`), 0, "storage blocked: nothing throws");
  await page.close();

  // The light-only pages (the four Oddly Orderly pages and /in-action) as a visitor with nothing stored sees
  // them: their ground and their bar colour
  const game = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
  const unstored = {};
  for (const path of lightOnlyPages) {
    await game.goto(new URL(path, base).href);
    await game.waitFor(`document.readyState === "complete"`);
    const s = await game.evaluate(state);
    assert.equal(s.stored, null, `${path}: nothing stored yet`);
    unstored[path] = s;
  }

  // "dark" stored: no light-only page shows a switch, the game pages stay light, and /in-action keeps the
  // ground it has with nothing stored
  await game.evaluate(`localStorage.setItem("cavies-theme", "dark")`);
  for (const path of lightOnlyPages) {
    await game.goto(new URL(path, base).href);
    await game.waitFor(`document.readyState === "complete"`);
    const s = await game.evaluate(state);
    assert.equal(s.stored, "dark", `${path}: "dark" is stored`);
    assert.equal(s.header, null, `${path}: no switch in the header`);
    assert.equal(s.footer, null, `${path}: no switch in the footer`);
    if (path === "/in-action") assert.equal(s.ground, unstored[path].ground, `${path}: the same ground as with nothing stored`);
    else assert.equal(s.ground, light, `${path}: stays light with "dark" stored`);
    assert.deepEqual(s.bar, unstored[path].bar, `${path}: the same bar colour as with nothing stored`);
  }

  // "dark" stored, the game page opened by its address (the head script finds no color-scheme meta there),
  // then a link to a page that opted in: the page and the bar are dark
  await game.goto(new URL("/games/oddly-orderly", base).href);
  await game.waitFor(`document.readyState === "complete"`);
  await game.evaluate(`document.querySelector('header a[href="/games"]').click()`);
  await game.waitFor(`location.pathname === "/games" && document.readyState === "complete"`);
  await game.waitFor(`document.querySelector("header > button")?.getAttribute("aria-label") === "Switch to light theme"`);
  const toDark = await game.evaluate(state);
  assert.equal(toDark.ground, dark, "from the game page by a link: the page that opted in is dark");
  assert.deepEqual([...new Set(toDark.bar)], ["#1f1619"], "from the game page by a link: the bar is dark, every theme-color meta");

  // and the way back, by a link: the game page is light, with the bar it gives a visitor with nothing stored
  await game.evaluate(`document.querySelector('main a[href="/games/oddly-orderly"]').click()`);
  await game.waitFor(`location.pathname === "/games/oddly-orderly" && document.readyState === "complete"`);
  // the switch stays in the page and hides once the head has lost the color-scheme meta
  await game.waitFor(`!(document.querySelector("header > button[aria-label^='Switch to']")?.getBoundingClientRect().width > 0)`);
  const toLight = await game.evaluate(state);
  assert.equal(toLight.ground, light, "back to the game page by a link: light");
  assert.deepEqual(toLight.bar, unstored["/games/oddly-orderly"].bar, "back to the game page by a link: its own bar colour, not the dark one");
  await game.close();

  // without JavaScript: no switch
  const plain = await browser.newPage({ width: 1440, height: 900, javaScript: false });
  await plain.goto(new URL("/", base).href);
  const off = await plain.evaluate(`[...document.querySelectorAll("button[aria-label^='Switch to']")].filter((b) => b.getBoundingClientRect().width > 0).length`);
  assert.equal(off, 0, "without JavaScript no switch shows");
  await plain.close();
});

// The switch sits in the header from 480 px and in the folded menu below it (Meow's pick "44a", 14 Dec 2026).
await test("the light and dark switch on a phone: in the header from 480 px up, in the folded menu below, 44 px to press", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  for (const width of [320, 360, 374, 375, 390, 414, 479, 480, 700, 861, 941, 1440]) {
    const page = await browser.newPage({ width, height: 740, reducedMotion: true });
    await page.goto(new URL("/", base).href);
    await page.waitFor(`document.readyState === "complete"`);
    await page.evaluate(`document.querySelector("header details")?.setAttribute("open", "")`);
    const m = await page.evaluate(`(() => {
      const box = (el) => el.getBoundingClientRect();
      const header = box(document.querySelector("header"));
      const inBar = document.querySelector("header > button[aria-label^='Switch to']");
      const inMenu = document.querySelector("header details button[aria-label^='Switch to']");
      const talk = box([...document.querySelectorAll("header > a")].find((a) => a.getAttribute("href") === "/contact"));
      const bar = box(inBar);
      const shown = bar.width > 0 ? "header" : box(inMenu).width > 0 ? "menu" : "none";
      const b = shown === "header" ? bar : box(inMenu);
      return {
        shown,
        size: [Math.round(b.width), Math.round(b.height)],
        beforeTalk: shown !== "header" || (bar.right <= talk.left && bar.top >= header.top && bar.bottom <= header.bottom),
        sideways: document.documentElement.scrollWidth > innerWidth + 1,
      };
    })()`);
    assert.deepEqual(m, { shown: width >= 480 ? "header" : "menu", size: [44, 44], beforeTalk: true, sideways: false }, `at ${width}`);
    await page.close();
  }
});

await test("the colour target's addresses are gone: /top/a, /top/b and /top/c are real noindex 404s", async () => {
  for (const path of ["/top/a", "/top/b", "/top/c"]) {
    const response = await request(path, { redirect: "manual" });
    assert.equal(response.status, 404, path);
    assert.ok((await response.text()).includes('content="noindex"'), path);
  }
});

await test("scope builder renders its sentence and carries choices to the contact page", () => {
  const home = htmlByPath.get("/");
  assert.ok(home.includes('id="scope"'), "scope builder is server-rendered");
  assert.ok(home.includes("a new system for our business"), "default sentence");
  assert.match(
    home,
    /href="\/contact\?help=systems(?:&amp;|&)stage=new(?:&amp;|&)timing=soon"/,
    "default scope link without JavaScript",
  );
  const scope = home.match(/<div[^>]*id="scope"[\s\S]*?Discuss this scope/)?.[0] ?? "";
  const helpRow = [...scope.matchAll(/<input[^>]*name="scope-help"[^>]*>[\s\S]*?<\/label>/g)].map((m) => textOf(m[0]));
  assert.deepEqual(helpRow, ["Business systems", "Websites and apps", "Playable ads", "Not sure yet"], "the first row");
  assert.ok(home.includes('href="/contact?help=apps"'), "plan card scope");
  const contact = htmlByPath.get("/contact");
  assert.ok(contact.includes('role="radiogroup"'), "service choices");
  // inside the services' radio group only: the header prints three of the names on every page
  const services = [...contact.matchAll(/<input[^>]*name="enquiry-service"[^>]*>[\s\S]*?<\/label>/g)].map((m) => textOf(m[0]));
  assert.deepEqual(services, ["Business systems", "Websites and apps", "Playable ads", "Not sure yet"], "the services");
  for (const old of ["Business website &amp; support", "Product UI &amp; frontend", "Security audit"]) {
    assert.ok(!contact.includes(old), `${old} is not listed`);
  }
  // No page names the old plans any more
  for (const [path, html] of htmlByPath) {
    assert.doesNotMatch(textOf(html), /monthly plans/i, `${path} says "Monthly plans"`);
  }
});

await test("work index lists every case study and is linked from every page", () => {
  const work = htmlByPath.get("/work");
  assert.ok(work, "/work is in the sitemap");
  const linked = new Set(
    [...work.matchAll(/href="\/work\/([a-z0-9-]+)"/g)].map((m) => m[1]),
  );
  assert.ok(linked.size >= 26, `links ${linked.size} case studies`);
  assert.ok(work.includes("In development"), "games keep their status");
  assert.ok(work.includes("Past product advisory"), "advisory stays separate");
  for (const path of ["/", "/contact", "/work/seitrace"]) {
    assert.ok(htmlByPath.get(path).includes('href="/work"'), path);
  }
});

await test("work index keeps the owner's order and drops the removed projects", () => {
  const work = htmlByPath.get("/work");
  const slugs = [...work.matchAll(/href="\/work\/([a-z0-9-]+)"/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(
    [...new Set(slugs)].slice(0, 12),
    [
      "beigman-engineering",
      "reai",
      "emberline",
      "oddly-orderly",
      "butterpaw",
      "all-brain-no-luck",
      "browser-games",
      "schlong",
      "amoeba",
      "vpawhook",
      "tyche",
      "tender",
    ],
  );
  assert.equal(new Set(slugs).size, 26);
  for (const slug of removedProjects) {
    assert.ok(!slugs.includes(slug), `${slug} is not listed`);
  }
});

await test("new cases keep live links and honest data labels", () => {
  assert.ok(
    !htmlByPath.get("/work/paperdash").includes("paperdash.xyz"),
    "Paperdash has shut down, so it is not linked",
  );
  assert.ok(
    !htmlByPath.get("/work/tender").includes("tender-by-hyperflow"),
    "Tender's site was taken down on 24 November 2026, so it is not linked",
  );
  // amoeba.family and vpawhook.com had no address record on 11 Dec 2026 (slice 4, fault 7): not linked
  for (const [path, address] of [["/work/amoeba", "amoeba.family"], ["/work/vpawhook", "vpawhook.com"]]) {
    assert.ok(!htmlByPath.get(path).includes(`href="https://${address}`), `${path} does not link ${address}`);
  }
  const expectations = {
    "/work/paperdash": [
      "Paperdash has shut down",
      "real Papertrade orders",
      "Captured while live",
    ],
    "/work/reai": [
      'href="https://reai.sg"',
      "Illustrative conversation",
      "in a trial",
    ],
    "/work/amoeba": ["Amoeba has shut down."],
    "/work/tyche": ["Tyche has shut down.", "Daily pot · Preview", "No draw ran"],
    "/work/tender": ["Tender has shut down.", "Captured while live", "Compute forwards"],
    "/work/browser-games": [
      "Some are on YouTube Playables.",
      'href="https://www.youtube.com/playables/Ugkxls8f1Rav4mRAg57dBeXshBbd6zPTxccu"',
      "YouTube Playables format",
    ],
    "/work/all-brain-no-luck": [
      "On Google Play in Australia and New Zealand",
      'href="https://play.google.com/store/apps/details?id=xyz.cavies.allbrainnoluck"',
    ],
    "/work/butterpaw": ["Retired prototype"],
    "/work/vpawhook": ["vPawHook has shut down.", "Sepolia testnet, October 2026"],
    "/work/skew": ["Educational"],
    "/work/emberline": [
      'href="https://emberline.cavies.studio"',
      // its public site lists four calculators and a model lab (checked 11 Dec 2026, slice 4, fault 8)
      "Four calculators with the working shown",
      "Synthetic sample",
      "does not by itself establish compliance",
    ],
  };
  // Labels must be visible on the page, so match the body without scripts
  // (the head's meta, Open Graph and JSON-LD descriptions do not count).
  const visibleHtml = (html) =>
    html
      .replace(/^[\s\S]*?<body[^>]*>/, "")
      .replace(/<script[\s\S]*?<\/script>/g, "");
  for (const [path, phrases] of Object.entries(expectations)) {
    const page = htmlByPath.get(path);
    assert.ok(page, `${path} is in the sitemap`);
    const html = visibleHtml(page);
    for (const phrase of phrases) {
      assert.ok(html.includes(phrase), `${path} shows ${phrase}`);
    }
  }
});

await test("game cases say their true status and return to the games page", () => {
  const home = htmlByPath.get("/");
  for (const slug of ["oddly-orderly", "all-brain-no-luck", "browser-games"]) {
    assert.ok(home.includes(`href="/work/${slug}"`), `${slug} linked from homepage`);
  }
  for (const [slug, status] of [
    ["oddly-orderly", "In development"],
    ["butterpaw", "Retired prototype"],
    ["all-brain-no-luck", "On Google Play in Australia and New Zealand"],
    ["browser-games", null],
  ]) {
    const page = htmlByPath.get(`/work/${slug}`);
    const shown = page.match(/<span class="case-status">([^<]*)<\/span>/)?.[1] ?? null;
    assert.equal(shown, status, `${slug} status`);
    assert.match(page, /href="\/games"[^>]*>[\s\S]*?Back to games/, `${slug} returns to the games page`);
  }
});

// What the site stopped saying on 25 Dec 2026: the retired products are not coming, All Brain No Luck is
// released, the browser games have no count, and the studio's name is Cavies Studio.
await test("no page holds the old claims about the games and the retired products", () => {
  assert.ok(htmlByPath.size > 30, "the site was crawled");
  for (const [path, html] of htmlByPath) {
    assert.ok(!html.includes("Four games in development"), `${path}: four games`);
    assert.ok(!html.includes("Cavies Labs"), `${path}: Cavies Labs`);
    assert.ok(!/\b53 (lightweight |browser )?games/.test(html), `${path}: 53 games`);
  }
  for (const slug of ["amoeba", "tyche", "vpawhook", "tender"]) {
    const page = htmlByPath.get(`/work/${slug}`);
    assert.ok(!/pre-launch|not launched|at launch|at an early stage|in development/i.test(page), `/work/${slug}: still says it is coming`);
  }
});

await test("Oddly Orderly's page shows the game and its trailer without autoplay", () => {
  const html = htmlByPath.get("/games/oddly-orderly");
  assert.ok(html, "the game's page is in the sitemap");
  const text = textOf(html);
  assert.ok(text.includes("A place for every little thing."));
  assert.ok(text.includes("Coming soon to Steam"));
  for (const platform of ["Windows", "macOS", "SteamOS and Steam Deck"]) {
    assert.ok(text.includes(platform), platform);
  }
  for (const feature of [
    "Over a hundred pages in twenty rooms",
    "More than one tidy way",
    "Four big pages",
    "No timers, no fail states",
    "Two sea otters, Odd and Order, keep you company",
    "A lofi theme for every room",
    "Mouse, controller or keyboard",
  ]) {
    assert.ok(text.includes(feature), feature);
  }
  assert.ok(
    text.includes(
      "The art, the music and some of the sound effects were made with generative AI tools during development, then reviewed, edited and arranged by us. The game does not use generative AI while it runs.",
    ),
    "the approved art note, word for word, on the game page",
  );
  const videos = html.match(/<video[^>]*>/g) ?? [];
  assert.equal(videos.length, 1, "one trailer");
  assert.ok(/\scontrols(?:=""|\s|>)/.test(videos[0]), "trailer has controls");
  assert.ok(videos[0].includes('preload="none"'), "trailer loads on request");
  assert.match(videos[0], /poster="\/games\/oddly-orderly\/[^"]+\.webp"/);
  assert.ok(!/autoplay/i.test(videos[0]), "no autoplay");
  const screenshots = new Set(
    [
      ...html.matchAll(
        /\/games\/oddly-orderly\/screenshots\/oddly-orderly-([a-z-]+)\.webp/g,
      ),
    ].map((match) => match[1]),
  );
  // The store's first eight, in the store's order (the game's GO-PUBLIC.md).
  assert.deepEqual(
    [...screenshots],
    [
      "keys",
      "snowman",
      "cutlery",
      "cake",
      "xylophone",
      "mail",
      "glitter",
      "leaves",
    ],
    "the store's first eight screenshots, in order",
  );
  assert.ok(
    text.includes(
      "two sea otters: one makes a little mess, one brings things back.",
    ),
    "the store's short description, word for word",
  );
  assert.ok(
    text.includes(
      "Odd makes a little mess and takes one shiny thing from every room; Order brings the last piece back. Everything Odd took is waiting at the end.",
    ),
    "the store's otters line, word for word",
  );
  assert.ok(
    text.includes("Twelve pages of play, from the keys by the door"),
    "the trailer's description counts its pages",
  );
  for (const path of gamePages.slice(1)) {
    assert.ok(html.includes(`href="${path}"`), `links ${path}`);
  }
  for (const [, href] of html.matchAll(/href="([^"]*steam[^"]*)"/gi)) {
    assert.match(href, /^https:\/\/store\.steampowered\.com\/app\/\d+/);
  }
  const game = structuredGraph(html).find(
    (node) => node["@type"] === "VideoGame",
  );
  assert.equal(game?.name, "Oddly Orderly", "VideoGame structured data");
  for (const invented of [
    "offers",
    "aggregateRating",
    "review",
    "datePublished",
  ]) {
    assert.ok(!(invented in game), `no ${invented}`);
  }
});

await test("Oddly Orderly's pages keep private and third-party things out", () => {
  for (const path of gamePages) {
    const html = htmlByPath.get(path);
    assert.ok(html, `${path} is in the sitemap`);
    assert.ok(
      !html.includes("cavies.xyz"),
      `${path}: no tester build or old domain`,
    );
    assert.ok(!/next fest/i.test(html), `${path}: no unannounced plans`);
    assert.ok(!/<iframe/i.test(html), `${path}: no embeds`);
    assert.ok(
      !/<script[^>]+src="https?:/i.test(html),
      `${path}: no third-party scripts`,
    );
    assert.ok(!html.includes('href="#"'), `${path}: no placeholder links`);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${path}: ids are unique`);
  }
});

await test("the press kit has the factsheet, the approved art note and working downloads", async () => {
  const html = htmlByPath.get("/games/oddly-orderly/press");
  const text = textOf(html);
  for (const fact of [
    "Factsheet",
    "Cavies Studio (self-published)",
    "Coming soon",
    "To be announced",
    "Windows, macOS, SteamOS/Linux (Steam)",
    "English. The game is wordless apart from its menus and page names.",
    "Single-player",
    "contact@cavies.studio",
  ]) {
    assert.ok(text.includes(fact), fact);
  }
  assert.ok(
    text.includes(
      "The art, the music and some of the sound effects were made with generative AI tools during development, then reviewed, edited and arranged by us. The game does not use generative AI while it runs.",
    ),
    "the approved art note, word for word",
  );
  const downloads = [
    ...html.matchAll(
      /<a[^>]*href="(\/games\/oddly-orderly\/[^"]+)"[^>]*\sdownload=""[^>]*>(.*?)<\/a>/gs,
    ),
  ];
  const types = { jpg: "image/jpeg", png: "image/png", mp4: "video/mp4" };
  const kinds = downloads.map(([, href]) => href.split(".").pop());
  assert.equal(
    kinds.filter((kind) => kind === "jpg").length,
    19,
    "the eighteen screenshots and the capsule, as JPEGs",
  );
  assert.ok(
    kinds.includes("png") && kinds.includes("mp4"),
    "logo, icon, trailer",
  );
  for (const [, href, inner] of downloads) {
    const response = await request(href);
    assert.equal(response.status, 200, href);
    const extension = href.split(".").pop();
    assert.equal(response.headers.get("content-type"), types[extension], href);
    const bytes = (await response.arrayBuffer()).byteLength;
    assert.ok(bytes <= 15_000_000, `${href} is at most 15 MB`);
    assert.ok(textOf(inner).includes(formatBytes(bytes)), `${href} size label`);
  }
});

await test("the privacy policy is the game's own, with an anchor per section", () => {
  const html = htmlByPath.get("/games/oddly-orderly/privacy");
  const text = textOf(html);
  assert.ok(text.includes("the privacy policy that ships with the game"));
  assert.match(text, /Effective date: [A-Z][a-z]+ \d{1,2}, \d{4}/);
  for (const id of [
    "what-the-app-stores",
    "optional-playtest-notes",
    "what-the-app-does-not-collect",
    "device-and-platform-services",
    "steam",
    "children",
    "deleting-local-data",
    "changes-to-this-policy",
    "privacy-contact",
  ]) {
    assert.ok(html.includes(`id="${id}"`), `#${id}`);
    assert.ok(html.includes(`href="#${id}"`), `#${id} is in the contents`);
  }
  assert.ok(text.includes("Oddly Orderly is published by Cavies Studio."));
  assert.ok(html.includes('href="mailto:contact@cavies.studio"'));
  assert.ok(html.includes('href="/games/oddly-orderly/support"'));
  assert.ok(!text.includes("private testing"));
  assert.ok(
    text.includes("which small shiny things the otters have taken"),
    "the game's current policy text",
  );
});

await test("the case study counts pages, names the showpieces and links the game", () => {
  const casePage = htmlByPath.get("/work/oddly-orderly");
  const text = textOf(casePage);
  assert.ok(text.includes("over a hundred pages"));
  assert.ok(!/100 levels/.test(text));
  assert.ok(text.includes("Four showpieces"));
  assert.ok(casePage.includes('href="/games/oddly-orderly"'));
  assert.ok(htmlByPath.get("/games").includes('href="/games/oddly-orderly"'), "the games page links the game");
});

await test("the home page and the work page carry their titles (Meow, 12 Dec 2026)", () => {
  const titleOf = (path) => htmlByPath.get(path)?.match(/<title>(.*?)<\/title>/)?.[1].replace(/&amp;/g, "&");
  assert.equal(titleOf("/"), "Cavies Studio | Business systems, games, websites and apps", "home title");
  assert.equal(titleOf("/work"), "Work: systems, websites, apps and games | Cavies Studio", "work title");
  assert.ok(!/frontend engineering/i.test(htmlByPath.get("/")), "the old home title, card text and page name are gone");
});

await test("the department pages: their own title, one h1, the social card, in the sitemap", () => {
  for (const { path, name, h1, title } of departmentPages) {
    const html = htmlByPath.get(path);
    assert.ok(html, `${path} is in the sitemap and answers 200`);
    assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1].replace(/&amp;/g, "&"), title, `${path} title`);
    const h1s = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/g)].map((m) => textOf(m[0]));
    assert.deepEqual(h1s, [h1 ?? name], `${path}: one h1, the department's name (/games has its own)`);
    assert.match(html, /<meta property="og:image" content="https:\/\/cavies\.studio\/brand\/social-card\.png"/, `${path} has the social card`);
    const cardAlt = html.match(/<meta property="og:image:alt" content="([^"]*)"/)?.[1];
    assert.ok(cardAlt && !/\u2014/.test(cardAlt), `${path}: the social card's alt text has no em-dash (${cardAlt})`);
    // the page's own words: the main element (the script payload carries the social card's alt text)
    const text = textOf(html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "");
    if (path !== "/games") assert.ok(text.includes("Department"), `${path} says Department`);
    assert.ok(!/small business/i.test(text), `${path}: businesses, never small businesses`);
    assert.ok(!/\u2014/.test(text), `${path} has no em-dash`);
    assert.ok(!/\$\s?\d/.test(text), `${path} names no price`);
    // the way to start, and the other two departments as rows
    // /games asks for a build by email instead of the contact page
    const way = path === "/games" ? /<main[\s\S]*href="mailto:contact@cavies\.studio\?subject=Ask%20for%20a%20build"[\s\S]*<\/main>/ : /<main[\s\S]*href="\/contact"[\s\S]*<\/main>/;
    assert.match(html, way, `${path} has the way to start`);
    const others = navOf(html, "Other departments");
    for (const d of departmentPages)
      assert.equal(others.includes(`href="${d.path}"`), d.path !== path, `${path} lists ${d.path} among the others: ${d.path !== path}`);
  }
});

await test("the menu and the footer lead to the department pages from every page, the current one marked", () => {
  for (const path of menuPages) {
    const html = htmlByPath.get(path);
    assert.ok(html, `${path} was fetched`);
    const menus = [navOf(html, "Main navigation"), navOf(html, "Mobile navigation"), navOf(html, "Departments")];
    for (const [k, menu] of menus.entries()) {
      for (const d of departmentPages) {
        assert.match(menu, new RegExp(`href="${d.path}"[^>]*>(?:(?!</a>)[\\s\\S])*${d.name}`), `${path}: menu ${k} leads to ${d.path}`);
        const link = menu.match(new RegExp(`<a[^>]*href="${d.path}"[^>]*>`))?.[0] ?? "";
        assert.equal(link.includes('aria-current="page"'), d.path === path, `${path}: menu ${k} marks ${d.path} only on its page`);
      }
      assert.ok(!/href="\/#(consulting|games|apps)"/.test(menu), `${path}: menu ${k} no longer jumps to the lobby's cards`);
    }
  }
});

await test("the department pages show their work, and every work link resolves", async () => {
  const work = {
    "/business-systems": ["/work/emberline", "/work/reai"],
    "/games": ["/games/oddly-orderly", "/games/oddly-orderly/press", "/privacy", "/playable-ads"],
    "/apps": ["/work/beigman-engineering", "/work/reai", "/work/emberline", "/services/business-websites", "/work"],
  };
  for (const { path } of departmentPages) {
    const main = htmlByPath.get(path).match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
    for (const href of work[path]) assert.ok(main.includes(`href="${href}"`), `${path} links ${href}`);
    const links = new Set([...main.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]));
    for (const href of links) {
      const response = await request(href, { redirect: "manual" });
      assert.equal(response.status, 200, `${path} links ${href}, which answers`);
      await response.arrayBuffer();
    }
    // pictures of real work are whole: each has its own width and height, and a name
    for (const img of main.match(/<img[^>]*>/g) ?? []) {
      assert.ok(attribute(img, "width") && attribute(img, "height"), `${path}: a picture keeps its shape (${img.slice(0, 80)})`);
    }
  }
  // the business systems page: the twelve fields, each into In action, and no client named
  const systems = htmlByPath.get("/business-systems");
  for (const field of ["Architectural", "Access", "Fire", "Acoustic", "Electrical", "Plumbing", "Mechanical", "Structural", "Office work", "Assistants", "Websites", "Playable ads"])
    assert.match(systems, new RegExp(`href="/in-action"[^>]*>[\\s\\S]{0,400}?${field}`), `the ${field} row leads into In action`);
  assert.ok(!/Beigman/.test(systems), "no client on the business systems page");
  assert.ok(textOf(systems).includes("Sample data"), "the window's sample data is labelled");
});

// Open items B, item 4: each department page links once to its own cut of /work, at the foot of its work,
// with the address /work's chip for it makes ("/work?department=games"), in the words the seat chose. The
// address opens /work on that department (the browser test of /work opens each of these addresses).
await test("each department page links once to its cut of /work, at the foot of its work", async () => {
  const query = { consulting: "business-systems", games: "games", apps: "apps" };
  for (const { path, id, name } of departmentPages) {
    const main = htmlByPath.get(path).match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
    const href = `/work?department=${query[id]}`;
    const links = [...main.matchAll(/<a[^>]*href="(\/work\?[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.deepEqual(links.map((m) => m[1]), [href], `${path}: one link into /work with a department`);
    assert.equal(textOf(links[0][2]).trim(), `All work in ${name}`, `${path}: its words`);
    // /games has no work grid: its link follows the playable ads strip
    const work = main.match(/<section[^>]*id="work"[\s\S]*?<\/section>/)?.[0] ?? "";
    if (path === "/games") assert.ok(main.indexOf(`href="${href}"`) > main.indexOf("</aside>"), `${path}: the link follows the strip`);
    else assert.ok(work.lastIndexOf("</ul>") >= 0 && work.indexOf(`href="${href}"`) > work.lastIndexOf("</ul>"), `${path}: the link is in its work section, after the grid`);
    const response = await request(href);
    assert.equal(response.status, 200, `${href} answers`);
    const html = await response.text();
    assert.match(html, /id="list"/, `${href} is /work`);
    assert.match(html, /<link rel="canonical" href="https:\/\/cavies\.studio\/work"/, `${href}: its canonical address is /work`);
    // the value is the one /work's chip for this department carries
    assert.match(html, new RegExp(`<button[^>]*data-filter="${query[id]}"[^>]*>${name}</button>`), `${query[id]} is the value of /work's ${name} chip`);
  }
});

// The films' row on /business-systems (slice 4, docs/PLAN.md "The seat's calls for slice 4"): between "How a
// job runs." and "Selected work.", five cards in the order of lib/workflow-demo.ts, each to its film's page,
// one link to the list, the made-up data said once, posters only and lazily. The lobby's line leads to it.
const filmSlugs = ["office", "fire", "fire-services", "architectural", "access"];
await test("/business-systems has the films' row: five cards in order, each linked, the note once, no film", () => {
  const systems = htmlByPath.get("/business-systems");
  const main = systems.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  const ids = [...main.matchAll(/<section[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id) => ["how", "films", "work"].includes(id)), ["how", "films", "work"], "the row sits between how a job runs and the work");
  const row = main.match(/<section[^>]*id="films"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.equal(textOf(row.match(/<h2[\s\S]*?<\/h2>/)?.[0] ?? ""), "Watch a whole job.", "its heading");
  const cards = row.match(/<li[\s\S]*?<\/li>/g) ?? [];
  assert.equal(cards.length, 5, "five cards");
  cards.forEach((card, k) => {
    const slug = filmSlugs[k];
    assert.ok(card.includes(`href="/workflow/${slug}"`), `card ${k + 1} links /workflow/${slug}`);
    const img = card.match(/<img[^>]*>/)?.[0] ?? "";
    assert.ok(img.includes(`workflow-demo-${slug}-poster`), `card ${k + 1} shows its poster`);
    assert.match(img, /loading="lazy"/, `card ${k + 1}'s poster is lazy`);
    assert.ok(attribute(img, "width") === "1920" && attribute(img, "height") === "1080", `card ${k + 1}'s poster keeps its shape`);
    assert.equal((card.match(/<h3[\s>]/g) ?? []).length, 1, `card ${k + 1} has its title`);
  });
  assert.ok(row.includes('href="/workflow"'), "one link to all the films");
  const note = "Screen recordings of real tools, on sample data, with made-up names and values.";
  assert.equal(textOf(row).split(note).length - 1, 1, "the made-up data is said once in the row");
  assert.ok(!/\.mp4/.test(systems), "no film on the page");
  assert.ok(!/<video/.test(systems), "no video on the page");
  assert.ok(!/—/.test(textOf(row)), "no em-dash");
  const lobby = htmlByPath.get("/");
  assert.match(lobby, /href="\/business-systems#films"[^>]*>(?:(?!<\/a>)[\s\S])*Five films of a whole job/, "the lobby's line leads to the row");
});

await test("the department pages read without JavaScript: the live parts are stills and presses in the HTML", () => {
  const systems = htmlByPath.get("/business-systems");
  assert.match(systems, /<img[^>]*plan-still-wide/, "the live window's still is in the HTML");
  assert.match(systems, /Step inside/);
  // its first screen: one keyboard stop to /in-action ("Step inside"), and the window's still, the page's
  // largest picture, is not lazy (review of PR #69). The lobby's window keeps both as they were.
  const firstScreen = systems.match(/<main[\s\S]*?id="fields"/)?.[0] ?? "";
  const stops = (firstScreen.match(/<a[^>]*href="\/in-action"[^>]*>/g) ?? []).filter((a) => !/tabindex="-1"/i.test(a));
  assert.equal(stops.length, 1, "one keyboard stop to /in-action on the first screen");
  const still = systems.match(/<img[^>]*plan-still-wide[^>]*>/)?.[0] ?? "";
  assert.ok(!/loading="lazy"/.test(still), "the window's still is fetched at once");
  const lobbyStill = htmlByPath.get("/").match(/<img[^>]*plan-still-wide[^>]*>/)?.[0] ?? "";
  assert.match(lobbyStill, /loading="lazy"/, "the lobby's still stays lazy");
  assert.ok(!/<iframe/.test(htmlByPath.get("/games")), "/games holds no frame");
  const apps = htmlByPath.get("/apps");
  const shown = apps.match(/<img[^>]*>/g)?.filter((img) => /beigman-engineering-home|reai-home|emberline-parallel-calculator/.test(img)) ?? [];
  assert.ok(shown.length >= 3, "the three lead pictures are in the HTML");
});

// /games (25 Dec 2026): the games a person can open today, then the ones on the way. Cat-a-Chef is coming
// soon (Meow, 25 Dec 2026): a name, a picture and a line, no button and no link anywhere.
await test("/games: one h1, the three play links, Oddly Orderly's page, Cat-a-Chef coming soon", () => {
  const html = htmlByPath.get("/games");
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, "one h1");
  for (const href of [
    "https://play.google.com/store/apps/details?id=xyz.cavies.allbrainnoluck",
    "https://www.youtube.com/playables/UgkxAFNPGYIpQeMRNzGLIvtR5jWgAJxcfdYq",
    "https://www.youtube.com/playables/Ugkxls8f1Rav4mRAg57dBeXshBbd6zPTxccu",
  ])
    assert.equal(main.split(`href="${href}"`).length - 1, 1, `${href} once`);
  for (const game of ["Case Glow Up", "Rosewater Bakery"]) assert.ok(main.includes(`aria-label="Play on YouTube: ${game}"`), `${game}: its own button name`);
  assert.ok(main.includes('href="/games/oddly-orderly"'), "Oddly Orderly links to its page");
  const card = (main.match(/<article[\s\S]*?<\/article>/g) ?? []).find((a) => a.includes("Cat-a-Chef")) ?? "";
  assert.ok(textOf(card).includes("Coming soon"), "Cat-a-Chef is coming soon");
  assert.ok(!/<a[\s>]|<button/.test(card), "Cat-a-Chef has no link and no button");
  assert.ok(textOf(main).indexOf("On the way") < textOf(main).indexOf("Oddly Orderly"), "Oddly Orderly is on the way");
  assert.ok(textOf(main).indexOf("Oddly Orderly") < textOf(main).indexOf("Cat-a-Chef"), "Cat-a-Chef follows it");
  const list = structuredGraph(html).find((n) => n["@type"] === "ItemList");
  assert.deepEqual(
    list.itemListElement.map((i) => [i.position, i.name, "url" in i]),
    [[1, "All Brain No Luck", true], [2, "Case Glow Up", true], [3, "Rosewater Bakery", true], [4, "Oddly Orderly", true], [5, "Cat-a-Chef", false]],
  );
});

await test("no crawled page links to Cat-a-Chef or offers it to play", () => {
  assert.ok(htmlByPath.size > 30, "the site was crawled");
  for (const [path, html] of htmlByPath) assert.ok(!/catachef|pawplate|play the demo/i.test(html), path);
});

await test("/games is a page now, where it was a redirect to the lobby", async () => {
  const response = await request("/games", { redirect: "manual" });
  assert.equal(response.status, 200);
  await response.arrayBuffer();
});

await test("trailing-slash forms of the redirected paths redirect too", async () => {
  for (const [path, status, target] of [
    ["/games/", 308, "/games"],
    ["/business-systems/", 308, "/business-systems"],
    ["/apps/", 308, "/apps"],
    ["/work/seispace", 301, "/#work"],
    ["/work/seispace/", 301, "/#work"],
    ["/work/dexpaid", 301, "/work"],
    ["/work/dexpaid/", 301, "/work"],
    ["/work/loosecoins", 301, "/work"],
    ["/work/loosecoins/", 301, "/work"],
    ["/work/reply-guy", 301, "/work"],
    ["/work/reply-guy/", 301, "/work"],
    ["/work/detourist", 301, "/work"],
    ["/work/detourist/", 301, "/work"],
    ["/work/launchreceipt", 301, "/work"],
    ["/work/launchreceipt/", 301, "/work"],
    ["/playable-ads/", 308, "/playable-ads"],
  ]) {
    const response = await request(path, { redirect: "manual" });
    assert.equal(response.status, status, path);
    const location = new URL(response.headers.get("location"), base);
    assert.equal(`${location.pathname}${location.hash}`, target, path);
  }
});

await test("service and Beigman pages expose real scope and useful links in HTML", () => {
  const service = htmlByPath.get("/services/business-websites");
  assert.ok(service.includes("Australia"));
  assert.ok(service.includes('href="/work/beigman-engineering"'));
  assert.ok(service.includes('href="/contact"'));
  assert.ok(service.includes("<details"), "FAQs work without JavaScript");
  const casePage = htmlByPath.get("/work/beigman-engineering");
  assert.ok(casePage.toLowerCase().includes("ongoing maintenance"));
  assert.ok(casePage.includes("SEO support"));
  assert.ok(casePage.includes('href="/services/business-websites"'));
});

await test("the practices page: one h1, its title, five films with their lengths, the way to send a job, one Microsoft 365", () => {
  const html = htmlByPath.get("/practices");
  assert.ok(html, "/practices is in the sitemap and answers 200");
  assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1], "Job systems for engineering and design practices | Cavies Studio");
  const h1s = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/g)].map((m) => textOf(m[0]));
  assert.deepEqual(h1s, ["Enter the job once. Sign it at the end."], "one h1");
  const films = html.match(/<ul[^>]*data-films[\s\S]*?<\/ul>/)?.[0] ?? "";
  assert.deepEqual(
    [...films.matchAll(/<a[^>]*href="(\/workflow\/[^"]+)"[\s\S]*?<\/a>/g)].map((m) => [m[1], textOf(m[0].match(/<span aria-hidden="true">[\s\S]*?<\/span>/)?.[0] ?? "")]),
    [
      ["/workflow/fire", "2:50"],
      ["/workflow/fire-services", "3:02"],
      ["/workflow/architectural", "3:04"],
      ["/workflow/access", "2:59"],
      ["/workflow/office", "1:36"],
    ],
    "five films in order, each with its length",
  );
  assert.ok(textOf(html).includes("Watch one job, 2 min 50 s"), "the first screen's film link");
  const demos = html.match(/<ul[^>]*data-demos[\s\S]*?<\/ul>/)?.[0] ?? "";
  const demoItems = demos.match(/<li>[\s\S]*?<\/li>/g) ?? [];
  const wanted = [
    ["Job to paid", "Open the demo", "https://tools.cavies.studio/job-to-paid/", []],
    ["Register and transmittal", "Open the tool", "https://tools.cavies.studio/register/", ["/practices/tools/drawing-register"]],
  ];
  assert.equal(demoItems.length, wanted.length, "a demo and a tool");
  wanted.forEach(([name, open, href, more], index) => {
    const item = demoItems[index];
    assert.ok(item.includes(`<h3>${name}</h3>`) && textOf(item).includes(`${open}: ${name}`), `${name}: its name and its link`);
    assert.deepEqual([...item.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), [href, href, ...more], `${name}: its picture and its link open it`);
  });
  assert.ok(textOf(html).includes("a register tool you can use on your own drawings. Both open on sample data."), "the register is a tool");
  assert.match(html, /<a[^>]*href="\/practices\/tools"[^>]*>See all the free tools for practices<\/a>/, "the hub's link");
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  assert.equal([...main.matchAll(/<a[^>]*href="\/contact\?help=systems"[^>]*>Send us one job<\/a>/g)].length, 2, "Send us one job, top and foot");
  const service = structuredGraph(html).find((node) => node["@type"] === "Service");
  assert.equal(service?.name, "Job systems for practices");
  assert.equal(service?.areaServed?.name, "Australia");
  assert.deepEqual(service?.provider, { "@id": `${canonicalOrigin}/#organization` });
  assert.ok(!/Microsoft|price|rating|FAQPage/i.test(JSON.stringify(structuredGraph(html))), "no product, price, rating or FAQ data");
  // the page and its head, without the scripts, which carry the words a second time
  const shown = html.replace(/<script[\s\S]*?<\/script>/g, "");
  assert.equal(shown.match(/Microsoft/g)?.length, 1, "Microsoft is named once");
  assert.ok(textOf(shown).includes("such as Microsoft 365"), "in the words Meow agreed");
  assert.ok(!/Beigman/.test(html), "no client named");
  assert.match(htmlByPath.get("/business-systems"), /href="\/practices"[^>]*>For practices/, "Business systems links it");
  assert.match(htmlByPath.get("/business-systems"), /aria-labelledby="practices-title"><div class="[^"]*band[^"]*">/, "the band has its styles");
  // what the privacy page says: providers handle what is sent, and the law may ask us to keep it
  assert.ok(!/never shared/i.test(html), "no promise the privacy page does not make");
  assert.ok(textOf(shown).includes("We delete it when you ask, unless the law says we must keep it."), "deletion, in the privacy page's words");
});

await test("contact route renders honest email and Telegram fallbacks without JavaScript", () => {
  const html = htmlByPath.get("/contact");
  assert.ok(html.includes("tin@cavies.studio"));
  assert.ok(html.includes("mailto:tin@cavies.studio"));
  assert.ok(html.includes("https://t.me/tincavies"));
  assert.ok(html.includes("<noscript"));
});

// Slice 6 of the revamp (12 Dec 2026): beside the form, what it asks, how long it takes and who replies
// when, then what comes next. The reply time is Meow's 24a: one business day.
await test("the contact page says what happens after you enquire", () => {
  const html = htmlByPath.get("/contact");
  const block = html.match(/<section[^>]*aria-labelledby="after-title"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.equal(textOf(block.match(/<h2[\s\S]*?<\/h2>/)?.[0] ?? ""), "After you enquire", "the heading");
  const facts = [...block.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [textOf(m[1]), textOf(m[2])]);
  assert.deepEqual(facts, [
    ["The form asks", "Your name and email, what you need help with, and a few lines on what you want to build or improve. Your website, if you want to add it."],
    ["Time to fill in", "About two minutes."],
    ["Who replies", "A person replies within one business day."],
  ], "the three facts");
  assert.match(textOf(block), /Next: a reply in writing\. A call or a quick demo if you want one\. All free\.$/, "what comes next");
});

// Slice 7 of the revamp (12 Dec 2026): a smaller first step opens Work with us, before the three cards,
// and the same promise sits in one line at the top of /contact (Meow's 25a with 27a).
await test("Work with us opens with a smaller first step, and /contact says it at the top", () => {
  const home = htmlByPath.get("/");
  const pricing = home.match(/<section[^>]*id="pricing"[\s\S]*?<\/section>/)?.[0] ?? "";
  const start = pricing.match(/<div class="pricing-start">([\s\S]*?)<div class="pricing-grid">/)?.[1] ?? "";
  assert.ok(start, "the block comes before the three cards");
  assert.equal(textOf(start.match(/<h3[\s\S]*?<\/h3>/)?.[0] ?? ""), "Start small.", "its title");
  assert.equal(
    textOf(start.match(/<p[\s\S]*?<\/p>/)?.[0] ?? ""),
    "Send what you have. A person reads it and replies in writing with what we would build first, and why. Rather have a chat? Ask for a call or a quick demo. All of it is free, and the reply is yours to keep.",
    "its words",
  );
  assert.match(start, /href="\/contact"[^>]*>Send what you have/, "one link, to the enquiry form");
  assert.doesNotMatch(textOf(start), /\$|\d|audit|consultation|book/i, "no price, number, audit, consultation or booking");
  const contact = htmlByPath.get("/contact");
  const heading = contact.match(/<main[\s\S]*?<\/header>/)?.[0] ?? "";
  assert.ok(
    textOf(heading).endsWith("Start small. Send what you have, and a person replies in writing with what we would build first, and why. All free."),
    "the promise at the top of /contact",
  );
});

// 12 Dec 2026: the home page ends with six first questions (Meow's 30a), the block the business websites page uses.
await test("the home page has Good questions, six closed questions, after Work with us", () => {
  const home = htmlByPath.get("/").replace(/<script[\s\S]*?<\/script>/g, "");
  const section = home.match(/<section[^>]*aria-labelledby="home-questions-title"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(section, "the questions section is on the page");
  assert.equal(textOf(section.match(/<h2[\s\S]*?<\/h2>/)?.[0] ?? ""), "Good questions.", "its title");
  const pricingAt = home.indexOf('id="pricing"');
  const questionsAt = home.indexOf('id="home-questions-title"');
  const footerAt = home.indexOf("<footer");
  assert.ok(pricingAt >= 0, "Work with us is on the page");
  assert.ok(home.includes('id="questions"'), "the block's own anchor is on the page");
  assert.ok(questionsAt > pricingAt, "it follows Work with us");
  assert.ok(footerAt > questionsAt, "it comes before the footer");
  assert.equal(textOf(home.slice(footerAt)).split("Made in Australia.").length - 1, 1, "the footer says Made in Australia. once");
  assert.ok(!/FAQPage/.test(htmlByPath.get("/")), "the home page carries no FAQPage structured data");
  assert.match(section, /href="\/contact"[^>]*>Send what you have/, "one link, to the enquiry form");
  const items = [...section.matchAll(/<details[\s\S]*?<\/details>/g)].map((m) => m[0]);
  assert.equal(items.length, 6, "six questions");
  assert.ok(items.every((item) => !/<details[^>]*\bopen\b/.test(item)), "all six start closed");
  const text = textOf(section);
  for (const [question, answer] of [
    ["How much will it cost?", "It depends on what you need built. Business systems, websites and apps are monthly, with a tailored quote. A playable ad is a fixed price, quoted in a day. The first reply is free, and the scope and fee are agreed before kickoff."],
    ["How long will it take?", "It depends on the scope. Send what you have, and the first reply says what we reckon should be built first, and why. The timing is agreed with the scope, before kickoff."],
    ["I’m not technical. Is that a problem?", "No worries. Tell us how your business runs today, in your own words. We build the system around that, and you make the calls."],
    ["What if I only have a rough idea?", "Too easy. A rough idea is enough to start. Send what you have. A person reads it and replies in writing with what we would build first, and why. Rather have a chat? Ask for a call or a quick demo. All of it is free."],
    ["What happens after launch?", "We keep improving it with you. Updates, fixes and new priorities go into the monthly scope we agree. A playable ad comes with one round of changes."],
    ["Who owns the code and designs?", "You do. You own the code and designs we make for you."],
  ]) {
    assert.ok(text.includes(`${question}${answer}`), `the questions say: ${question}`);
  }
  assert.ok(!/—/.test(text), "no em-dash");
});

// 12 Dec 2026: Meow had the house rules section taken off the home page ("it looks a bit out of place").
await test("the home page has no House rules section", () => {
  const home = htmlByPath.get("/");
  assert.ok(home, "/ is in the sitemap");
  assert.doesNotMatch(textOf(home.replace(/<script[\s\S]*?<\/script>/g, "")), /House rules/i, "no House rules heading");
  assert.doesNotMatch(home.replace(/<script[\s\S]*?<\/script>/g, ""), /house-rule/, "no house-rule class");
});

await test("the tools hub: eleven in one list, one link each, to a tool's page where it has one, the demo last and marked", () => {
  const html = htmlByPath.get("/practices/tools");
  assert.ok(html, "/practices/tools is in the sitemap and answers 200");
  assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1], "Free tools for engineering and design practices | Cavies Studio");
  const items = (html.match(/<ul[^>]*data-tools[\s\S]*?<\/ul>/)?.[0] ?? "").match(/<li>[\s\S]*?<\/li>/g) ?? [];
  assert.deepEqual(
    items.map((item) => [...item.matchAll(/href="([^"]+)"/g)].map((m) => m[1])),
    ["register", "review-comments", "fee-proposal", "variations", "markup-schedule", "deliverables-due", "site-inspection", "hours-to-invoice", "rfi-log", "who-is-on-what", "job-to-paid"]
      .map((folder) => [toolPages.find((page) => page.folder === folder)?.path ?? `https://tools.cavies.studio/${folder}/`]),
  );
  assert.deepEqual(items.map((item) => item.includes("Demo on sample data")), [...Array(10).fill(false), true], "one demo, the last");
  assert.match(html, /href="\/contact\?help=systems&amp;tool=tools"[^>]*>Send us one job</, "the enquiry names the tools page");
});

for (const { folder, path, title, pictures, sample, starts } of toolPages) {
  await test(`the ${folder} tool page: its parts, its pictures, its sample file, its enquiry link, and no price, rating or FAQ data`, async () => {
    const html = htmlByPath.get(path);
    assert.ok(html, `${path} is in the sitemap and answers 200`);
    assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1], `${title} | Cavies Studio`);
    const shown = html.replace(/<script[\s\S]*?<\/script>/g, "");
    assert.deepEqual([...shown.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => textOf(m[1])).slice(0, 5), [
      "How it works", "What you get", "What it does not do", "Your entries", "Want this built around how your practice works?",
    ]);
    assert.match(shown, new RegExp(`<a[^>]*href="https://tools\\.cavies\\.studio/${folder}/"[^>]*>Open the tool</a>`));
    assert.match(shown, new RegExp(`href="/contact\\?help=systems&amp;tool=${folder}"[^>]*>Send us one job<`));
    for (const href of ["/practices/tools", "/practices"]) assert.ok(shown.includes(`href="${href}"`), `links ${href}`);
    const related = [...shown.matchAll(/href="(\/practices\/tools\/[a-z-]+)"[^>]*>Another tool/g)].map((m) => m[1]);
    assert.equal(related.length, 1, "one other tool's page");
    assert.ok(related[0] !== path && toolPaths.includes(related[0]), `${related[0]} is another tool's page`);
    const captions = shown.match(/<figcaption>[\s\S]*?<\/figcaption>/g);
    assert.equal(captions.length, 2, "the screen and the output");
    for (const caption of captions) assert.match(caption, /Sample data/);
    for (const file of pictures) {
      assert.ok(shown.includes(`href="/practices/tools/${file}"`), `shows ${file}`);
      assert.equal((await request(`/practices/tools/${file}`)).status, 200, file);
    }
    assert.ok(!/Microsoft/.test(html), "Microsoft is not named");
    const graph = structuredGraph(html);
    assert.deepEqual(graph.find((node) => node["@type"] === "BreadcrumbList").itemListElement.map((step) => step.item), [
      `${canonicalOrigin}/`, `${canonicalOrigin}/practices`, `${canonicalOrigin}/practices/tools`, `${canonicalOrigin}${path}`,
    ]);
    assert.ok(!/price|rating|offers|FAQPage/i.test(JSON.stringify(graph)), "no price, rating or FAQ data");
    assert.ok(shown.includes(`href="/practices/tools/${sample}"`), "links its sample file");
    const file = await request(`/practices/tools/${sample}`);
    assert.equal(file.status, 200);
    assert.ok(Buffer.from(await file.arrayBuffer()).toString("utf8").startsWith(starts), "the tool's own file");
  });
}

// The page of NCC 2025 dates is held back until the switch in lib/held-pages.ts is on.
const nccPath = "/practices/tools/ncc-2025-adoption-dates";
await test(`the NCC 2025 dates page is ${nccDatesOn ? "public: in the sitemap, linked from the hub, its answer worked out in the browser" : "switched off: a 404, no sitemap entry, no link on any page"}`, async (t) => {
  const linked = [...htmlByPath].filter(([, html]) => html.includes(nccPath)).map(([path]) => path);
  if (!nccDatesOn) {
    assert.equal((await request(nccPath)).status, 404);
    assert.ok(!(await (await request("/sitemap.xml")).text()).includes(nccPath));
    assert.deepEqual(linked, []);
    return;
  }
  const html = htmlByPath.get(nccPath);
  assert.ok(html, "in the sitemap and answers 200");
  assert.deepEqual(linked.sort(), ["/practices/tools", nccPath]);
  assert.equal((html.split("data-states")[1].split("</section>")[0].match(/<h3/g) ?? []).length, 8, "all eight are in the page without a script");
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const page = await browser.newPage({ width: 390, height: 844 });
  await page.goto(new URL(nccPath, base).href);
  const answer = `document.querySelector("[data-answer]").innerText`;
  const pick = (name, k) => `document.querySelectorAll('input[name="${name}"]')[${k}].click()`;
  // on a busy machine the script can still be starting, and a question takes a moment to be drawn
  await page.waitFor(`Object.keys(document.querySelector('input[name="ncc-state"]') ?? {}).some((key) => key.startsWith("__reactProps"))`);
  await page.evaluate(pick("ncc-state", 2));
  await page.waitFor(`!!document.querySelector('input[name="ncc-0"]')`);
  await page.evaluate(pick("ncc-0", 1));
  await page.waitFor(`!!document.querySelector("[data-answer] h3")`);
  assert.match(await page.evaluate(answer), /Queensland\s+NCC 2022 can still be used[\s\S]*Building Act 1975, section 37\s+Read \d+ \w+ 20\d\d/);
  // another state starts again
  await page.evaluate(pick("ncc-state", 0));
  await page.waitFor(`!document.querySelector("[data-answer] h3")`);
  assert.doesNotMatch(await page.evaluate(answer), /Queensland/);
  assert.equal(await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), true, "nothing runs off a phone's side");
});

await test("a tool without a page has none", async () => {
  assert.equal((await request("/practices/tools/no-such-tool")).status, 404);
});

await test("an enquiry link from a tool starts the form with a line the visitor can change or clear; an unknown key adds nothing", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const page = await browser.newPage({ width: 1280, height: 900 });
  const read = `(() => { const b = document.querySelector("#enquiry-brief"); return { brief: b.value, service: document.querySelector('input[name="enquiry-service"]:checked')?.closest("label")?.textContent.trim() ?? document.querySelector('[name="enquiry-service"]:checked')?.value ?? "" }; })()`;
  const open = async (query) => {
    await page.goto(new URL(`/contact${query}`, base).href);
    await page.waitFor(`document.querySelector("#enquiry-brief") && !document.querySelector("fieldset").disabled`);
    return page.evaluate(read);
  };
  const line = "I was looking at the drawing register tool.";
  const first = await open("?help=systems&tool=register");
  assert.equal(first.brief, `${line}\n\n`);
  assert.match(first.service, /Business systems/i);
  // deleted by the visitor, it stays deleted
  await page.evaluate(`(() => { const b = document.querySelector("#enquiry-brief"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(b, ""); b.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  assert.equal((await page.evaluate(read)).brief, "");
  await open("?help=systems&tool=register");
  await page.evaluate(`[...document.querySelectorAll("form button")].find((b) => b.textContent === "Clear form").click()`);
  await page.waitFor(`document.querySelector("#enquiry-brief").value === ""`);
  for (const key of ["nothing-we-know", "constructor", "%3Cb%3Ehello%3C%2Fb%3E"]) {
    assert.equal((await open(`?help=systems&tool=${key}`)).brief, "", key);
    assert.ok(!(await page.evaluate("document.body.innerText")).includes("hello"), "no text from the address on the page");
  }
  // with a whole scope as well, both lines, the tool's first
  assert.equal((await open("?help=systems&stage=new&timing=soon&tool=register")).brief, `${line}\n\nWe need a new system for our business, starting as soon as possible.\n\n`);
});

await test("the privacy page says the site counts visits with Cloudflare Web Analytics, and no longer says it has no analytics", () => {
  const html = htmlByPath.get("/privacy");
  assert.ok(html, "/privacy is in the sitemap");
  const text = textOf(html.replace(/<script[\s\S]*?<\/script>/g, ""));
  assert.ok(text.includes("We count visits with Cloudflare Web Analytics."), "the new sentence");
  assert.ok(text.includes("a count of visits made without cookies"), "the summary names the count");
  assert.ok(text.includes("Version 7. Effective 26 December 2026."), "the version line is dated");
  assert.ok(text.includes("What you enter in our free tools for practices, at tools.cavies.studio, stays in your browser, on your device, and none of it is sent to us."), "the tools' sentence");
  assert.ok(text.includes("a sole trader in Australia (ABN 34 606 128 810)"), "the operator line gives the ABN");
  // version 6: the light and dark switch keeps its choice in the browser (Meow, 13 Dec 2026)
  assert.ok(text.includes("Our own code sets no cookies. Two of your choices are kept in your browser, on your device, and are not sent to us: light or dark, if you use the switch, and sound on or off on the In action page."), "the switch's sentence");
  assert.ok(!text.includes("stores nothing in your browser"), "the old sentence is gone");
  assert.ok(!/We do not use analytics/i.test(text), "the old paragraph is gone");
  assert.ok(!/It has no analytics/i.test(text), "the old summary line is gone");
  assert.ok(!/small business/i.test(text), "businesses, never small businesses");
  assert.ok(!/—/.test(text), "no em-dash");
});

await test("the playable ads page has three idle demo frames, five networks and no prices or claims", () => {
  const html = htmlByPath.get("/playable-ads");
  assert.ok(html, "/playable-ads is in the sitemap");
  // Visible text only: scripts carry the framework's own payload.
  const text = textOf(html.replace(/<script[\s\S]*?<\/script>/g, ""));
  const frames = html.match(/<iframe[^>]*>/g) ?? [];
  assert.equal(frames.length, 3, "three demo frames");
  for (const frame of frames) {
    assert.ok(/sandbox="allow-scripts"/.test(frame), "sandboxed, scripts only");
    assert.ok(!/allow-same-origin/.test(frame), "opaque origin");
    assert.ok(/\stitle="[^"]+"/.test(frame), "titled");
    assert.ok(/loading="lazy"/.test(frame), "lazy");
    assert.ok(!/\ssrc=/.test(frame), "nothing loads before Tap to play");
  }
  assert.equal(
    (html.match(/Tap to play/g) ?? []).length >= 3,
    true,
    "a Tap to play button per demo",
  );
  for (const name of ["Rise & Squeeze", "Lantern Burst", "Tide Jars"]) {
    assert.ok(text.includes(name), name);
  }
  assert.ok(text.includes("Our own game, about 20 seconds of play."));
  assert.ok(text.includes("One build, exported for:"));
  const networks = [...html.matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]);
  for (const network of [
    "Unity Ads",
    "AppLovin",
    "Google App campaigns",
    "TikTok",
    "Meta",
  ]) {
    assert.ok(networks.includes(network), network);
  }
  assert.ok(!text.includes("Moloco"), "Moloco is not listed");
  assert.ok(text.includes("published specs"));
  assert.ok(text.includes("Fixed price, quoted in a day."));
  assert.ok(html.includes('id="quote"'), "quote section for the end button");
  assert.ok(html.includes('role="radiogroup"'), "enquiry form is on the page");
  assert.ok(text.includes("Playable ads"), "service is offered");
  assert.ok(!/[$€£]\s?\d|US\$|AUD|USD/.test(text), "no prices");
  for (const banned of [
    /approved by/i,
    /tested on/i,
    /certified/i,
    /small businesses/i,
    /installs?/i,
    /conversion/i,
    /revenue/i,
    /ROAS/i,
    /from \d/i,
  ]) {
    assert.ok(!banned.test(text), `no ${banned}`);
  }
  assert.ok(!/<script[^>]+src="https?:/i.test(html), "no third-party scripts");
  const graph = structuredGraph(html);
  assert.ok(graph.some((node) => node["@type"] === "Service"));
  assert.ok(
    !graph.some((node) => "offers" in node || "aggregateRating" in node),
  );
});

await test("the demo files are served and may be framed by our own page only", async () => {
  for (const id of ["rise-squeeze", "lantern-burst", "tide-jars"]) {
    const response = await request(`/playable-ads/demos/${id}/`);
    assert.equal(response.status, 200, id);
    assert.match(response.headers.get("content-type"), /text\/html/, id);
    assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN", id);
    assert.equal(response.headers.get("x-robots-tag"), "noindex", id);
    const policy = response.headers.get("content-security-policy");
    assert.ok(policy?.startsWith("sandbox allow-scripts;"), id);
    assert.ok(policy.includes("connect-src 'none'"), id);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", id);
    assert.ok((await response.text()).length > 0, id);
  }
  const page = await request("/playable-ads");
  assert.equal(page.headers.get("x-frame-options"), "DENY", "the page itself");
  await page.arrayBuffer();
});

// Names the page no longer uses: a film has one too close to each.
const retiredNames = ["Ines Varga", "Marlowby Bakery", "MBY", "Ashby Vale"];
// the films' own made-up names: the page keeps clear of them (Nina Castell, Corvell Builders, Lantern Row
// and 18 Kelvin Rise are the page's own, in the same roles, and stay)
const filmNames = [
  "Wrenfield", "W-0412", "P-0412", "Saltmarsh Row", "AC-101", "Imogen Darrow", "Callum Ashby", "Maren Ostby",
  "Rhea Oduya", "Theo Kerrigan", "Mina Sorensen", "Gareth Lund", "Calder & Finch", "Calder &amp; Finch", "CF-2611",
  "P-2611", "Wickerby Mews", "Bryn Hatherley", "Kiran Aldous", "Lena Whitcombe", "FS-101", "FS-102",
  "Brackenwood", "Marlow Bake Shops", "Tomas Beckwith", "Rowan Hale", "Isla Fenwick", "Cedar Row", "E-0231",
  "Q-0231", "A-0231",
];
await test("the in-action page is public: indexable, in the sitemap, linked from its department in the menu and from the footer, with its presses and its film", async () => {
  const response = await request("/in-action");
  assert.equal(response.status, 200);
  const html = await response.text();
  // public since Meow's pick on 10 Dec: noindex only on a noindex build (the test Worker), like every page
  assert.equal(/<meta name="robots" content="[^"]*noindex/.test(html), expectNoindex, "indexable, except on a noindex build");
  // names retired because a film uses one too close to them (Noel Varga, Marlow Bake Shops, Callum Ashby)
  for (const old of retiredNames) assert.ok(!html.includes(old), `no ${old} on the page`);
  for (const name of filmNames) assert.ok(!html.includes(name), `no ${name}, a film's name, on the page`);
  // the menu: a navbar of real buttons, the fields in Meow's order, no Start
  const nav = html.match(/<nav[^>]*aria-label="Fields"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
  const names = [...nav.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map((m) => m[1]);
  assert.deepEqual(
    names,
    ["Architectural", "Access", "Fire", "Acoustic", "Electrical", "Plumbing", "Mechanical", "Structural", "Office work", "Assistants", "Websites", "Playable ads"],
    "the navbar's fields, in order",
  );
  assert.ok(!/<button[^>]*>Start/.test(html), "no Start: the first press is a pick");
  const presses = html.match(/<button[^>]*data-i="\d"/g) ?? [];
  assert.equal(presses.length, 4, "a press for each of the drawing's four openings");
  // the other scenes' one press each, real buttons in the HTML
  for (const label of ["Confirm", "Send", "Sign", "Take the handover", "Launch"]) assert.match(html, new RegExp(`<button[^>]*data-front[^>]*><span[^>]*>${label}</span>`), `the ${label} press`);
  assert.match(html, /href="\/contact"[^>]*>Tell us about your work/, "the link to the enquiry form, also without JavaScript");
  assert.match(html, /Sample data: every name, business, address, number, message and drawing here is made up\./);
  // every field and what it shows, in the text version for anyone without the 3D
  for (const field of names) assert.match(html, new RegExp(`<h3>${field}</h3>`), `the text version lists ${field}`);
  assert.match(html, /<dt>Section<\/dt><dd>310UB40\.4<\/dd>/, "and what a drawing field shows");
  assert.ok(!/autoplay/i.test(html), "no autoplay");
  assert.ok(htmlByPath.has("/in-action"), "in the sitemap");
  // the menu leads to its department (Business systems, whose card leads here); the footer links it beside Work
  const home = htmlByPath.get("/");
  const menu = home.match(/<nav[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
  assert.match(menu, /href="\/business-systems"[^>]*>[\s\S]*?Business systems<\/a>/, "the menu links its department");
  assert.match(htmlByPath.get("/business-systems"), /href="\/in-action"/, "its department leads here");
  const footerNav = home.match(/<nav[^>]*class="footer-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
  assert.match(footerNav, /href="\/work">Work<\/a><a[^>]*href="\/in-action">In action<\/a>/, "the footer links it beside Work");
  // the film "One press" on the end card: reachable without JavaScript, with its own music credit
  assert.match(html, /href="\/in-action\/one-press\.mp4"/, "the film is linked in the text version");
  assert.match(html, /Music: &quot;Stylin&#x27;&quot; by JMHBM\.|Music: "Stylin'" by JMHBM\./, "the film's own credit");
  const piece = await request("/in-action/pilot-how-it-works.mp4", {
    headers: { range: "bytes=0-1" },
  });
  assert.equal(piece.status, 206, "the recording answers byte ranges");
  assert.match(piece.headers.get("cache-control") ?? "", /max-age=86400/, "the recording is cached for a day");
  await piece.arrayBuffer();
  const film = await request("/in-action/one-press.mp4", { headers: { range: "bytes=0-1" } });
  assert.equal(film.status, 206, "the film answers byte ranges");
  assert.match(film.headers.get("cache-control") ?? "", /max-age=86400/, "the film is cached for a day");
  await film.arrayBuffer();
  for (const id of ["calc", "lab"]) {
    const rec = await request(`/in-action/${id}-how-it-works.mp4`, { headers: { range: "bytes=0-1" } });
    assert.equal(rec.status, 206, `the ${id} recording answers byte ranges`);
    await rec.arrayBuffer();
  }
  // the lab's two stored runs, fetched only when a fire is placed
  for (const run of ["lab-FS1.bin", "lab-FS2.bin"]) {
    const bin = await request(`/in-action/${run}`, { method: "HEAD" });
    assert.equal(bin.status, 200, run);
  }
  const stills = ["email", "invoice", "layout", "calc", "lab", "reai"].flatMap((id) => [`${id}-still-wide.webp`, `${id}-still-tall.webp`]);
  for (const file of ["one-press-poster.webp", "pilot-how-it-works-poster.webp", "calc-how-it-works-poster.webp", "lab-how-it-works-poster.webp", "still-wide.webp", "still-tall.webp", ...stills]) {
    const still = await request(`/in-action/${file}`);
    assert.equal(still.status, 200, file);
    assert.match(still.headers.get("cache-control") ?? "", /max-age=86400/, `${file} is cached for a day`);
    await still.arrayBuffer();
  }
});

// The lobby's department links in a real browser (review of PR #66, the blocking finding): a press of
// 01, 02 or 03 in the menu or the footer lands on that department's card from anywhere on the page, and so
// does a first load of /#consulting, /#games, /#apps and /games. Landed means the window's middle is on
// that card and its title is whole, under the menu and covered by nothing. The cards are sticky, so an id
// on a card was scrolled to where the card was drawn at that moment: from the reel, a bunched stack.
const departmentIds = ["consulting", "games", "apps"];
const landedJs = (id) => `(() => {
  const card = document.querySelector('[data-card][data-tone="${id}"]');
  const title = card.querySelector("h2");
  const header = document.querySelector("header").getBoundingClientRect().bottom;
  const r = title.getBoundingClientRect();
  const name = (el) => el?.closest("[data-card]")?.dataset.tone ?? el?.closest("section, footer")?.id ?? el?.tagName ?? "nothing";
  const problems = [];
  if (r.top < header - 0.5 || r.bottom > innerHeight + 0.5)
    problems.push("its title is at " + Math.round(r.top) + " to " + Math.round(r.bottom) + " (menu ends at " + Math.round(header) + ")");
  else
    for (const [x, y] of [[r.left + 4, r.top + 4], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 4, r.bottom - 4]]) {
      const hit = document.elementFromPoint(x, y);
      if (!card.contains(hit)) problems.push("its title is under " + name(hit));
    }
  const middle = document.elementFromPoint(innerWidth / 2, (header + innerHeight) / 2);
  if (!card.contains(middle)) problems.push("the window shows " + name(middle));
  return problems.join("; ") || "ok";
})()`;
// Waits until the page has stopped scrolling (the page scrolls smoothly), and returns where it is.
const settleJs = `new Promise((resolve) => {
  let last = -1, same = 0, n = 0;
  const tick = () => {
    n++;
    if (scrollY === last) same++;
    else { same = 0; last = scrollY; }
    if ((same >= 5 && n >= 8) || n > 100) resolve(scrollY);
    else setTimeout(tick, 100);
  };
  setTimeout(tick, 100);
})`;
// Where a visitor may be when they press: the top, each card in its place (measured with the cards not
// sticky, then put back), the middle of the reel, the foot of the page.
const startsJs = `(() => {
  const cards = [...document.querySelectorAll("[data-card]")];
  cards.forEach((c) => (c.style.position = "static"));
  const tops = cards.map((c) => c.getBoundingClientRect().top + scrollY);
  cards.forEach((c) => (c.style.position = ""));
  const header = document.querySelector("header").offsetHeight;
  const reel = document.getElementById("work");
  return [
    ["the top", 0],
    ...tops.map((t, k) => ["card " + (k + 1), Math.round(t - header - 20)]),
    ["the reel", Math.round(reel.getBoundingClientRect().top + scrollY + reel.offsetHeight / 2)],
    ["the footer", document.documentElement.scrollHeight],
  ];
})()`;
const hydratedJs = `!!document.querySelector("#work[data-live]") && document.querySelector("[data-card]").style.getPropertyValue("--cover") !== ""`;

await test("the lobby's rows and first loads land on their card; the menu enters the department pages", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ width, height });
    await page.goto(new URL("/", base).href);
    await page.waitFor(hydratedJs);
    const phone = await page.evaluate(`getComputedStyle(document.querySelector('nav[aria-label="Main navigation"]')).display === "none"`);
    const centre = (selector) =>
      page.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    // the directory's rows still lead to the cards. They sit under the top (the ways to start), so a row
    // below the window is first brought to its middle, as a visitor scrolls to it
    for (const id of departmentIds) {
      await t.test(`${width}x${height}: the ${id} row from the directory`, async () => {
        const row = `ol a[data-dept][href="#${id}"]`;
        await page.evaluate(`(() => { const root = document.documentElement; root.style.scrollBehavior = "auto"; window.scrollTo(0, 0); root.style.scrollBehavior = ""; })()`);
        await page.evaluate(settleJs);
        await page.evaluate(`(() => {
          const r = document.querySelector(${JSON.stringify(row)}).getBoundingClientRect();
          if (r.bottom > innerHeight) window.scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
        })()`);
        await page.evaluate(settleJs);
        await page.click(...(await centre(row)));
        await page.evaluate(settleJs);
        assert.equal(await page.evaluate(landedJs(id)), "ok");
      });
    }
    // the menu's departments open their pages
    for (const { path } of departmentPages) {
      await t.test(`${width}x${height}: the menu enters ${path}`, async () => {
        await page.goto(new URL("/", base).href);
        await page.waitFor(hydratedJs);
        if (phone) {
          await page.click(...(await centre("header summary")));
          await page.waitFor(`document.querySelector("header details").open`);
        }
        await page.click(...(await centre(`header nav[aria-label="${phone ? "Mobile" : "Main"} navigation"] a[href="${path}"]`)));
        assert.equal(await page.waitFor(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete" && location.pathname`), path);
      });
    }
    await page.close();

    for (const path of ["/#consulting", "/#games", "/#apps"]) {
      await t.test(`${width}x${height}: a first load of ${path}`, async () => {
        const first = await browser.newPage({ width, height });
        await first.goto(new URL(path, base).href);
        await first.waitFor(hydratedJs);
        await first.evaluate(settleJs);
        const id = path.split("#")[1];
        assert.equal(await first.evaluate(landedJs(id)), "ok");
        await first.close();
      });
    }
  }
});

// The department pages in a real browser: without JavaScript, with reduced motion, by keyboard, in a short
// phone window; each first load's weight; and their live parts, which load only when seen or pressed.
const bytesJs = `(() => {
  const nav = performance.getEntriesByType("navigation")[0];
  const res = performance.getEntriesByType("resource");
  return { bytes: (nav?.transferSize ?? 0) + res.reduce((n, e) => n + (e.transferSize || 0), 0), requests: res.length + 1, names: res.map((e) => e.name) };
})()`;
// Text that is cut off, under something, or outside the window's width: the page's problems, in words
const pageProblemsJs = `(() => {
  const problems = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) problems.push("the page scrolls sideways: " + document.documentElement.scrollWidth);
  const main = document.querySelector("main");
  for (const el of main.querySelectorAll("h1, h2, h3, p, a, button, li, dt, dd")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || +s.opacity === 0) {
      if (!el.closest("[aria-hidden=true]")) problems.push("hidden: " + el.textContent.trim().slice(0, 40));
      continue;
    }
    if (r.left < -1 || r.right > innerWidth + 1) problems.push("off the side: " + el.textContent.trim().slice(0, 40));
  }
  return problems;
})()`;
// Is this element's text on top where it is drawn: scrolled into view, its middle and corners hit itself
const coveredJs = (selector) => `(() => {
  const out = [];
  const header = document.querySelector("header").getBoundingClientRect().bottom;
  for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
    if (el.closest("[aria-hidden=true]")) continue;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.height > innerHeight - header) continue;
    for (const [x, y] of [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + 3], [r.right - 3, r.bottom - 3]]) {
      const hit = document.elementFromPoint(x, y);
      if (hit && !el.contains(hit) && !hit.contains(el)) { out.push(el.textContent.trim().slice(0, 30) + " is under " + (hit.className || hit.tagName)); break; }
    }
  }
  document.documentElement.style.scrollBehavior = "auto";
  scrollTo(0, 0);
  document.documentElement.style.scrollBehavior = "";
  return out;
})()`;

await test("the department pages in a browser: no JavaScript, reduced motion, keyboard, short phones, first load", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  // the live parts first: a browser that has drawn many WebGL tabs may stop giving out contexts
  await t.test("/business-systems: the live window loads when seen, and is a still with reduced motion", async () => {
    const calm = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
    await calm.goto(new URL("/business-systems", base).href);
    await new Promise((r) => setTimeout(r, 2500));
    assert.equal(await calm.evaluate(`document.querySelectorAll("main canvas").length`), 0, "no WebGL with reduced motion");
    assert.ok(await calm.evaluate(`[...document.querySelectorAll("main img")].some((i) => i.src.includes("plan-still") && i.complete && i.naturalWidth > 0)`), "the still shows");
    await calm.close();
    const live = await browser.newPage({ width: 1440, height: 900 });
    await live.goto(new URL("/business-systems", base).href);
    await live.waitFor(`!!document.querySelector("main [data-ready]")`, 40000);
    assert.ok(await live.evaluate(`document.querySelectorAll("main canvas").length === 1`), "the window draws live");
    await live.close();
  });

  // the demos live on /playable-ads (one was on /games until 25 Dec 2026)
  await t.test("/playable-ads: a demo loads nothing until its press, then plays on the page", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(new URL("/playable-ads", base).href);
    await page.waitFor(`document.readyState === "complete"`);
    await new Promise((r) => setTimeout(r, 1000));
    assert.equal(await page.evaluate(`document.querySelectorAll("main iframe[src]").length`), 0, "no frame before the press");
    await page.evaluate(`(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector('button[aria-label="Tap to play Lantern Burst"]').scrollIntoView({ block: "center" }); return true; })()`);
    await page.evaluate(settleJs);
    const at = await page.evaluate(`(() => { const r = document.querySelector('button[aria-label="Tap to play Lantern Burst"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await page.click(...at);
    await page.waitFor(`!!document.querySelector("main iframe[src*='/playable-ads/demos/lantern-burst/']")`);
    assert.ok(await page.waitFor(`performance.getEntriesByType("resource").some((e) => e.name.includes("/playable-ads/demos/lantern-burst/"))`), "the demo loads on the press");
    await page.close();
  });
  for (const { path } of departmentPages) {
    await t.test(`${path}: first load under 800 KB before lazy pictures, no live part fetched unseen`, async () => {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        const page = await browser.newPage({ width, height });
        await page.send("Network.setCacheDisabled", { cacheDisabled: true });
        await page.goto(new URL(path, base).href);
        // the live window is in view on its first screen: its engine is part of the first load
        if (path === "/business-systems") await page.waitFor(`!!document.querySelector("main [data-ready]")`, 20000).catch(() => null);
        await new Promise((r) => setTimeout(r, 2500));
        const { bytes, requests, names } = await page.evaluate(bytesJs);
        t.diagnostic(`${path} at ${width}x${height}: ${bytes} bytes in ${requests} requests`);
        assert.ok(bytes < 800_000, `${path} at ${width}x${height}: ${formatBytes(bytes)}`);
        assert.ok(!names.some((n) => n.includes("/playable-ads/demos/")), "no demo fetched before its press");
        await page.close();
      }
    });
  }
  for (const { path, name, h1 } of departmentPages) {
    for (const [width, height] of [[1440, 900], [1920, 1080], [390, 664], [360, 600]]) {
      await t.test(`${path} at ${width}x${height}: says what it sells on the first screen, nothing cut off or covered`, async () => {
        const page = await browser.newPage({ width, height });
        await page.goto(new URL(path, base).href);
        await page.evaluate(settleJs);
        const first = await page.evaluate(`(() => {
          const h1 = document.querySelector("h1").getBoundingClientRect();
          const line = document.querySelector("[data-room-line]").getBoundingClientRect();
          return { h1: h1.bottom <= innerHeight && h1.top >= 0, line: line.bottom <= innerHeight };
        })()`);
        assert.deepEqual(first, { h1: true, line: true }, "the name and its line are on the first screen");
        assert.deepEqual(await page.evaluate(pageProblemsJs), []);
        assert.deepEqual(await page.evaluate(coveredJs("main h1, main h2, main h3, main p, main a, main button")), []);
        await page.close();
      });
    }
    await t.test(`${path}: reads without JavaScript`, async () => {
      for (const [width, height] of [[1440, 900], [390, 664]]) {
        const page = await browser.newPage({ width, height, javaScript: false });
        await page.goto(new URL(path, base).href);
        assert.equal(await page.evaluate(`document.querySelector("h1").textContent`), h1 ?? name);
        assert.deepEqual(await page.evaluate(pageProblemsJs), [], `${width}x${height}`);
        const headings = await page.evaluate(`[...document.querySelectorAll("main h2")].filter((h) => h.getBoundingClientRect().height > 0).length`);
        assert.ok(headings >= 3, `its sections show (${headings} headings)`);
        await page.close();
      }
    });
    await t.test(`${path}: by keyboard, every stop is seen and marked`, async () => {
      // reduced motion: the page scrolls to a focused link at once, not smoothly
      const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
      await page.goto(new URL(path, base).href);
      await page.evaluate(settleJs);
      const seen = [];
      for (let i = 0; i < 60; i++) {
        await page.press("Tab");
        const stop = await page.evaluate(`(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return { text: (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 30), inView: r.bottom > 0 && r.top < innerHeight && r.width > 0, ring: s.outlineStyle !== "none" || s.boxShadow !== "none", footer: !!el.closest("footer") };
        })()`);
        if (!stop || stop.footer) break;
        seen.push(stop);
      }
      assert.ok(seen.length > 5, `the keyboard reaches the page (${seen.length} stops)`);
      assert.deepEqual(seen.filter((s) => !s.inView).map((s) => s.text), [], "every stop is in view");
      assert.deepEqual(seen.filter((s) => !s.ring).map((s) => s.text), [], "every stop shows a focus ring");
      await page.close();
    });
  }

  // The films' row: the bar is the work grid after Meow's "better alignment" (slice 2c). Each row of cards
  // fills the width, no card is alone on a row unless it is the whole width, and the cards beside each other
  // have their parts (poster, label, title, line, link) on one line. Five across on a wide screen.
  const filmRowJs = `(() => {
    const list = document.querySelector("#films ul");
    const box = list.getBoundingClientRect();
    const cards = [...list.children].map((li) => {
      const at = (sel) => li.querySelector(sel).getBoundingClientRect();
      const pic = at("img"), r = li.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width, top: Math.round(pic.top + scrollY), parts: [pic.top, at("[data-film-label]").top, at("h3").top, at("[data-film-line]").top, at("[data-film-link]").top], whole: pic.width > 0 && li.querySelector("img").complete && li.querySelector("img").naturalWidth > 0, title: getComputedStyle(li.querySelector("h3")).fontSize };
    });
    const rows = [];
    for (const c of cards) {
      const row = rows.find((r) => Math.abs(r[0].top - c.top) < 2);
      if (row) row.push(c); else rows.push([c]);
    }
    const problems = [];
    cards.forEach((c, k) => { if (!c.whole) problems.push("card " + (k + 1) + ": the poster has not loaded"); });
    rows.forEach((row, k) => {
      if (Math.abs(row[0].left - box.left) > 1.5 || Math.abs(row[row.length - 1].right - box.right) > 1.5) problems.push("row " + (k + 1) + " does not fill the width");
      if (row.length === 1 && rows.length > 1 && Math.abs(row[0].width - box.width) > 1.5) problems.push("row " + (k + 1) + " is one card alone");
      if (new Set(row.map((c) => c.title)).size > 1) problems.push("row " + (k + 1) + ": the titles are not one size (" + row.map((c) => c.title).join(", ") + ")");
      if (row.length > 1) for (let p = 1; p < 5; p++) {
        const tops = row.map((c) => c.parts[p]);
        if (Math.max(...tops) - Math.min(...tops) > 1.5) problems.push("row " + (k + 1) + ": part " + (p + 1) + " is not on one line (" + tops.map(Math.round).join(", ") + ")");
      }
    });
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push("the page scrolls sideways");
    return { perRow: rows.map((r) => r.length), problems };
  })()`;
  for (const [width, height, perRow] of [[1440, 900, [5]], [1920, 1080, [5]], [1100, 800, [1, 2, 2]], [820, 900, [1, 2, 2]], [390, 664, [1, 1, 1, 1, 1]], [360, 600, [1, 1, 1, 1, 1]]]) {
    await t.test(`/business-systems at ${width}x${height}: the films' row lines up, ${perRow.join(" + ")}`, async () => {
      const page = await browser.newPage({ width, height });
      await page.goto(new URL("/business-systems#films", base).href);
      await page.evaluate(settleJs);
      // the posters wait until the row is near: the row's own loaded state, then the row is read
      await page.waitFor(`[...document.querySelectorAll("#films img")].every((img) => img.complete && img.naturalWidth > 0)`);
      const seen = await page.evaluate(filmRowJs);
      assert.deepEqual(seen, { perRow, problems: [] });
      assert.deepEqual(await page.evaluate(pageProblemsJs), [], "nothing cut off or off the side");
      assert.deepEqual(await page.evaluate(coveredJs("#films h2, #films h3, #films p, #films a")), []);
      // posters only, never a film, even with the row in view
      const names = (await page.evaluate(bytesJs)).names;
      assert.ok(!names.some((n) => /\\.mp4/.test(n)), "no film fetched");
      assert.ok(names.some((n) => n.includes("workflow-demo-office-poster")), "the posters load once seen");
      await page.close();
    });
  }
  // The large first film card (701px to 1279px): its words are one block, in the other cards' order (field and
  // length, title, line, link), the title just under the label, and the block's foot on the poster frame's foot.
  for (const [width, height] of [[1100, 800], [820, 900]]) {
    await t.test(`/business-systems at ${width}x${height}: the large film card's words are one block at the poster's foot`, async () => {
      const page = await browser.newPage({ width, height });
      await page.goto(new URL("/business-systems#films", base).href);
      await page.evaluate(settleJs);
      const seen = await page.evaluate(`(() => {
        const li = document.querySelector("#films ul").firstElementChild;
        const at = (sel) => li.querySelector(sel).getBoundingClientRect();
        const label = at("[data-film-label]"), h3 = at("h3"), line = at("[data-film-line]"), link = at("[data-film-link]"), frame = at("a[aria-hidden]");
        return { gap: h3.top - label.bottom, titleBelowLabel: h3.top > label.top, order: label.top < h3.top && h3.top < line.top && line.top < link.top, foot: Math.abs(link.bottom - frame.bottom) };
      })()`);
      assert.ok(seen.titleBelowLabel, "the title is below the field label, not beside the poster at the top");
      assert.ok(seen.gap >= 0 && seen.gap < 40, `the label and the title are one block (gap ${Math.round(seen.gap)}px)`);
      assert.ok(seen.order, "field, title, line, link run top to bottom");
      assert.ok(seen.foot <= 4, `the block's foot is on the poster's foot (${Math.round(seen.foot)}px off)`);
      await page.close();
    });
  }
  await t.test("/business-systems: the films' posters wait until the row is near", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(new URL("/business-systems", base).href);
    // the page's own loaded state: loaded, hydrated, the first screen's pictures in
    await page.waitFor(`document.readyState === "complete" && !!document.querySelector("main h1") && [...document.querySelectorAll("img")].filter((img) => img.getBoundingClientRect().top < innerHeight).every((img) => img.complete)`);
    await page.evaluate(`new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))`);
    const seen = await page.evaluate(bytesJs);
    assert.ok(seen.requests > 0, "requests were seen (the check measured something)");
    assert.ok(seen.names.some((n) => n.includes("/_next/") || n.includes("/_img/")), "the page's own files were among them");
    assert.ok(!seen.names.some((n) => n.includes("-poster")), "no poster fetched on the first screen");
    await page.close();
  });

});

// The header from 320 px up (slice 4, fault 2): "Let's talk" stays on one line and inside the header, on
// every kind of page. It wrapped to two lines at 320 and stood taller than the header.
await test("the header's Let's talk is one line, inside the header, from 320 px up", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  for (const width of [320, 340, 360, 390, 414, 700, 861, 941]) {
    const page = await browser.newPage({ width, height: 640 });
    for (const path of ["/", "/business-systems", "/practices", "/practices/tools", ...toolPaths, "/work", "/workflow/office", "/contact", "/games/oddly-orderly"]) {
      await page.goto(new URL(path, base).href);
      const m = await page.evaluate(`(() => {
        const header = document.querySelector("header").getBoundingClientRect();
        const talk = [...document.querySelectorAll("header > a")].find((a) => a.getAttribute("href") === "/contact");
        const r = talk.getBoundingClientRect();
        // the words' own boxes, one per line they take; the arrow sits on the same line as the words
        const range = document.createRange();
        range.selectNodeContents([...talk.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()));
        const words = [...range.getClientRects()];
        const arrow = talk.querySelector("svg").getBoundingClientRect();
        const lines = words.length + (arrow.top >= words[words.length - 1].bottom - 1 ? 1 : 0);
        return { inside: r.top >= header.top - 0.5 && r.bottom <= header.bottom + 0.5 && r.right <= innerWidth + 0.5, lines, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
      })()`);
      assert.deepEqual(m, { inside: true, lines: 1, sideways: false }, `${path} at ${width}`);
    }
    await page.close();
  }
});

// /work is the whole reel (slice 3, 11 Dec 2026): every entry of the work list, the five films among them,
// with a filter by department that is in the address, then the same entries as a plain list. The lists
// below are written out by hand, in the order of docs/PLAN.md ("The seat's calls for slice 3").
const workAll = [
  "/work/beigman-engineering", "/work/reai", "/work/emberline", "/work/oddly-orderly", "/work/butterpaw",
  "/work/all-brain-no-luck", "/work/browser-games", "/work/schlong", "/work/amoeba", "/work/vpawhook", "/work/tyche",
  "/workflow/office", "/workflow/fire", "/workflow/fire-services", "/workflow/architectural", "/workflow/access",
  "/work/tender", "/work/seitrace", "/work/paperdash", "/work/skew", "/work/heavendash", "/work/0dte", "/work/chat",
  "/work/chirp", "/work/pit", "/work/brrr", "/work/claimhq", "/work/captable", "/work/pocket",
  "/work/ancient8", "/work/solscan",
];
const workFilms = workAll.filter((href) => href.startsWith("/workflow/"));
const workGames = ["/work/oddly-orderly", "/work/butterpaw", "/work/all-brain-no-luck", "/work/browser-games", "/work/schlong"];
const workFilters = [
  { query: "", chip: "All", hrefs: workAll },
  { query: "business-systems", chip: "Business systems", hrefs: [...workFilms, "/work/emberline", "/work/reai"] },
  { query: "games", chip: "Games", hrefs: workGames },
  { query: "apps", chip: "Websites and apps", hrefs: workAll.filter((h) => !workFilms.includes(h) && !workGames.includes(h)) },
];

await test("/work is the work reel: one h1, every entry linked in the plain HTML, in order, the films too", () => {
  const html = htmlByPath.get("/work");
  assert.ok(html, "/work is in the sitemap");
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, "one h1");
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
  const linked = [...new Set([...main.matchAll(/href="(\/work(?:flow)?\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
  assert.deepEqual(linked, workAll, "all 31 entries, in the order of All");
  const list = main.match(/<section[^>]*id="list"[\s\S]*<\/section>/)?.[0] ?? "";
  const rows = [...list.matchAll(/<li[^>]*data-work-row[^>]*>[\s\S]*?href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(rows, workAll, "the list has every entry once, in order");
  const collaborations = html.match(/id="collaborations"[\s\S]*<\/section>/)?.[0] ?? "";
  for (const slug of ["ancient8", "solscan"]) assert.ok(collaborations.includes(`href="/work/${slug}"`), `#collaborations holds ${slug}`);
  assert.ok(textOf(main).includes("Past collaboration"), "past collaborations keep their label");
  assert.ok(textOf(main).includes("In development"), "games keep their label");
  assert.ok(textOf(main).includes("made-up names and values"), "the films say they are on made-up data");
  assert.ok(!/\.mp4/.test(html), "no film is linked or loaded, only its poster");
  for (const film of workFilms) assert.match(main, new RegExp(`<img[^>]*workflow-demo-${film.split("/").pop()}-poster`), `${film}'s poster`);
});

// The reel's state in the page: the counter's total, the names in the reel, the list's rows on show.
const workStateJs = `(() => {
  const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  return {
    total: document.querySelector("#work [data-total]")?.textContent ?? null,
    reel: [...document.querySelectorAll("#work [data-reel-item] a")].map((a) => a.getAttribute("href")),
    list: [...document.querySelectorAll("#list [data-work-row]")].filter(shown).map((r) => r.querySelector("a").getAttribute("href")),
    pressed: [...document.querySelectorAll("#work button[aria-pressed='true']")].map((b) => b.textContent.trim()),
    current: document.querySelector("#work [data-reel-item][data-current] a")?.getAttribute("href") ?? null,
    search: location.search,
  };
})()`;
const workReadyJs = `!!document.querySelector("#work[data-live]") && !!document.querySelector("#list[data-ready]")`;
// The reel at rest: the picture in focus sits exactly in focus (the frame loop writes this transform only
// when the reel has come to rest on it), and the name in focus is that picture's entry.
const workSettledJs = `(() => {
  const card = document.querySelector("#work [data-reel-card][data-focus]");
  const item = document.querySelector("#work [data-reel-item][data-current] a");
  return !!card && !!item && card.style.transform === "translate(-50%, -50%)" && card.getAttribute("href") === item.getAttribute("href");
})()`;
// The reel at rest on its entry number i (from 0).
const workRestsOnJs = (i) => `(${workSettledJs} && [...document.querySelectorAll("#work [data-reel-item]")].findIndex((li) => li.hasAttribute("data-current")) === ${i})`;
// Two frames of the page: the reel's frame loop has drawn at least once since the last scroll.
const twoFramesJs = `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))`;
const pressChip = async (page, label) => {
  const at = await page.evaluate(`(() => {
    const b = [...document.querySelectorAll("main button[aria-pressed]")].find((x) => x.textContent.trim() === ${JSON.stringify(label)});
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  })()`);
  await page.click(...at);
  // the press has landed (the chip is pressed) and, with motion on, the reel has come to rest
  await page.waitFor(`[...document.querySelectorAll("main button[aria-pressed='true']")].some((x) => x.textContent.trim() === ${JSON.stringify(label)}) && (!document.querySelector("#work[data-live]") || ${workSettledJs})`);
};
// Text the cards must never cross: the title, the chips, the facts, the name in focus and its line.
const workClearJs = `(() => {
  const stage = document.querySelector("#work > div");
  const keep = [
    ...stage.querySelectorAll("h2, button, dl dt, dl dd"),
    ...stage.querySelectorAll("[data-reel-item][data-current] a > span"),
  ];
  const out = [];
  for (const el of keep) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    if (+getComputedStyle(el).opacity === 0) continue;
    for (const [x, y] of [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2], [r.left + r.width / 2, r.top + r.height / 2]]) {
      const hit = document.elementFromPoint(x, y);
      const card = hit?.closest("[data-reel-card]");
      if (card && +card.style.opacity > 0.05) { out.push(el.textContent.trim().slice(0, 24)); break; }
    }
  }
  return out;
})()`;

// Open items B, item 1: a /work page whose scripts are held back until its first paint is on screen. Its
// layout shifts from the start are kept in window.__shift; release() lets the scripts run. window.__from is
// when the first paint was on screen with its fonts: the site's fonts swap in at the first frames on a wide
// window (a shift of about 0.33 at 1440x900 before any script, the same with or without this change; see
// the report of open items B), and that is not this check's.
// With `clock`, the page's own timers are kept in window.__timers, and window.__advance(ms) runs the ones due
// within ms as if that time had passed (the test moves the page's clock, it does not wait).
const heldWorkPage = async (browser, width, height, path, options = {}, clock = false) => {
  const page = await browser.newPage({ width, height, ...options });
  // a first visit: nothing in the browser's cache
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  const errors = [];
  page.on("Runtime.exceptionThrown", (e) => errors.push(e.exceptionDetails?.exception?.description ?? e.exceptionDetails?.text));
  await page.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__shift = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift.push({ value: e.value, at: Math.round(e.startTime), from: e.sources.map((s) => s.node ? (s.node.id || s.node.nodeName) : "?") }); }).observe({ type: "layout-shift", buffered: true });`,
  });
  if (clock)
    await page.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `(() => { const real = window.setTimeout; const kept = new Map(); let n = 0; window.__timers = kept;
        window.setTimeout = function (fn, ms, ...args) { const id = real.call(window, (...a) => { kept.delete(id); if (typeof fn === "function") fn(...a); }, ms, ...args); kept.set(id, { fn, ms: +ms || 0, args }); return id; };
        window.__advance = (ms) => { for (const [id, t] of [...kept]) if (t.ms <= ms) { clearTimeout(id); kept.delete(id); if (typeof t.fn === "function") t.fn(...t.args); } return true; }; })();`,
    });
  const held = [];
  page.on("Fetch.requestPaused", (e) => held.push(e.requestId));
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*", resourceType: "Script" }] });
  page.send("Page.navigate", { url: new URL(path, base).href });
  // the first paint is on screen, and the page's own scripts have not run
  await page.waitFor(`document.readyState !== "loading" && performance.getEntriesByType("paint").some((e) => e.name === "first-contentful-paint") && !document.querySelector("#list[data-ready]")`);
  await page.waitFor(`document.fonts.status === "loaded"`);
  await page.evaluate(twoFramesJs);
  await page.evaluate(`window.__from = performance.now(); true`);
  assert.ok(held.length > 0, "the page's scripts are held back");
  assert.ok(!(await page.evaluate(`!!document.querySelector("#list[data-ready]")`)), "the page's scripts have not run");
  const release = async () => {
    await page.send("Fetch.disable");
    for (const requestId of held) await page.send("Fetch.continueRequest", { requestId }).catch(() => {});
  };
  return { page, release, errors };
};
// What a /work page shows before its scripts: the rows on show, and the chips drawn as the chosen one
// (ink on paper turned round: the chip in use is filled with the ink, #39292d).
const workFirstPaintJs = `(() => {
  const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  return {
    // in the order they are drawn, top to bottom
    rows: [...document.querySelectorAll("#list [data-work-row]")].filter(shown).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((r) => r.querySelector("a").getAttribute("href")),
    chosen: [...document.querySelectorAll("main button")].filter(shown).filter((b) => getComputedStyle(b).backgroundColor === "rgb(57, 41, 45)").map((b) => b.textContent.trim()),
  };
})()`;

// Open items B, item 2 (PR #71's review): the entries' links in /work's main as a screen reader meets them,
// from the page's accessibility tree (a node hidden from it is left out), each by its address and name.
const entryHref = /^\/work(flow)?\/[a-z0-9-]+$/;
const axEntryLinks = async (page) => {
  const { nodes } = await page.send("Accessibility.getFullAXTree");
  const links = [];
  for (const n of nodes) {
    if (n.ignored || n.role?.value !== "link" || !n.backendDOMNodeId) continue;
    const { object } = await page.send("DOM.resolveNode", { backendNodeId: n.backendDOMNodeId });
    const { result } = await page.send("Runtime.callFunctionOn", {
      objectId: object.objectId,
      functionDeclaration: "function () { return this.closest('main') ? this.getAttribute('href') : null; }",
      returnByValue: true,
    });
    if (entryHref.test(result.value ?? "")) links.push({ href: result.value, name: n.name?.value ?? "" });
  }
  return links;
};
// The entries' links the Tab key reaches in /work's main, from the top of the page to the footer.
const tabbedEntries = async (page) => {
  const hrefs = [];
  for (let i = 0; i < 160; i++) {
    await page.press("Tab");
    const at = await page.evaluate(`(() => { const el = document.activeElement; return { footer: !!el?.closest("footer"), href: el?.closest("main") ? el.getAttribute("href") : null }; })()`);
    if (at.footer) return hrefs;
    if (entryHref.test(at.href ?? "")) hrefs.push(at.href);
  }
  throw new Error(`the Tab key did not reach the footer (${hrefs.length} entries seen)`);
};

await test("/work in a browser: the filters, the address, the pinned scroll, no JavaScript, reduced motion, keyboard, weight", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());

  for (const { query, chip, hrefs } of [...workFilters, { query: "nope", chip: "All", hrefs: workAll }]) {
    await t.test(`/work?department=${query} opens with ${chip}: its count and its entries, no others`, async () => {
      const page = await browser.newPage({ width: 1440, height: 900 });
      await page.goto(new URL(`/work${query ? `?department=${query}` : ""}`, base).href);
      await page.waitFor(workReadyJs);
      const state = await page.evaluate(workStateJs);
      assert.equal(state.total, `/${String(hrefs.length).padStart(2, "0")}`, "the counter's total");
      assert.deepEqual(state.reel, hrefs, "the reel's entries");
      assert.deepEqual(state.list, hrefs, "the list's rows");
      assert.deepEqual(state.pressed, [chip], "the chip in use is pressed");
      assert.equal(state.current, hrefs[0], "the reel rests on the filter's first entry");
      await page.close();
    });
  }

  // Open items B, item 1 (PR #71's review): /work?department=... paints its own department first. The page's
  // scripts are held back until the first paint is on screen, as on a slow line. That paint shows the
  // department's rows only, and its chip as the one chosen. Then the scripts run: the page's layout shifts
  // score under 0.02 from load to rest. An unknown value paints All, and no error is thrown.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const { query, chip, hrefs } of [workFilters[2], workFilters[1], workFilters[3], workFilters[0], { query: "nope", chip: "All", hrefs: workAll }]) {
      await t.test(`${width}x${height}: /work${query ? `?department=${query}` : ""} paints ${chip} first, and its layout shifts score under 0.02`, async () => {
        const { page, release, errors } = await heldWorkPage(browser, width, height, `/work${query ? `?department=${query}` : ""}`);
        const first = await page.evaluate(workFirstPaintJs);
        assert.deepEqual(first.rows, hrefs, "the first paint shows the department's rows, no others");
        assert.deepEqual(first.chosen, [chip], "the first paint shows its chip as the one chosen");
        await release();
        await page.waitFor(`document.readyState === "complete" && ${workReadyJs} && ${workRestsOnJs(0)}`);
        await page.evaluate(settleJs);
        const state = await page.evaluate(workStateJs);
        assert.deepEqual(state.list, hrefs, "after the scripts, the list agrees");
        assert.deepEqual(state.reel, hrefs, "after the scripts, the reel agrees");
        assert.deepEqual(state.pressed, [chip], "after the scripts, the chips agree");
        const all = await page.evaluate(`window.__shift.reduce((n, e) => n + e.value, 0)`);
        const shift = await page.evaluate(`window.__shift.filter((e) => e.at >= window.__from).reduce((n, e) => n + e.value, 0)`);
        t.diagnostic(`/work?department=${query} at ${width}x${height}: layout shift ${shift.toFixed(4)} from the first paint with its fonts, ${all.toFixed(4)} from load`);
        assert.ok(shift < 0.02, `the layout shift score is ${shift.toFixed(4)}: ${JSON.stringify(await page.evaluate("window.__shift"))}`);
        assert.deepEqual(errors, [], "no page error");
        await page.close();
      });
    }
    // and back: from an entry's page, the page returns to the place it was left, in the list and in the reel
    for (const where of ["the list", "the reel"]) {
      await t.test(`${width}x${height}: /work?department=games, to an entry from ${where} and back, returns to its place`, async () => {
        const page = await browser.newPage({ width, height });
        await page.goto(new URL("/work?department=games", base).href);
        await page.waitFor(`document.readyState === "complete" && ${workReadyJs} && ${workRestsOnJs(0)}`);
        let href;
        if (where === "the list") {
          href = workGames[2];
          await page.evaluate(`(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector('#list a[href="${href}"]').scrollIntoView({ block: "center" }); document.documentElement.style.scrollBehavior = ""; return true; })()`);
          await page.evaluate(settleJs);
        } else {
          href = workGames[2];
          await page.evaluate(`(() => {
            const s = document.getElementById("work");
            const stage = s.firstElementChild;
            const step = (s.offsetHeight - stage.offsetHeight) / Math.max(1, document.querySelectorAll("#work [data-reel-item]").length - 1);
            document.documentElement.style.scrollBehavior = "auto";
            scrollTo(0, Math.round(s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top) + 2 * step));
            return true;
          })()`);
          await page.waitFor(workRestsOnJs(2));
        }
        const left = await page.evaluate("scrollY");
        const at = await page.evaluate(`(() => {
          const el = ${where === "the list" ? `document.querySelector('#list a[href="${href}"] [class*=name]')` : `document.querySelector("#work [data-reel-card][data-focus]")`};
          const r = el.getBoundingClientRect();
          return [r.left + Math.min(40, r.width / 2), r.top + r.height / 2];
        })()`);
        await page.click(...at);
        await page.waitFor(`location.pathname === ${JSON.stringify(href)} && document.readyState === "complete"`);
        await page.evaluate("history.back()");
        await page.waitFor(`location.pathname === "/work" && ${workReadyJs}`);
        await page.evaluate(settleJs);
        const back = await page.evaluate(`({ y: scrollY, search: location.search, current: document.querySelector("#work [data-reel-item][data-current] a")?.getAttribute("href") ?? null })`);
        assert.equal(back.search, "?department=games", "the address keeps the department");
        assert.ok(Math.abs(back.y - left) <= 2, `left at ${left}, back at ${back.y}`);
        if (where === "the reel") assert.equal(back.current, href, "the reel is on the entry it was left on");
        await page.close();
      });
    }
  }

  // Open items B, pass 2: the fallback when the scripts are slow. The mark that gives the band the live reel's
  // height is dropped 8 seconds after the inline script ran, whether or not the page has loaded: with the
  // scripts held back and not failed, the band is short by then and the list is within a screen of the top.
  // Then the scripts run, and the reel, the chips and the list agree.
  await t.test("1440x900: /work?department=games, scripts slow, not failed: after 8 seconds the band is short and the first row near the top", async () => {
    const { page, release, errors } = await heldWorkPage(browser, 1440, 900, "/work?department=games", {}, true);
    const before = await page.evaluate(`({ reel: document.documentElement.getAttribute("data-reel"), band: document.getElementById("work").offsetHeight })`);
    assert.equal(before.reel, "pending", "the first paint holds the band at the live reel's height");
    assert.ok(before.band > 900 * 2, `the held band is tall (${before.band}px)`);
    await page.evaluate(`window.__advance(8000)`);
    const after = await page.evaluate(`(() => {
      const row = [...document.querySelectorAll("#list [data-work-row]")].find((r) => r.getClientRects().length);
      return { reel: document.documentElement.getAttribute("data-reel"), band: document.getElementById("work").offsetHeight, row: row.getBoundingClientRect().top + scrollY };
    })()`);
    assert.equal(after.reel, null, "the mark is gone");
    assert.ok(after.band < 900, `the band is short (${after.band}px)`);
    assert.ok(after.row <= 900 * 2, `the department's first row is within a screen of the first (${Math.round(after.row)}px down)`);
    await release();
    await page.waitFor(`document.readyState === "complete" && ${workReadyJs} && ${workRestsOnJs(0)}`);
    await page.evaluate(settleJs);
    const state = await page.evaluate(workStateJs);
    assert.deepEqual(state.list, workGames, "after the scripts, the list agrees");
    assert.deepEqual(state.reel, workGames, "after the scripts, the reel agrees");
    assert.deepEqual(state.pressed, [workFilters[2].chip], "after the scripts, the chips agree");
    assert.deepEqual(errors, [], "no page error");
    await page.close();
  });

  // Open items B, item 2: a screen reader meets each entry once, as a link with its name, under All and each
  // department, with motion on and with reduced motion; the Tab key reaches each entry once.
  for (const reducedMotion of [false, true]) {
    for (const { query, chip, hrefs } of workFilters) {
      await t.test(`${reducedMotion ? "reduced motion" : "motion on"}, ${chip}: the accessibility tree holds each entry once as a link; Tab reaches each once`, async () => {
        const page = await browser.newPage({ width: 1440, height: 900, reducedMotion });
        await page.goto(new URL(`/work${query ? `?department=${query}` : ""}`, base).href);
        await page.waitFor(reducedMotion ? `!!document.querySelector("#list[data-ready]")` : `${workReadyJs} && ${workRestsOnJs(0)}`);
        const links = await axEntryLinks(page);
        assert.deepEqual(links.map((l) => l.href), hrefs, "each entry once, in order");
        const names = await page.evaluate(`Object.fromEntries([...document.querySelectorAll("#list [data-work-row] a")].map((a) => [a.getAttribute("href"), a.querySelector("[class*=name]").textContent.trim()]))`);
        for (const l of links) assert.ok(l.name.includes(names[l.href]), `${l.href}'s link is named with its entry's name (${l.name})`);
        assert.deepEqual(await tabbedEntries(page), hrefs, "the Tab key reaches each entry once, in order");
        await page.close();
      });
    }
  }

  // Open items B: a department page's link into /work is a navigation inside the site (no new document). The
  // page it opens draws the department from its first frame: no frame shows more rows than the department has.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const { query, chip, hrefs } of workFilters.slice(1)) {
      await t.test(`${width}x${height}: from its department page, "All work in ${chip}" opens /work on ${chip}, no frame showing more`, async () => {
        const page = await browser.newPage({ width, height });
        await page.goto(new URL(`/${query}`, base).href);
        await page.waitFor(`document.readyState === "complete"`);
        // every frame from here: the most rows /work's list has on show
        await page.evaluate(`(() => {
          window.__most = 0;
          const frame = () => { const rows = [...document.querySelectorAll("#list [data-work-row]")].filter((r) => r.getClientRects().length); window.__most = Math.max(window.__most, rows.length); requestAnimationFrame(frame); };
          requestAnimationFrame(frame);
          document.documentElement.style.scrollBehavior = "auto";
          document.querySelector('main a[href="/work?department=${query}"]').scrollIntoView({ block: "center" });
          return true;
        })()`);
        await page.evaluate(twoFramesJs);
        const at = await page.evaluate(`(() => { const r = document.querySelector('main a[href="/work?department=${query}"]').getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; })()`);
        await page.click(...at);
        await page.waitFor(`location.pathname === "/work" && ${workReadyJs} && ${workRestsOnJs(0)}`);
        // The page is ready and at rest within one task, before any frame of /work (the reel draws its rest in
        // its effect, not in a frame): the counter has counted nothing yet. Two frames, so it has counted
        // /work's first frame.
        await page.evaluate(twoFramesJs);
        const state = await page.evaluate(workStateJs);
        assert.equal(state.search, `?department=${query}`);
        assert.deepEqual(state.list, hrefs, "the list");
        assert.deepEqual(state.pressed, [chip], "the chip");
        assert.equal(await page.evaluate("window.__most"), hrefs.length, "no frame showed more rows than the department has");
        await page.close();
      });
    }
  }

  await t.test("a chip press filters, changes the total, keeps one history entry, and is announced", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(new URL("/work", base).href);
    await page.waitFor(workReadyJs);
    const before = await page.evaluate("history.length");
    assert.equal((await page.evaluate(workStateJs)).total, "/31");
    await pressChip(page, "Games");
    let state = await page.evaluate(workStateJs);
    assert.equal(state.total, "/05", "Games: the total is 5");
    assert.deepEqual(state.list, workGames, "the list follows");
    assert.equal(state.search, "?department=games", "the address follows");
    await pressChip(page, "Business systems");
    state = await page.evaluate(workStateJs);
    assert.equal(state.total, "/07");
    assert.equal(state.search, "?department=business-systems");
    assert.equal(await page.evaluate("history.length"), before, "no new history entry for a press");
    assert.match(await page.evaluate(`document.querySelector("#work [role=status]").textContent`), /7/, "the new count is announced");
    await pressChip(page, "All");
    assert.equal((await page.evaluate(workStateJs)).search, "", "All clears the address");
    await page.close();
  });

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await t.test(`${width}x${height}: a press in the middle of the reel rests on the filter's first entry, not past its end`, async () => {
      const page = await browser.newPage({ width, height });
      await page.goto(new URL("/work", base).href);
      await page.waitFor(workReadyJs);
      await page.evaluate(`(() => { const s = document.getElementById("work"); document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, s.getBoundingClientRect().top + scrollY + s.offsetHeight * 0.7); return true; })()`);
      await page.evaluate(settleJs);
      await pressChip(page, "Games");
      await page.evaluate(settleJs);
      const at = await page.evaluate(`(() => {
        const s = document.getElementById("work");
        const pin = parseFloat(getComputedStyle(s.firstElementChild).top);
        return { off: Math.round(s.getBoundingClientRect().top - pin), current: document.querySelector("#work [data-reel-item][data-current] a")?.getAttribute("href") };
      })()`);
      assert.deepEqual(at, { off: 0, current: workGames[0] });
      assert.deepEqual(await page.evaluate(workClearJs), [], "nothing crosses the text");
      await page.close();
    });
  }

  // On a laptop the cards are checked in the middle of each pass too. On a phone they pass level with the
  // picture and the names roll in their own window, as on the lobby: there the reel is checked at rest.
  for (const [width, height] of [[1440, 900], [1920, 1080], [1902, 1425], [1280, 800], [390, 844], [390, 664], [360, 600]]) {
    await t.test(`${width}x${height}: no card crosses the title, the chips, the facts or the names`, async () => {
      const page = await browser.newPage({ width, height });
      const phone = width < 700;
      for (const query of ["", "?department=business-systems"]) {
        await page.goto(new URL(`/work${query}`, base).href);
        await page.waitFor(workReadyJs);
        const steps = await page.evaluate(`document.querySelectorAll("#work [data-reel-item]").length`);
        for (let k = 0; k < Math.min(steps, 12) * 2; k += phone ? 2 : 1) {
          await page.evaluate(`(() => {
            const s = document.getElementById("work");
            const stage = s.firstElementChild;
            const step = (s.offsetHeight - stage.offsetHeight) / Math.max(1, ${steps} - 1);
            document.documentElement.style.scrollBehavior = "auto";
            scrollTo(0, s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top) + ${k} * step * 0.5);
            return true;
          })()`);
          // a laptop is checked in the middle of the pass, once the frame loop has drawn there; a phone at rest
          if (phone) await page.waitFor(workRestsOnJs(k / 2));
          else await page.evaluate(twoFramesJs);
          const crossed = await page.evaluate(workClearJs);
          assert.deepEqual(crossed, [], `${query || "All"}, half step ${k}`);
        }
        assert.ok(await page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "the page does not scroll sideways");
      }
      await page.close();
    });
  }

  // Short phone windows (slice 3, pass b): the four chips show whole, and the picture in focus is not a
  // thumbnail. The least width the picture may have is the brief's: 240 at 390x664, 210 at 360x600.
  for (const [width, height, least] of [[390, 664, 240], [360, 600, 210], [320, 568, 110], [390, 844, 300]]) {
    for (const query of ["", "?department=business-systems"]) {
      await t.test(`${width}x${height}${query ? " (a film)" : ""}: every chip whole inside the window, the picture in focus not a thumbnail`, async () => {
        const page = await browser.newPage({ width, height });
        await page.goto(new URL(`/work${query}`, base).href);
        await page.waitFor(workReadyJs);
        // the reel pinned, at its first entry
        await page.evaluate(`(() => { const s = document.getElementById("work"); document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(s.firstElementChild).top)); return true; })()`);
        await page.waitFor(workRestsOnJs(0));
        const m = await page.evaluate(`(() => {
          const chips = [...document.querySelectorAll("#work button[aria-pressed]")].map((b) => { const r = b.getBoundingClientRect(); return { text: b.textContent.trim(), left: r.left, right: r.right, height: r.height }; });
          const row = document.querySelector("#work [role=group]");
          const card = document.querySelector("#work [data-reel-card][data-focus]").getBoundingClientRect();
          const all = document.querySelector("#work a[href='#list']").getBoundingClientRect();
          return { chips, rowScrolls: row.scrollWidth > row.clientWidth + 1, pic: { w: card.width, h: card.height, bottom: card.bottom }, allTop: all.top, allBottom: all.bottom, win: innerHeight };
        })()`);
        assert.equal(m.chips.length, 4);
        for (const c of m.chips) {
          assert.ok(c.left >= -0.5 && c.right <= width + 0.5, `${c.text}: ${c.left.toFixed(0)} to ${c.right.toFixed(0)} is inside ${width}`);
          // the narrowest windows tighten the chips: each stays at least 32 px tall to press
          if (width <= 360) assert.ok(c.height >= 31.5, `${c.text} is at least 32 px tall to press (${c.height.toFixed(1)})`);
        }
        assert.equal(m.rowScrolls, false, "the chips' row does not scroll sideways");
        assert.ok(m.pic.w >= least, `the picture in focus is ${m.pic.w.toFixed(0)} px wide, at least ${least}`);
        assert.ok(m.pic.bottom <= m.allTop, "the picture ends above 'All work as a list'");
        assert.ok(m.allBottom <= m.win + 0.5, "'All work as a list' is in the window");
        assert.deepEqual(await page.evaluate(workClearJs), [], "nothing crosses the text");
        assert.ok(await page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "the page does not scroll sideways");
        await page.close();
      });
    }
  }

  // Slice 3, pass c: a phone window under 640 px tall drops the facts, but a film in focus keeps its note on
  // made-up data and a past collaboration keeps its label. A product in focus shows no facts there.
  for (const [width, height] of [[360, 600], [390, 620]]) {
    await t.test(`${width}x${height}: a film keeps "Sample data", a past collaboration keeps "Past collaboration", a product shows no facts`, async () => {
      const page = await browser.newPage({ width, height });
      await page.goto(new URL("/work", base).href);
      await page.waitFor(workReadyJs);
      for (const [href, words] of [["/workflow/office", "Sample data"], ["/work/ancient8", "Past collaboration"], ["/work/beigman-engineering", null]]) {
        await page.evaluate(`(() => {
          const s = document.getElementById("work");
          const stage = s.firstElementChild;
          const at = ${workAll.indexOf(href)};
          const step = (s.offsetHeight - stage.offsetHeight) / Math.max(1, document.querySelectorAll("#work [data-reel-item]").length - 1);
          document.documentElement.style.scrollBehavior = "auto";
          scrollTo(0, s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top) + at * step);
          return true;
        })()`);
        // the reel's own settled state: the entry in focus is this one, and its picture sits exactly in focus
        // (the frame loop writes this transform only when the reel has come to rest on it)
        await page.waitFor(`document.querySelector("#work [data-reel-item][data-current] a")?.getAttribute("href") === ${JSON.stringify(href)} && document.querySelector("#work [data-reel-card][data-focus]")?.getAttribute("href") === ${JSON.stringify(href)} && document.querySelector("#work [data-reel-card][data-focus]").style.transform === "translate(-50%, -50%)"`);
        const seen = await page.evaluate(`(() => {
          const drawn = [...document.querySelectorAll("#work dl dt, #work dl dd")].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
          }).map((el) => el.textContent.trim());
          const card = document.querySelector("#work [data-reel-card][data-focus]").getBoundingClientRect();
          return { drawn, pic: card.width };
        })()`);
        if (words) assert.ok(seen.drawn.some((d) => d.includes(words)), `${href}: "${words}" is drawn inside the ${width}x${height} window (${JSON.stringify(seen.drawn)})`);
        else assert.deepEqual(seen.drawn, [], `${href}: a product shows no facts in a short window`);
        assert.ok(seen.pic >= 210, `${href}: the picture in focus is ${seen.pic.toFixed(0)} px wide, at least 210`);
        assert.deepEqual(await page.evaluate(workClearJs), [], `${href}: nothing crosses the text`);
      }
      await page.close();
    });
  }

  await t.test("with reduced motion: one heading over the list, the chips under it, then the rows", async () => {
    for (const [width, height] of [[1440, 900], [390, 664]]) {
      const page = await browser.newPage({ width, height, reducedMotion: true });
      await page.goto(new URL("/work", base).href);
      await page.waitFor(`!!document.querySelector("#list[data-ready]") && document.querySelectorAll("main button[aria-pressed]").length === 4`);
      const seen = await page.evaluate(`(() => {
        const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
        const top = (el) => el.getBoundingClientRect().top;
        const heads = [...document.querySelectorAll("main h2")].filter(shown).map((h) => h.textContent.trim());
        const title = document.getElementById("list-title");
        const chips = [...document.querySelectorAll("main button[aria-pressed]")].filter(shown);
        const row = document.querySelector("#list [data-work-row]");
        return {
          heads, chips: chips.length,
          order: chips.length > 0 && top(title) < top(chips[0]) && top(chips[0]) < top(row),
          sideways: document.documentElement.scrollWidth > innerWidth + 1,
        };
      })()`);
      assert.deepEqual(seen.heads.filter((h) => /^(Selected work|All work\.)$/.test(h)), ["All work."], `${width}x${height}: one of the two headings`);
      assert.equal(seen.chips, 4, `${width}x${height}: the four chips are on show`);
      assert.ok(seen.order, `${width}x${height}: the heading, the chips, then the first row`);
      assert.equal(seen.sideways, false);
      await page.close();
    }
  });

  await t.test("without JavaScript: every entry once, as a plain link", async () => {
    for (const [width, height] of [[1440, 900], [390, 664]]) {
      const page = await browser.newPage({ width, height, javaScript: false });
      await page.goto(new URL("/work", base).href);
      const links = await page.evaluate(`[...document.querySelectorAll("main a")].filter((a) => a.getClientRects().length > 0 && /^\\/work(flow)?\\/[a-z0-9-]+$/.test(a.getAttribute("href"))).map((a) => a.getAttribute("href"))`);
      assert.deepEqual(links, workAll, `${width}x${height}: each entry once, in order`);
      // the chips cannot work without the script: none is drawn (PR #71's review)
      assert.equal(await page.evaluate(`[...document.querySelectorAll("main button")].filter((b) => b.getClientRects().length > 0).length`), 0, `${width}x${height}: no chip is drawn`);
      assert.deepEqual(await page.evaluate(pageProblemsJs), [], `${width}x${height}`);
      await page.close();
    }
  });

  await t.test("with reduced motion: the plain list, once, and the chips still filter", async () => {
    const page = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(new URL("/work", base).href);
    await page.waitFor(`!!document.querySelector("#list[data-ready]")`);
    const visible = `[...document.querySelectorAll("main a")].filter((a) => a.getClientRects().length > 0 && /^\\/work(flow)?\\/[a-z0-9-]+$/.test(a.getAttribute("href"))).map((a) => a.getAttribute("href"))`;
    assert.deepEqual(await page.evaluate(visible), workAll, "each entry once");
    await pressChip(page, "Games");
    assert.deepEqual(await page.evaluate(visible), workGames, "Games only");
    assert.equal(await page.evaluate("location.search"), "?department=games");
    await page.close();
  });

  await t.test("by keyboard: every stop is seen and ringed, the way past the reel works, the footer is reached", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(new URL("/work", base).href);
    await page.waitFor(workReadyJs);
    const stopJs = `(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { text: (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 30), href: el.getAttribute("href"), inView: r.bottom > 0 && r.top < innerHeight && r.width > 0, ring: s.outlineStyle !== "none" || s.boxShadow !== "none", list: !!el.closest("#list"), footer: !!el.closest("footer") };
    })()`;
    // the page scrolls smoothly to a focused link: each stop is read once the scroll has stopped
    const still = `new Promise((resolve) => { let last = -1, same = 0; const tick = () => { if (scrollY === last) same++; else { same = 0; last = scrollY; } if (same >= 3) resolve(true); else setTimeout(tick, 50); }; setTimeout(tick, 50); })`;
    const seen = [];
    let footer = false;
    for (let i = 0; i < 120; i++) {
      await page.press("Tab");
      await page.evaluate(still);
      const stop = await page.evaluate(stopJs);
      if (!stop) continue;
      if (stop.footer) { footer = true; break; }
      seen.push(stop);
    }
    assert.ok(footer, `the keyboard reaches the footer (${seen.length} stops)`);
    assert.deepEqual(seen.filter((s) => !s.inView).map((s) => s.text), [], "every stop is in view");
    assert.deepEqual(seen.filter((s) => !s.ring).map((s) => s.text), [], "every stop shows a focus ring");
    // the way past: from the reel's first stops, "All work as a list" goes to the list
    await page.goto(new URL("/work", base).href);
    await page.waitFor(workReadyJs);
    let k = 0;
    for (; k < 20; k++) {
      await page.press("Tab");
      if ((await page.evaluate(stopJs))?.href === "#list") break;
    }
    assert.ok(k < 20, "the way past the reel is among the first stops");
    await page.press("Enter");
    await page.evaluate(settleJs);
    await page.press("Tab");
    assert.equal((await page.evaluate(stopJs))?.list, true, "the next stop is in the list");
    await page.close();
  });

  // PR #71's review: an address to the past collaborations lands on their heading, once the page has settled
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await t.test(`${width}x${height}: /work#collaborations lands on its heading`, async () => {
      const page = await browser.newPage({ width, height });
      await page.goto(new URL("/work#collaborations", base).href);
      await page.waitFor(`document.readyState === "complete" && ${workReadyJs}`);
      await page.evaluate(settleJs);
      const seen = await page.evaluate(`(() => {
        const h = document.querySelector("#collaborations h2").getBoundingClientRect();
        const header = document.querySelector("header").getBoundingClientRect().bottom;
        return { top: Math.round(h.top), bottom: Math.round(h.bottom), header: Math.round(header), win: innerHeight };
      })()`);
      assert.ok(seen.top >= seen.header - 1 && seen.bottom <= seen.win, `the heading is in view under the header: ${JSON.stringify(seen)}`);
      await page.close();
    });
  }

  // Slice 4, pass c, item 1: an address whose hash does not decode must not take the page down
  for (const hash of ["#100%", "#%E0"]) {
    await t.test(`/work${hash}: a hash that does not decode leaves the page as it is`, async () => {
      const page = await browser.newPage({ width: 1440, height: 900 });
      const errors = [];
      page.on("Runtime.exceptionThrown", (e) => errors.push(e.exceptionDetails?.exception?.description ?? e.exceptionDetails?.text));
      await page.goto(new URL(`/work${hash}`, base).href);
      await page.waitFor(`document.readyState === "complete" && ${workReadyJs}`);
      await page.evaluate(settleJs);
      assert.ok(await page.evaluate(`!!document.querySelector("main h1") && document.querySelectorAll("#list [data-work-row]").length > 0`), "the h1 and the list are on the page");
      assert.deepEqual(errors, [], "no page error");
      await page.close();
    });
  }

  // Slice 4, pass c, item 2: the re-landing is once, and not for a visitor who has moved the page since it loaded
  await t.test("/work#collaborations with the scripts held back: a visitor who scrolled to the top stays there", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    const held = [];
    page.on("Fetch.requestPaused", (e) => held.push(e.requestId));
    // Only the site's own scripts are held. On production Cloudflare adds its Web Analytics script at the
    // edge, as a deferred script from another host; while that one is held the browser does not land on the
    // heading at all, which is not what this test is about.
    await page.send("Fetch.enable", { patterns: [{ urlPattern: new URL("/*", base).href, resourceType: "Script" }] });
    page.send("Page.navigate", { url: new URL("/work#collaborations", base).href });
    // the browser lands on the heading, and keeps landing on it while the page settles
    await page.waitFor(`scrollY > 200`);
    await page.evaluate(`new Promise((resolve) => { let last = -1, same = 0; const tick = () => { if (scrollY === last) same++; else { same = 0; last = scrollY; } if (same >= 6) resolve(scrollY); else setTimeout(tick, 100); }; tick(); })`);
    assert.ok(held.length > 0, "the page's scripts are held back");
    // a wheel, as a visitor would: all the way up
    await page.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 400, y: 400, deltaX: 0, deltaY: -(await page.evaluate("scrollY")) - 500 });
    await page.waitFor(`scrollY === 0`);
    await page.send("Fetch.disable");
    for (const requestId of held) await page.send("Fetch.continueRequest", { requestId }).catch(() => {});
    await page.waitFor(`document.readyState === "complete" && ${workReadyJs}`);
    await page.evaluate(settleJs);
    assert.equal(await page.evaluate("scrollY"), 0, "the page stays where the visitor put it");
    await page.close();
  });

  // Slice 4, fault 3: before the script runs (scripting on, the script not yet loaded or failed), the reel's
  // band is only as tall as its title and chips, and the plain list follows close under it.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await t.test(`${width}x${height}: before its script runs, the reel's band is only as tall as its content`, async () => {
      const page = await browser.newPage({ width, height });
      await page.send("Network.setBlockedURLs", { urls: ["*.js"] });
      await page.goto(new URL("/work", base).href);
      const m = await page.evaluate(`(() => {
        const reel = document.getElementById("work");
        const top = reel.firstElementChild.firstElementChild.getBoundingClientRect();
        return { live: reel.hasAttribute("data-live"), band: Math.round(reel.getBoundingClientRect().height), content: Math.round(top.height), list: Math.round(document.getElementById("list").getBoundingClientRect().top - reel.getBoundingClientRect().bottom) };
      })()`);
      assert.equal(m.live, false, "the reel is not live without its script");
      assert.ok(m.band <= m.content + 200, `the band is ${m.band} px for ${m.content} px of title and chips`);
      assert.ok(m.list <= 200, `the list starts ${m.list} px under the band`);
      await page.close();
    });
  }

  await t.test("first load under 800 KB before lazy pictures; no film fetched, only posters", async () => {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const page = await browser.newPage({ width, height });
      await page.send("Network.setCacheDisabled", { cacheDisabled: true });
      await page.goto(new URL("/work", base).href);
      // the first load is done: the page has loaded, the reel is live and at rest on its first entry
      await page.waitFor(`document.readyState === "complete" && ${workReadyJs} && ${workRestsOnJs(0)}`);
      const { bytes, requests, names } = await page.evaluate(bytesJs);
      t.diagnostic(`/work at ${width}x${height}: ${bytes} bytes in ${requests} requests`);
      assert.ok(bytes < 800_000, `/work at ${width}x${height}: ${formatBytes(bytes)}`);
      assert.ok(!names.some((n) => n.endsWith(".mp4")), "no film fetched");
      await page.close();
    }
  });

  // Slice 4, fault 1 (and pass c, item 3: 820x1180, 1366x768 and 1440x960): from 1024 px wide up, no picture crosses the title, the facts or the names when the
  // lobby's reel is at rest on any of its eight. At 1100 the picture in focus crossed the facts.
  for (const [width, height] of [[820, 1180], [1024, 768], [1024, 1366], [1100, 800], [1100, 900], [1180, 820], [1280, 800], [1280, 1024], [1366, 768], [1440, 900], [1440, 960], [1920, 1080], [1902, 1425]]) {
    await t.test(`${width}x${height}: the lobby's reel at rest, nothing crosses its text`, async () => {
      const page = await browser.newPage({ width, height });
      await page.goto(new URL("/", base).href);
      await page.waitFor(hydratedJs);
      for (let i = 0; i < 8; i++) {
        await page.evaluate(`(() => {
          const s = document.getElementById("work");
          const stage = s.firstElementChild;
          const step = (s.offsetHeight - stage.offsetHeight) / 7;
          document.documentElement.style.scrollBehavior = "auto";
          scrollTo(0, s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top) + ${i} * step);
          return true;
        })()`);
        await page.waitFor(workRestsOnJs(i));
        assert.deepEqual(await page.evaluate(workClearJs), [], `at rest on entry ${i + 1}`);
      }
      await page.close();
    });
  }

  // Open items B, item 3: on a phone a passing card never meets the kind label while the label shows, on
  // /work and on the lobby. The scroll is stepped through every pass in eighths of a step, and each step is
  // read on three frames as the reel moves.
  const kindClearJs = `(() => {
    const stage = document.querySelector("#work > div");
    const win = stage.querySelector("ol").getBoundingClientRect();
    const hits = [];
    for (const li of stage.querySelectorAll("[data-reel-item]")) {
      if (+li.style.opacity === 0) continue;
      const kind = li.querySelector("a > span:nth-of-type(2)").getBoundingClientRect();
      // the part of the label the names' window lets show
      const top = Math.max(kind.top, win.top), bottom = Math.min(kind.bottom, win.bottom);
      if (bottom - top < 1 || +getComputedStyle(li.querySelector("a > span:nth-of-type(2)")).opacity === 0) continue;
      for (const card of stage.querySelectorAll("[data-reel-card]")) {
        if (+card.style.opacity <= 0.05) continue;
        const c = card.getBoundingClientRect();
        if (c.left < kind.right - 0.5 && c.right > kind.left + 0.5 && c.top < bottom - 0.5 && c.bottom > top + 0.5)
          hits.push(li.querySelector("[data-name]").textContent.trim() + "'s kind under " + card.getAttribute("href") + " (" + Math.round(c.bottom - top) + " px)");
      }
    }
    return hits;
  })()`;
  for (const [width, height] of [[390, 844], [390, 664], [360, 600]]) {
    for (const path of ["/work", "/work?department=business-systems", "/"]) {
      await t.test(`${width}x${height}: ${path}, through every pass, no passing card meets the kind label`, async () => {
        const page = await browser.newPage({ width, height });
        await page.goto(new URL(path, base).href);
        await page.waitFor(path === "/" ? hydratedJs : workReadyJs);
        const steps = await page.evaluate(`document.querySelectorAll("#work [data-reel-item]").length`);
        const hits = [];
        for (let k = 0; k <= (steps - 1) * 8; k++) {
          await page.evaluate(`(() => {
            const s = document.getElementById("work");
            const stage = s.firstElementChild;
            const step = (s.offsetHeight - stage.offsetHeight) / Math.max(1, ${steps} - 1);
            document.documentElement.style.scrollBehavior = "auto";
            scrollTo(0, s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top) + ${k} * step / 8);
            return true;
          })()`);
          for (let f = 0; f < 3; f++) {
            await page.evaluate(twoFramesJs);
            for (const h of await page.evaluate(kindClearJs)) hits.push(`eighth ${k}: ${h}`);
          }
        }
        assert.deepEqual(hits.slice(0, 8), [], `${hits.length} frames with a card on the kind label`);
        await page.close();
      });
    }
  }

  await t.test("the lobby's reel keeps its eight and no chips", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(new URL("/", base).href);
    await page.waitFor(hydratedJs);
    const state = await page.evaluate(workStateJs);
    assert.equal(state.total, "/08");
    assert.equal(state.reel.length, 8);
    assert.deepEqual(state.pressed, [], "no chips");
    assert.equal(await page.evaluate(`document.querySelectorAll("#work button").length`), 0, "no chips");
    await page.close();
  });
});

// The in-action page in a real browser: what the HTML alone cannot show (the fallback's layout, the page
// without JavaScript, keyboard focus, what the page fetches). Chrome or Edge, headless (tests/browser.mjs).
const madeUp = "Sample data: every name, business, address, number, message and drawing here is made up.";
const inActionStage = 'section[aria-labelledby="in-action-line"]';
// Every made-up person and business the scenes name in words (lib/in-action/*.ts).
const madeUpNames = ["Nina Castell", "Corvell Builders", "Fernhill & Co", "Lantern Row", "Harrowmead Bakery", "Dana Whitlock", "Ines Halloran", "Daniel", "Kelvin Rise", "Pellbrook Design", "Penmoor Street"];
// In the page: is `el` shown, whole, and not cut by any box that clips it? "ok" or the reason. (No
// scrollIntoView here: it scrolls a clipping box itself and so hides the cut.)
const wholeJs = `(el) => {
  if (!el) return "missing";
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return "not shown";
  const own = getComputedStyle(el);
  if (own.visibility === "hidden" || own.opacity === "0") return "hidden";
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    const s = getComputedStyle(a);
    if (s.display === "none" || s.opacity === "0") return "hidden by " + a.tagName;
    if (s.overflowX === "visible" && s.overflowY === "visible") continue;
    const b = a.getBoundingClientRect();
    if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5 || r.left < b.left - 0.5 || r.right > b.right + 0.5)
      return "cut by " + a.tagName + "." + a.className + " (" + Math.round(r.top) + " to " + Math.round(r.bottom) +
        " in " + Math.round(b.top) + " to " + Math.round(b.bottom) + ")";
  }
  return "ok";
}`;
const shown = (selector, text) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length && e.textContent.includes(${JSON.stringify(text)}))`;
const noteJs = shown(`${inActionStage} p`, madeUp);
// Before the page's own scripts: count every audio context made, whatever the page says about itself.
const countAudio = `(() => {
  window.__audioContexts = 0;
  for (const name of ["AudioContext", "webkitAudioContext"]) {
    const Real = window[name];
    if (!Real) continue;
    window[name] = class extends Real { constructor(...a) { super(...a); window.__audioContexts++; } };
  }
})();`;
const soundFetched = `performance.getEntriesByType("resource").filter((e) => e.name.includes("/in-action/sound/")).map((e) => e.name.split("/").pop())`;
const soundStats = `(window.__inActionSound ? JSON.parse(JSON.stringify(window.__inActionSound)) : null)`;
const enquiryJs = shown(`${inActionStage} a[href="/contact"]`, "Tell us about your work");

await test("the in-action page in a browser: the fallback, no JavaScript and the keyboard", async (t) => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const url = new URL("/in-action", base).href;

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await t.test(`reduced motion at ${width}x${height}: the link and the made-up line are whole; the still keeps its shape; no three.js`, async () => {
      const page = await browser.newPage({ width, height, reducedMotion: true });
      await page.goto(url);
      await page.waitFor(`!!(${enquiryJs})`);
      assert.equal(await page.evaluate(`(${wholeJs})(${enquiryJs})`), "ok", "the enquiry link (B1)");
      assert.equal(await page.evaluate(`(${wholeJs})(${noteJs})`), "ok", "the made-up line (B1)");
      const img = await page.waitFor(
        `(() => { const i = document.querySelector(${JSON.stringify(`${inActionStage} img`)}); if (i) window.scrollTo(0, i.getBoundingClientRect().top + scrollY - 100);
          return i && i.complete && i.naturalWidth ? { w: i.clientWidth, h: i.clientHeight, nw: i.naturalWidth, nh: i.naturalHeight } : null; })()`,
      );
      assert.ok(
        Math.abs(img.h / img.w - img.nh / img.nw) < 0.01,
        `the still keeps its proportions (B3): shown ${img.w}x${img.h}, drawn ${img.nw}x${img.nh}`,
      );
      const three = (await page.scriptBodies()).filter((s) => s.body.includes("THREE.WebGLRenderer"));
      assert.deepEqual(three.map((s) => s.url), [], "three.js is not fetched for the fallback (N1)");
      await page.close();
    });

    await t.test(`no JavaScript at ${width}x${height}: the made-up line and the link are shown whole`, async () => {
      const page = await browser.newPage({ width, height, javaScript: false });
      await page.goto(url);
      assert.equal(await page.evaluate(`(${wholeJs})(${noteJs})`), "ok", "the made-up line (B2)");
      assert.equal(await page.evaluate(`(${wholeJs})(${enquiryJs})`), "ok", "the enquiry link");
      await page.close();
    });
  }

  await t.test("scrolled through the text at 390x844, a made-up name is never in view without the made-up line (r3 B1)", async () => {
    const page = await browser.newPage({ width: 390, height: 844 });
    await page.goto(url);
    await page.waitFor(`!!document.getElementById("in-action-text")`);
    const problems = await page.evaluate(`(async () => {
      document.documentElement.style.scrollBehavior = "auto";
      const names = ${JSON.stringify(madeUpNames)};
      const section = document.getElementById("in-action-text").closest("section");
      const top = Math.max(0, section.getBoundingClientRect().top + scrollY - innerHeight);
      const end = section.getBoundingClientRect().bottom + scrollY;
      const inView = (r) => r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight;
      const whole = (r) => r.width > 2 && r.height > 2 && r.top >= 0 && r.bottom <= innerHeight;
      const problems = [];
      for (let y = top; y <= end; y += 100) {
        window.scrollTo(0, y);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const seen = [];
        const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode())
          for (const name of names) {
            const at = n.data.indexOf(name);
            if (at < 0) continue;
            const range = document.createRange();
            range.setStart(n, at);
            range.setEnd(n, at + name.length);
            if ([...range.getClientRects()].some(inView)) seen.push(name);
          }
        if (!seen.length) continue;
        const note = [...document.querySelectorAll("main p, main span")].some(
          (e) => e.textContent.includes(${JSON.stringify(madeUp)}) && whole(e.getBoundingClientRect()),
        );
        if (!note) problems.push(Math.round(scrollY) + ": " + [...new Set(seen)].join(", "));
      }
      return problems;
    })()`);
    assert.deepEqual(problems, [], "scroll positions with a made-up name in view and no made-up line");
    await page.close();
    // the fallback: a still shows made-up names and figures, so the made-up line is in view with it
    for (const javaScript of [true, false]) {
      const still = await browser.newPage({ width: 390, height: 844, reducedMotion: true, javaScript });
      await still.goto(url);
      await still.waitFor(`!!document.querySelector(${JSON.stringify(`${inActionStage} picture img`)})`);
      // synchronous: with JavaScript off the page runs no timers, and layout is read at once anyway
      const gaps = await still.evaluate(`(() => {
        document.documentElement.style.scrollBehavior = "auto";
        const whole = (r) => r.width > 2 && r.height > 2 && r.top >= 0 && r.bottom <= innerHeight;
        const gaps = [];
        for (let y = 0; y <= document.documentElement.scrollHeight; y += 100) {
          window.scrollTo(0, y);
          const shown = [...document.querySelectorAll(${JSON.stringify(`${inActionStage} picture img`)})].some((i) => {
            const r = i.getBoundingClientRect();
            return i.getClientRects().length && r.bottom > 0 && r.top < innerHeight;
          });
          if (!shown) continue;
          const note = [...document.querySelectorAll(${JSON.stringify(`${inActionStage} p`)})].some(
            (e) => e.textContent.includes(${JSON.stringify(madeUp)}) && whole(e.getBoundingClientRect()),
          );
          if (!note) gaps.push(Math.round(scrollY));
        }
        return gaps;
      })()`);
      assert.deepEqual(gaps, [], `${javaScript ? "reduced motion" : "no JavaScript"}: scroll positions with a still in view and no made-up line`);
      await still.close();
    }
  });

  await t.test("the home mark takes a click on the menu (r3 B2)", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(url);
    const markJs = `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} a[aria-label="Cavies Studio home"]`)})].find((m) => m.getClientRects().length)`;
    const box = await page.waitFor(
      `(() => { const m = ${markJs}; if (!m) return null; const r = m.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`,
    );
    await page.click(box.x, box.y);
    const landed = await page.waitFor(`location.pathname === "/"`, 10000).catch(() => false);
    assert.ok(landed, `a click on the mark lands on the home page (it is on ${await page.evaluate("location.pathname")})`);
    await page.close();
  });

  await t.test("by keyboard at 1440x900: the menu, the fields, every example to its Out and a jump; focus never drops to the page (B4); with the sound off, no sound", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: countAudio });
    await page.goto(url);
    const q = (selector) => `document.querySelector(${JSON.stringify(`${inActionStage}${selector}`)})`;
    const count = (selector) => `document.querySelectorAll(${JSON.stringify(`${inActionStage} ${selector}`)}).length`;
    await page.waitFor(`!!${q("[data-ready]")} || !!(${enquiryJs})`, 60000);
    assert.ok(await page.evaluate(`!!${q("[data-ready]")}`), "the scene runs in this browser (WebGL 2)");
    const active = `(() => { const a = document.activeElement; return a === document.body ? "BODY" : (a.getAttribute("aria-label") || a.textContent.trim()); })()`;
    const focusOn = (js) => page.evaluate(`(${js}).focus()`);
    const byText = (selector, text) => `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} ${selector}`)})].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
    const navJs = (name) => byText('nav[aria-label="Fields"] button', name);
    const exampleJs = (line) => byText('[role="group"] button', line);
    const nextJs = q(' button[aria-label="Next"]');
    const at = (key, value) => page.waitFor(`${q("")}.dataset.${key} === ${JSON.stringify(String(value))}`);
    const settle = () => page.evaluate("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
    const loaded = () => page.evaluate(`(${q("")}.dataset.loaded || "").split(",").filter(Boolean)`);
    const press = async (js) => {
      await page.waitFor(`!!(${js})`, 60000);
      await focusOn(js);
      await page.press("Enter");
    };

    // The menu: the plan, the big line and the navbar. The first press is a pick: no Start, no Next.
    const navButtons = `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} nav[aria-label="Fields"] button`)})]`;
    assert.equal(await page.evaluate(`${navButtons}.length`), 12, "twelve fields in the navbar");
    assert.ok(await page.evaluate(`${navButtons}.every((b) => b.getBoundingClientRect().height >= 44)`), "each 44 px or more");
    assert.equal(await page.evaluate(`!!${nextJs} || !!${byText("button", "Start")}`), false, "no Start and no Next on the menu");
    assert.equal(await page.evaluate(`${navButtons}.filter((b) => b.getAttribute("aria-current")).length`), 0, "no field is current before a pick");

    // a field's film press: nothing of its film loads before the press; the stage's player shows that film,
    // loads it only when played, never plays by itself, credits the music with its licence linked and links
    // the film's page; the close press shuts it
    const checkFilm = async (slug, line) => {
      const fetched = `performance.getEntriesByType("resource").filter((e) => e.name.includes("/showcase/workflow-demo-${slug}.") || e.name.includes("/showcase/workflow-demo-${slug}-")).length`;
      assert.equal(await page.evaluate(fetched), 0, `nothing of the ${slug} film loads before its press`);
      const dialog = `document.querySelector('[role="dialog"][aria-labelledby="in-action-film"]')`;
      // brought into view inside its list (scrollIntoView would scroll the page too)
      await page.evaluate(`(() => { const b = ${byText('[role="group"] button', line)}; if (b) { const g = b.closest('[role="group"]'); g.scrollTop += b.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - b.offsetHeight) / 2; } })()`);
      await press(byText('[role="group"] button', line));
      await page.waitFor(`!!${dialog}`, 10000);
      const video = `${dialog}.querySelector("video")`;
      assert.equal(await page.evaluate(`${video}.getAttribute("src")`), `/showcase/workflow-demo-${slug}.mp4`, `the ${slug} film`);
      assert.equal(await page.evaluate(`${video}.getAttribute("poster")`), `/showcase/workflow-demo-${slug}-poster.webp`, "its poster");
      assert.equal(await page.evaluate(`${video}.getAttribute("preload")`), "none", "it loads only when played");
      assert.equal(await page.evaluate(`${video}.autoplay || !${video}.paused`), false, "it never plays by itself");
      assert.ok(
        (await page.evaluate(`${dialog}.textContent.replace(/\\s+/g, " ")`)).includes(
          'Music: "Dreamer" by Kevin MacLeod (incompetech.com). Licensed under Creative Commons Attribution 4.0.',
        ),
        "the music credit under the player",
      );
      assert.ok(await page.evaluate(`!!${dialog}.querySelector('a[href="https://creativecommons.org/licenses/by/4.0/"]')`), "the licence linked");
      assert.ok(await page.evaluate(`!!${dialog}.querySelector('a[href="/workflow/${slug}"]')`), "a link to its film's page");
      await press(`${dialog}.querySelector('button[aria-label="Close the film"]')`);
      await page.waitFor(`!${dialog}`, 5000);
      await settle();
    };
    const pressLines = () => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${inActionStage} [role="group"] button`)})].map((b) => b.textContent.trim())`);

    // Two drawing fields: the current one is marked for a screen reader; neither has a scene yet.
    await press(navJs("Architectural"));
    await at("field", 0);
    assert.equal(await page.evaluate(`${navJs("Architectural")}.getAttribute("aria-current")`), "true", "Architectural is current");
    // Architectural has no scene, only its film: one press, its own film, loaded only on the press
    assert.deepEqual(
      await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${inActionStage} [role="group"] button`)})].map((b) => b.textContent.trim())`),
      ["Watch one job, start to finish (3 min)"],
      "Architectural's one press is its film",
    );
    // its small line names its own film, not the fire openings recording
    {
      // what shows on the stage (innerText), and the text view's Architectural part
      const stageText = await page.evaluate(
        `document.querySelector(${JSON.stringify(inActionStage)}).innerText + " " + (document.querySelector('section[aria-label="Architectural"]')?.textContent ?? "")`,
      );
      assert.ok(!stageText.includes("fire openings one"), "Architectural's line does not point at Fire's recording");
      assert.ok(stageText.includes("Its film is one room and area schedule job"), "Architectural's line names its own film");
    }
    {
      const fetched = `performance.getEntriesByType("resource").filter((e) => e.name.includes("/showcase/workflow-demo-architectural")).length`;
      assert.equal(await page.evaluate(fetched), 0, "nothing of Architectural's film loads before its press");
      const dialog = `document.querySelector('[role="dialog"][aria-labelledby="in-action-film"]')`;
      await press(byText('[role="group"] button', "Watch one job, start to finish (3 min)"));
      await page.waitFor(`!!${dialog}`, 10000);
      const video = `${dialog}.querySelector("video")`;
      assert.equal(await page.evaluate(`${video}.getAttribute("src")`), "/showcase/workflow-demo-architectural.mp4", "Architectural's film");
      assert.equal(await page.evaluate(`${video}.getAttribute("poster")`), "/showcase/workflow-demo-architectural-poster.webp", "its poster");
      assert.equal(await page.evaluate(`${video}.getAttribute("preload")`), "none", "it loads only when played");
      assert.equal(await page.evaluate(`${video}.autoplay || !${video}.paused`), false, "it never plays by itself");
      assert.ok(
        (await page.evaluate(`${dialog}.textContent.replace(/\\s+/g, " ")`)).includes(
          'Music: "Dreamer" by Kevin MacLeod (incompetech.com). Licensed under Creative Commons Attribution 4.0.',
        ),
        "the music credit under the player",
      );
      assert.ok(await page.evaluate(`!!${dialog}.querySelector('a[href="https://creativecommons.org/licenses/by/4.0/"]')`), "the licence linked");
      assert.ok(await page.evaluate(`!!${dialog}.querySelector('a[href="/workflow/architectural"]')`), "a link to its film's page");
      await press(`${dialog}.querySelector('button[aria-label="Close the film"]')`);
      await page.waitFor(`!${dialog}`, 5000);
      await settle();
    }
    // Access: one press, its own film; its small line names that film
    await press(navJs("Access"));
    await at("field", 1);
    assert.deepEqual(await pressLines(), ["Watch one job, start to finish (3 min)"], "Access's one press is its film");
    {
      const stageText = await page.evaluate(
        `document.querySelector(${JSON.stringify(inActionStage)}).innerText + " " + (document.querySelector('section[aria-label="Access"]')?.textContent ?? "")`,
      );
      assert.ok(stageText.includes("Its film is one door and ramp schedule job"), "Access's line names its own film");
    }
    await checkFilm("access", "Watch one job, start to finish (3 min)");
    await press(navJs("Acoustic"));
    await at("field", 3);
    assert.equal(await page.evaluate(`${navButtons}.filter((b) => b.getAttribute("aria-current")).length`), 1, "one field is current");
    assert.match(await page.evaluate(`document.querySelector('[aria-live]').textContent`), /Rw 45/, "a screen reader hears what the field shows");

    // Fire: its example's press. Opened by keyboard, focus goes to Next; Back returns to the field.
    await press(navJs("Fire"));
    await at("field", 2);
    await page.waitFor(`${count('[role="group"] button')} === 6`, 10000).catch(() => {});
    assert.deepEqual(
      await pressLines(),
      [
        "A marked-up drawing becomes a report.",
        "A plan becomes a services layout.",
        "Every number shows its working.",
        "Draw a floor. Watch the fire run.",
        "Watch one job, start to finish (3 min)",
        "Watch one fire services job, start to finish (3 min)",
      ],
      "Fire's presses: the drawing, then layout, calc and lab, then its two films",
    );
    assert.ok(await page.evaluate(`[...document.querySelectorAll(${JSON.stringify(`${inActionStage} [role="group"] button`)})].every((b) => b.getBoundingClientRect().height >= 44)`), "each 44 px or more");
    await new Promise((r) => setTimeout(r, 1500));
    assert.deepEqual(await loaded(), [], "opening Fire fetches none of its examples' 3D");
    // Fire's film, the second press: nothing of it loads before the press; it opens in the stage's
    // player, never plays by itself, credits its music and links its page; Escape and the close press
    // each return focus to the press that opened it.
    const filmLine = "Watch one job, start to finish (3 min)";
    const filmJs = byText('[role="group"] button', filmLine);
    const filmFetched = `performance.getEntriesByType("resource").filter((e) => e.name.includes("/showcase/workflow-demo-fire")).length`;
    assert.equal(await page.evaluate(filmFetched), 0, "nothing of the film loads before its press");
    const filmDialog = `document.querySelector('[role="dialog"][aria-labelledby="in-action-film"]')`;
    const escape = async () => {
      const key = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 };
      await page.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...key });
      await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
    };
    await press(filmJs);
    await page.waitFor(`!!${filmDialog}`, 10000);
    const film = `${filmDialog}.querySelector("video")`;
    assert.equal(await page.evaluate(`${film}.getAttribute("src")`), "/showcase/workflow-demo-fire.mp4", "the film");
    assert.equal(await page.evaluate(`${film}.getAttribute("poster")`), "/showcase/workflow-demo-fire-poster.webp", "its poster");
    assert.equal(await page.evaluate(`${film}.getAttribute("preload")`), "none", "it loads only when played");
    assert.equal(await page.evaluate(`${film}.autoplay || !${film}.paused`), false, "it never plays by itself");
    assert.equal(await page.evaluate(`${film}.controls`), true, "with the player's controls");
    assert.ok(
      (await page.evaluate(`${filmDialog}.textContent.replace(/\\s+/g, " ")`)).includes(
        'Music: "Dreamer" by Kevin MacLeod (incompetech.com). Licensed under Creative Commons Attribution 4.0.',
      ),
      "the music credit under the player",
    );
    assert.ok(await page.evaluate(`!!${filmDialog}.querySelector('a[href="https://creativecommons.org/licenses/by/4.0/"]')`), "the licence linked");
    assert.ok(await page.evaluate(`!!${filmDialog}.querySelector('a[href="/workflow/fire"]')`), "a link to the film's page");
    await page.waitFor(`document.activeElement?.getAttribute("aria-label") === "Close the film"`, 5000).catch(() => {});
    assert.equal(await page.evaluate(active), "Close the film", "the player takes focus");
    await escape();
    await page.waitFor(`!${filmDialog}`, 5000);
    await settle();
    assert.equal(await page.evaluate(active), filmLine, "Escape returns focus to the film's press");
    await press(filmJs);
    await page.waitFor(`!!${filmDialog}`, 10000);
    await press(`${filmDialog}.querySelector('button[aria-label="Close the film"]')`);
    await page.waitFor(`!${filmDialog}`, 5000);
    await settle();
    assert.equal(await page.evaluate(active), filmLine, "the close press returns focus to the film's press");
    // Fire's second film, the fire services job
    await checkFilm("fire-services", "Watch one fire services job, start to finish (3 min)");
    await press(exampleJs("A marked-up drawing becomes a report."));
    await at("stop", 1);
    await page.waitFor(`document.activeElement === ${nextJs}`, 10000).catch(() => {});
    assert.equal(await page.evaluate(active), "Next", "after opening an example, focus is on Next");
    assert.ok(
      await page.evaluate(`!!(${navJs("Fire")}.compareDocumentPosition(${q(' button[aria-label="Back"]')}) & Node.DOCUMENT_POSITION_FOLLOWING)`),
      "the navbar stays inside an example, before Back and Next in keyboard order",
    );
    assert.equal(await page.evaluate(`${q(' nav[aria-label="Example steps"] ol')}.children.length`), 5, "the ticks count this example's steps only");
    await press(q(' button[aria-label="Back"]'));
    await at("example", "");
    await settle();
    assert.equal(await page.evaluate(active), "A marked-up drawing becomes a report.", "back at the field, focus is on the example's press");
    await page.press("Enter");
    await at("stop", 1);

    const next = async (k) => {
      await focusOn(nextJs);
      await page.press("Enter");
      await at("stop", k).catch(async (e) => {
        const why = await page.evaluate(`[${q("")}.dataset.stop, document.querySelector('[aria-live]')?.textContent, ${active}].join(" | ")`);
        throw new Error(`${e.message} (at: ${why})`);
      });
    };
    await next(2);
    await next(3);
    await next(4);
    await page.waitFor(`${count("button[data-i]:not([hidden])")} === 4`, 60000);
    for (let done = 1; done <= 3; done++) {
      await focusOn(q(" button[data-i][data-front]"));
      await page.press("Enter");
      await page.waitFor(`${count('button[data-i][data-kind="approved"]')} === ${done}`);
      await page.waitFor(`!!${q(" button[data-i][data-front]:not([hidden])")}`);
    }
    await next(5);
    await next(6);
    await settle();
    // The end: the enquiry and More examples.
    assert.equal(
      await page.evaluate(`document.activeElement === (${enquiryJs})`),
      true,
      `at the end of the example, focus is on the enquiry link (it is on ${await page.evaluate(active)})`,
    );
    assert.ok(
      await page.evaluate(`(() => { const m = [...document.querySelectorAll(${JSON.stringify(`${inActionStage} a[aria-label="Cavies Studio home"]`)})].find((e) => e.getClientRects().length);
        const r = m.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("a") === m; })()`),
      "at the end, the home mark is on top and takes a click (r3 B2)",
    );
    // the end card's film "One press": the next press after the enquiry; it opens in the stage's player,
    // never plays by itself, and shows its own music credit, not the workflow films'
    await page.press("Tab");
    assert.equal(await page.evaluate(active), "Watch the film (1:06)", "Tab from the enquiry goes to the film");
    await page.press("Enter");
    const endFilmDialog = `document.querySelector('[role="dialog"][aria-labelledby="in-action-film"]')`;
    await page.waitFor(`!!${endFilmDialog}`, 10000);
    const endFilmVideo = `${endFilmDialog}.querySelector("video")`;
    assert.equal(await page.evaluate(`${endFilmVideo}.getAttribute("src")`), "/in-action/one-press.mp4", "the film");
    assert.equal(await page.evaluate(`${endFilmVideo}.getAttribute("preload")`), "none", "it loads only when played");
    assert.equal(await page.evaluate(`${endFilmVideo}.autoplay || !${endFilmVideo}.paused`), false, "it never plays by itself");
    const endFilmWords = await page.evaluate(`${endFilmDialog}.textContent.replace(/\\s+/g, " ")`);
    assert.ok(endFilmWords.includes('Music: "Stylin\'" by JMHBM. Licensed under Creative Commons Attribution 4.0.'), "its own music credit");
    assert.ok(!endFilmWords.includes("Dreamer"), "not the workflow films' credit");
    // focus is on the player's close press: Enter shuts it and focus returns to the film's press
    await page.press("Enter");
    await page.waitFor(`!${endFilmDialog}`, 5000);
    await settle();
    assert.equal(await page.evaluate(active), "Watch the film (1:06)", "closing returns focus to the film's press");
    await page.press("Tab");
    assert.equal(await page.evaluate(active), "More examples", "then More examples");
    // N5: at the end the space bar scrolls the page, as it does anywhere else.
    await page.evaluate("document.activeElement.blur(); window.scrollTo(0, 0)");
    await page.press(" ");
    await page.waitFor("window.scrollY > 0", 5000).catch(() => {});
    assert.ok((await page.evaluate("window.scrollY")) > 0, "the space bar is not swallowed at the end");
    await page.evaluate("window.scrollTo(0, 0)");
    await press(byText("button", "More examples"));
    await at("example", "");
    assert.equal(await page.evaluate(`${q("")}.dataset.field`), "2", "More examples returns to Fire");
    await settle();
    assert.equal(await page.evaluate(active), "A marked-up drawing becomes a report.", "and focus is on the example's press");

    // Fire's three other scenes, by keyboard: each holds Next until its own step is done, and a keyboard
    // Next into that step puts focus on the step's control.
    const walkOwn = async (line, ownAt, steps, doOwn) => {
      await focusOn(exampleJs(line));
      await press(exampleJs(line));
      await at("stop", 1);
      for (let k = 2; k <= ownAt; k++) await next(k);
      await doOwn();
      for (let k = ownAt + 1; k <= steps + 1; k++) await next(k);
      await settle();
      assert.equal(await page.evaluate(`document.activeElement === (${enquiryJs})`), true, `${line}: at the end, focus is on the enquiry link`);
      await press(byText("button", "More examples"));
      await at("example", "");
      await settle();
    };
    const ownPress = (what) => async () => {
      const own = q(" button[data-own]");
      await page.waitFor(`!!${own}`, 60000);
      // Next is held until the step is done
      await page.waitFor(`${nextJs}?.getAttribute("aria-disabled") === "true"`, 10000).catch(() => {});
      assert.equal(await page.evaluate(`${nextJs}.getAttribute("aria-disabled")`), "true", `${what}: Next is held`);
      await page.waitFor(`document.activeElement?.hasAttribute("data-own")`, 10000).catch(() => {});
      assert.ok(await page.evaluate(`document.activeElement?.hasAttribute("data-own")`), `${what}: focus is on the step's first choice (it is on ${await page.evaluate(active)})`);
      await page.press("Enter");
      await page.waitFor(`document.activeElement?.getAttribute("aria-pressed") === "true"`, 10000);
    };
    await walkOwn("A plan becomes a services layout.", 4, 5, ownPress("layout"));
    await walkOwn("Every number shows its working.", 3, 4, async () => {
      const slider = q(" input[type=range]");
      await page.waitFor(`document.activeElement === ${slider}`, 10000).catch(() => {});
      assert.equal(await page.evaluate(`document.activeElement === ${slider}`), true, `calc: focus is on the slider (it is on ${await page.evaluate(active)})`);
      const was = await page.evaluate(`${slider}.value`);
      for (let i = 0; i < 6; i++) {
        const key = { key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 };
        await page.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...key });
        await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
      }
      assert.ok(Number(await page.evaluate(`${slider}.value`)) < Number(was), "the arrow keys move the separation");
      assert.equal(await page.evaluate(`${q("")}.dataset.stop`), "3", "and do not step the example");
    });
    await walkOwn("Draw a floor. Watch the fire run.", 2, 5, async () => {
      await ownPress("lab")();
      await page.waitFor(`performance.getEntriesByType("resource").some((e) => e.name.includes("/in-action/lab-FS"))`, 30000);
    });

    // Office work: its two examples and its film; one opened; a one-press step; then a jump by the navbar.
    await press(navJs("Office work"));
    await at("field", 8);
    assert.deepEqual(
      await pressLines(),
      ["An email becomes a job.", "The invoice is ready when it is due.", "A report comes back checked.", "Watch one job, start to finish (1.5 min)"],
      "Office work shows its three examples and its film",
    );
    await new Promise((r) => setTimeout(r, 1500));
    assert.ok(!(await loaded()).some((i) => i === "0" || i === "1" || i === "2"), `opening a field fetches none of its examples (loaded: ${await loaded()})`);
    await checkFilm("office", "Watch one job, start to finish (1.5 min)");
    await focusOn(exampleJs("The invoice is ready when it is due."));
    await focusOn(exampleJs("An email becomes a job."));
    await page.waitFor(`["0", "1"].every((i) => (${q("")}.dataset.loaded || "").split(",").includes(i))`, 60000);
    await page.waitFor(`!(${q("")}.dataset.loaded || "").split(",").includes("3")`, 20000).catch(() => {});
    assert.ok(!(await loaded()).includes("3"), `the drawing scene is freed once its field is left (loaded: ${await loaded()})`);
    await press(exampleJs("An email becomes a job."));
    await at("stop", 1);
    const onePressJs = `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} button[data-front]:not([data-i])`)})].find((b) => !b.hidden)`;
    await next(2);
    await next(3);
    await page.waitFor(`!!(${onePressJs})`, 60000);
    await page.waitFor(`document.activeElement === (${onePressJs})`, 10000).catch(() => {});
    assert.equal(await page.evaluate(`document.activeElement === (${onePressJs})`), true, `after a keyboard Next into Confirm, focus is on the press (it is on ${await page.evaluate(active)})`);
    await page.press("Enter");
    await page.waitFor(`(${onePressJs})?.dataset.kind === "approved"`);
    await next(4);
    await next(5);
    await press(navJs("Assistants"));
    await at("field", 9);
    assert.equal(await page.evaluate(`${q("")}.dataset.example`), "", "a field picked from inside an example leaves it");
    assert.equal(await page.evaluate(`!!${nextJs}`), false, "no Next at a field");
    await page.waitFor(`${q("")}.dataset.loaded === ""`, 30000).catch(() => {});
    assert.deepEqual(await loaded(), [], "the left field's 3D is freed; nothing of Assistants loads before a point or a press");
    // the other one-press scenes, each to its Out: its press at step `own` of `steps`
    const walkOnePress = async (line, own = 5, steps = 5) => {
      await press(exampleJs(line));
      await at("stop", 1);
      for (let k = 2; k <= own; k++) await next(k);
      await page.waitFor(`!!(${onePressJs})`, 60000);
      await focusOn(onePressJs);
      await page.press("Enter");
      await page.waitFor(`(${onePressJs})?.dataset.kind === "approved"`);
      for (let k = own + 1; k <= steps; k++) await next(k);
      await settle();
    };
    await walkOnePress("Customers get an answer at midnight.", 4, 5);
    await press(navJs("Office work"));
    await at("field", 8);
    await walkOnePress("The invoice is ready when it is due.", 4, 5);
    await press(navJs("Office work"));
    await at("field", 8);
    await walkOnePress("A report comes back checked.", 5, 6);
    await press(navJs("Websites"));
    await at("field", 10);
    await walkOnePress("And the website it all sits behind.", 4, 5);
    // the playable: by keyboard to Play (focus lands on it), the demo loads with its sound shut, one real
    // tap in it is a move, and Next goes on to Out
    await press(navJs("Playable ads"));
    await at("field", 11);
    await press(exampleJs("A game becomes an ad you can play."));
    await at("stop", 1);
    await next(2);
    await next(3);
    const playJs = q(" button[data-front][data-kind=approve]:not([hidden])");
    await page.waitFor(`!!(${playJs})`, 60000);
    await page.waitFor(`document.activeElement === (${playJs})`, 10000).catch(() => {});
    assert.equal(await page.evaluate(`document.activeElement === (${playJs})`), true, `after a keyboard Next into the game's step, focus is on Play (it is on ${await page.evaluate(active)})`);
    await page.press("Enter");
    await page.waitFor(`!!(window.__inActionGame && window.__inActionGame.loaded)`, 30000);
    await new Promise((r) => setTimeout(r, 1500));
    // The game's frame never holds the keyboard (review N3). Play by keyboard puts focus in the game; Tab
    // and Shift+Tab each reach the page's own controls within two presses (the first may stop in the
    // game's own document). Tried 10 Dec 2026: the demo does not keep Tab here, so nothing was changed.
    const frameJs = q(" iframe");
    const inFrame = `document.activeElement === ${frameJs}`;
    assert.equal(await page.evaluate(inFrame), true, `after Play by keyboard, focus is in the game (it is on ${await page.evaluate(active)})`);
    const leaves = async (shift) => {
      for (let k = 0; k < 2; k++) {
        await page.press("Tab", { shift });
        await new Promise((r) => setTimeout(r, 200));
        if (!(await page.evaluate(inFrame))) return page.evaluate(active);
      }
      return null;
    };
    const outBy = await leaves(false);
    assert.ok(outBy && outBy !== "BODY", `Tab leaves the game for a page control within two presses (${outBy})`);
    await page.evaluate(`${frameJs}.focus()`);
    const backBy = await leaves(true);
    assert.ok(backBy && backBy !== "BODY", `Shift+Tab leaves the game for a page control within two presses (${backBy})`);
    const tap = await page.evaluate(`(() => { const b = ${q(" iframe")}.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.55]; })()`);
    await page.click(tap[0], tap[1]);
    await page.waitFor(`window.__inActionGame.moves > 0`, 15000);
    await new Promise((r) => setTimeout(r, 800));
    assert.equal(await page.evaluate("window.__inActionGame.audible"), false, `the game stays silent with the switch off (${await page.evaluate("JSON.stringify(window.__inActionGame)")})`);
    await next(4);
    await settle();
    // With the sound off (the default), every scene walked to its Out: no sound file fetched, no audio
    // context made, nothing played. The scenes did name their sounds.
    assert.equal(await page.evaluate(`${q(' button[aria-label="Sound"]')}?.getAttribute("aria-pressed")`), "false", "the sound's switch is there, and off");
    assert.deepEqual(await page.evaluate(soundFetched), [], "no request under /in-action/sound/");
    assert.equal(await page.evaluate("window.__audioContexts"), 0, "no audio context");
    const stats = await page.evaluate(soundStats);
    assert.ok(stats, "the sound's test hook is there");
    assert.deepEqual(Object.values(stats.plays), [0, 0, 0, 0, 0, 0], `nothing played (${JSON.stringify(stats.plays)})`);
    for (const name of ["press", "move", "pass", "ask", "paper", "slide"]) assert.ok(stats.cued[name] > 0, `the walk named ${name} (${JSON.stringify(stats.cued)})`);
    await page.close();
  });

  // Review N1 and N2: an error in a frame or in building a scene, and a fallback with the player open.
  {
    // Before the page's scripts: a switch that makes the browser's 2D canvases fail (Safari, past its cap
    // on a tab's canvas memory, returns null from getContext("2d")), one that makes a new canvas throw,
    // and a list of every canvas the page drew on in 2D.
    const breaks = `(() => {
      window.__break = "";
      window.__canvases2d = [];
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        if (kind === "2d" && window.__break === "2d") return null;
        const c = getContext.call(this, kind, ...rest);
        if (kind === "2d" && c) window.__canvases2d.push(new WeakRef(this));
        return c;
      };
      const createElement = Document.prototype.createElement;
      Document.prototype.createElement = function (name, ...rest) {
        if (window.__break === "canvas" && String(name).toLowerCase() === "canvas") throw new Error("a canvas made to fail by the test");
        return createElement.call(this, name, ...rest);
      };
    })();`;
    const q = (selector) => `document.querySelector(${JSON.stringify(`${inActionStage}${selector}`)})`;
    const byText = (selector, text) => `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} ${selector}`)})].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
    const navJs = (name) => byText('nav[aria-label="Fields"] button', name);
    const still = `!${q(" canvas")} && !!(${enquiryJs})`;
    const where = (page) => page.evaluate(`JSON.stringify({ ...(${q("")}?.dataset ?? {}), canvas: !!${q(" canvas")} })`);
    // a canvas the scenes drew on, larger than a measuring canvas (300 x 150), still holding its memory
    const held = `window.__canvases2d.map((r) => r.deref()).filter((c) => c && c.width * c.height > 300 * 150).map((c) => c.width + "x" + c.height)`;

    for (const [kind, what] of [
      ["2d", "a canvas job in a frame (getContext returns null)"],
      ["canvas", "a scene being built (a new canvas throws)"],
    ])
    await t.test(`an error in ${what}: the stage drops to the still, and lets its canvases go (review N2)`, async () => {
      const page = await browser.newPage({ width: 1440, height: 900 });
      await page.send("Page.addScriptToEvaluateOnNewDocument", { source: breaks });
      await page.goto(url);
      await page.waitFor(`!!${q("[data-ready]")}`, 60000);
      assert.ok((await page.evaluate("window.__canvases2d.length")) > 0, "the menu drew its canvases");
      await page.evaluate(`window.__break = ${JSON.stringify(kind)}`);
      // Fire: opening the field builds its scenes
      await page.evaluate(`(${navJs("Fire")}).click()`);
      await page.waitFor(still, 30000).catch(() => {});
      assert.ok(await page.evaluate(still), `${what}: the stage drops to the still, never a frozen stage (${await where(page)})`);
      assert.deepEqual(await page.evaluate(held), [], `${what}: every canvas the stage drew is set to 0 x 0`);
      await page.close();
    });

    await t.test("the player open on a field's film, then reduced motion: the still; the player closes and nothing stays inert (review N1)", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(url);
    await page.waitFor(`!!${q("[data-ready]")}`, 60000);
    await page.evaluate(`(${navJs("Fire")}).click()`);
    await page.waitFor(`${q("")}.dataset.field === "2"`, 30000);
    const film = byText('[role="group"] button', "Watch one fire services job");
    await page.waitFor(`!!(${film})`, 30000);
    await page.evaluate(`(${film}).click()`);
    await page.waitFor(`!!document.querySelector('[role="dialog"]')`, 10000);
    assert.ok((await page.evaluate(`document.querySelectorAll("[inert]").length`)) > 0, "the player makes the page inert while it is open");
    await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: "light" }] });
    await page.waitFor(still, 30000).catch(() => {});
    assert.ok(await page.evaluate(still), `reduced motion: the still (${await where(page)})`);
    assert.equal(await page.evaluate(`!!document.querySelector('[role="dialog"]')`), false, "the player is closed");
    assert.deepEqual(await page.evaluate(`[...document.querySelectorAll("[inert]")].map((e) => e.tagName + "." + e.className)`), [], "nothing stays inert");
    await page.close();
    });
  }

  await t.test("the sound at 1440x900: the switch; on, the six files once and the walk's sounds; a reload plays nothing before a press; nothing while a player is open", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: countAudio });
    await page.goto(url);
    const q = (selector) => `document.querySelector(${JSON.stringify(`${inActionStage}${selector}`)})`;
    await page.waitFor(`!!${q("[data-ready]")}`, 60000);
    const byText = (selector, text) => `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} ${selector}`)})].find((b) => b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
    const navJs = (name) => byText('nav[aria-label="Fields"] button', name);
    const exampleJs = (line) => byText('[role="group"] button', line);
    const nextJs = q(' button[aria-label="Next"]');
    const at = (key, value) => page.waitFor(`${q("")}.dataset.${key} === ${JSON.stringify(String(value))}`, 60000);
    const press = async (js) => {
      await page.waitFor(`!!(${js})`, 60000);
      await page.evaluate(`(${js}).focus()`);
      await page.press("Enter");
    };
    const next = async (k) => {
      await press(nextJs);
      await at("stop", k);
    };
    const plays = async () => (await page.evaluate(soundStats)).plays;
    const total = (p) => Object.values(p).reduce((a, b) => a + b, 0);
    const switchJs = q(' button[aria-label="Sound"]');

    // the switch: a real button, 44 px or more, off until the visitor turns it on
    const box = await page.evaluate(`(() => { const b = ${switchJs}; if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, pressed: b.getAttribute("aria-pressed") }; })()`);
    assert.ok(box, "a switch named Sound");
    assert.equal(box.pressed, "false", "off until the visitor turns it on");
    assert.ok(box.w >= 44 && box.h >= 44, `44 px or more (${box.w} x ${box.h})`);
    assert.deepEqual(await page.evaluate(soundFetched), [], "off: no sound file");
    await page.click(box.x, box.y);
    await page.waitFor(`${switchJs}.getAttribute("aria-pressed") === "true"`, 5000);
    await page.waitFor(`(${soundFetched}).length >= 6`, 15000).catch(() => {});
    assert.deepEqual((await page.evaluate(soundFetched)).sort(), ["ask.mp3", "move.mp3", "paper.mp3", "pass.mp3", "press.mp3", "slide.mp3"], "on: the six files, fetched once");
    assert.equal(await page.evaluate("window.__audioContexts"), 1, "one audio context, made on the press");
    await page.waitFor(`window.__inActionSound.fetched === 6`, 15000);

    // a walk of one scene: the layout. A press for each field, example and Next; a move for each
    // flight; a pass for each check that passes and one ask for the head that fails; paper at Out.
    await press(navJs("Fire"));
    await at("field", 2);
    await press(exampleJs("A plan becomes a services layout."));
    await at("stop", 1);
    for (let k = 2; k <= 4; k++) await next(k);
    await page.waitFor(`!!${q(" button[data-own]")}`, 60000);
    await press(q(" button[data-own]"));
    await page.waitFor(`${q(" button[data-own]")}?.getAttribute("aria-pressed") === "true"`, 10000);
    await next(5);
    await page.waitFor(`${q("")}.dataset.settled === "true"`, 30000);
    const walked = await plays();
    assert.ok(walked.press >= 1, `a press (${JSON.stringify(walked)})`);
    assert.ok(walked.move >= 1, `a move (${JSON.stringify(walked)})`);
    assert.ok(walked.paper >= 1, `paper (${JSON.stringify(walked)})`);
    assert.ok(walked.pass >= 1, `a pass (${JSON.stringify(walked)})`);
    assert.equal(walked.ask, 1, `the layout's failed head: one ask (${JSON.stringify(walked)})`);
    await next(6);

    // the calculator: its slider, a slide per notch
    await press(byText("button", "More examples"));
    await at("example", "");
    await press(exampleJs("Every number shows its working."));
    await at("stop", 1);
    await next(2);
    await next(3);
    const slider = q(" input[type=range]");
    await page.waitFor(`document.activeElement === ${slider}`, 20000).catch(() => page.evaluate(`${slider}.focus()`));
    const slidBefore = (await plays()).slide;
    for (let i = 0; i < 3; i++) {
      await page.press("ArrowLeft");
      await new Promise((r) => setTimeout(r, 120));
    }
    assert.ok((await plays()).slide >= slidBefore + 1, `the slider plays slide (${JSON.stringify(await plays())})`);

    // a player open: the page plays nothing. Next into Out and the recording opened at once: the step's
    // paper waits for the player to close.
    await next(4);
    const watch = q(" button[data-watch]");
    await press(watch);
    await page.waitFor(`!!document.querySelector('[role="dialog"]')`, 10000);
    const opened = await plays();
    await page.press("Tab");
    await page.press("ArrowRight");
    await page.press(" ");
    await new Promise((r) => setTimeout(r, 3000));
    assert.deepEqual(await plays(), opened, "nothing of the page plays while the player is open");
    await press(`document.querySelector('[role="dialog"] button[aria-label^="Close"]')`);
    await page.waitFor(`!document.querySelector('[role="dialog"]')`, 5000);

    // a reload, with "on" remembered: nothing plays before the first press, and then the press does
    await page.goto(url);
    await page.waitFor(`!!${q("[data-ready]")}`, 60000);
    assert.equal(await page.evaluate(`${switchJs}.getAttribute("aria-pressed")`), "true", "the choice is remembered");
    await new Promise((r) => setTimeout(r, 3000));
    assert.equal(total(await plays()), 0, "after a reload, nothing plays before the first press");
    await press(navJs("Fire"));
    await at("field", 2);
    await page.waitFor(`window.__inActionSound.plays.press >= 1`, 5000).catch(() => {});
    assert.ok((await plays()).press >= 1, `the first press plays (${JSON.stringify(await plays())})`);
    await page.close();
  });

  {
    const q = (selector) => `document.querySelector(${JSON.stringify(`${inActionStage}${selector}`)})`;
    const switchJs = q(' button[aria-label="Sound"]');
    const navJs = (name) => `[...document.querySelectorAll(${JSON.stringify(`${inActionStage} nav[aria-label="Fields"] button`)})].find((b) => b.textContent.trim().startsWith(${JSON.stringify(name)}))`;
    const switchAt = (page) => page.evaluate(`(() => { const r = ${switchJs}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);

  await t.test("the sound turned off at once, with on remembered: the early fetch does not come (review N4)", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    // "on" remembered (the page's own key, set by the switch), then turned off at once
    await page.goto(url);
    await page.waitFor(`!!${q("[data-ready]")}`, 60000);
    const box = await switchAt(page);
    if ((await page.evaluate(`${switchJs}.getAttribute("aria-pressed")`)) !== "true") await page.click(box.x, box.y);
    await page.waitFor(`${switchJs}.getAttribute("aria-pressed") === "true"`, 5000);

    // "on" remembered, then turned off at once: the early fetch (1.5 s after the page) does not come
    // (review N4)
    await page.goto(url);
    await page.waitFor(`${switchJs}?.getAttribute("aria-pressed") === "true"`, 60000);
    await page.click(box.x, box.y);
    await page.waitFor(`${switchJs}.getAttribute("aria-pressed") === "false"`, 5000);
    await new Promise((r) => setTimeout(r, 3000));
    assert.deepEqual(await page.evaluate(soundFetched), [], "turned off before the early fetch: no sound file");
    await page.close();
  });

  await t.test("a failed sound fetch (offline for a moment) is tried again on the next press (review N5)", async () => {
    const page = await browser.newPage({ width: 1440, height: 900 });
    await page.goto(url);
    await page.waitFor(`!!${q("[data-ready]")}`, 60000);
    const box = await switchAt(page);
    if ((await page.evaluate(`${switchJs}.getAttribute("aria-pressed")`)) === "true") await page.click(box.x, box.y);
    await page.waitFor(`${switchJs}.getAttribute("aria-pressed") === "false"`, 5000);
    await page.send("Network.setBlockedURLs", { urls: ["*/in-action/sound/*"] });
    await page.click(box.x, box.y);
    await page.waitFor(`${switchJs}.getAttribute("aria-pressed") === "true"`, 5000);
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(await page.evaluate("window.__inActionSound.fetched"), 0, "blocked: nothing arrived");
    await page.send("Network.setBlockedURLs", { urls: [] });
    await page.evaluate(`(${navJs("Fire")}).focus()`);
    await page.press("Enter");
    await page.waitFor(`window.__inActionSound.fetched === 6`, 15000).catch(() => {});
    assert.equal(await page.evaluate("window.__inActionSound.fetched"), 6, "the next press fetched the six files");
    // the switch left off for the steps after this one
    await page.click(box.x, box.y);
    await page.close();
  });
  }
});

// The workflow films (lib/workflow-demo.ts): each film's page at /workflow/<slug>, and /workflow, the list
// that links to them. All are indexable (noindex only on a noindex build) and in the sitemap since slice 4;
// /work and /business-systems link each film; each gives its own address as canonical. Each film page plays its own film on request and no other, and links back to the
// list. Films are named here by hand, in the list's order; `/workflow` must link to these and no others.
// No page names a product; `banned` holds the words each field's page must never use.
const workflowProducts = /\b(Excel|Word|Outlook|Claude|GPT|Gemini|DeepSeek|PDF|Acrobat|Bluebeam|AutoCAD|Revit)\b|\u2014/;
const workflowFilms = [
  { slug: "office", banned: /fire|engineer|designer|drawing|report/i },
  { slug: "fire", banned: null },
  { slug: "fire-services", banned: /enough|correct|sufficient|adequate|complian|engineer|consultant/i },
  { slug: "architectural", banned: /fire|engineer/i },
  { slug: "access", banned: /compl(y|ies|iant|iance)|passes|acceptable|fire|engineer/i },
].map(({ slug, banned }) => ({
  path: `/workflow/${slug}`,
  banned,
  film: `/showcase/workflow-demo-${slug}.mp4`,
  poster: `/showcase/workflow-demo-${slug}-poster.webp`,
  social: `/showcase/workflow-demo-${slug}-og.jpg`,
}));
const workflowSitemap = async () => {
  const response = await request("/sitemap.xml");
  assert.equal(response.status, 200);
  return response.text();
};
for (const { path, banned, film, poster, social } of workflowFilms) {
  await test(`${path} is indexable, in the sitemap, and plays its own film on request`, async () => {
    const response = await request(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.equal(/<meta name="robots" content="[^"]*noindex/.test(html), expectNoindex, "indexable, except on a noindex build");
    assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, "one H1");
    const videos = html.match(/<video[^>]*>/g) ?? [];
    assert.equal(videos.length, 1, "one video");
    const video = videos[0];
    assert.ok(video.includes('preload="metadata"'), "preload metadata");
    assert.ok(video.includes("controls"), "controls");
    assert.ok(!/autoplay/i.test(video), "no autoplay");
    assert.ok(video.includes(`poster="${poster}"`), "poster");
    assert.ok(html.includes(`src="${film}"`), "its own film");
    for (const other of workflowFilms.filter((entry) => entry.film !== film)) {
      assert.ok(!html.includes(other.film), `not ${other.film}`);
    }
    assert.ok(!html.includes("/showcase/workflow-demo.mp4"), "not the stand-in film");
    assert.ok(html.includes('href="/contact"'), "links the enquiry form");
    assert.ok(html.includes('href="/workflow"'), "links back to the list");
    assert.ok(html.includes('href="https://creativecommons.org/licenses/by/4.0/"'), "music licence linked");
    const words = textOf(html.match(/<main[\s\S]*<\/main>/)?.[0] ?? "");
    assert.ok(words.length > 0, "page text");
    assert.doesNotMatch(words, workflowProducts, "names no product, no em dash");
    if (banned) assert.doesNotMatch(words, banned, "no word from another field");
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    assert.equal(canonical, `${canonicalOrigin}${path}`, "canonical");
    const ogImage = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1];
    assert.equal(ogImage, `${canonicalOrigin}${social}`);
    const twitterImage = html.match(/<meta name="twitter:image" content="([^"]*)"/)?.[1];
    assert.equal(twitterImage, `${canonicalOrigin}${social}`);
    assert.ok((await workflowSitemap()).includes(`<loc>${canonicalOrigin}${path}</loc>`), "in the sitemap");
  });
}

await test("/workflow lists the films, links to each page, plays nothing, and is indexable", async () => {
  const response = await request("/workflow");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.equal(/<meta name="robots" content="[^"]*noindex/.test(html), expectNoindex, "indexable, except on a noindex build");
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, "one H1");
  assert.ok(!/<video/i.test(html), "no video");
  assert.ok(!/\.mp4/.test(html), "no film");
  for (const { path } of workflowFilms) {
    assert.ok(html.includes(`href="${path}"`), `links ${path}`);
  }
  const linked = new Set([...html.matchAll(/href="(\/workflow\/[^"]*)"/g)].map((match) => match[1]));
  assert.deepEqual([...linked].sort(), workflowFilms.map(({ path }) => path).sort(), "links these films and no others");
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  assert.equal(canonical, `${canonicalOrigin}/workflow`, "canonical");
  // The list's link preview is the first card's film picture (office), not the site's default card.
  const listSocial = `${canonicalOrigin}${workflowFilms[0].social}`;
  assert.equal(html.match(/<meta property="og:image" content="([^"]*)"/)?.[1], listSocial, "og:image");
  assert.equal(html.match(/<meta name="twitter:image" content="([^"]*)"/)?.[1], listSocial, "twitter:image");
  // Each card's poster, in every size the browser may pick from its srcset.
  const images = html.match(/<img[^>]*>/g) ?? [];
  for (const { poster } of workflowFilms) {
    const name = poster.replace(/^\/showcase\//, "").replace(/\.[a-z]+$/, "");
    const tag = images.find((image) => image.includes(`/_img/showcase/${name}-`));
    assert.ok(tag, `a card shows ${poster}`);
    const srcset = attribute(tag, "srcSet") || attribute(tag, "srcset") || "";
    const urls = new Set([attribute(tag, "src"), ...srcset.split(",").map((entry) => entry.trim().split(/\s+/)[0])]);
    urls.delete("");
    urls.delete(undefined);
    assert.ok(urls.size > 1, `${poster} has a srcset`);
    for (const url of urls) {
      const image = await request(url.replaceAll("&amp;", "&"));
      assert.equal(image.status, 200, url);
      assert.match(image.headers.get("content-type") ?? "", /^image\//, url);
      await image.arrayBuffer();
    }
  }
  assert.ok((await workflowSitemap()).includes(`<loc>${canonicalOrigin}/workflow</loc>`), "in the sitemap");
});

await test("the workflow film files are served, and the home page links to their row and to the two films in its reel", async () => {
  for (const { film, poster, social } of workflowFilms) {
    const head = await request(film, { method: "HEAD" });
    assert.equal(head.status, 200, film);
    assert.match(head.headers.get("content-type") ?? "", /^video\/mp4/, film);
    const range = await request(film, { headers: { Range: "bytes=0-1023" } });
    assert.equal(range.status, 206, `${film} byte ranges`);
    await range.arrayBuffer();
    for (const path of [poster, social]) {
      const file = await request(path, { method: "HEAD" });
      assert.equal(file.status, 200, path);
    }
  }
  const home = await (await request("/")).text();
  assert.deepEqual(
    [...new Set([...home.matchAll(/href="(\/workflow[^"]*)"/g)].map((m) => m[1]))].sort(),
    ["/workflow/fire", "/workflow/office"],
    "the lobby links only the two films in its reel",
  );
  assert.ok(home.includes('href="/business-systems#films"'), "the lobby links the films' row");
});

await test("missing routes are real noindex 404s", async () => {
  for (const path of ["/this-page-does-not-exist", "/workflow/no-such-film"]) {
    const response = await request(path);
    assert.equal(response.status, 404, path);
    assert.ok((await response.text()).includes('content="noindex"'), path);
  }
});

await test("robots retains the canonical sitemap", async () => {
  const response = await request("/robots.txt");
  assert.equal(response.status, 200);
  assert.ok((await response.text()).includes(`${canonicalOrigin}/sitemap.xml`));
});

await test("every response carries the three security headers; hashed assets are immutable", async () => {
  for (const path of [
    "/",
    "/contact",
    "/this-page-does-not-exist",
    "/robots.txt",
  ]) {
    const response = await request(path);
    assert.equal(
      response.headers.get("x-content-type-options"),
      "nosniff",
      path,
    );
    assert.equal(response.headers.get("x-frame-options"), "DENY", path);
    assert.equal(
      response.headers.get("strict-transport-security"),
      "max-age=63072000",
      path,
    );
    assert.equal(
      response.headers.get("referrer-policy"),
      "strict-origin-when-cross-origin",
      path,
    );
    await response.arrayBuffer();
  }
  const html = htmlByPath.get("/");
  const asset = html.match(/\/_next\/static\/[^"]+\.js/)?.[0];
  assert.ok(asset, "a hashed script is linked");
  const response = await request(asset);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control"), /immutable/);
  await response.arrayBuffer();
});

await test("the enquiry endpoint is the Worker's: GET is refused, unknown API paths are 404", async () => {
  const get = await request("/api/enquiry");
  assert.equal(get.status, 405);
  const other = await request("/api/other");
  assert.equal(other.status, 404);
});
