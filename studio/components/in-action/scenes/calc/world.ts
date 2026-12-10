// Scene "Every number shows its working": its 3D. A scene module (see docs/in-action.md). Its own p runs
// from 0 (before its first step) to 5 (after its last); steps 1 to 4. The visitor's state is where they
// left your wall (the separation c) and whether they have moved it.
//
// The world: two walls face each other across a gap: the opening's wall, the opening glowing at the hot
// end of the tool's Thermal scale, and your wall, a pane of dark glass that shows the flux reaching it as
// the tool's heat map. In, the inputs hang beside them as figures of light. Working, the camera comes to
// the inputs and the working: the working writes itself line by line, in the tool's order, each line tied
// by a thread to the figures it used. Your step, the camera goes back to the walls; the visitor moves your
// wall, and the heat map, the check and the working follow. Out, the report forms as paper, the working
// beside it.
//
// One subject at each rest: the walls, the working, the walls with the check, the paper. What is not the
// subject is dim and soft. A face with words stays under the bloom; the light is on rims.
import * as THREE from "three";
import { fire, range, s2 } from "@/lib/in-action/calc";
import { parallel, type ParallelResult } from "@/lib/in-action/radiation";
import { glowPaperMaterial } from "../../fx";
import { clamp, rrPlane, tw } from "../../kit";
import type { Rect, Shared, Shot, SoundCue, World } from "../../types";
import { AMBER, E, LIME, P, WINE, apply, ending, floor, glassPane, glow, lerp, lightPane, mix, onPane, seg, thread, type Pose } from "../common";
import {
  CHECK_PX,
  EMIT,
  EMIT_PX,
  INPUT_PX,
  PAPER_PX,
  WALL,
  WALL_PX,
  WORK_PX,
  drawCheck,
  drawEmitter,
  drawHeat,
  drawInputs,
  drawReport,
  drawWorking,
  inputAnchors,
  uses,
  workAnchors,
} from "./textures";

const STEPS = 4; // in, working, your step, out
const DURATION = [0, 2.8, 4.2, 2.6, 3.0, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.75],
  [0, 0.4],
  [0, 0.6],
  [0, 0.6],
  [0, 0.9],
];
export const MOVE = 3;

export type CalcApi = {
  /** Your wall's rectangle on the screen, for the drag. */
  wallRect: (out: Rect) => boolean;
  /** Screen px per metre of separation, along the drag (x, y). */
  axis: () => [number, number];
  setSeparation: (c: number) => void;
  /** Whether the opening meets the criterion with your wall at c (the check line lime, not wine). */
  meets: (c: number) => boolean;
};

/** The walls are drawn at this scale of their real metres. */
const S = 0.42;
const EMW = EMIT.length * S;
const EMH = EMIT.height * S;
const OWW = WALL.length * S;
const OWH = WALL.height * S;
const IW = 1.45;
const IH = IW * (INPUT_PX.h / INPUT_PX.w);
const WW = 2.1;
const WH = WW * (WORK_PX.h / WORK_PX.w);
const CW = 1.9;
const CH = CW * (CHECK_PX.h / CHECK_PX.w);
const PW = 1.8;
const PH = PW * (PAPER_PX.h / PAPER_PX.w);

const on = (p: Pose, w: number, h: number, rect: Shot["rect"], o: Partial<Shot> & { turn?: number } = {}): Shot => ({
  at: [p.x, p.y, p.z],
  yaw: p.ry + (o.turn ?? 0),
  pitch: 0.05,
  fit: [w * p.s, h * p.s],
  rect,
  ap: 0.06,
  dim: 1,
  ...o,
});

function layout(tall: boolean) {
  // the walls stand at the origin; the gap runs toward the camera (z)
  const mid = S * s2.separation * 0.5;
  if (!tall) {
    const inputsIn = P(2.75, 1.45, 0.3, -0.28);
    const inputsWork = P(-1.55, 2.45, 1.2, 0.08);
    const work = P(0.65, 2.1, 1.25, -0.04);
    const workAside = P(-2.6, 1.9, -0.6, 0.35, 0.85);
    const workOut = P(2.55, 2.0, 0.4, -0.32, 0.8);
    // turned toward the camera, so all of it is in focus
    const check = P(2.1, 1.15, 1.45, 0.3);
    const paper = P(0.55, 2.0, 2.0, 0.06);
    return {
      inputsIn,
      inputsWork,
      work,
      workAside,
      workOut,
      check,
      paper,
      shots: [
        { at: [0, 1, 0], yaw: 0.4, pitch: 0.2, fit: [8, 4], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        // the walls and the inputs, right of the words
        { at: [1.0, 0.95, mid + 0.2], yaw: 0.52, pitch: 0.2, fit: [5.6, 2.6], rect: [0.38, 0.1, 0.97, 0.72], ap: 0.012, dim: 1 },
        // the inputs and the working, side by side
        { at: [-0.12, 2.1, 1.22], yaw: 0, pitch: 0.04, fit: [IW + 0.65 + WW, WH], rect: [0.36, 0.06, 0.97, 0.88], ap: 0.05, dim: 1, arc: 0.4 },
        // the walls and the check: the visitor's step
        { at: [0.85, 0.85, mid + 0.55], yaw: 0.55, pitch: 0.24, fit: [5.4, 2.4], rect: [0.36, 0.08, 0.97, 0.74], ap: 0.012, dim: 1, arc: 0.3 },
        // right of the words, large, and clear of the big line
        on(paper, PW, PH, [0.55, 0.05, 0.95, 0.9], { ap: 0.05, arc: 0.4 }),
        { at: [0.4, 1.4, 0.5], yaw: -0.2, pitch: 0.3, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  // high above the walls on a phone, so the walls stay out of the frame under the words
  const inputsIn = P(0, 4.2, 0.6, 0, 0.9);
  // on a phone the inputs leave the frame while the working is read
  const inputsWork = P(-0.2, 8.5, 0.9, 0);
  const work = P(0, 2.4, 1.3, 0);
  const workAside = P(-1.2, 3.6, -1.2, 0.2, 0.8);
  const workOut = P(0.3, 4.6, 0.3, 0, 0.8);
  // large on a phone, above the walls: its words 14 px or more there
  const check = P(0, OWH + 0.15 + (CH * 1.7) / 2, 1.4, 0, 1.7);
  const paper = P(0, 2.2, 2.2, 0);
  return {
    inputsIn,
    inputsWork,
    work,
    workAside,
    workOut,
    check,
    paper,
    shots: [
      { at: [0, 1.2, 0], yaw: 0.3, pitch: 0.2, fit: [5, 8], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      // In: the inputs, large (the walls show from Read on)
      on(inputsIn, IW, IH, [0.03, 0.12, 0.97, 0.64], { ap: 0.025 }),
      on(work, WW, WH, [0.03, 0.12, 0.97, 0.7], { ap: 0.05, arc: 0.4 }),
      { at: [0, (OWH + 0.15 + CH * 1.7) / 2, mid + 0.6], yaw: 0.3, pitch: 0.2, fit: [3.7, OWH + 0.25 + CH * 1.7], rect: [0.03, 0.12, 0.97, 0.64], ap: 0.025, dim: 1, arc: 0.3 },
      on(paper, PW, PH, [0.03, 0.12, 0.97, 0.68], { ap: 0.05, arc: 0.4 }),
      { at: [0, 1.6, 0.5], yaw: -0.2, pitch: 0.3, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<CalcApi> {
  const ground = floor(s);
  const tex = s.tex;
  let L: Layout = layout(s.view.tall);

  // the visitor's wall
  let c = s2.separation;
  // what each canvas below was built showing: the scene's first frame draws none of them again
  let drawnC = c;
  let result: ParallelResult = parallel(s2.width, s2.height, c, fire);

  // ---------- the walls ----------
  const emit = glassPane(s, tex(EMIT_PX.w, EMIT_PX.h, drawEmitter), EMW, EMH, 0.03);
  const heatTex = tex(WALL_PX.w, WALL_PX.h, drawHeat(c));
  const wall = glassPane(s, heatTex, OWW, OWH, 0.03);
  const hot = glow(s, "#ff7a3a");
  // ---------- the inputs, the working, the check ----------
  const inputsTex = tex(INPUT_PX.w, INPUT_PX.h, drawInputs(c));
  const inputs = glassPane(s, inputsTex, IW, IH, 0.06);
  let shownLines = 0;
  const workTex = tex(WORK_PX.w, WORK_PX.h, drawWorking(result, 0));
  const work = glassPane(s, workTex, WW, WH, 0.06);
  const checkTex = tex(CHECK_PX.w, CHECK_PX.h, drawCheck(result, c));
  const check = glassPane(s, checkTex, CW, CH, 0.06);
  // ---------- the report: paper ----------
  const paperTex = tex(PAPER_PX.w, PAPER_PX.h, drawReport(c));
  const paperMat = glowPaperMaterial(paperTex, PW, PH);
  const paper = new THREE.Group();
  paper.add(new THREE.Mesh(rrPlane(PW, PH, 0.03), paperMat));
  s.root.add(paper);
  // a thread for each figure a line of the working uses
  const links = uses.flatMap((keys, line) => keys.map((key) => ({ line, key, t: thread(s) })));

  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const out = new THREE.Vector3();
  const into = new THREE.Vector3();
  let moved = 0; // seconds since the wall last moved

  const redraw = () => {
    if (c === drawnC) return;
    drawnC = c;
    result = parallel(s2.width, s2.height, c, fire);
    heatTex.redraw(drawHeat(c));
    inputsTex.redraw(drawInputs(c));
    checkTex.redraw(drawCheck(result, c));
    workTex.redraw(drawWorking(result, Math.max(0, shownLines)));
    paperTex.redraw(drawReport(c));
  };

  const place = (p: number, dt: number) => {
    const now = s.view.now;
    moved += dt;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));
    redraw();

    // ---------- the walls: In, and the visitor's step ----------
    const kIn = tw(p, 0.1, 0.6, E.out);
    const wallsFace = p < 1.3 ? 1 : p < 2.3 ? 0.12 : p < 3.4 ? 1 : 0.1;
    apply(emit.g, { ...P(0, EMH / 2, lerp(-0.8, 0, kIn)), ry: 0 });
    // while the working is read the walls all but go, so their heat map is not under the words. On a phone
    // they sit under the frame at In and rose into its foot in the flight to Working: there they go as that
    // flight starts and come back with the flight to the visitor's step.
    const wallsShown = s.view.tall ? 1 - tw(p, 1.0, 1.06) * (1 - tw(p, 2.2, 2.35)) : p > 1.25 && p < 2.25 ? 0.2 : 1;
    lightPane(emit, { fade: end, gain: wallsFace * end, opacity: seg(p, 0.05, 0.3) * wallsShown, rimK: 0.35, now });
    apply(wall.g, P(0, OWH / 2, S * c + lerp(0.8, 0, kIn)));
    lightPane(wall, { fade: end, gain: wallsFace * end, opacity: seg(p, 0.15, 0.4) * wallsShown, rim: result.meets ? LIME : WINE, rimK: 0.35 + Math.exp(-moved * 3) * 0.8, now, seed: 1 });
    hot.set(0, EMH * 0.47, 0.2, 2.4, 0.22 * wallsFace * seg(p, 0.1, 0.4) * end * (s.view.tall ? wallsShown : 1));

    // ---------- the inputs: beside the walls at In, beside the working after ----------
    const kWorkPose = tw(p, 1.0, 1.5);
    const iPose = mix(mix({ ...L.inputsIn, z: L.inputsIn.z - 0.8, s: L.inputsIn.s * 0.85 }, L.inputsIn, tw(p, 0.25, 0.7)), L.inputsWork, kWorkPose);
    apply(inputs.g, iPose);
    const inputsFace = p < 2.2 ? 1 : 0.15;
    lightPane(inputs, { fade: end, gain: inputsFace * end, opacity: seg(p, 0.25, 0.45) * (1 - tw(p, 2.4, 2.8)), rimK: 0.5, now, seed: 2 });

    // ---------- the working: writes itself, then waits aside, then sits beside the paper ----------
    const kWork = tw(p, 1.05, 1.4);
    let wPose = mix({ ...L.work, z: L.work.z - 1, s: 0.85 }, L.work, kWork);
    wPose = mix(wPose, L.workAside, tw(p, 2.0, 2.5));
    wPose = mix(wPose, L.workOut, tw(p, 3.0, 3.6));
    apply(work.g, wPose);
    const lines = p < 1.3 ? 0 : Math.min(result.steps.length, Math.floor((p - 1.3) / 0.065) + 1);
    if (lines !== shownLines) {
      shownLines = lines;
      workTex.redraw(drawWorking(result, lines));
    }
    const workFace = p < 2.2 ? 1 : p < 3.4 ? 0.28 : 0.55;
    lightPane(work, { fade: end, gain: workFace * end, opacity: seg(kWork, 0, 0.3), rim: p > 2.2 && p < 3.4 ? (result.meets ? LIME : WINE) : AMBER, rimK: 0.55, now, seed: 3 });
    // the threads: each line of the working to the figures it used, from the inputs' right edge to the
    // working's left edge, while the working is written and read
    for (const l of links) {
      // on a phone the inputs are out of the frame while the working is read: no threads there
      const k = s.view.tall ? 0 : tw(p, 1.3 + l.line * 0.065, 1.42 + l.line * 0.065) * (1 - tw(p, 2.0, 2.25));
      const a = inputAnchors[l.key];
      onPane(inputs, INPUT_PX.w, INPUT_PX.h, a.x, a.y, A);
      const b = workAnchors[l.line];
      onPane(work, WORK_PX.w, WORK_PX.h, b.x, b.y, B);
      if (s.view.tall) {
        out.set(-0.5, -0.2, 0.2);
        into.set(-0.9, 0.3, 0.2);
      } else {
        out.set(0.28, 0, 0.15);
        into.set(-0.28, 0, 0.15);
      }
      l.t.set(A, B, k, 0.85, l.key === "crit" ? (result.meets ? LIME : WINE) : AMBER, out, into);
    }

    // ---------- the check: the visitor's step ----------
    const kCheck = tw(p, 2.35, 2.8);
    apply(check.g, mix({ ...L.check, z: L.check.z - 0.8, s: 0.85 }, L.check, kCheck));
    lightPane(check, {
      fade: end,
      gain: p < 3.3 ? 1 : 0.15,
      opacity: seg(kCheck, 0, 0.3) * (1 - tw(p, 3.3, 3.7)),
      rim: result.meets ? LIME : WINE,
      rimK: 0.55 + Math.exp(-moved * 3) * 0.9,
      now,
      seed: 4,
    });

    // ---------- Out: the report forms as paper ----------
    const kPaper = tw(p, 3.25, 3.75);
    apply(paper, mix({ ...L.paper, z: L.paper.z - 0.6, s: 0.9 }, L.paper, kPaper));
    paper.visible = kPaper > 0.001;
    paperMat.uniforms.reveal.value = kPaper;
    // a little under full: the bloom off white paper greys its small type
    paperMat.uniforms.gain.value = (s.view.tall ? 0.7 : 0.8) * end;
    paperMat.uniforms.rimK.value = 0.18 + (1 - kPaper) * 1.4;
  };

  const C0 = new THREE.Vector3();
  const C1 = new THREE.Vector3();
  // The sounds: the check comes up at Working (a pass on the page's example: 15.4 under 20), and paper
  // as the report's page forms at Out. Moving the wall names its own (the overlay: slide, and ask when
  // the check turns wine).
  const sounds: SoundCue[] = [
    { at: 2.4, name: parallel(s2.width, s2.height, s2.separation, fire).meets ? "pass" : "ask" },
    { at: 3.25, name: "paper" },
  ];

  return {
    steps: STEPS,
    duration: DURATION,
    sounds,
    flight: FLIGHT,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
    },
    place,
    dispose: () => {},
    api: {
      wallRect: (r: Rect) => s.rectOf(wall.g, OWW, OWH, r),
      axis: () => {
        // a metre of separation moves your wall S along z: where that lands on the screen
        wall.g.updateMatrixWorld();
        C0.setFromMatrixPosition(wall.g.matrixWorld);
        C1.copy(C0).add(new THREE.Vector3(0, 0, S));
        C0.project(s.camera);
        C1.project(s.camera);
        return [((C1.x - C0.x) * s.view.width) / 2, (-(C1.y - C0.y) * s.view.height) / 2];
      },
      setSeparation: (x: number) => {
        const v = Math.round(clamp(x, range.min, range.max) / range.step) * range.step;
        if (Math.abs(v - c) > 1e-9) {
          c = Number(v.toFixed(2));
          moved = 0;
        }
      },
      meets: (x: number) => parallel(s2.width, s2.height, x, fire).meets,
    },
  };
}
