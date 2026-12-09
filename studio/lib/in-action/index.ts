// The /in-action page: live 3D scenes of the studio's real work. The page opens on a menu: the visitor
// picks a field in the navbar, sees that field's examples, and opens one. This file holds the page's
// own words, the list of scenes and the navbar's fields. Each scene's words and made-up data are in
// their own file beside this one (drawing.ts for "A marked-up drawing becomes a report"); the fields
// are in fields.ts. The shell (the navbar, the counter top left, the ticks, Next and Back, the fallback
// and the text version) reads everything from here. See docs/in-action.md, "Adding a scene".
import { drawingScene } from "./drawing";
import { emailScene } from "./email";
import { fields, type Field } from "./fields";
import { invoiceScene } from "./invoice";
import { calcScene } from "./calc";
import { labScene } from "./lab";
import { layoutScene } from "./layout";
import { reaiScene } from "./reai";

export { drawingDetail, drawingFields, fields, type Field, type Thing } from "./fields";

export const inActionPath = "/in-action";

/** One step of a scene. */
export type Stop = {
  id: string;
  /** A few plain words, shown on the stage as the step happens. The part before ":" is the counter's. */
  name: string;
  /** One sentence for the text version and for screen readers. */
  text: string;
  /** The stage's big line in three parts: before, the accent word, after. */
  say: [string, string, string];
  /** The small line under it: the real detail of the step. */
  detail: string;
  /** A list the text version shows under the step (a step's choices and what each shows). */
  list?: { name: string; items: string[] }[];
};

export type RecordingStep = { time: number; label: string };

/** A recording of a real tool, copied in from the recording worker's folder. */
export type Recording = {
  video: string;
  poster: string;
  /** The JSON of step labels, from the app's root (read at build time). */
  labels: string;
  mark: string;
  /** The scene's step (1 is its first) where the "Watch the real tool" button shows. */
  at: number;
};

/** What the shell needs to know about a scene. Its 3D and its presses are in components/in-action/scenes/. */
export type SceneInfo = {
  /** The folder of its 3D and its presses: components/in-action/scenes/<id>/. */
  id: string;
  /** The field it belongs to (an id in fields.ts): it shows as a press in that field. */
  field: string;
  /** The scene's one line (its press in the field, the text version's heading, the fallback's line). */
  line: string;
  /** Under the studio's mark, in small type, at every step of the scene. */
  tag: string;
  /** The tool the scene shows, in one plain sentence. */
  tool: string;
  steps: Stop[];
  /** Taken from the running scene with the words hidden: 1380 x 550 and 780 x 940. */
  still: { wide: string; tall: string; alt: string };
  recording?: Recording;
};

/** Every scene. Their order inside a field is their order here. */
export const scenes: SceneInfo[] = [emailScene, invoiceScene, drawingScene, layoutScene, calcScene, labScene, reaiScene];

/** The navbar: the fields with something to show, in the order of fields.ts. */
export const navFields: Field[] = fields.filter((f) => f.things?.length || scenes.some((s) => s.field === f.id));
/** The scenes of navbar field f, by their index in `scenes`. */
export const examplesOf = (f: number): number[] =>
  scenes.flatMap((s, i) => (s.field === navFields[f]?.id ? [i] : []));
/** The navbar field a scene belongs to. */
export const fieldOf = (i: number): number => navFields.findIndex((f) => f.id === scenes[i].field);

/** The menu before a field is picked. */
export const menu = {
  eyebrow: "In action",
  line: "Our tools at work, one step at a time.",
  say: ["Our tools at ", "work", ", one step at a time."] as [string, string, string],
  detail: "Pick a field to see its examples.",
  tag: "Sample data",
  /** Over the presses of a field's scenes. */
  examples: "Examples",
};

export const endCard = {
  line: "We build the systems. You make the calls.",
  say: ["We build the systems. You make the ", "calls", "."] as [string, string, string],
  button: "Tell us about your work",
  more: "More examples",
};

export const madeUpNote = "Sample data: every name, business, address, number, message and drawing here is made up.";

/** A field's film: a press after its examples that opens a film in the stage's player. One entry per
 * field that has one; `film` is the film's slug in lib/workflow-demo.ts, where the film itself, its
 * poster, its music credit and its page are. */
export const fieldFilms = [
  { field: "architectural", film: "architectural" },
  { field: "fire", film: "fire" },
].map((e) => ({
  ...e,
  line: "Watch one job, start to finish (3 min)",
  mark: "A short film, sample data with made-up names and values",
  page: "Open the film's page",
}));
export const fieldFilmOf = (field: string | undefined) => fieldFilms.find((e) => e.field === field);
