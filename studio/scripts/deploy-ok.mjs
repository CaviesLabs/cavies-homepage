// Asks the studio gate whether this checkout may go to production: `python ~/.cavies/gate.py deploy-ok`.
// Used by deploy-cf.mjs, the first line of defence before a production deploy (the command guard that
// also asks is the second line: it reads command text, so it does not see wrangler started from here).
//
// askGate() never throws. It returns { ok: true } only when the gate ran, finished in time and exited 0.
// A "no", a gate that cannot start, a crash, a signal and a timeout are all { ok: false, reason }, and the
// reason holds the gate's own words where it said any.
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// deploy-ok reads records and the working tree (a few seconds; "yes" is remembered for ten minutes).
// A gate that takes longer than this is hung, and a hung gate is a refusal.
export const GATE_TIMEOUT_MS = 60_000;

export const gatePath = (home = homedir()) => join(home, ".cavies", "gate.py");

// The folder of this script (studio/), inside the repository that would ship: the gate answers for the
// repository around its working directory, not for wherever the caller happened to start node.
export const scriptFolder = dirname(fileURLToPath(import.meta.url));

export function askGate({
  cwd = scriptFolder,
  gate = gatePath(),
  timeoutMs = GATE_TIMEOUT_MS,
  python = "python",
  spawn = spawnSync,
} = {}) {
  const result = spawn(python, [gate, "deploy-ok"], {
    cwd,
    encoding: "utf8",
    timeout: timeoutMs,
    killSignal: "SIGKILL",
    windowsHide: true,
  });
  const words = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  if (result.error) {
    const timedOut = result.error.code === "ETIMEDOUT";
    return {
      ok: false,
      reason: timedOut
        ? `gate.py deploy-ok did not answer in ${Math.round(timeoutMs / 1000)} seconds`
        : `gate.py deploy-ok could not run (${result.error.code ?? result.error.message})`,
      words,
    };
  }
  if (result.signal) {
    return { ok: false, reason: `gate.py deploy-ok was stopped by ${result.signal}`, words };
  }
  if (result.status !== 0) {
    return {
      ok: false,
      reason: `gate.py deploy-ok said no (exit ${result.status ?? "none"})`,
      words,
    };
  }
  return { ok: true, words };
}

// Prints the refusal in plain words and exits 1. The answer to a no is to make the gate green, never to
// call wrangler by hand.
export function requireGate(options = {}) {
  const answer = askGate(options);
  if (answer.ok) return answer;
  console.error(`Refusing: ${answer.reason}.`);
  if (answer.words) console.error(answer.words);
  console.error(
    "A production deploy needs a green gate on this exact commit. Make the gate green (the command above says what to run); do not call wrangler by hand.",
  );
  process.exit(1);
}
