import assert from "node:assert/strict";
import test from "node:test";
import { classify } from "../scripts/ship-content.mjs";

const DATA = "studio/lib/additional-projects.ts";
const before = `import type { Project } from "./projects";
export const additionalProjects: Project[] = [
  { slug: "a", name: "A", image: "/work/a.webp", tags: ["x"], imageWidth: 10 },
];
`;
const run = (files, { base = before, head = before, have = ["studio/public/work/a.webp"] } = {}) =>
  classify({
    files,
    base: () => base,
    head: () => head,
    exists: (path) => have.includes(path),
  });
const refusedPaths = (result) => result.refused.map((item) => item.path);

test("words and a new entry in a data file are content", () => {
  const head = before
    .replace('name: "A"', 'name: "A, reworded"')
    .replace("];", '  { slug: "b", name: "B", image: "/work/a.webp", tags: ["y"], imageWidth: 20 },\n];');
  const result = run([{ status: "M", path: DATA }], { head });
  assert.deepEqual(result.refused, []);
  assert.equal(result.content.length, 1);
});

test("a function, a spread, an import or a new statement in a data file is code", () => {
  for (const head of [
    before.replace('"A"', '"A".toUpperCase()'),
    before.replace('{ slug: "a",', '{ ...other, slug: "a",'),
    before.replace('import type { Project }', 'import { helper }; import type { Project }'),
    `${before}export const extra = 1;\n`,
    before.replace('imageWidth: 10', "imageWidth: 10 + 1"),
    before.replace("tags: [\"x\"]", "tags: [`x${1}`]"),
    before.replace("Project[]", "Project[] | null"),
  ]) {
    assert.deepEqual(refusedPaths(run([{ status: "M", path: DATA }], { head })), [DATA], head);
  }
});

test("a data file that names a picture that is not in public/ is refused", () => {
  const head = before.replace("/work/a.webp", "/work/missing.webp");
  assert.deepEqual(refusedPaths(run([{ status: "M", path: DATA }], { head })), [DATA]);
});

test("pictures are content when added or edited, not when deleted, and only under three folders", () => {
  const ok = run([
    { status: "A", path: "studio/public/work/new.webp" },
    { status: "M", path: "studio/public/games/oddly-orderly/screenshots/x.png" },
    { status: "A", path: "studio/public/brand/mark.png" },
  ]);
  assert.deepEqual(ok.refused, []);
  const bad = run([
    { status: "D", path: "studio/public/work/old.webp" },
    { status: "M", path: "studio/public/_headers" },
    { status: "M", path: "studio/public/_redirects" },
    { status: "M", path: "studio/public/playable-ads/demos/tide-jars/index.html" },
    { status: "A", path: "studio/public/work/script.js" },
  ]);
  assert.equal(bad.refused.length, 5);
});

test("page code, components, the Worker, configs, tests and the gate are refused", () => {
  const paths = [
    "studio/app/page.tsx",
    "studio/components/footer.tsx",
    "studio/lib/projects.ts",
    "studio/lib/enquiry.ts",
    "studio/worker/index.ts",
    "studio/package.json",
    "studio/scripts/deploy-cf.mjs",
    "studio/tests/site-smoke.test.mjs",
    "gate.toml",
  ];
  const result = run(paths.map((path) => ({ status: "M", path })));
  assert.deepEqual(refusedPaths(result), paths);
});

test("the records of a content change may travel with it", () => {
  const result = run([
    { status: "M", path: "docs/HANDOFF.md" },
    { status: "A", path: "docs/handoff/2026-12.md" },
    { status: "M", path: "studio/docs/portfolio-sources.md" },
  ]);
  assert.deepEqual(result.refused, []);
});

test("one refused file refuses the whole change", () => {
  const result = run([
    { status: "A", path: "studio/public/work/new.webp" },
    { status: "M", path: "studio/app/page.tsx" },
  ]);
  assert.deepEqual(refusedPaths(result), ["studio/app/page.tsx"]);
});
