import assert from "node:assert/strict";
import test from "node:test";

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

await test("public sitemap retains the portfolio and includes both new pages", async () => {
  const response = await request("/sitemap.xml");
  assert.equal(response.status, 200);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.equal(new Set(urls).size, urls.length, "no duplicate sitemap URLs");
  assert.ok(urls.includes(`${canonicalOrigin}/services/business-websites`));
  assert.ok(urls.includes(`${canonicalOrigin}/contact`));
  assert.ok(urls.includes(`${canonicalOrigin}/playable-ads`));
  assert.ok(urls.includes(`${canonicalOrigin}/privacy`), "/privacy in sitemap");
  for (const path of gamePages) {
    assert.ok(urls.includes(`${canonicalOrigin}${path}`), `${path} in sitemap`);
  }
  assert.ok(urls.filter((url) => url.includes("/work/")).length >= 28);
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

await test("homepage exposes both buyer journeys and keeps verification", () => {
  const html = htmlByPath.get("/");
  assert.ok(html.includes("Discuss your website"));
  assert.ok(html.includes('href="/contact"'));
  assert.ok(html.includes('href="/services/business-websites"'));
  assert.ok(html.includes('href="/work/seitrace"'));
  assert.ok(html.includes('href="/work/beigman-engineering"'));
  assert.ok(html.includes('name="google-site-verification"'));
});

await test("scope builder renders its sentence and carries choices to the contact page", () => {
  const home = htmlByPath.get("/");
  assert.ok(home.includes('id="scope"'), "scope builder is server-rendered");
  assert.ok(home.includes("a new business website"), "default sentence");
  assert.match(
    home,
    /href="\/contact\?help=website(?:&amp;|&)stage=new(?:&amp;|&)timing=soon"/,
    "default scope link without JavaScript",
  );
  assert.ok(home.includes('href="/contact?help=product"'), "plan card scope");
  const contact = htmlByPath.get("/contact");
  assert.ok(contact.includes('role="radiogroup"'), "service choices");
  assert.ok(contact.includes("Business website &amp; support"));
});

await test("work index lists every case study and is linked from every page", () => {
  const work = htmlByPath.get("/work");
  assert.ok(work, "/work is in the sitemap");
  const linked = new Set(
    [...work.matchAll(/href="\/work\/([a-z0-9-]+)"/g)].map((m) => m[1]),
  );
  assert.ok(linked.size >= 28, `links ${linked.size} case studies`);
  assert.ok(work.includes("In development"), "games keep their status");
  assert.ok(work.includes("Past product advisory"), "advisory stays separate");
  for (const path of ["/", "/contact", "/work/seitrace"]) {
    assert.ok(htmlByPath.get(path).includes('href="/work"'), path);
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
    "/work/amoeba": [
      'href="https://amoeba.family"',
      "Pre-launch",
      "not deployed yet",
    ],
    "/work/tyche": ["Pre-launch preview", "no draw has run"],
    "/work/tender": [
      "Captured while live",
      "Compute forwards · In development",
      "at an early stage",
    ],
    "/work/browser-games": ["53 games", "YouTube Playables format"],
    "/work/vpawhook": [
      'href="https://vpawhook.com"',
      "Sepolia testnet, October 2026",
      "The game has not launched",
    ],
    "/work/skew": ["Educational"],
    "/work/dexpaid": ["Pre-launch"],
    "/work/loosecoins": ["Example address"],
    "/work/emberline": [
      'href="https://emberline.cavies.studio"',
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

await test("unreleased game cases are linked and retain their development status", () => {
  const home = htmlByPath.get("/");
  for (const slug of [
    "oddly-orderly",
    "butterpaw",
    "all-brain-no-luck",
    "browser-games",
  ]) {
    assert.ok(
      home.includes(`href="/work/${slug}"`),
      `${slug} linked from homepage`,
    );
    const page = htmlByPath.get(`/work/${slug}`);
    assert.ok(
      page?.includes("In development"),
      `${slug} is explicitly unreleased`,
    );
    assert.ok(page.includes('href="/#games"'), `${slug} returns to games`);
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
  assert.ok(htmlByPath.get("/").includes('href="/games/oddly-orderly"'));
});

await test("/games goes to the games section", async () => {
  const response = await request("/games", { redirect: "manual" });
  assert.equal(response.status, 302);
  const location = new URL(response.headers.get("location"), base);
  assert.equal(`${location.pathname}${location.hash}`, "/#games");
});

await test("trailing-slash forms of the redirected paths redirect too", async () => {
  for (const [path, status, target] of [
    ["/games/", 302, "/#games"],
    ["/work/seispace", 301, "/#work"],
    ["/work/seispace/", 301, "/#work"],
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

await test("contact route renders honest email and Telegram fallbacks without JavaScript", () => {
  const html = htmlByPath.get("/contact");
  assert.ok(html.includes("tin@cavies.studio"));
  assert.ok(html.includes("mailto:tin@cavies.studio"));
  assert.ok(html.includes("https://t.me/tincavies"));
  assert.ok(html.includes("<noscript"));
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

// The workflow films (lib/workflow-demo.ts): each film's page at /workflow/<slug>, and /workflow, the list
// that links to them. All are noindex, out of the sitemap and linked from nowhere else; each gives its own
// address as canonical. Each film page plays its own film on request and no other, and links back to the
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
  await test(`${path} is noindex, out of the sitemap, and plays its own film on request`, async () => {
    const response = await request(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<meta name="robots" content="noindex[^"]*"/);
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
    assert.ok(!(await workflowSitemap()).includes("/workflow"), "not in the sitemap");
  });
}

await test("/workflow lists the films, links to each page, plays nothing, and is noindex", async () => {
  const response = await request("/workflow");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<meta name="robots" content="noindex[^"]*"/);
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
  assert.ok(!(await workflowSitemap()).includes("/workflow"), "not in the sitemap");
});

await test("the workflow film files are served, and the home page links to none of the addresses", async () => {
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
  assert.ok(!/href="[^"]*\/workflow/.test(home), "home page links to none");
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
