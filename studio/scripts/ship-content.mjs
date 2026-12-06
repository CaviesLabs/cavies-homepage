// One command for a content-only change: refuses anything but content, type-checks, builds and deploys
// the TEST Worker, crawls it, and stops. It never pushes to main and never touches production.
//
//   npm run ship:content            from studio/, on a clean checkout whose commits sit on origin/main
//   npm run ship:content -- --check classify the commits only (no type check, no deploy)
//
// What "content" is, and how this tells it from code and page structure (the rule: studio/README.md,
// "Content-only changes"). It reads the files the commits change since origin/main and accepts only:
//   1. Pictures and the trailer: .jpg .jpeg .png .webp .avif .gif .mp4 under studio/public/work,
//      studio/public/brand and studio/public/games. Added or edited. Never deleted or renamed: a page
//      may still point at the old name. Nothing else under public/ (`_headers`, `_redirects` and the
//      playable-ad demos are code).
//   2. The three data files that hold only data: lib/additional-projects.ts, lib/game-projects.ts and
//      lib/project-galleries.ts (the case studies and their pictures' captions). A data file passes
//      when (a) it still parses to the same statements as on origin/main once each top-level value is
//      taken out (imports, types, names, annotations and every other statement identical: so no new
//      function, import, export or statement), (b) every value is plain data (object, array, string,
//      number, boolean, null, `as const`: no call, spread, computed key, template substitution,
//      identifier, arrow function or operator), and (c) every picture it names exists under public/.
//      Words, new entries and new fields in those values are content; a new field only a page's code
//      could show is caught by the type check.
//   3. The records of a content change: docs/HANDOFF.md, docs/handoff/*.md, docs/PROVENANCE.md and
//      studio/docs/portfolio-sources.md.
// Everything else (page and component code, styles, the Worker, scripts, configs, lib files with logic,
// tests, dependencies, headers, redirects) is code or page structure and goes through a pull request.
// This script refuses the whole change and names each file.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const MEDIA = /^studio\/public\/(work|brand|games)\/.+\.(jpe?g|png|webp|avif|gif|mp4)$/i;
const MEDIA_REF = /^\/(work|brand|games)\/.+\.(jpe?g|png|webp|avif|gif|mp4)$/i;
const DATA_FILES = new Set([
  "studio/lib/additional-projects.ts",
  "studio/lib/game-projects.ts",
  "studio/lib/project-galleries.ts",
]);
const RECORDS = [
  /^docs\/HANDOFF\.md$/,
  /^docs\/handoff\/[^/]+\.md$/,
  /^docs\/PROVENANCE\.md$/,
  /^studio\/docs\/portfolio-sources\.md$/,
];

const isPlainData = (node, why) => {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return true;
  if (ts.isNumericLiteral(node)) return true;
  if (
    node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword ||
    node.kind === ts.SyntaxKind.NullKeyword
  )
    return true;
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  )
    return true;
  if (ts.isParenthesizedExpression(node)) return isPlainData(node.expression, why);
  if (
    ts.isAsExpression(node) &&
    ts.isTypeReferenceNode(node.type) &&
    node.type.typeName.getText() === "const"
  )
    return isPlainData(node.expression, why);
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.every((element) => isPlainData(element, why));
  }
  if (ts.isObjectLiteralExpression(node)) {
    return node.properties.every(
      (property) =>
        ts.isPropertyAssignment(property) &&
        (ts.isIdentifier(property.name) ||
          ts.isStringLiteral(property.name) ||
          ts.isNumericLiteral(property.name)) &&
        isPlainData(property.initializer, why),
    );
  }
  why.push(node.getText().slice(0, 60));
  return false;
};

// The file with every top-level value taken out, plus the media paths it names. Null when a value is
// not plain data (the reasons go in `why`).
export const skeletonOf = (path, text, why = []) => {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const pieces = [];
  const media = [];
  const collect = (node) => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && MEDIA_REF.test(node.text)) {
      media.push(node.text);
    }
    ts.forEachChild(node, collect);
  };
  for (const statement of source.statements) {
    if (ts.isVariableStatement(statement)) {
      const head = statement.modifiers?.map((modifier) => modifier.getText()).join(" ") ?? "";
      const kind = statement.declarationList.getText().slice(0, 5).trim();
      for (const declaration of statement.declarationList.declarations) {
        if (!declaration.initializer || !isPlainData(declaration.initializer, why)) return null;
        collect(declaration.initializer);
        pieces.push(
          `${head} ${kind} ${declaration.name.getText()}${declaration.type ? `: ${declaration.type.getText()}` : ""} = <data>`,
        );
      }
    } else {
      pieces.push(statement.getText());
    }
  }
  return { skeleton: pieces.join("\n"), media };
};

// files: [{ status, path }] from `git diff --name-status`. base(path) and head(path) return the file's
// text on origin/main and at HEAD (null when absent). exists(path) says whether a repo path exists.
export const classify = ({ files, base, head, exists }) => {
  const content = [];
  const refused = [];
  for (const { status, path } of files) {
    const refuse = (reason) => refused.push({ path, reason });
    if (MEDIA.test(path)) {
      if (status === "A" || status === "M") content.push({ path, kind: "picture" });
      else refuse("a picture or video deleted or renamed: a page may still point at it");
    } else if (DATA_FILES.has(path)) {
      const before = base(path);
      const after = head(path);
      if (status !== "M" || before === null || after === null) {
        refuse("a data file added, deleted or renamed");
        continue;
      }
      const why = [];
      const parsedAfter = skeletonOf(path, after, why);
      if (!parsedAfter) {
        refuse(`not plain data: ${why[0] ?? "a value that is code"}`);
        continue;
      }
      const parsedBefore = skeletonOf(path, before);
      if (!parsedBefore || parsedBefore.skeleton !== parsedAfter.skeleton) {
        refuse("its code or structure changed, not only its values");
        continue;
      }
      const missing = parsedAfter.media.find((ref) => !exists(`studio/public${ref}`));
      if (missing) {
        refuse(`names ${missing}, which is not in studio/public`);
        continue;
      }
      content.push({ path, kind: "words and data" });
    } else if (RECORDS.some((pattern) => pattern.test(path))) {
      if (status === "A" || status === "M") content.push({ path, kind: "record" });
      else refuse("a record deleted or renamed");
    } else {
      refuse("code or page structure: this goes through a pull request");
    }
  }
  return { content, refused };
};

const git = (root, ...args) => {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")}: ${(result.stderr || result.stdout).trim()}`);
  }
  return result.stdout;
};

const main = () => {
  const only = process.argv.includes("--check");
  const root = git(process.cwd(), "rev-parse", "--show-toplevel").trim();
  const fail = (message) => {
    console.error(`ship:content: ${message}`);
    process.exit(1);
  };
  if (git(root, "status", "--porcelain").trim()) {
    fail("the working tree is not clean. Commit the change first: the command tests commits.");
  }
  git(root, "fetch", "-q", "origin", "main");
  const behind = spawnSync("git", ["merge-base", "--is-ancestor", "origin/main", "HEAD"], { cwd: root });
  if (behind.status !== 0) fail("HEAD does not contain origin/main. Rebase on origin/main first.");
  const names = git(root, "diff", "--name-status", "-z", "--no-renames", "origin/main", "HEAD")
    .split("\0")
    .filter(Boolean);
  const files = [];
  for (let index = 0; index + 1 < names.length; index += 2) {
    files.push({ status: names[index], path: names[index + 1] });
  }
  if (!files.length) fail("nothing changed since origin/main.");
  const show = (ref) => (path) => {
    const result = spawnSync("git", ["show", `${ref}:${path}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
    return result.status === 0 ? result.stdout : null;
  };
  const { content, refused } = classify({
    files,
    base: show("origin/main"),
    head: show("HEAD"),
    exists: (path) => existsSync(join(root, path)),
  });
  if (refused.length) {
    console.error("ship:content refuses this change. It is not only content:");
    for (const { path, reason } of refused) console.error(`  ${path}: ${reason}`);
    console.error("Open a pull request for it instead.");
    process.exit(1);
  }
  for (const { path, kind } of content) console.log(`  content  ${kind}: ${path}`);
  if (only) {
    console.log(`ship:content: ${content.length} file(s), all content (--check: nothing run).`);
    return;
  }
  const studio = join(root, "studio");
  const step = (title, command, args) => {
    console.log(`\nship:content: ${title}`);
    const result = spawnSync(command, args, { cwd: studio, stdio: "inherit", shell: process.platform === "win32" });
    if (result.status !== 0) fail(`${title} failed. Nothing was pushed.`);
  };
  step("type check", "npm", ["run", "typecheck"]);
  step("build, deploy to the test Worker, crawl it", "node", ["scripts/deploy-cf.mjs", "test"]);
  console.log(
    "\nship:content: the test Worker serves this change and its crawl passed. STOPPED before the push to main.\n" +
      "Next, by whoever has the go: `git push origin HEAD:main` (the push runs the gate), then the production\n" +
      "deploy after `python ~/.cavies/gate.py run --full`, a smoke check of https://cavies.studio and a short\n" +
      "docs/HANDOFF.md entry.",
  );
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
