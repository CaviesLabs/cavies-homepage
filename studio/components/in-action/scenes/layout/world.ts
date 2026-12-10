// Scene "A plan becomes a services layout": its 3D. A scene module (see docs/in-action.md). Its own p runs
// from 0 (before its first step) to 6 (after its last); steps 1 to 5. The visitor's state is their answer
// to the question (move the head, or keep it with a note).
//
// The world: one sheet, a large pane of dark glass, on which the open office of the menu's plan is redrawn
// in grey at 1:50 in a title block. Placed, the heads are drawn on it one after another, each with its tag
// and two setting-out dimensions, and the camera comes close on S-06. Checked, every distance is drawn as a
// dimension with a lime tick, and S-06's distance to the east wall turns wine. Your step, the camera stays
// close on S-06 while the visitor answers. Out, the set forms as paper: the layout in front, large; the
// legend and details, the notes and the measured source plan behind it.
import * as THREE from "three";
import { followed, heads, movedTo } from "@/lib/in-action/layout";
import { glowPaperMaterial } from "../../fx";
import { rrPlane, tw } from "../../kit";
import type { Shared, Shot, SoundCue, Subject, World } from "../../types";
import { AMBER, E, LIME, P, WINE, apply, ending, floor, glassPane, lerp, lightPane, mix, seg, type Pose } from "../common";
import {
  CROP,
  CROP_PX,
  INSET_PX,
  PAPER_PX,
  SHEET_PX,
  drawInset,
  drawLayoutPaper,
  drawLegendPaper,
  drawMeasuredPaper,
  drawNotesPaper,
  checkFails,
  drawSheet,
  sheetKey,
  type SheetState,
} from "./textures";

const STEPS = 5; // in, placed, checked, your step, out
const DURATION = [0, 2.6, 4.0, 3.6, 2.6, 2.8, 2.4];
const FLIGHT: [number, number][] = [
  [0, 1],
  [0, 0.8],
  [0, 0.45],
  [0, 0.5],
  [0, 0.6],
  [0, 0.6],
  [0, 0.9],
];
export const ASK = 4;

export type LayoutApi = {
  /** The visitor's answer: move the head, or keep it with a note. */
  answer: (a: SheetState["answer"]) => void;
};

/** The sheet: 2200 px across, 5.5 m in the world. */
const SW = 5.5;
const SH = SW * (SHEET_PX.h / SHEET_PX.w);
const PPM = SHEET_PX.w / SW; // canvas px a metre of the world
const PW = 3.0;
const PH = PW * (PAPER_PX.h / PAPER_PX.w);
const SHEET = P(0, SH / 2 + 0.25, 0);
/** On a phone, at Your step: S-06 and its checks as a pane of their own, in front of the sheet (a crop of
 * the whole sheet left its title block under the question). */
const IW = 2.4;
const IH = IW * (INSET_PX.h / INSET_PX.w);
const INSET_AT = P(0, 2.1, 1.0, 0);
/** On a phone, from In to Checked: the sheet's east end as a pane of its own, lying where that part of the
 * sheet lies, so no word is cut by the phone's edge (the whole sheet is wider than the phone). */
const CROPW = CROP_PX.w / PPM;
const CROPH = CROP_PX.h / PPM;
const CROP_AT = P(SHEET.x + ((CROP[0] + CROP[2]) / 2 / SHEET_PX.w - 0.5) * SW, SHEET.y + (0.5 - (CROP[1] + CROP[3]) / 2 / SHEET_PX.h) * SH, SHEET.z + 0.002, 0);

/** The whole sheet, in canvas px, as the laptop's shots frame it: the pane to its rim, so the rim keeps
 * its 24 px above the words (the drawn part alone left it about 10 px). */
const WHOLE: [number, number, number, number] = [0, 0, SHEET_PX.w, SHEET_PX.h];
/** A drawing in focus: square on (the sheet and the papers stand upright, facing +z), placed by the stage. */
const SQUARE: Partial<Shot> = { yaw: 0, pitch: 0, flat: true };
const FLAT: Shot["rect"] = [0, 0, 1, 1];
/** A part of the sheet, in canvas px, as a rectangle on the sheet's pane (its centre and size, in metres). */
const partOf = ([x0, y0, x1, y1]: [number, number, number, number]) => ({
  x: ((x0 + x1) / 2 / SHEET_PX.w - 0.5) * SW,
  y: (0.5 - (y0 + y1) / 2 / SHEET_PX.h) * SH,
  w: (x1 - x0) / PPM,
  h: (y1 - y0) / PPM,
});
/** A shot on a part of the sheet, given in canvas px: [x0, y0, x1, y1]. */
function onSheet(part: [number, number, number, number], rect: Shot["rect"], o: Partial<Shot> = {}): Shot {
  const [x0, y0, x1, y1] = part;
  const cx = ((x0 + x1) / 2 / SHEET_PX.w - 0.5) * SW;
  const cy = (0.5 - (y0 + y1) / 2 / SHEET_PX.h) * SH;
  return {
    at: [SHEET.x + cx, SHEET.y + cy, SHEET.z],
    yaw: 0.1,
    pitch: 0.06,
    fit: [(x1 - x0) / PPM, (y1 - y0) / PPM],
    rect,
    ap: 0.03,
    dim: 1,
    ...o,
  };
}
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
  // the set at Out: the layout in front, the other three behind it, fanned
  if (!tall) {
    const front = P(0.6, 1.9, 1.6, 0);
    const back = [P(-1.9, 2.1, 0.2, 0.3, 0.8), P(-0.2, 2.5, -0.3, 0.05, 0.8), P(2.6, 2.2, 0.0, -0.3, 0.8)];
    return {
      front,
      back,
      shots: [
        { at: [0, 1.6, 0], yaw: 0.35, pitch: 0.2, fit: [9, 5], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
        // In to Your step: the whole sheet, square on, still and in the middle above the words (engine.ts,
        // `flat`); it moves only as the words under it change height between steps
        onSheet(WHOLE, FLAT, { ap: 0.02, ...SQUARE }),
        onSheet(WHOLE, FLAT, SQUARE),
        onSheet(WHOLE, FLAT, SQUARE),
        onSheet(WHOLE, FLAT, SQUARE),
        // Out: the layout, a drawing being read, square on in the middle; the back sheets wholly out of
        // focus (the lens's most blur), so no word on them is half read
        on(front, PW, PH, FLAT, { ap: 0.1, ...SQUARE }),
        { at: [0.3, 1.8, 0.4], yaw: -0.2, pitch: 0.28, fit: [10, 5.5], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
      ] as Shot[],
    };
  }
  const front = P(0, 2.0, 1.6, 0);
  const back = [P(-1.0, 3.1, 0.1, 0.25, 0.7), P(0.2, 3.5, -0.4, 0, 0.7), P(1.2, 3.0, 0.0, -0.25, 0.7)];
  return {
    front,
    back,
    shots: [
      { at: [0, 1.6, 0], yaw: 0.25, pitch: 0.2, fit: [5, 9], rect: [0, 0, 1, 1], ap: 0.02, dim: 0.6 },
      // In, Placed and Checked: the sheet's east end with the whole title block, as its own pane (CROP)
      onSheet(CROP, FLAT, { ap: 0.02, ...SQUARE }),
      onSheet(CROP, FLAT, SQUARE),
      onSheet(CROP, FLAT, SQUARE),
      // the question's card is tall on a phone: the inset stays above it
      on(INSET_AT, IW, IH, FLAT, { ap: 0.02, ...SQUARE }),
      on(front, PW, PH, FLAT, { ap: 0.1, ...SQUARE }),
      { at: [0, 1.8, 0.4], yaw: -0.2, pitch: 0.28, fit: [6, 10], rect: [0, 0, 1, 1], ap: 0.03, dim: 0.55, arc: 0.8 },
    ] as Shot[],
  };
}
type Layout = ReturnType<typeof layout>;

export function createWorld(s: Shared): World<LayoutApi> {
  const ground = floor(s);
  const tex = s.tex;
  let L: Layout = layout(s.view.tall);

  let answer: SheetState["answer"] = "none";
  let s6x = heads[followed].x;
  let answered = 0; // seconds since the answer

  // ---------- the sheet ----------
  const st: SheetState = { placed: 0, setOut: true, checked: 0, answer, s6x };
  let drawnKey = sheetKey(st);
  const sheetTex = tex(SHEET_PX.w, SHEET_PX.h, drawSheet({ ...st }));
  const sheet = glassPane(s, sheetTex, SW, SH, 0.04);
  const insetTex = tex(INSET_PX.w, INSET_PX.h, drawInset({ ...st }));
  const insetPane = glassPane(s, insetTex, IW, IH, 0.05);
  const cropTex = tex(CROP_PX.w, CROP_PX.h, drawInset({ ...st }, CROP));
  const cropPane = glassPane(s, cropTex, CROPW, CROPH, 0.04);

  // ---------- Out: the set as paper ----------
  const paper = (draw: Parameters<Shared["tex"]>[2]) => {
    const t = tex(PAPER_PX.w, PAPER_PX.h, draw);
    const m = glowPaperMaterial(t, PW, PH);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(rrPlane(PW, PH, 0.03), m));
    s.root.add(g);
    return { g, m, t };
  };
  const layoutPaper = paper(drawLayoutPaper(s6x, answer));
  const backPapers = [paper(drawLegendPaper), paper(drawNotesPaper(answer)), paper(drawMeasuredPaper)];
  let papersFor = "none";

  const place = (p: number, dt: number) => {
    const now = s.view.now;
    answered += dt;
    const end = ending(p, STEPS);
    ground.place(lerp(0.5, 0.9, tw(p, 0, 0.8)) * lerp(1, 0.5, 1 - end));

    // S-06 slides when moved, a beat after the press so the press reads first
    const target = answer === "move" ? movedTo : heads[followed].x;
    if (answered > 0.25) s6x = Math.abs(target - s6x) < 0.005 ? target : lerp(s6x, target, 1 - Math.exp(-dt * 6));

    // ---------- the sheet's state for this p ----------
    st.placed = p < 1.15 ? 0 : Math.min(heads.length, Math.floor(((p - 1.15) / 0.6) * heads.length * 2) / 2);
    st.setOut = p < 2.1;
    st.checked = p < 2.15 ? 0 : Math.round(seg(p, 2.15, 2.8) * 30) / 30;
    st.answer = answer;
    st.s6x = Number(s6x.toFixed(2));
    const key = sheetKey(st);
    if (key !== drawnKey) {
      drawnKey = key;
      sheetTex.redraw(drawSheet({ ...st }));
      if (s.view.tall) {
        insetTex.redraw(drawInset({ ...st }));
        cropTex.redraw(drawInset({ ...st }, CROP));
      }
    }

    // ---------- the sheet: In to Your step ----------
    const kIn = tw(p, 0.1, 0.7, E.out);
    apply(sheet.g, mix({ ...SHEET, y: SHEET.y - 0.6, z: SHEET.z - 1.2, s: 0.9 }, SHEET, kIn));
    const failing = answer === "none" && p > 2.75 && p < 4.2;
    // on a phone the inset takes the sheet's place at Your step
    const kInset = s.view.tall ? tw(p, 3.45, 3.85) * (1 - tw(p, 4.15, 4.45)) : 0;
    apply(insetPane.g, mix({ ...INSET_AT, z: INSET_AT.z - 0.8, s: 0.85 }, INSET_AT, kInset));
    lightPane(insetPane, {
      fade: end,
      gain: end,
      opacity: kInset,
      rim: failing ? WINE : answer === "move" ? LIME : AMBER,
      rimK: 0.4 + (failing ? 0.3 : 0) + Math.exp(-answered * 3) * 0.8,
      now,
      seed: 2,
    });
    // on a phone the crop stands in for the whole sheet until the inset takes over
    const tall = s.view.tall;
    apply(cropPane.g, mix({ ...CROP_AT, y: CROP_AT.y - 0.6, z: CROP_AT.z - 1.2, s: 0.9 }, CROP_AT, kIn));
    lightPane(cropPane, {
      fade: end,
      gain: (p < 4.3 ? 1 : 0.18) * end,
      opacity: tall ? seg(p, 0.05, 0.35) * (1 - kInset) : 0,
      rim: failing ? WINE : p > 2.8 && answer === "move" ? LIME : AMBER,
      rimK: 0.4 + (failing ? 0.3 : 0) + Math.exp(-answered * 3) * 0.8,
      now,
      seed: 3,
    });
    // at Out the sheet goes: behind the layout paper its lime ticks, blurred, ran on below the paper as a
    // green band behind the big line
    lightPane(sheet, {
      fade: end,
      gain: (p < 4.3 ? 1 : 0.18) * end,
      opacity: tall ? 0 : seg(p, 0.05, 0.35) * (1 - kInset) * (1 - tw(p, 4.3, 4.8)),
      rim: failing ? WINE : p > 2.8 && answer === "move" ? LIME : AMBER,
      rimK: 0.4 + (failing ? 0.3 : 0) + Math.exp(-answered * 3) * 0.8,
      now,
      seed: 1,
    });

    // ---------- Out: the papers ----------
    const want = `${answer}|${(answer === "move" ? movedTo : heads[followed].x).toFixed(2)}`;
    if (p > 3.9 && want !== papersFor) {
      papersFor = want;
      layoutPaper.t.redraw(drawLayoutPaper(answer === "move" ? movedTo : heads[followed].x, answer));
      backPapers[1].t.redraw(drawNotesPaper(answer));
    }
    const kOut = tw(p, 4.2, 4.8);
    apply(layoutPaper.g, mix({ ...L.front, y: L.front.y - 0.5, z: L.front.z - 1.0, s: 0.85 }, L.front, kOut));
    layoutPaper.g.visible = kOut > 0.001;
    layoutPaper.m.uniforms.reveal.value = kOut;
    // a little under full: the bloom off white paper greys its small type
    layoutPaper.m.uniforms.gain.value = 0.8 * end;
    layoutPaper.m.uniforms.rimK.value = 0.18 + (1 - kOut) * 1.4;
    backPapers.forEach((bp, i) => {
      const k = tw(p, 4.3 + i * 0.08, 4.9 + i * 0.08);
      const to = L.back[i];
      apply(bp.g, mix({ ...to, y: to.y - 0.4, z: to.z - 0.8, s: to.s * 0.85 }, to, k));
      bp.g.visible = k > 0.001;
      bp.m.uniforms.reveal.value = k;
      // behind the layout: lit low, so the layout is the one subject
      bp.m.uniforms.gain.value = 0.42 * end;
      bp.m.uniforms.rimK.value = 0.12 + (1 - k) * 1.2;
    });
  };

  // The sounds: a pass for each tick as the checks are drawn (st.checked above), an ask for the one that
  // fails, and paper as the drawing set forms at Out.
  const fails = checkFails(heads[followed].x);
  const sounds: SoundCue[] = fails.map((bad, i) => ({ at: 2.15 + (0.65 * (i + 0.5)) / fails.length, name: bad ? "ask" : "pass" }));
  sounds.push({ at: 4.2, name: "paper" });

  return {
    steps: STEPS,
    duration: DURATION,
    flight: FLIGHT,
    sounds,
    shots: (tall) => (tall === s.view.tall ? L.shots : layout(tall).shots),
    resize: () => {
      L = layout(s.view.tall);
      // the phone's crop and inset are drawn only on a phone: draw them again on the next frame
      drawnKey = "";
    },
    place,
    dispose: () => {},
    // the drawing in focus: the sheet (on a phone its east end, then the inset), and the layout at Out
    subject: (stop): Subject | null => {
      const tall = s.view.tall;
      if (stop === 5) return { o: layoutPaper.g, x: 0, y: 0, w: PW, h: PH };
      if (stop < 1 || stop > 4) return null;
      if (!tall) return { o: sheet.g, ...partOf(WHOLE) };
      if (stop === ASK) return { o: insetPane.g, x: 0, y: 0, w: IW, h: IH };
      return { o: cropPane.g, x: 0, y: 0, w: CROPW, h: CROPH };
    },
    api: {
      answer: (a) => {
        if (a !== answer) {
          answer = a;
          answered = 0;
        }
      },
    },
  };
}
