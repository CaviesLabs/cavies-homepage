// Scene "A plan becomes a services layout": its words and its made-up data. A sprinkler layout drawn by
// code on the page's own made-up building (the open office of the menu's level 1 plan). The designer's
// firm, the project and every drawing number are made up. The rule is a sample rule, not a standard's.
// No tool is named.
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "A plan becomes a services layout.";

/** The made-up designer, project and drawings. */
export const project = {
  firm: "Pellbrook Design",
  name: "Penmoor Street offices",
  sheet: "Level 1, open office",
  plan: "PD-110",
  rev: "C",
  scale: "1:50",
};
/** The services set it becomes: three sheets and the second file of measurements. */
export const sheets = [
  { no: "FS-201", title: "Sprinkler layout" },
  { no: "FS-202", title: "Legend and typical details" },
  { no: "FS-203", title: "Notes" },
];
export const measured = { no: "PD-110 rev C, measured", title: "Source plan, measured" };

/** The sample rule. Not a standard's: the scene says so. */
export const rule = { spacing: 4.6, wall: 2.3 };
export const ruleText = `Sample rule: heads no more than ${rule.spacing} m apart and no more than ${rule.wall} m from a wall.`;

/** The open office, inside faces, in metres from its north-west corner (x east, y south). */
export const room = { name: "Open office", w: 8.88, d: 3.4 };
/** The heads, placed by code in two rows. S-06 is the one followed: too far from the east wall. */
export const heads = [
  { id: "S-01", x: 1.5, y: 0.9 },
  { id: "S-02", x: 4.4, y: 0.9 },
  { id: "S-03", x: 7.3, y: 0.9 },
  { id: "S-04", x: 1.5, y: 2.5 },
  { id: "S-05", x: 4.4, y: 2.5 },
  { id: "S-06", x: 6.5, y: 2.5 },
];
export const followed = 5;
/** Where "Move the head" puts S-06: in line with S-03. */
export const movedTo = 7.3;

const toEast = room.w - heads[followed].x;
const m2 = (v: number) => v.toFixed(2);

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: the designer's plan",
    text: `A designer's plan comes in: ${project.firm}'s ${project.sheet} for ${project.name}, drawing ${project.plan} revision ${project.rev}. It is redrawn in grey at its own scale, ${project.scale}, inside a title block. All of it is made up.`,
    say: ["A designer's ", "plan", " comes in."],
    detail: `Redrawn in grey at its own scale, ${project.scale}, in a title block. The firm, the project and the plan are made up.`,
  },
  {
    id: "placed",
    name: "Placed: heads by code",
    text: `Code places six sprinkler heads in the open office, one after another. Each gets a tag, S-01 to S-06, and two setting-out dimensions in metres: to the nearest walls, or along its row from the head before it. S-06 is ${m2(toEast)} m from the east wall and ${m2(room.d - heads[followed].y)} m from the south wall.`,
    say: ["Each head gets a ", "tag", " and two dimensions."],
    detail: "Placed by code, one after another, each set out in metres from a wall or the head before it.",
  },
  {
    id: "checked",
    name: "Checked: against the rule",
    text: `Every distance is checked against a sample rule: heads no more than ${rule.spacing} m apart and no more than ${rule.wall} m from a wall. Every check passes but one: S-06 is ${m2(toEast)} m from the east wall. The code does not move it. It becomes a question.`,
    say: ["One head fails. It becomes a ", "question", "."],
    detail: ruleText,
  },
  {
    id: "answer",
    name: "Your step: answer the question",
    text: `The question: S-06 is ${m2(toEast)} m from the east wall, and the sample rule allows ${rule.wall} m. Move the head, and it moves in line with S-03, ${m2(room.w - movedTo)} m from the wall, and its check passes. Or keep it, and a note for the engineer is written on the drawing. Nothing is issued before an answer.`,
    say: ["Answer the ", "question", "."],
    detail: "Either answer lets you go on. Nothing is issued before it.",
    list: [{ name: "The two answers", items: ["Move the head: it moves, its dimensions rewrite and its check passes.", "Keep it and note why: it stays, and a note for the engineer is written on the drawing."] }],
  },
  {
    id: "out",
    name: "Out: the drawing set",
    text: `The drawing set as paper: ${sheets.map((s) => `${s.no}, ${s.title.toLowerCase()}`).join("; ")}. And a second file: the source plan with each measured length and area as a measurement, for checking. The marks stay editable in the engineer's own PDF tool, and the engineer reviews and issues.`,
    say: ["Three sheets and the ", "measurements", "."],
    detail: "The marks stay editable in the engineer's own PDF tool. The engineer reviews and issues.",
  },
];

/** The visitor's step: the card's words. */
export const question = {
  at: 4,
  title: "S-06 is too far from the wall",
  body: `Measured ${m2(toEast)} m from the east wall. The sample rule allows ${rule.wall} m.`,
  move: "Move the head",
  moveNote: `In line with S-03, ${m2(room.w - movedTo)} m from the wall`,
  keep: "Keep it and note why",
  keepNote: "A note for the engineer goes on the drawing",
  held: "Answer the question first: move the head, or keep it and note why.",
  moved: `S-06 moved: ${m2(room.w - movedTo)} m from the east wall. Its check passes.`,
  kept: "S-06 kept. A note for the engineer is on the drawing.",
  note: `N1: S-06 kept ${m2(toEast)} m from the east wall, over the sample rule's ${rule.wall} m. For the engineer to confirm.`,
};

export const layoutScene: SceneInfo = {
  id: "layout",
  field: "fire",
  line: sceneLine,
  tag: "Drawing by code, made-up plan, sample rule",
  tool: "Shown: a sprinkler layout drawn by code on a made-up plan, checked against a sample rule.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/layout-still-wide.webp",
    tall: "/in-action/layout-still-tall.webp",
    alt: "The scene's last step: the sprinkler layout as a sheet of paper, with the legend, the notes and the measured plan behind it.",
  },
};
