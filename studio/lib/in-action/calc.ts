// Scene "Every number shows its working": its words and its data. The tool is real: Emberline's public
// calculator for radiant heat between two parallel walls (emberline.cavies.studio/radiation-parallel/).
// Every input here is the calculator page's own example (its opening S2, and S1 beside it in the report),
// and every number is worked out by the port of its engine in ./radiation.ts, in the visitor's browser.
// Nothing is made up but the walls' look.
import type { SceneInfo, Stop } from "./index";
import { parallel, type Fire } from "./radiation";

export const sceneLine = "Every number shows its working.";

/** The calculator page's example fire and criterion (web/site/radiation-parallel/index.html). */
export const fire: Fire = { temperatureC: 860, emissivity: 0.9, criterion: 20 };
/** The page's example openings. The scene follows S2, the governing one; S1 is in the report's table. */
export const s1 = { ref: "S1", description: "Existing neighbouring window", width: 2.2, height: 1.0, separation: 4.56 };
export const s2 = { ref: "S2", description: "Notional future opening", width: 3.5, height: 1.1, separation: 2.16 };
/** The sill of the opening, for the heat map (the page's own example value). */
export const sill = 0.9;
/** Where the visitor may move your wall, in metres. */
export const range = { min: 1.0, max: 4.5, step: 0.01 };

const first = parallel(s2.width, s2.height, s2.separation, fire);
const r1 = (v: number) => v.toFixed(1);
const r2 = (v: number) => v.toFixed(2);

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: an opening and your wall",
    text: `An opening ${s2.width} m wide and ${s2.height} m high at ${fire.temperatureC} °C, emissivity ${fire.emissivity}, faces your wall ${s2.separation} m away. The criterion is ${fire.criterion} kW/m². These are the calculator page's own example values.`,
    say: ["An opening, your wall, and the ", "separation", "."],
    detail: `The calculator page's own example: ${s2.width} m by ${s2.height} m at ${fire.temperatureC} °C, emissivity ${fire.emissivity}, ${s2.separation} m away. The criterion is ${fire.criterion} kW/m².`,
  },
  {
    id: "working",
    name: "Working: step by step",
    text: `The working, in the tool's order: the absolute temperature, the emitted flux, the ratios X and Y, the view factor for a quarter and for the whole opening, the flux your wall receives (${r1(first.flux)} kW/m²), the check against ${fire.criterion} kW/m², and the separation at which the flux equals it (${r2(first.separationForCriterionRounded ?? 0)} m).`,
    say: ["Every number shows its ", "working", "."],
    detail: "In the tool's own order and formulas. Each line is tied to the figures it used.",
  },
  {
    id: "move",
    name: "Your step: move the wall",
    text: `Move your wall nearer or further, by dragging it or with the slider. The heat map and every line of the working follow. Nearer than ${r2(first.separationForCriterionRounded ?? 0)} m, the flux is over ${fire.criterion} kW/m² and the check turns red.`,
    say: ["Move the ", "wall", ". The working follows."],
    detail: "Drag your wall, or use the slider under it. The sums run in your browser and nothing is sent.",
  },
  {
    id: "out",
    name: "Out: a table and a sentence",
    text: "The result as the calculator gives it for a report: a table of the openings and one sentence, with the working beside it. A result does not by itself establish compliance: the engineer responsible for the design must review the inputs, the method and the results.",
    say: ["A table and a sentence for the ", "report", "."],
    detail: "A result does not by itself establish compliance: the engineer must review the inputs, the method and the results.",
  },
];

/** The visitor's step: the slider's words. */
export const move = {
  at: 3,
  label: "Separation c, your wall from the opening",
  held: "Move the wall first: drag it, or use the slider.",
  moved: "The working follows the wall.",
  drag: "Drag your wall nearer or further",
};

export const calcScene: SceneInfo = {
  id: "calc",
  field: "fire",
  line: sceneLine,
  tag: "Emberline, example values",
  tool: "Shown: Emberline's free calculator for radiant heat from an opening facing a wall, with the calculator page's own example values.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/calc-still-wide.webp",
    tall: "/in-action/calc-still-tall.webp",
    alt: "The scene's last step: the calculator's table and sentence for a report, with the working beside it.",
  },
  recording: {
    video: "/in-action/calc-how-it-works.mp4",
    poster: "/in-action/calc-how-it-works-poster.webp",
    labels: "public/in-action/calc-how-it-works.json",
    mark: "Recording of the real tool, its example values",
    at: 4,
  },
};
