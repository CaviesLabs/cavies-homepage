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
import { reportScene } from "./report";
import { playableScene } from "./playable";
import { websiteScene } from "./website";
import { workflowFilmBySlug } from "../workflow-demo";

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
  /** A public page that says more about the real thing: in the fallback, under the steps. */
  link?: { label: string; href: string };
};

/** Every scene. Their order inside a field is their order here. */
export const scenes: SceneInfo[] = [
  emailScene,
  invoiceScene,
  reportScene,
  drawingScene,
  layoutScene,
  calcScene,
  labScene,
  reaiScene,
  websiteScene,
  playableScene,
];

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
  // "at a time" kept together, so a phone's two lines break after "step", not before "time."
  line: "Our work, one step at\u00a0a\u00a0time.",
  say: ["Our ", "work", ", one step at\u00a0a\u00a0time."] as [string, string, string],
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

/** The film "One press" (accepted by Meow, 9 Dec 2026; on the end card by his pick of 10 Dec; the version with the new mark accepted 14 Dec 2026): a press
 * on the end card opens it in the stage's player. The web copy of
 * output/brand-mark-2026-12/rollout/films/final/one-press-story-fur-r9-n1.mp4 (H.264 and AAC, 1280 x 720, fast start, 9,836,138 bytes, 66.4 s)
 * and a poster from its frame 570 at 19 s (its caption at the top, clear of the controls). Its music is its own, not the workflow films'. */
export const endFilm = {
  slug: "one-press",
  src: "/in-action/one-press.mp4",
  poster: "/in-action/one-press-poster.webp",
  width: 1280,
  height: 720,
  line: "Watch the film",
  length: "1:06",
  mark: "One press: a short film, sample data with made-up names and values",
  music: {
    credit: 'Music: "Stylin\'" by JMHBM.',
    licence: "Creative Commons Attribution 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
};

export const madeUpNote = "Sample data: every name, business, address, number, message and drawing here is made up. The game is our own demo.";

/** A film's length on its press, to the nearest half minute ("3 min", "1.5 min"), from its own entry. */
const filmMinutes = (seconds: number) => `${Math.max(1, Math.round(seconds / 30)) / 2} min`;

/** A field's films: a press for each after its examples, each opening its film in the stage's player.
 * A field may have more than one, in this order; `film` is the film's slug in lib/workflow-demo.ts,
 * where the film itself, its poster, its length, its music credit and its page are. `job` says which job
 * it is when a field has more than one. */
export const fieldFilms = [
  { field: "architectural", film: "architectural" },
  { field: "access", film: "access" },
  { field: "fire", film: "fire" },
  { field: "fire", film: "fire-services", job: "one fire services job" },
  { field: "office", film: "office" },
].map(({ job, ...e }) => {
  const seconds = workflowFilmBySlug(e.film)?.seconds ?? 0;
  return {
    ...e,
    line: `Watch ${job ?? "one job"}, start to finish (${filmMinutes(seconds)})`,
    mark: "A short film, sample data with made-up names and values",
    page: "Open the film's page",
  };
});
export type FieldFilm = (typeof fieldFilms)[number];
export const fieldFilmsOf = (field: string | undefined) => fieldFilms.filter((e) => e.field === field);
