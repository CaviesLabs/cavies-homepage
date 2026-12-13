// The production deploy asks the studio gate first. Nothing here deploys, reads the network or waits on a
// clock: the script runs in a temp folder against a fake gate.py (found through HOME, as the real one is),
// a fake build and a fake wrangler that only write a marker file.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { askGate, GATE_TIMEOUT_MS } from "../scripts/deploy-ok.mjs";

const scripts = join(import.meta.dirname, "..", "scripts");

// A fake home with ~/.cavies/gate.py, and a fake studio/ with the files deploy-cf.mjs runs.
function fixture(gateSource) {
  const root = mkdtempSync(join(tmpdir(), "deploy-gate-"));
  const home = join(root, "home");
  const studio = join(root, "repo", "studio");
  mkdirSync(join(home, ".cavies"), { recursive: true });
  mkdirSync(join(studio, "scripts"), { recursive: true });
  mkdirSync(join(studio, "out"), { recursive: true });
  mkdirSync(join(studio, "lib"), { recursive: true });
  writeFileSync(join(studio, "lib", "theme.ts"), "export const darkThemeInProduction = false;\n");
  mkdirSync(join(studio, "node_modules", "wrangler", "bin"), { recursive: true });
  writeFileSync(join(home, ".cavies", "gate.py"), gateSource);
  cpSync(join(scripts, "deploy-cf.mjs"), join(studio, "scripts", "deploy-cf.mjs"));
  cpSync(join(scripts, "deploy-ok.mjs"), join(studio, "scripts", "deploy-ok.mjs"));
  writeFileSync(join(studio, "scripts", "build-cf.mjs"), `import { appendFileSync } from "node:fs";\nappendFileSync("calls.log", "build\\n");\n`);
  writeFileSync(join(studio, "out", "index.html"), "<html><head></head></html>");
  writeFileSync(
    join(studio, "node_modules", "wrangler", "bin", "wrangler.js"),
    `import { appendFileSync } from "node:fs";\nappendFileSync("calls.log", "wrangler " + process.argv.slice(2).join(" ") + "\\n");\n`,
  );
  const run = (...args) =>
    spawnSync(process.execPath, ["scripts/deploy-cf.mjs", ...args], {
      cwd: studio,
      encoding: "utf8",
      timeout: 30_000,
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        HOME: home,
        USERPROFILE: home,
      },
    });
  const calls = () => (existsSync(join(studio, "calls.log")) ? readFileSync(join(studio, "calls.log"), "utf8") : "");
  const gateCwd = () => readFileSync(join(home, "gate-cwd.txt"), "utf8").trim();
  return { root, studio, run, calls, gateCwd };
}

const gate = (exitCode, words) => `import os, sys
open(os.path.join(os.path.expanduser("~"), "gate-cwd.txt"), "w").write(os.getcwd() + " " + " ".join(sys.argv[1:]))
print(${JSON.stringify(words)})
sys.exit(${exitCode})
`;

test("a gate that says no stops the production deploy before the build and before wrangler", () => {
  const f = fixture(gate(1, "deploy-ok: no. Run: python ~/.cavies/gate.py run --full"));
  try {
    const result = f.run("production");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refusing: gate\.py deploy-ok said no \(exit 1\)/);
    assert.match(result.stderr, /Run: python ~\/\.cavies\/gate\.py run --full/);
    assert.match(result.stderr, /do not call wrangler by hand/);
    assert.equal(f.calls(), "", "neither the build nor wrangler may start");
    // Asked for the repository the script is in, with the script's own folder as the working directory.
    assert.match(f.gateCwd(), /studio[\\/]scripts deploy-ok$/);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("a gate that says yes lets the production deploy go on to the build and wrangler", () => {
  const f = fixture(gate(0, "deploy-ok: yes"));
  try {
    const result = f.run("production");
    assert.equal(result.status, 0, result.stderr);
    assert.match(f.calls(), /^build\nwrangler deploy -c wrangler\.production\.jsonc\n$/);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("a production build that opts in to dark while darkThemeInProduction is false is refused before wrangler", () => {
  const f = fixture(gate(0, "deploy-ok: yes"));
  try {
    writeFileSync(
      join(f.studio, "out", "index.html"),
      '<html><head><meta name="color-scheme" content="light dark"></head></html>',
    );
    const result = f.run("production");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refusing: out\/index\.html opts in to the dark theme, but darkThemeInProduction/);
    assert.equal(f.calls(), "build\n", "the build ran, wrangler did not");
    // with the switch on, the same build goes on to wrangler
    writeFileSync(join(f.studio, "lib", "theme.ts"), "export const darkThemeInProduction = true;\n");
    assert.equal(f.run("production").status, 0);
    assert.match(f.calls(), /wrangler deploy -c wrangler\.production\.jsonc\n$/);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("a lib/theme.ts whose switch line cannot be read is refused before wrangler", () => {
  const f = fixture(gate(0, "deploy-ok: yes"));
  try {
    // retyped, so the pattern deploy-cf.mjs reads no longer matches it
    writeFileSync(join(f.studio, "lib", "theme.ts"), "export const darkThemeInProduction: boolean = true;\n");
    const result = f.run("production");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refusing: cannot read darkThemeInProduction in lib\/theme\.ts\./);
    assert.equal(f.calls(), "build\n", "the build ran, wrangler did not");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
  // the real switch line is one the deploy script can read
  const real = readFileSync(join(scripts, "..", "lib", "theme.ts"), "utf8");
  assert.match(real, /export const darkThemeInProduction = (true|false);/);
});

test("a gate that crashes (any non-zero exit) is a refusal", () => {
  const f = fixture(`raise SystemExit("gate crashed")\n`);
  try {
    const result = f.run("production");
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refusing: gate\.py deploy-ok said no \(exit 1\)/);
    assert.equal(f.calls(), "");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("a missing gate.py is a refusal, not a pass", () => {
  const f = fixture("");
  try {
    rmSync(join(f.root, "home", ".cavies", "gate.py"));
    const result = f.run("production");
    assert.equal(result.status, 1);
    assert.equal(f.calls(), "");
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("the test deploy does not ask the gate: it ships the test Worker only", async () => {
  const f = fixture(gate(1, "no"));
  writeFileSync(
    join(f.studio, "out", "index.html"),
    '<html><head><meta name="robots" content="noindex"></head></html>',
  );
  // A local server answers the sitemap wait at once; the crawl that follows fails fast (the fixture has no
  // smoke test), which is fine: only the build, the faked Worker call and the gate's silence matter.
  const server = createServer((_request, response) => response.end("<urlset/>"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await new Promise((resolve) => {
      const child = spawn(process.execPath, ["scripts/deploy-cf.mjs", "test"], {
        cwd: f.studio,
        stdio: "ignore",
        env: {
          PATH: process.env.PATH,
          SystemRoot: process.env.SystemRoot,
          HOME: join(f.root, "home"),
          USERPROFILE: join(f.root, "home"),
          SITE_TEST_URL: `http://127.0.0.1:${server.address().port}`,
        },
      });
      child.on("exit", resolve);
    });
    assert.match(f.calls(), /^build\nwrangler deploy\n/);
    assert.equal(existsSync(join(f.root, "home", "gate-cwd.txt")), false, "the gate must not be asked");
  } finally {
    server.close();
    rmSync(f.root, { recursive: true, force: true });
  }
});

// askGate itself, with a spawn that answers at once: no real wait for a timeout.
const fakeSpawn = (result) => (command, args, options) => ({ _call: { command, args, options }, ...result });

test("askGate: exit 0 is the only yes", () => {
  assert.equal(askGate({ spawn: fakeSpawn({ status: 0, stdout: "ok" }) }).ok, true);
  for (const result of [{ status: 1 }, { status: 2 }, { status: null }, { status: 0, signal: "SIGKILL" }]) {
    assert.equal(askGate({ spawn: fakeSpawn(result) }).ok, false, JSON.stringify(result));
  }
});

test("askGate: a timeout is a refusal with a plain message", () => {
  const error = Object.assign(new Error("spawnSync python ETIMEDOUT"), { code: "ETIMEDOUT" });
  const answer = askGate({ timeoutMs: 5000, spawn: fakeSpawn({ error, status: null, signal: "SIGKILL" }) });
  assert.equal(answer.ok, false);
  assert.equal(answer.reason, "gate.py deploy-ok did not answer in 5 seconds");
});

test("askGate: python missing is a refusal; the call carries a timeout and the folder", () => {
  const error = Object.assign(new Error("spawnSync python ENOENT"), { code: "ENOENT" });
  assert.match(askGate({ spawn: fakeSpawn({ error, status: null }) }).reason, /could not run \(ENOENT\)/);
  let seen;
  askGate({ cwd: "C:/repo/studio/scripts", timeoutMs: 1234, spawn: (c, a, o) => ((seen = { c, a, o }), { status: 0 }) });
  assert.equal(seen.o.timeout, 1234);
  assert.equal(seen.o.cwd, "C:/repo/studio/scripts");
  assert.deepEqual(seen.a.slice(1), ["deploy-ok"]);
  assert.ok(seen.a[0].replaceAll("\\", "/").endsWith("/.cavies/gate.py"));
  assert.ok(GATE_TIMEOUT_MS > 0 && GATE_TIMEOUT_MS <= 120_000);
});
