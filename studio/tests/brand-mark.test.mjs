// The studio's mark on the site is drawn inline from lib/brand-mark.ts (components/brand-mark.tsx). This holds
// that data equal to the kit's own files in public/brand/, which are the kit's byte for byte: the same viewBox
// and, path by path, the same transform and the same outline.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lockup, symbol } from "../lib/brand-mark.ts";

const kitFile = (name) => {
  const svg = readFileSync(new URL(`../public/brand/${name}`, import.meta.url), "utf8");
  return {
    viewBox: svg.match(/<svg[^>]*\sviewBox="([^"]+)"/)[1],
    fill: svg.match(/<svg[^>]*\sfill="([^"]+)"/)?.[1],
    paths: [...svg.matchAll(/<path\b([^>]*)\/>/g)].map(([, attrs]) => {
      const transform = attrs.match(/\stransform="([^"]+)"/)?.[1];
      return { ...(transform ? { transform } : {}), d: attrs.match(/\sd="([^"]+)"/)[1] };
    }),
  };
};

test("the lockup's data is the kit's cavies-lockup.svg", () => {
  const kit = kitFile("cavies-lockup.svg");
  assert.equal(kit.fill, "currentColor");
  assert.equal(lockup.viewBox, kit.viewBox);
  assert.equal(lockup.paths.length, kit.paths.length);
  assert.deepEqual(lockup.paths, kit.paths);
});

test("the symbol's paths are the kit's cavies-symbol.svg", () => {
  const kit = kitFile("cavies-symbol.svg");
  assert.equal(kit.fill, "currentColor");
  assert.equal(symbol.viewBox, kit.viewBox);
  assert.deepEqual(symbol.paths, kit.paths);
});
