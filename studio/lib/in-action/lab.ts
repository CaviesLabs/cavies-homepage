// Scene "Draw a floor. Watch the fire run": its words. The tool is real: Emberline's model lab
// (emberline.cavies.studio/model/), on its own sample floor, a made-up office. Every figure on the Out line
// is the lab's own, made by scripts/lab-sample.mjs from the lab's files and engines (lab-out.json), and
// the smoke and the people are its stored FDS run and its evacuation model, not effects.
import out from "./lab-out.json";
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "Draw a floor. Watch the fire run.";

export type FireId = "FS1" | "FS2";
export type Figures = (typeof out.figures)["FS1"];
export const figures = out.figures as Record<FireId, Figures>;
export const checkNames = out.checks;
export const fireIds: FireId[] = ["FS1", "FS2"];

const s = (v: number) => `${Math.round(v)}`;
const line = (id: FireId) => {
  const f = figures[id];
  return `${id} (${f.label}${f.sensitivity ? `, ${f.closed.join(", ")} closed` : ", every exit open"}): detection ${s(f.detection)} s, pre-movement ${s(f.premovement)} s and travel ${s(f.travel)} s make RSET ${f.rset} s, against ASET ${f.aset} s (visibility at ${f.asetAt.point} reaches ${f.asetAt.limit} m). RSET is ${-f.gap} s after ASET.`;
};

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: a drawn floor",
    text: "The model lab's sample floor, a made-up office 24 by 16 m, drawn on a 0.2 m grid: walls, doors, desks and eight measuring points.",
    say: ["A ", "floor", ", drawn on a grid."],
    detail: "The lab's own sample: a made-up office, 24 by 16 m, with its walls, doors, desks and eight measuring points.",
  },
  {
    id: "fire",
    name: "Your step: place the fire",
    text: `Two places for the fire are marked: FS1, ${figures.FS1.label.toLowerCase()}, and FS2, ${figures.FS2.label.toLowerCase()}. Each has a real run behind it. You place one.`,
    say: ["Place the ", "fire", "."],
    detail: "Two places, because each has a real fire run behind it. Pick one.",
    list: [{ name: "The two fires", items: fireIds.map((id) => `${id}: ${figures[id].label}`) }],
  },
  {
    id: "checked",
    name: "Checked: eight checks",
    text: `The lab's eight checks run on the floor: ${checkNames.join(", ")}. All pass. Then the input file is written. It is for FDS, NIST's free fire solver, and FDS does not run in a browser.`,
    say: ["Eight checks, then the ", "file", "."],
    detail: "The file is for FDS, NIST's free fire solver. FDS does not run in a browser.",
  },
  {
    id: "run",
    name: "The run: smoke and people",
    text: `The room rises in 3D. A slice 2 m above the floor is coloured by the visibility in the stored run of the fire you placed, cell by cell, with the run's own clock, played fast: clear where the air is clear, amber as the smoke thickens, wine under the lab's example limit of ${figures.FS1.asetAt.limit} m. The fire's place glows. People leave by the lab's evacuation model. The point that sets the time available is marked when its visibility crosses the limit: for FS1, ${figures.FS1.asetAt.point} at ${figures.FS1.aset} s. It is a real FDS run of a made-up office, made on the studio's PC and played back.`,
    say: ["Watch the fire ", "run", "."],
    detail: `The colour is visibility at 2 m in a real FDS run of a made-up office: wine under the lab's example limit, ${figures.FS1.asetAt.limit} m. The people are the lab's evacuation model.`,
  },
  {
    id: "out",
    name: "Out: time against time",
    text: `The time available against the time needed, as the lab draws it. ${line("FS1")} ${line("FS2")} These are the lab's example inputs, not recommendations.`,
    say: ["Time available against time ", "needed", "."],
    detail: "Example inputs, not recommendations: the limits, the detector, the pre-movement time and the margin are the engineer's inputs.",
  },
];

/** The visitor's step: the two fires' words. */
export const place = {
  at: 2,
  held: "Place the fire first: FS1 or FS2.",
  picked: (id: FireId) => `${id} placed: ${figures[id].label}. Its run is on its way.`,
};

export const labScene: SceneInfo = {
  id: "lab",
  field: "fire",
  line: sceneLine,
  tag: "Emberline lab, sample office",
  tool: "Shown: Emberline's model lab, free in a browser, on its own made-up sample office, with two stored FDS runs.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/lab-still-wide.webp",
    tall: "/in-action/lab-still-tall.webp",
    alt: "The scene's last step: the time needed set against the time available, as the model lab draws it, for the fire placed.",
  },
  recording: {
    video: "/in-action/lab-how-it-works.mp4",
    poster: "/in-action/lab-how-it-works-poster.webp",
    labels: "public/in-action/lab-how-it-works.json",
    mark: "Recording of the real tool, its sample office",
    at: 5,
  },
};
