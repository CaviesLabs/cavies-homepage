// The /in-action page: live 3D scenes of the studio's real work, one after another.
// This file holds the page's own words and the list of scenes. Each scene's words and made-up data
// are in their own file beside this one (drawing.ts for "A marked-up drawing becomes a report").
// The shell (the counter top left, the ticks, Next and Back, the fallback and the text version)
// reads everything from `scenes`. See docs/in-action.md, "Adding a scene".
import { drawingScene } from "./drawing";
import { emailScene } from "./email";
import { invoiceScene } from "./invoice";
import { reaiScene } from "./reai";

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
  /** The scene's one line (the text version's heading, the fallback's line). */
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

/** The scenes in the order the visitor meets them. */
export const scenes: SceneInfo[] = [emailScene, invoiceScene, drawingScene, reaiScene];

/** Where each scene starts among the stops: stop 0 is the opening card, then every scene's steps, then
 * the end card. sceneStart[i] is the stop of scene i's first step. */
export const sceneStart: number[] = scenes.reduce<number[]>(
  (acc, s, i) => (acc.push(i === 0 ? 1 : acc[i - 1] + scenes[i - 1].steps.length), acc),
  [],
);
/** The last stop: the end card. */
export const endStop = 1 + scenes.reduce((n, s) => n + s.steps.length, 0);
/** The scene a stop belongs to and the step within it (1 is its first), or null for the cards. */
export function sceneAt(stop: number): { scene: number; step: number } | null {
  if (stop <= 0 || stop >= endStop) return null;
  for (let i = scenes.length - 1; i >= 0; i--)
    if (stop >= sceneStart[i]) return { scene: i, step: stop - sceneStart[i] + 1 };
  return null;
}

export const openingCard = {
  eyebrow: "In action",
  line: "Our tools at work, one step at a time.",
  say: ["Our tools at ", "work", ", one step at a time."] as [string, string, string],
  how: "Press Next, use the arrow keys or swipe. When it is your turn, you press.",
  /** With more than one scene, what the scenes are (with one, that scene's own tool sentence shows). */
  scenes: "Office work, start to finish: an email becomes a job, an invoice goes out, a drawing becomes a report, and customers get an answer.",
};

export const endCard = {
  line: "We build the systems. You make the calls.",
  say: ["We build the systems. You make the ", "calls", "."] as [string, string, string],
  button: "Tell us about your work",
};

export const madeUpNote = "Sample data: every name, business, address, number, message and drawing here is made up.";
