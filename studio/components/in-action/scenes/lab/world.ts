// Scene "Draw a floor. Watch the fire run": its 3D. A scene module (see docs/in-action.md). Its own p runs
// from 0 (before its first step) to 6 (after its last); steps 1 to 5. The visitor's state is the fire they
// placed (FS1 or FS2).
//
// The world: the model lab's sample floor lies in the dark as a pane of light on its grid. The visitor
// places the fire on one of its two marked places, which fetches that fire's stored run. The eight checks
// light one by one on a pane, then the input file forms beside them. The run: the walls and desks rise in
// 3D; the smoke at 2 m is the stored FDS run's own visibility, frame by frame, with its clock; the people
// are the lab's evacuation model, walking out from when the lab's example has them start (detection plus
// pre-movement). Out: the lab's line of time available against time needed, for the fire placed.
//
// The run plays as p goes through its step (the step is long and its flight short), so nothing here
// keeps a clock of its own.
import * as THREE from "three";
import { figures, type FireId } from "@/lib/in-action/lab";
import { tw } from "../../kit";
import type { Shared, Shot, World } from "../../types";
import { AMBER, E, LIME, P, WINE, apply, ending, floor, glassPane, lerp, lightPane, mix, seg, type Pose } from "../common";
import sample from "./sample.json";
import {
  CHECKS_PX,
  CLOCK_PX,
  FILE_PX,
  FLOOR_M,
  FLOOR_PX,
  OUT_PX,
  OUT_TALL_PX,
  drawChecks,
  drawClock,
  drawFile,
  drawFloor,
  drawOut,
  floorData,
} from "./textures";

const STEPS = 5; // in, your step, checked, the run, out
const DURATION = [0, 2.6, 2.6, 3.8, 9.5, 2.8, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.8],
  [0, 0.6],
  [0, 0.5],
  [0, 0.22],
  [0, 0.6],
  [0, 0.9],
];
export const PLACE = 2;
/** The run plays over this part of its step: FDS time 0 to RUN_T. */
const RUN_P: [number, number] = [3.28, 3.97];
const RUN_T = 240;

export type LabApi = {
  /** The visitor places the fire: its run is fetched. */
  place: (id: FireId) => void;
};

// ---------- sizes, in the world ----------
const S = 0.25; // a metre of the model
const FW = FLOOR_M.w * S;
const FH = FLOOR_M.h * S;
const toX = (x: number) => (x - FLOOR_M.w / 2) * S;
const toZ = (y: number) => (FLOOR_M.h / 2 - y) * S;
const CW = 1.7;
const CH = CW * (CHECKS_PX.h / CHECKS_PX.w);
const LW = CW; // the input file: as wide as the checks
const LH = LW * (FILE_PX.h / FILE_PX.w);
const KW = 1.5;
const KH = KW * (CLOCK_PX.h / CLOCK_PX.w);
const OW = 4.4;
const OH = OW * (OUT_PX.h / OUT_PX.w);
const OTW = 2.4;
const OTH = OTW * (OUT_TALL_PX.h / OUT_TALL_PX.w);

const on = (p: Pose, w: number, h: number, rect: Shot["rect"], o: Partial<Shot> = {}): Shot => ({
  at: [p.x, p.y, p.z],
  yaw: p.ry,
  pitch: 0.05,
  fit: [w * p.s, h * p.s],
  rect,
  ap: 0.04,
  dim: 1,
  ...o,
});

function layout(tall: boolean) {
  if (!tall) {
    const checks = P(-1.0, 1.55, -0.2, 0.06);
    const file = P(1.0, 1.55, -0.2, -0.06);
    // the run's clock above the room's far west corner, turned to the camera
    const clock = P(-2.0, 1.45, -1.3, 0.45, 0.95);
    const out = P(0, 1.55, 1.1, 0);
    return {
      checks,
      file,
      clock,
      out,
      shots: [
        { at: [0, 0.3, 0], yaw: 0.3, pitch: 0.4, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        // In: the floor from above, right of the words
        { at: [0.15, 0, 0.05], yaw: 0.08, pitch: 1.05, fit: [FW * 1.02, FH * 0.92], rect: [0.34, 0.05, 0.98, 0.8], ap: 0.015, dim: 1 },
        // Your step: the two fire places
        { at: [0.15, 0, 0.05], yaw: 0.08, pitch: 1.05, fit: [FW * 1.02, FH * 0.92], rect: [0.42, 0.06, 0.98, 0.7], ap: 0.015, dim: 1 },
        // Checked: the checks and the file, side by side
        { at: [0, 1.55, -0.2], yaw: 0, pitch: 0.05, fit: [CW * 2 + 0.4, Math.max(CH, LH)], rect: [0.44, 0.05, 0.98, 0.86], ap: 0.05, dim: 1, arc: 0.4 },
        // The run: the room in 3D, at an angle
        { at: [0.2, 0.25, -0.1], yaw: 0.45, pitch: 0.62, fit: [FW * 1.05, FH * 0.95], rect: [0.38, 0.12, 0.98, 0.74], ap: 0.02, dim: 1, arc: 0.3 },
        on(out, OW, OH, [0.1, 0.15, 0.95, 0.67], { ap: 0.05, arc: 0.4 }),
        { at: [0, 0.8, 0.3], yaw: -0.2, pitch: 0.35, fit: [10, 5.5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const checks = P(0, 2.6, -0.2, 0);
  const file = P(0, 2.6 - (CH + LH) / 2 - 0.12, -0.2, 0);
  const clock = P(-0.3, 1.2, -0.6, 0.3, 2.1);
  const out = P(0, 1.55, 1.1, 0);
  return {
    checks,
    file,
    clock,
    out,
    shots: [
      { at: [0, 0.3, 0], yaw: 0.25, pitch: 0.4, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      // In and Your step: the floor's east part, with both fire places and the east exit
      { at: [toX(16.4), 0, toZ(8)], yaw: 0.05, pitch: 1.1, fit: [16 * S, FH * 0.9], rect: [0.03, 0.12, 0.97, 0.62], ap: 0.012, dim: 1 },
      { at: [toX(16.4), 0, toZ(8)], yaw: 0.05, pitch: 1.1, fit: [16 * S, FH * 0.9], rect: [0.03, 0.13, 0.97, 0.58], ap: 0.012, dim: 1 },
      { at: [0, 2.6 - (LH + 0.12) / 2, -0.2], yaw: 0, pitch: 0.05, fit: [CW, CH + LH + 0.12], rect: [0.04, 0.12, 0.96, 0.66], ap: 0.05, dim: 1, arc: 0.4 },
      { at: [toX(15), 0.25, toZ(7.5)], yaw: 0.35, pitch: 0.75, fit: [18 * S, FH * 0.9], rect: [0.03, 0.12, 0.97, 0.62], ap: 0.02, dim: 1, arc: 0.3 },
      on(out, OTW, OTH, [0.03, 0.12, 0.97, 0.64], { ap: 0.05, arc: 0.4 }),
      { at: [0, 0.8, 0.3], yaw: -0.2, pitch: 0.35, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

/** The walls with the doors cut out of them, as boxes: [x0, y0, x1, y1] in the model's metres. */
function wallPieces(): number[][] {
  const out: number[][] = [];
  for (const w of floorData.walls) {
    let pieces = [w.rect.slice()];
    for (const d of floorData.doors) {
      const next: number[][] = [];
      for (const r of pieces) {
        const ix0 = Math.max(r[0], d.rect[0]);
        const iy0 = Math.max(r[1], d.rect[1]);
        const ix1 = Math.min(r[2], d.rect[2]);
        const iy1 = Math.min(r[3], d.rect[3]);
        if (ix1 - ix0 < 1e-6 || iy1 - iy0 < 1e-6) {
          next.push(r);
          continue;
        }
        // split along the wall's long side
        if (r[2] - r[0] >= r[3] - r[1]) {
          if (ix0 - r[0] > 1e-6) next.push([r[0], r[1], ix0, r[3]]);
          if (r[2] - ix1 > 1e-6) next.push([ix1, r[1], r[2], r[3]]);
        } else {
          if (iy0 - r[1] > 1e-6) next.push([r[0], r[1], r[2], iy0]);
          if (r[3] - iy1 > 1e-6) next.push([r[0], iy1, r[2], r[3]]);
        }
      }
      pieces = next;
    }
    out.push(...pieces);
  }
  return out;
}

export function createWorld(s: Shared): World<LabApi> {
  const ground = floor(s);
  const tex = s.tex;
  let L: Layout = layout(s.view.tall);
  let picked: FireId | null = null;
  let placedAt = -10;

  // ---------- the floor: a pane of light lying on the ground ----------
  let floorKey = "none";
  const floorTex = tex(FLOOR_PX.w, FLOOR_PX.h, drawFloor(false, null));
  const floorPane = glassPane(s, floorTex, FW, FH, 0.02);
  apply(floorPane.g, P(0, 0.012, 0, 0, 1, -Math.PI / 2));

  // ---------- the checks, the file, the clock, the Out line ----------
  let checksShown = -1;
  const checksTex = tex(CHECKS_PX.w, CHECKS_PX.h, drawChecks(0));
  const checks = glassPane(s, checksTex, CW, CH, 0.05);
  let fileFor: FireId | null = null;
  const fileTex = tex(FILE_PX.w, FILE_PX.h, drawFile("FS1"));
  const file = glassPane(s, fileTex, LW, LH, 0.05);
  let clockKey = "";
  const clockTex = tex(CLOCK_PX.w, CLOCK_PX.h, drawClock("FS1", 0, 0, 70));
  const clock = glassPane(s, clockTex, KW, KH, 0.05);
  let outFor = "";
  const outTex = tex(OUT_PX.w, OUT_PX.h, drawOut("FS1", figures.FS1, false));
  const outPane = glassPane(s, outTex, OW, OH, 0.05);
  const outTallTex = tex(OUT_TALL_PX.w, OUT_TALL_PX.h, drawOut("FS1", figures.FS1, true));
  const outTall = glassPane(s, outTallTex, OTW, OTH, 0.05);

  // ---------- the room in 3D: walls and desks that rise ----------
  const room = new THREE.Group();
  s.root.add(room);
  const wallMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.04, 0.04), transparent: true, opacity: 0.9 });
  const edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.95, 0.85, 0.7), transparent: true, opacity: 0.5 });
  const edgeGeos: THREE.BufferGeometry[] = [];
  const deskMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.09, 0.07, 0.06), transparent: true, opacity: 0.9 });
  const boxOf = (r: number[], h: number, m: THREE.Material) => {
    const g = new THREE.BoxGeometry((r[2] - r[0]) * S, h * S, (r[3] - r[1]) * S);
    g.translate(0, (h * S) / 2, 0);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(toX((r[0] + r[2]) / 2), 0, toZ((r[1] + r[3]) / 2));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
    edgeGeos.push(edges.geometry);
    mesh.add(edges);
    room.add(mesh);
    return mesh;
  };
  for (const r of wallPieces()) boxOf(r, floorData.ceiling, wallMat);
  for (const b of floorData.blocks) boxOf(b.rect, b.height, deskMat);

  // ---------- the smoke: the run's visibility at 2 m, as a layer ----------
  const sm = sample.smoke;
  const cells = sm.rows * sm.cols;
  const smokeData = new Uint8Array(cells * 4);
  const smokeTex = new THREE.DataTexture(smokeData, sm.cols, sm.rows, THREE.RGBAFormat);
  smokeTex.magFilter = THREE.LinearFilter;
  smokeTex.minFilter = THREE.LinearFilter;
  smokeTex.needsUpdate = true;
  const smokeMat = new THREE.MeshBasicMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 });
  const smoke = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), smokeMat);
  smoke.rotation.x = -Math.PI / 2;
  smoke.position.y = sm.z * S;
  smoke.renderOrder = 6;
  room.add(smoke);

  // ---------- the people ----------
  const N = (sample.out as Record<string, { people: { count: number } }>).FS1.people.count;
  const ppl = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  ppl.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pplMat = new THREE.PointsMaterial({ color: new THREE.Color(0.86, 0.96, 0.6), size: s.view.tall ? 5 : 7, sizeAttenuation: false, transparent: true, opacity: 0 });
  const people = new THREE.Points(ppl, pplMat);
  people.renderOrder = 7;
  room.add(people);

  // ---------- the run's data: fetched for the fire placed ----------
  type Run = { smoke: Uint8Array; people: Uint16Array; frames: number; times: number[] };
  const runs: Partial<Record<FireId, Run>> = {};
  const fetching = new Set<FireId>();
  const fetchRun = (id: FireId) => {
    if (runs[id] || fetching.has(id)) return;
    fetching.add(id);
    fetch(`/in-action/lab-${id}.bin`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => {
        const meta = (sample.out as Record<string, { smoke: { times: number[]; bytes: number }; people: { frames: number } }>)[id];
        const all = new Uint8Array(buf);
        runs[id] = {
          smoke: all.subarray(0, meta.smoke.bytes),
          people: new Uint16Array(buf.slice(meta.smoke.bytes)),
          frames: meta.people.frames,
          times: meta.smoke.times,
        };
      })
      .catch(() => {})
      .finally(() => fetching.delete(id));
  };

  let smokeAt = -1;
  const showSmoke = (run: Run, t: number) => {
    if (Math.abs(t - smokeAt) < 0.25) return;
    smokeAt = t;
    const times = run.times;
    let i = 0;
    while (i < times.length - 2 && times[i + 1] <= t) i++;
    const k = Math.max(0, Math.min(1, (t - times[i]) / (times[i + 1] - times[i] || 1)));
    const a = run.smoke.subarray(i * cells, (i + 1) * cells);
    const b = run.smoke.subarray((i + 1) * cells, (i + 2) * cells);
    for (let r = 0; r < sm.rows; r++) {
      // the file's rows run north first; the texture's from the south
      const tr = sm.rows - 1 - r;
      for (let c = 0; c < sm.cols; c++) {
        const ca = a[r * sm.cols + c];
        const cb = b[r * sm.cols + c];
        const o = (tr * sm.cols + c) * 4;
        if (ca === sm.solid || cb === sm.solid) {
          smokeData[o + 3] = 0;
          continue;
        }
        const code = ca + (cb - ca) * k;
        const vis = sm.scale.min + (code / sm.codes) * (sm.scale.max - sm.scale.min);
        // thick where visibility is low: none at 30 m, most at 0 m
        const thick = Math.pow(1 - Math.min(1, vis / sm.scale.max), 1.4);
        // a warm grey haze, never opaque: the floor's lines and the people show through it
        smokeData[o] = 112;
        smokeData[o + 1] = 104;
        smokeData[o + 2] = 98;
        smokeData[o + 3] = Math.round(165 * thick);
      }
    }
    smokeTex.needsUpdate = true;
  };

  let peopleOut = 0;
  const showPeople = (run: Run, t: number, start: number) => {
    const f = (t - start) / 0.5;
    const i = Math.max(0, Math.min(run.frames - 1, Math.floor(f)));
    const j = Math.min(run.frames - 1, i + 1);
    const k = Math.max(0, Math.min(1, f - i));
    let out = 0;
    for (let q = 0; q < N; q++) {
      const ax = run.people[(i * N + q) * 2];
      const ay = run.people[(i * N + q) * 2 + 1];
      const bx = run.people[(j * N + q) * 2];
      const by = run.people[(j * N + q) * 2 + 1];
      if (ax === 65535 || (f >= run.frames - 1 && bx === 65535)) {
        out++;
        pos[q * 3 + 1] = -10;
        continue;
      }
      const x = bx === 65535 ? ax : ax + (bx - ax) * k;
      const y = by === 65535 ? ay : ay + (by - ay) * k;
      pos[q * 3] = toX(x / 100);
      pos[q * 3 + 1] = 0.9 * S;
      pos[q * 3 + 2] = toZ(y / 100);
    }
    peopleOut = out;
    ppl.attributes.position.needsUpdate = true;
  };

  const place = (p: number) => {
    const now = s.view.now;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));
    const fireId: FireId = picked ?? "FS1";
    const fig = figures[fireId];

    // ---------- the floor ----------
    const marks = p > 1.3;
    const key = `${marks}|${picked}`;
    if (key !== floorKey) {
      floorKey = key;
      floorTex.redraw(drawFloor(marks, picked));
    }
    const floorFace = p < 2.3 ? 1 : p < 3.2 ? 0.2 : p < 4.3 ? 0.55 : 0.12;
    const kPlaced = Math.exp(-(now - placedAt) * 2.5);
    // while the checks and the file are up, the floor steps back, rim and all, so it sits behind no words
    const floorBack = 1 - 0.75 * tw(p, 2.3, 2.6) * (1 - tw(p, 3.05, 3.3));
    lightPane(floorPane, { fade: end, gain: floorFace * end, opacity: seg(p, 0.05, 0.4) * floorBack, rim: picked ? LIME : AMBER, rimK: (0.3 + kPlaced * 0.8) * floorBack, now, seed: 1 });

    // ---------- Checked: the eight checks, then the file ----------
    const kChecks = tw(p, 2.05, 2.4);
    apply(checks.g, mix({ ...L.checks, y: L.checks.y - 0.6, z: L.checks.z - 0.8, s: 0.85 }, L.checks, kChecks));
    const shown = p < 2.3 ? 0 : Math.min(sample.checks.length, Math.floor((p - 2.3) / 0.05) + 1);
    if (shown !== checksShown) {
      checksShown = shown;
      checksTex.redraw(drawChecks(shown));
    }
    lightPane(checks, { fade: end, gain: (p < 3.2 ? 1 : 0.1) * end, opacity: seg(kChecks, 0, 0.3) * (1 - tw(p, 3.15, 3.4)), rim: shown >= sample.checks.length ? LIME : AMBER, rimK: 0.5, now, seed: 2 });
    if (fileFor !== fireId) {
      fileFor = fireId;
      fileTex.redraw(drawFile(fireId));
    }
    const kFile = tw(p, 2.7, 2.95);
    apply(file.g, mix({ ...L.file, y: L.file.y - 0.6, z: L.file.z - 0.8, s: 0.85 }, L.file, kFile));
    lightPane(file, { fade: end, gain: (p < 3.2 ? 1 : 0.1) * end, opacity: seg(kFile, 0, 0.3) * (1 - tw(p, 3.15, 3.4)), rimK: 0.5, now, seed: 3 });

    // ---------- The run: the room rises, the smoke and the people play ----------
    const kRoom = tw(p, 3.05, 3.3, E.out);
    room.visible = kRoom > 0.001;
    room.scale.set(1, Math.max(0.001, kRoom), 1);
    const roomFace = p < 4.3 ? 1 : 0.25;
    wallMat.opacity = 0.9 * kRoom;
    deskMat.opacity = 0.9 * kRoom;
    edgeMat.opacity = 0.5 * kRoom * roomFace * end;
    const startWalk = fig.detection + fig.alarm + fig.premovement;
    // the run plays to a moment while the people are still walking, past the time available: it rests there
    const tEnd = Math.min(RUN_T, startWalk + fig.travel * 0.55);
    const t = tEnd * seg(p, RUN_P[0], RUN_P[1]);
    const run = picked ? runs[picked] : undefined;
    if (run && p > RUN_P[0] - 0.05) {
      showSmoke(run, t);
      showPeople(run, t, startWalk);
    }
    smokeMat.opacity = run ? kRoom * roomFace * end : 0;
    pplMat.opacity = run ? kRoom * roomFace * end : 0;
    const kClock = tw(p, 3.2, 3.35) * (1 - tw(p, 4.1, 4.4));
    apply(clock.g, L.clock);
    const ck = `${fireId}|${Math.floor(t)}|${peopleOut}`;
    if (ck !== clockKey && kClock > 0) {
      clockKey = ck;
      clockTex.redraw(drawClock(fireId, t, peopleOut, N));
    }
    lightPane(clock, { fade: end, gain: end, opacity: kClock, rim: t >= fig.aset ? WINE : AMBER, rimK: 0.5, now, seed: 4 });

    // ---------- Out: time available against time needed ----------
    const of = `${fireId}`;
    if (of !== outFor) {
      outFor = of;
      outTex.redraw(drawOut(fireId, fig, false));
      outTallTex.redraw(drawOut(fireId, fig, true));
    }
    const kOut = tw(p, 4.2, 4.75);
    const tall = s.view.tall;
    for (const [pane, show] of [
      [outPane, !tall],
      [outTall, tall],
    ] as const) {
      apply(pane.g, mix({ ...L.out, y: L.out.y - 0.5, z: L.out.z - 0.9, s: 0.85 }, L.out, kOut));
      lightPane(pane, { fade: end, gain: end, opacity: show ? seg(kOut, 0, 0.3) : 0, rim: WINE, rimK: 0.6, now, seed: 5 });
    }
  };

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
      pplMat.size = s.view.tall ? 5 : 7;
    },
    place,
    dispose: () => {
      // the stage frees meshes and points; the edges and the smoke's data are this scene's own
      smokeTex.dispose();
      edgeMat.dispose();
      edgeGeos.forEach((g) => g.dispose());
    },
    api: {
      place: (id) => {
        if (picked !== id) {
          picked = id;
          placedAt = s.view.now;
          smokeAt = -1;
        }
        fetchRun(id);
      },
    },
  };
}
