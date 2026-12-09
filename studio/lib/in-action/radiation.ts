// The calculator scene's sums: a port of Emberline's parallel radiant heat calculator, the real tool live
// at emberline.cavies.studio/radiation-parallel/ (its engine: src/emberline/calc/radiation.py, `parallel`,
// the flux over the receiving wall of `parallel_field`, and the report's sentence of `parallel_register`).
// The real tool runs its sums in the visitor's browser and sends nothing; so does this. Its numbers are
// held to the Python engine by tests/radiation-port.test.mjs and tests/fixtures/radiation-parallel.json.
// No three.js here: the scene's words and the shell can read it.

export const SIGMA = 5.670374419e-11; // Stefan-Boltzmann constant, kW/(m2 K4) (CODATA 2018)
export const KELVIN = 273.15;
const TWO_PI = 2 * Math.PI;
const SEARCH_LIMIT = 1e5;

export type Fire = { temperatureC: number; emissivity: number; criterion: number };
export type Step = { label: string; symbol: string; expression: string; value: number | string | null; unit: string; note: string };
export type ParallelResult = {
  emittedFlux: number;
  viewFactor: number;
  flux: number;
  criterion: number;
  meets: boolean;
  separationForCriterion: number | null;
  separationForCriterionRounded: number | null;
  steps: Step[];
};

// ---------- formatting, as Python and the tool's page write numbers ----------
/** Python's `{v:g}` (six significant figures, no trailing zeros). */
export function g(v: number, p = 6): string {
  if (v === 0) return "0";
  const [m, x] = v.toExponential(p - 1).split("e");
  const e = Number(x);
  const strip = (s: string) => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);
  if (e < -4 || e >= p) return `${strip(m)}e${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
  return strip(v.toFixed(Math.max(0, p - 1 - e)));
}
/** The page's working: six significant figures, without trailing zeros (ui.js `sig`). */
export function sig(v: unknown): string {
  if (typeof v !== "number") return v === null || v === undefined ? "" : String(v);
  if (!Number.isFinite(v)) return "–";
  if (v === 0) return "0";
  return String(Number(v.toPrecision(6)));
}
/** The page's figures to a fixed number of places (ui.js `fmt`). */
export const fixed = (v: number, dp: number) => v.toLocaleString("en-AU", { minimumFractionDigits: dp, maximumFractionDigits: dp });
/** Up to dp places, no trailing zeros (ui.js `short`). */
export const short = (v: number, dp = 2) => v.toLocaleString("en-AU", { minimumFractionDigits: 0, maximumFractionDigits: dp });
/** Round up to the next multiple of step, ignoring floating-point noise just above a multiple (steps.py). */
export function ceilTo(v: number, step: number) {
  return Math.round(Math.ceil(v / step - 1e-9) * step * 1e10) / 1e10;
}
/** Excel's ROUND (halves away from zero), on the number's shortest decimal form, as steps.py does. */
export function roundHalfUp(v: number, digits: number) {
  const s = String(Math.abs(v));
  if (s.includes("e")) return Number(v.toFixed(digits));
  const [i, f = ""] = s.split(".");
  if (f.length <= digits) return v;
  let n = BigInt(i + f.slice(0, digits));
  if (f[digits] >= "5") n += BigInt(1);
  const str = n.toString().padStart(digits + 1, "0");
  const r = Number(digits ? `${str.slice(0, str.length - digits)}.${str.slice(str.length - digits)}` : str);
  return v < 0 ? -r : r;
}

// ---------- the sums ----------
/** E = σ ε T⁴, kW/m², T in °C. */
export const emittedFlux = (t: number, eps: number) => SIGMA * eps * (t + KELVIN) ** 4;

/** An element facing a parallel rectangle, on the normal through one of its corners; x and y are the
 * rectangle's sides over the separation. */
export function phiCorner(x: number, y: number) {
  if (x <= 0 || y <= 0) return 0;
  const sx = Math.sqrt(1 + x * x);
  const sy = Math.sqrt(1 + y * y);
  return ((x / sx) * Math.atan(y / sx) + (y / sy) * Math.atan(x / sy)) / TWO_PI;
}
const signedCorner = (u: number, v: number, d: number) => Math.sign(u || 1) * Math.sign(v || 1) * phiCorner(Math.abs(u) / d, Math.abs(v) / d);
/** The view factor of a rectangle [x1, x2] x [z1, z2] from a point of the wall, d away (corners added and
 * subtracted, so the point need not be opposite the rectangle). */
export const phiSpan = (x1: number, x2: number, z1: number, z2: number, d: number) =>
  signedCorner(x2, z2, d) - signedCorner(x1, z2, d) - signedCorner(x2, z1, d) + signedCorner(x1, z1, d);

function bisect(above: (d: number) => boolean, lo: number, hi: number, tol = 1e-9) {
  for (let i = 0; i < 200; i++) {
    if (hi - lo <= tol) break;
    const mid = 0.5 * (lo + hi);
    if (above(mid)) lo = mid;
    else hi = mid;
  }
  return hi;
}
function separationFor(fluxAt: (d: number) => number, emitted: number, criterion: number): number | null {
  if (emitted <= criterion) return 0;
  const start = 1e-6;
  let lo = start;
  let hi = Math.max(2 * start, start + 1);
  while (fluxAt(hi) > criterion) {
    if (hi >= SEARCH_LIMIT) return null;
    lo = hi;
    hi = Math.min(hi * 2, SEARCH_LIMIT);
  }
  return bisect((d) => fluxAt(d) > criterion, lo, hi);
}

/** The flux received opposite the centre of a parallel emitter (the worst point on the receiving wall),
 * with the tool's working, line by line, in its order. b: the emitter's width, a: its height, c: the gap. */
export function parallel(b: number, a: number, c: number, fire: Fire): ParallelResult {
  const { temperatureC: t, emissivity: eps, criterion: qc } = fire;
  const E = emittedFlux(t, eps);
  const fluxAt = (d: number) => 4 * phiCorner(a / 2 / d, b / 2 / d) * E;
  const X = a / 2 / c;
  const Y = b / 2 / c;
  const phiQ = phiCorner(X, Y);
  const phi = 4 * phiQ;
  const q = phi * E;
  const cc = separationFor(fluxAt, E, qc);
  const T = t + KELVIN;
  const steps: Step[] = [
    { label: "Emitter temperature, absolute", symbol: "T", expression: `T = ${g(t)} + ${g(KELVIN)}`, value: T, unit: "K", note: "" },
    {
      label: "Emitted radiant flux",
      symbol: "E",
      expression: `E = σ ε T⁴ = ${g(SIGMA)} × ${g(eps)} × ${g(T)}⁴`,
      value: E,
      unit: "kW/m²",
      note: "Stefan-Boltzmann law for a grey emitter of uniform temperature.",
    },
    { label: "Ratio X", symbol: "X", expression: `X = (a/2) / c = (${g(a)}/2) / ${g(c)}`, value: X, unit: "-", note: "" },
    { label: "Ratio Y", symbol: "Y", expression: `Y = (b/2) / c = (${g(b)}/2) / ${g(c)}`, value: Y, unit: "-", note: "" },
    {
      label: "View factor, one quarter of the emitter",
      symbol: "φ_c",
      expression: "φ_c = 1/(2π) [X/√(1+X²) · atan(Y/√(1+X²)) + Y/√(1+Y²) · atan(X/√(1+Y²))]",
      value: phiQ,
      unit: "-",
      note: "Element on the normal through a corner of a parallel rectangle.",
    },
    { label: "View factor, whole emitter", symbol: "φ", expression: "φ = 4 φ_c", value: phi, unit: "-", note: "The receiver is opposite the centre, so the emitter splits into four equal quarters." },
    { label: "Received radiant flux", symbol: "q", expression: "q = φ E", value: q, unit: "kW/m²", note: "" },
    { label: "Check against the criterion", symbol: "", expression: `q ${q <= qc ? "≤" : ">"} ${g(qc)} kW/m²`, value: q <= qc ? "meets" : "exceeds", unit: "", note: "" },
    {
      label: "Separation at which q equals the criterion",
      symbol: "c_crit",
      expression: "solve φ(c) E = q_crit for c",
      value: cc,
      unit: "m",
      note: "0 means the emitted flux itself does not exceed the criterion.",
    },
  ];
  return {
    emittedFlux: E,
    viewFactor: phi,
    flux: q,
    criterion: qc,
    meets: q <= qc,
    separationForCriterion: cc,
    separationForCriterionRounded: cc === null ? null : cc ? ceilTo(cc, 0.01) : 0,
    steps,
  };
}

/** The flux at a point (x along our wall from opposite the emitter's centre, z its height), with the emitter
 * b wide and a high, its sill at `sill`, c away (parallel_field, one point). */
export const fluxAt = (x: number, z: number, b: number, a: number, sill: number, c: number, E: number) =>
  phiSpan(-b / 2 - x, b / 2 - x, sill - z, sill + a - z, c) * E;

/** The tool's figure for a report: one place, or more where one would put it on the other side of the
 * criterion. */
export function reportNumber(v: number, criterion: number) {
  for (const d of [1, 2, 3, 4]) {
    const shown = roundHalfUp(v, d);
    if (shown > criterion === v > criterion) return shown.toFixed(d);
  }
  return g(v);
}

export type RegisterRow = { ref: string; width: number; height: number; separation: number };
/** The sentence for a report, as the tool writes it for a register of openings. */
export function registerSentence(rows: RegisterRow[], fire: Fire) {
  const E = emittedFlux(fire.temperatureC, fire.emissivity);
  const q = rows.map((r) => 4 * phiCorner(r.height / 2 / r.separation, r.width / 2 / r.separation) * E);
  let k = 0;
  q.forEach((v, i) => {
    if (v > q[k]) k = i;
  });
  const labels = rows.map((r, n) => r.ref || `opening ${n + 1}`);
  const exceeding = labels.filter((_, i) => !(q[i] <= fire.criterion));
  const exceeds = exceeding.length > 0;
  let s =
    `The maximum radiant heat flux received at the subject openings is ${reportNumber(q[k], fire.criterion)} kW/m² (${labels[k]}), which ` +
    `${exceeds ? "exceeds" : "does not exceed"} the ${g(fire.criterion)} kW/m² criterion.`;
  if (exceeds && rows.length > 1) {
    const names = exceeding.length === 1 ? exceeding[0] : `${exceeding.slice(0, -1).join(", ")} and ${exceeding[exceeding.length - 1]}`;
    s += ` The criterion is exceeded at ${exceeding.length} of the ${rows.length} openings (${names}).`;
  }
  return s;
}
