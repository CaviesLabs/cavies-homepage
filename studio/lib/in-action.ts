// The /in-action page: live 3D scenes of the studio's real work, one scene for this round.
// Every name, number and drawing here is made up. The scene follows the real steps of
// Emberline's opening review pilot (its README, "First workflow"), on made-up data.

export const inActionPath = "/in-action";

export const sceneLine = "A marked-up drawing becomes a report.";

/** The stepper's stops: the opening card, the scene's five steps, the end card. */
export type Stop = {
  id: string;
  /** A few plain words, shown on the stage as the step happens. */
  name: string;
  /** One sentence for the text version and for screen readers. */
  text: string;
  /** The stage's big line in three parts: before, the accent word, after. */
  say: [string, string, string];
  /** The small line under it: the real detail of the step. */
  detail: string;
};

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: a marked-up drawing and its export",
    text: "A drawing sheet with four openings. Each width, height and distance to the boundary is marked on it with a PDF markup tool, and the export of those measurements sits beside it.",
    say: ["A marked-up ", "drawing", " comes in."],
    detail: "Each width, height and distance to the boundary is a PDF markup, exported to a CSV with it.",
  },
  {
    id: "read",
    name: "Read: four openings",
    text: "The four openings lift off the sheet as cards. Each card carries the crop the tool matched from the PDF markup, its ID, its width, its height, its distance to the boundary and its unit.",
    say: ["The tool reads each ", "opening", " off its markups."],
    detail: "Four openings, three numbers each, every one matched from its PDF annotation.",
  },
  {
    id: "check",
    name: "Check: role, units, duplicates, missing values",
    text: "Each card is checked. Three pass. The fourth has no valid height in the export, so it is stopped and cannot be approved.",
    say: ["Then it checks every ", "number", "."],
    detail: "Role, units, duplicates and values. EL-004 has no valid height, so it is stopped.",
  },
  {
    id: "approve",
    name: "Your step: approve each complete opening",
    text: "The reviewer, Dana Whitlock, approves each complete opening: the measurements, sources and scale checked, and the crop shows the right opening. Nothing goes on until they do, and any change clears an approval.",
    say: ["Nothing goes on until ", "you", " approve it."],
    detail: "One press confirms the measurements, sources and scale, and that the crop shows the right opening.",
  },
  {
    id: "out",
    name: "Out: a draft report, a register and a record",
    text: "The approved openings become a draft package: a report with their crops, a register of the measurements and a record of what was done. It is marked as a draft that requires engineering verification, and it has no calculated results.",
    say: ["Only what you approved goes in the ", "draft", "."],
    detail: "A report, a register and a record of what was done. A draft that requires engineering verification.",
  },
];

export const openingCard = {
  eyebrow: "In action",
  line: "Our tools at work, one step at a time.",
  say: ["Our tools at ", "work", ", one step at a time."] as [string, string, string],
  how: "Press Next, use the arrow keys or swipe. When it is your turn, you press.",
};

export const endCard = {
  line: "We build the systems. You make the calls.",
  say: ["We build the systems. You make the ", "calls", "."] as [string, string, string],
  button: "Tell us about your work",
};

/** Under the studio's mark, in small type, at every step. */
export const sceneTag = "Emberline pilot, sample data";

export const madeUpNote =
  "Sample data: every name, number and drawing here is made up.";

export const toolNote =
  "Shown: Emberline, the studio's own tool for moving measurements off marked-up drawings.";

export const reviewer = "Dana Whitlock";

export type Opening = {
  id: string;
  /** Millimetres, as marked. Null when the export has no valid value. */
  width: number;
  height: number | null;
  boundary: number;
};

// The same made-up openings as the pilot's own sample project, so the recording matches.
export const openings: Opening[] = [
  { id: "EL-001", width: 1800, height: 1200, boundary: 3600 },
  { id: "EL-002", width: 2400, height: 1800, boundary: 4800 },
  { id: "EL-003", width: 3600, height: 2400, boundary: 6000 },
  { id: "EL-004", width: 2100, height: null, boundary: 4200 },
];
export const sheetName = "DEMO-A101";

/** What one approval stands for in the real tool: two ticked confirmations and a name. */
export const confirmations = [
  "Measurements, sources and scale checked",
  "Crop shows the right opening",
];
export const stoppedWords = "Missing valid height measurement";
export const draftWords = "Draft output requires engineering verification";

/** The four papers made at Out, in the order their buttons take (for screen readers). */
export const outPapers = [
  "the report's cover",
  "the report's table of openings",
  "the input register",
  "the record of what was done",
];

export const blockedMessage =
  "EL-004 cannot be approved: missing valid height measurement. Fix the source file and import it again.";
export const approveFirstMessage =
  "Approve the three complete openings to go on.";
export const allApprovedMessage = "All three approved. Next makes the draft.";

/** The recording of the real pilot, copied in from the recording worker's folder. */
export const recording = {
  video: "/in-action/pilot-how-it-works.mp4",
  poster: "/in-action/pilot-how-it-works-poster.webp",
  labels: "public/in-action/pilot-how-it-works.json",
  mark: "Recording of the real tool, sample data",
};

/** The still for reduced motion, no WebGL and no JavaScript. */
export const still = {
  wide: "/in-action/still-wide.webp",
  tall: "/in-action/still-tall.webp",
  alt: "The scene's last step: three approved openings in a draft report, a register and a record, with the stopped opening set aside.",
};

export type RecordingStep = { time: number; label: string };
