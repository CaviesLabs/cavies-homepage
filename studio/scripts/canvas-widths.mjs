// The advance widths of the page's sans (Manrope, the variable font the site ships) at the weights the
// scenes' canvases use, measured by a real browser's canvas. tests/canvas-replay.mjs reads them to know how
// wide a word drawn on a canvas is, without a browser.
//   node scripts/canvas-widths.mjs        (run from studio/; writes tests/fixtures/manrope-widths.json)
import { readFileSync, writeFileSync } from "node:fs";
import { launchBrowser } from "../tests/browser.mjs";

const font = readFileSync("node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2").toString("base64");
const chars = [];
for (let c = 32; c < 127; c++) chars.push(String.fromCharCode(c));
chars.push(..."°²³–—…·×→←✓€£’“”é");
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ width: 400, height: 300 });
  await page.goto("about:blank");
  const got = await page.evaluate(`(async () => {
    const f = new FontFace("M", "url(data:font/woff2;base64,${font})", { weight: "200 800" });
    await f.load();
    document.fonts.add(f);
    const ctx = document.createElement("canvas").getContext("2d");
    const out = {};
    for (const w of [400, 500, 600, 700, 800]) {
      ctx.font = w + " 1000px M";
      out[w] = Object.fromEntries(${JSON.stringify(chars)}.map((c) => [c, Math.round(ctx.measureText(c).width)]));
    }
    return out;
  })()`);
  writeFileSync("tests/fixtures/manrope-widths.json", `${JSON.stringify({ made: "node scripts/canvas-widths.mjs: advance widths per 1000 px, by weight", ...got })}\n`);
  console.log(Object.keys(got), got[800].M, got[800].i);
} finally {
  await browser.close();
}
