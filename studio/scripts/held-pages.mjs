// Writes or removes the route of each page held back (lib/held-pages.ts), before every build and `npm run dev`.
//
// The page itself is in a private folder (app/practices/tools/_ncc-dates), which Next.js never makes a route of.
// While the switch is on, this writes the route's folder with one file that passes the page on; while it is off,
// it takes that folder away. The folder has to go: Next.js writes the names of the folders beside
// app/practices/tools/[tool] into those pages, whether or not they hold a page. The file is git-ignored.
import { existsSync, mkdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { nccDatesOn } from "../lib/held-pages.ts";

const folder = new URL("../app/practices/tools/ncc-2025-adoption-dates/", import.meta.url);
const file = new URL("page.tsx", folder);
const route = `// Written by scripts/held-pages.mjs. Do not edit or commit it.
export { default, metadata, viewport } from "../_ncc-dates/page";
`;

if (nccDatesOn) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, route);
} else if (existsSync(folder)) {
  if (existsSync(file)) {
    if (readFileSync(file, "utf8") !== route) throw new Error(`${file.pathname} is not the file this script writes: look at it, then remove it by hand.`);
    rmSync(file);
  }
  rmdirSync(folder); // fails, and stops the build, if anything else is in it
  // the last build's route types still name the page, and the type check reads them; the next build writes them again
  rmSync(new URL("../.next/types/", import.meta.url), { recursive: true, force: true });
}
