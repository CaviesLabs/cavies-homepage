// The model lab scene's data, made from Emberline's own files and engines, never by hand.
//
//   node scripts/lab-sample.mjs <emberline clone>        (run from studio/; needs python 3.11 or later)
//
// Reads, in the clone:
//   src/emberline/fds/sample_office.json             the sample floor (made up by Emberline)
//   web/site/assets/model/sample/FS1.json, FS2.json   the two stored FDS 6.10.1 runs of it, and their
//   web/site/assets/model/sample/FS*.frames.bin       playback frames (visibility at 2 m, every 5 s)
//   web/site/assets/evac/engine.js                   the lab's evacuation engine (the People page's)
//   web/site/assets/model/aset-core.js               the lab's ASET against RSET sums and worked example
//   src/emberline (python)                           check.py's eight checks, the FDS input writer and
//                                                    calc("detection_time"), as the lab runs them
// Writes:
//   components/in-action/scenes/lab/sample.json      the floor, the checks, a few lines of each input file,
//                                                    the Out line's figures and the files' layout
//   lib/in-action/lab-out.json                       the checks' names and the Out line's figures alone
//   public/in-action/lab-FS1.bin, lab-FS2.bin        per fire: the smoke (visibility at 2 m, 0.4 m cells,
//                                                    every 5 s to 240 s) then the people (x, y in cm, every
//                                                    0.5 s of their walk); fetched only for the fire picked
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

const clone = path.resolve(process.argv[2] ?? "");
const at = (...p) => path.join(clone, ...p);
const model = JSON.parse(readFileSync(at("src/emberline/fds/sample_office.json"), "utf8"));
const engine = await import(pathToFileURL(at("web/site/assets/evac/engine.js")).href);
const aset = await import(pathToFileURL(at("web/site/assets/model/aset-core.js")).href);

// ---------- python: the checks, the input files, the detection times ----------
const py = `
import json, sys
sys.path.insert(0, sys.argv[1] + "/src")
from emberline.calc.api import run   # the lab's calc(name, params), as its pages call it
raw = json.load(open(sys.argv[1] + "/src/emberline/fds/sample_office.json", encoding="utf-8"))
checks = run("fds_check", {"model": raw})
out = {"checks": [{"id": c["id"], "title": c["title"], "status": c["status"], "detail": c["detail"]} for c in checks["checks"]],
       "fds": {}, "detection": {}}
for f in raw["fires"]:
    out["fds"][f["id"]] = run("fds_write", {"model": raw, "fire_id": f["id"]})["text"]
for k, p in json.loads(sys.argv[2]).items():
    out["detection"][k] = run("detection_time", p)
sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps(out))
`;
const fires = model.fires.map((f) => ({ fire: f, det: aset.fireForDetection(model, f) }));
const detParams = Object.fromEntries(fires.map(({ fire, det }) => [fire.id, aset.detectionParams(det, aset.EXAMPLE.detector).params]));
const r = spawnSync("python", ["-I", "-c", py, clone, JSON.stringify(detParams)], { encoding: "utf8", maxBuffer: 64 << 20 });
if (r.status !== 0) throw new Error(r.stderr);
const pyOut = JSON.parse(r.stdout);

// a few real lines of each input file: the head, the first mesh, the fire's surface and its burner, a point
const pick = (text, fireId) => {
  const lines = text.split(/\r?\n/).filter((l) => l.startsWith("&"));
  const take = (test) => lines.find(test);
  return [
    take((l) => l.startsWith("&HEAD")),
    take((l) => l.startsWith("&MESH")),
    take((l) => l.startsWith("&TIME")),
    take((l) => l.startsWith("&SURF") && /HRRPUA/.test(l)),
    take((l) => l.startsWith("&OBST") && l.includes(fireId)) ?? take((l) => l.startsWith("&VENT") && l.includes("SURF_ID") && l.includes(fireId)),
    take((l) => l.startsWith("&DEVC") && l.includes("P2")),
    take((l) => l.startsWith("&TAIL")),
  ].filter(Boolean).map((l) => (l.length > 60 ? `${l.slice(0, 57)}...` : l));
};

// ---------- the Out line: the lab's worked example, for each fire with its exit case ----------
// The ASET page pairs FS1 with every exit open and FS2 with the exit beside it closed (its sensitivity case).
const doors = model.doors || [];
const runs = Object.fromEntries(model.fires.map((f) => [f.id, JSON.parse(readFileSync(at(`web/site/assets/model/sample/${f.id}.json`), "utf8"))]));
const labels = Object.fromEntries((model.points || []).map((p) => [p.id, p.label]));
const asetAll = aset.sampleAset(model.fires.map((f) => runs[f.id]), labels);
const out = {};
const peopleOf = {};
for (const { fire } of fires) {
  // the exit beside the fire closed (none is beside FS1, so FS1 runs with every exit open)
  const closed = aset.besideExits(fire, doors);
  const settings = { ...model.people, closed_exits: closed };
  // the people: the lab's engine, its seed, recorded every 0.5 s of their walk
  const sim = engine.createSimulation(model, { people: settings });
  const frames = [];
  const DT = 0.5;
  let next = 0;
  const limit = Math.ceil((sim.options.startDelay + sim.options.maxTime) / sim.dt) + 10;
  for (let n = 0; n < limit && !sim.done; n++) {
    if (sim.time >= next - 1e-9) {
      const P = sim.people;
      const f = new Uint16Array(P.count * 2);
      for (let q = 0; q < P.count; q++) {
        const outside = P.state[q] === engine.STATES.OUT;
        f[q * 2] = outside ? 65535 : Math.round(P.x[q] * 100);
        f[q * 2 + 1] = outside ? 65535 : Math.round(P.y[q] * 100);
      }
      frames.push(f);
      next += DT;
    }
    sim.step();
  }
  const result = engine.summarise(sim);
  const travel = aset.travelCase(
    { key: closed.join("-") || "all-open", label: "", closed_exits: closed, complete: result.complete, movement_time: result.time_last_out - (settings.start_delay || 0), seed: settings.seed },
    "here",
  );
  const det = pyOut.detection[fire.id];
  const gov = aset.governing(asetAll.scenarios[fire.id], asetAll.limits, { quantities: aset.QUANTITIES.map((q) => q.id), points: null });
  const rs = aset.rset({ detection: det.time, alarm: aset.EXAMPLE.alarm, premovement: aset.EXAMPLE.premovement, travel: travel.movement_time });
  const cmp = aset.compare(gov, rs, aset.EXAMPLE.requirement);
  out[fire.id] = {
    label: fire.label,
    closed: closed.map((id) => doors.find((d) => d.id === id)?.label ?? id),
    sensitivity: closed.length > 0,
    detection: rs.parts.detection,
    premovement: rs.parts.premovement,
    alarm: rs.parts.alarm,
    travel: rs.parts.travel,
    rset: cmp.rsetS,
    aset: cmp.asetS,
    asetAt: { point: gov.point, quantity: gov.quantity, limit: gov.limit },
    gap: cmp.gap,
    margin: aset.EXAMPLE.requirement.value,
    statement: aset.statement(cmp),
    people: { count: result.people.length, frames: frames.length, dt: DT, complete: result.complete },
    sources: {
      detection: "src/emberline/calc/detection.py detection_time, with aset-core.js EXAMPLE.detector (smoke, 10 m spacing)",
      premovement: "web/site/assets/model/aset-core.js EXAMPLE.premovement",
      travel: "web/site/assets/evac/engine.js, sample_office.json people (70, seed 1)",
      aset: `web/site/assets/model/sample/${fire.id}.json crossings, limits_example`,
    },
  };
  peopleOf[fire.id] = frames;
}

// ---------- the smoke: visibility at 2 m, from the stored frames ----------
const SMOKE_T = 240;
const STEP = 2; // 0.2 m cells to 0.4 m
mkdirSync("public/in-action", { recursive: true });
let smokeMeta = null;
const sizes = {};
for (const { fire } of fires) {
  const run = runs[fire.id];
  const fr = run.frames;
  let bytes = readFileSync(at(`web/site/assets/model/sample/${fr.file}`));
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes);
  const vis = fr.layout.findIndex((l) => l.name === "visibility");
  const offset = fr.layout.slice(0, vis).reduce((s, l) => s + l.rows * l.cols, 0);
  const { rows, cols } = fr.layout[vis];
  const R = rows / STEP;
  const C = cols / STEP;
  const keep = fr.times.map((t, i) => [t, i]).filter(([t]) => t <= SMOKE_T + 0.5);
  const smoke = new Uint8Array(keep.length * R * C);
  keep.forEach(([, i], k) => {
    const base = i * fr.bytes_per_frame + offset;
    for (let r0 = 0; r0 < R; r0++)
      for (let c0 = 0; c0 < C; c0++) {
        // the worst (lowest) visibility of the four cells; a cell that is all solid stays solid
        let v = 255;
        for (let a = 0; a < STEP; a++)
          for (let b = 0; b < STEP; b++) {
            const code = bytes[base + (r0 * STEP + a) * cols + c0 * STEP + b];
            if (code !== fr.solid && (v === 255 || code < v)) v = code;
          }
        smoke[(k * R + r0) * C + c0] = v;
      }
  });
  const people = peopleOf[fire.id];
  const ppl = new Uint8Array(people.length * people[0].byteLength);
  people.forEach((f, k) => ppl.set(new Uint8Array(f.buffer), k * f.byteLength));
  const file = new Uint8Array(smoke.length + ppl.length);
  file.set(smoke, 0);
  file.set(ppl, smoke.length);
  writeFileSync(`public/in-action/lab-${fire.id}.bin`, file);
  sizes[fire.id] = file.length;
  smokeMeta = {
    rows: R,
    cols: C,
    cell: model.cell * STEP,
    rowOrder: fr.row_order,
    codes: fr.codes,
    solid: 255,
    scale: run.scales.visibility,
    z: run.grid.z_plane,
  };
  out[fire.id].smoke = { times: keep.map(([t]) => t), bytes: smoke.length, fds: run.source.fds_revision, wallClock: run.source.wall_clock_s, note: run.source.note };
}

const floor = {
  name: model.name,
  size: model.size,
  cell: model.cell,
  ceiling: model.ceiling,
  walls: model.walls.map(({ id, rect }) => ({ id, rect })),
  doors: model.doors.map(({ id, rect, label, exit, open }) => ({ id, rect, label, exit: !!exit, open: open !== false })),
  vents: (model.vents || []).map(({ id, rect, label }) => ({ id, rect, label })),
  blocks: model.blocks.map(({ id, rect, label, height }) => ({ id, rect, label, height })),
  points: model.points.map(({ id, x, y, label }) => ({ id, x, y, label })),
  fires: model.fires.map(({ id, rect, label, peak_kw, growth }) => ({ id, rect, label, peak_kw, growth })),
};
const data = {
  made: "node scripts/lab-sample.mjs <emberline clone> (run from studio/). Every figure is Emberline's own.",
  floor,
  checks: pyOut.checks,
  fds: Object.fromEntries(model.fires.map((f) => [f.id, pick(pyOut.fds[f.id], f.id)])),
  smoke: smokeMeta,
  out,
};
// the Out line's figures alone, small, for the page's words (lib/in-action/lab.ts)
const figures = Object.fromEntries(
  Object.entries(out).map(([id, v]) => [
    id,
    { label: v.label, closed: v.closed, sensitivity: v.sensitivity, detection: v.detection, alarm: v.alarm, premovement: v.premovement, travel: v.travel, rset: v.rset, aset: v.aset, asetAt: v.asetAt, gap: v.gap, margin: v.margin, statement: v.statement, sources: v.sources },
  ]),
);
writeFileSync("lib/in-action/lab-out.json", `${JSON.stringify({ made: data.made, checks: pyOut.checks.map((c) => c.title), figures }, null, 1)}\n`);
mkdirSync("components/in-action/scenes/lab", { recursive: true });
writeFileSync("components/in-action/scenes/lab/sample.json", `${JSON.stringify(data, null, 1)}\n`);
console.log(JSON.stringify({ sizes, out: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { detection: v.detection, premovement: v.premovement, travel: v.travel, rset: v.rset, aset: v.aset, gap: v.gap, at: v.asetAt, closed: v.closed, people: v.people }])) }, null, 1));
