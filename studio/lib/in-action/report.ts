// Scene "A report comes back checked": its words and its made-up data. The real thing is the studio's job
// desk for a consultancy's routine reports; it has no screen of its own, so the scene is the staging. Every
// name, address and number is made up: Fernhill & Co (the page's consultancy), the Penmoor Street offices
// (the page's building), Dana Whitlock (the page's reviewer, here the engineer who signs), Tamsin Rook of
// Pellbrook Design (the page's designer), the drawings PD-210 to PD-213, the jobs RR-2026-014 and
// RR-2026-006, and 22 Quillon Street (the old job's address). It names no field of engineering, no standard,
// no regulator and no software.
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "A report comes back checked.";

export const firm = "Fernhill & Co";
export const engineer = "Dana Whitlock";
export const job = { number: "RR-2026-014", title: "Review report", site: "Penmoor Street offices, level 1 fit-out" };

export const email = {
  from: "Tamsin Rook",
  business: "Pellbrook Design",
  subject: "Review report: Penmoor Street offices, level 1 fit-out",
  body: [
    "Hi Fernhill team,",
    "Could you prepare a review report for the level 1 fit-out at the Penmoor Street offices? The drawings are PD-210, PD-211, PD-212 and PD-213.",
  ],
  sign: ["Thanks,", "Tamsin Rook", "Pellbrook Design"],
};
/** The four drawings the email names; the last is not attached. */
export const drawings = [
  { no: "PD-210", name: "Level 1 plan" },
  { no: "PD-211", name: "Reflected ceiling" },
  { no: "PD-212", name: "Sections" },
  { no: "PD-213", name: "Level 1 layout" },
];
export const missing = 3;
/** The short brief written from the email, and the list of jobs it joins. */
export const brief = ["Review report", "Penmoor Street offices, level 1", "For Pellbrook Design", "Drawings: PD-210 to PD-213"];
export const listRows = [
  { number: "RR-2026-012", site: "Larchfield Library", stage: "Checked" },
  { number: "RR-2026-013", site: "Corlett Lane homes", stage: "Draft" },
];

/** The question drafted to the sender, in plain words. */
export const question = {
  to: "Tamsin Rook",
  lines: ["Hi Tamsin,", "Your email names four drawings. PD-213 is not attached.", "Could you send it? We will start the draft when it arrives."],
  status: "Waiting on PD-213",
};

/** The firm's own earlier report, the sample the draft follows. */
export const sample = { number: "RR-2026-006", site: "22 Quillon Street" };
/** Three numbers in the draft, each with the workbook cell or the script it came from. */
export const figures = [
  { label: "Floor area, level 1", value: "412 m²", from: "areas.xlsx", cell: "Areas!C14" },
  { label: "People, level 1", value: "86", from: "areas.xlsx", cell: "Areas!F14" },
  { label: "Longest route", value: "38.5 m", from: "routes script", cell: "route L1-03" },
];

/** The ten listed faults the script reads the document for. The ninth is the one found (index 9). */
export const checks = [
  "File name has the date and no “draft”",
  "No “draft” wording in the body",
  "Revision table names who prepared and approved",
  "No stray comments or tracked changes",
  "Units set properly (m² with a raised 2)",
  "No wording the firm does not use",
  "No broken cross-reference",
  "No blank page from a stray page break",
  "Every plan has its north arrow",
  "Nothing carried over from the sample",
];
export const found = 9;
export const foundLine = "Line 4.2 still names 22 Quillon Street, the sample's site.";
export const fixedLine = "Fixed: line 4.2 now names the Penmoor Street offices.";
export const fileName = "RR-2026-014 Penmoor Street L1 review 2026-12-10.docx";

/** The hand-back note: what the engineer must decide, and what was not checked. */
export const handBack = {
  decide: ["Accept the ceiling void as drawn on PD-211, or ask for a section through it.", "Keep the meeting room door where PD-213 shows it, or ask Pellbrook to move it."],
  notChecked: ["The wording of each finding (a person reads every page next).", "Anything outside the four drawings."],
};

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: an email with drawings",
    text: "Tamsin Rook of Pellbrook Design asks Fernhill & Co for a review report on the level 1 fit-out of the Penmoor Street offices, with drawings attached. The email is saved, a short brief is written and the job joins the list as RR-2026-014. Nothing starts by itself: a person asked for it.",
    say: ["A report is ", "asked", " for."],
    detail: "The email is saved, a short brief is written, and the job joins the list. A person asked for it.",
  },
  {
    id: "complete",
    name: "Complete? one drawing is missing",
    text: "The attachments are checked against what this kind of report needs. The email names four drawings and three are attached: PD-213 is missing. The desk drafts a question to Tamsin in plain words, and the job waits. It does not guess.",
    say: ["One drawing is ", "missing", ", so it asks."],
    detail: "The email names four drawings; three are attached. A question is drafted, and the job waits. It does not guess.",
  },
  {
    id: "draft",
    name: "Draft: from the firm's own sample",
    text: "PD-213 arrives and the job goes on. The draft follows the firm's own earlier report, RR-2026-006, so it reads like the firm. Every number comes from a workbook or a script: the floor area and the people from areas.xlsx, the longest route from the routes script.",
    say: ["It drafts in the firm's own ", "words", "."],
    detail: "Built from the firm's earlier report as the sample. Every number comes from a workbook or a script.",
  },
  {
    id: "checked",
    name: "Checked: ten listed faults",
    text: "A script reads the finished document for ten listed faults. Nine pass. One is found: line 4.2 still names 22 Quillon Street, the sample's site. It is fixed and the check runs again and passes. The script is the first half; a person then reads every page.",
    say: ["A script reads it for ", "ten", " faults."],
    detail: "This half is a script. A reading of every page follows it.",
    list: [{ name: "The ten listed faults", items: checks }],
  },
  {
    id: "sign",
    name: "Your step: sign",
    text: "The hand-back note is on a card: the two things the engineer must decide, and what was not checked. The engineer signs. Nothing is issued before they do.",
    say: ["Nothing is issued until ", "you", " sign."],
    detail: "Read the hand-back note: two things to decide, and what was not checked. Then sign.",
    list: [
      { name: "To decide", items: handBack.decide },
      { name: "Not checked", items: handBack.notChecked },
    ],
  },
  {
    id: "out",
    name: "Out: signed, and a reply drafted",
    text: "The report as paper, signed by Dana Whitlock, and a reply to Tamsin as a draft in the sender's own thread. A person sends it. The desk never sends by itself.",
    say: ["Signed, with a reply ", "drafted", "."],
    detail: "The engineer signs, and a person sends. The desk never sends by itself.",
  },
];

export const press = {
  at: 5,
  label: "Sign",
  done: "Signed",
  aria: `Sign ${job.number} as ${engineer}, after reading the hand-back note.`,
  ariaDone: `${job.number} signed.`,
  held: "Press Sign to issue the report.",
  said: `${job.number} signed by ${engineer}. Next files it, and drafts the reply.`,
};

export const reportScene: SceneInfo = {
  id: "report",
  field: "office",
  line: sceneLine,
  tag: "Report desk, made-up job",
  tool: "Shown: the studio's job desk for routine reports, staged on a made-up job.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/report-still-wide.webp",
    tall: "/in-action/report-still-tall.webp",
    alt: "The scene's last step: the review report as paper, signed, and the reply to the sender as a draft in the sender's own thread.",
  },
};
