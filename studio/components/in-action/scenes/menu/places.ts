// Where the menu's frames and the scenes sit in the world. No three.js here: the shell reads it too.
// The menu's plan lies at the origin. Each kind of work that is not drawings has a frame of its own in
// the menu, far enough away that the fog hides the plan from it. Every scene sits on a line further
// back, in the order of the navbar, so no two are ever in one frame; a scene's field's frame (or the
// plan) is in front of it, and the camera flies in from there.
import { navFields, scenes } from "@/lib/in-action";

/** How far apart the scenes sit along their line, and how far behind the menu. */
const GAP = 70;
const BACK = -90;

/** The scenes in the navbar's order: a scene's place on the line. */
const ranked = scenes
  .map((s, i) => ({ i, f: navFields.findIndex((x) => x.id === s.field) }))
  .sort((a, b) => a.f - b.f || a.i - b.i)
  .map((x) => x.i);

/** Scene i's place in the world. */
export function sceneOrigin(i: number): [number, number, number] {
  return [ranked.indexOf(i) * GAP, 0, BACK];
}

/** The centre of navbar field f's frame in the menu: the plan for a drawing field, else in front of
 * the field's scenes. */
export function fieldOrigin(f: number): [number, number, number] {
  const field = navFields[f];
  if (!field || field.things) return [0, 0, 0];
  const own = scenes.flatMap((s, i) => (s.field === field.id ? [sceneOrigin(i)[0]] : []));
  const x = own.reduce((a, b) => a + b, 0) / Math.max(1, own.length);
  // never on the plan: at least a fog's depth from it
  return [Math.max(x, 60), 0, 0];
}
