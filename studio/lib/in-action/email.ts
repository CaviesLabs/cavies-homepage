// Scene "An email becomes a job": its words and its made-up data. Every name, business, address and
// number here is made up (Fernhill & Co, Nina Castell, Corvell Builders, 14 Lantern Row, Hollin Vale).
// The steps: an email comes in, the system reads it and proposes the job, a person confirms, then the
// folders, the saved email, the row in the list and the templates are made.
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "An email becomes a job.";

export const firm = "Fernhill & Co";
export const email = {
  from: "Nina Castell",
  business: "Corvell Builders",
  to: firm,
  subject: "Fee proposal: 14 Lantern Row, Hollin Vale",
  body: [
    "Hi Fernhill team,",
    "Could you send us a fee proposal for the new building at 14 Lantern Row, Hollin Vale?",
    "The site plan and the existing floor plans are attached.",
  ],
  sign: ["Thanks,", "Nina Castell", "Corvell Builders"],
  attachments: ["site-plan.pdf", "floor-plans.pdf"],
  time: "8:42 am",
};

/** What the system proposes, each value with where it was read from. */
export const proposed = {
  number: "FP-2026-041",
  address: "14 Lantern Row, Hollin Vale",
  client: "Corvell Builders",
};
/** The jobs already in the list, and the row the new job will take. */
export const listRows = [
  { number: "FP-2026-038", address: "8 Weir Close, Hollin Vale", client: "R. Patel", stage: "Proposal" },
  { number: "FP-2026-039", address: "22 Orchard Way, Hollin Vale", client: "T. Okafor", stage: "Design" },
  { number: "FP-2026-040", address: "5 Kestrel Road, Hollin Vale", client: "E. Thornquist", stage: "Proposal" },
];
export const newRow = { number: proposed.number, address: "14 Lantern Row, Hollin Vale", client: proposed.client, stage: "Proposal" };

/** The job's folders, numbered; the email and its files go in the first. */
export const jobFolder = `${proposed.number} 14 Lantern Row`;
export const folders = ["01 Correspondence", "02 Drawings", "03 Proposal", "04 Invoices"];
export const correspondence = 0;
/** The templates copied in, and the folder they go to. */
export const templates = ["Fee proposal.docx", "Job sheet.xlsx"];
export const templateFolder = 2;

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: an email",
    text: "An email lands: Nina Castell of Corvell Builders asks Fernhill & Co for a fee proposal for a new building at 14 Lantern Row, Hollin Vale, with two attachments.",
    say: ["An ", "email", " comes in."],
    detail: "A builder asks for a fee proposal for a new building, with two plans attached.",
  },
  {
    id: "read",
    name: "Read: the job it proposes",
    text: "The system reads the email and proposes the job: the next proposal number in the list, FP-2026-041, and the address and the client from the email. Where the job will live, its folders and its row in the list, are empty outlines. Nothing has been made.",
    say: ["It reads the email and ", "proposes", " the job."],
    detail: "The next number from the list. The address and the client from the email. Nothing is made yet.",
  },
  {
    id: "confirm",
    name: "Your step: confirm the job",
    text: "A person checks the number, the address and the client and presses Confirm. Until they do, no folder, file or row is made.",
    say: ["Nothing is made until ", "you", " confirm."],
    detail: "Check the number, the address and the client. Until you press Confirm, nothing is made.",
  },
  {
    id: "made",
    name: "Made: folders, the email, a row, the templates",
    text: "On the press, the job's numbered folders are made one after another. The email and its two attachments are saved in 01 Correspondence. A row joins the list of jobs. The templates are copied into 03 Proposal.",
    say: ["The job's folders are ", "made", "."],
    detail: "Numbered folders. The email and its files saved in Correspondence. A row in the list. The templates copied in.",
  },
  {
    id: "out",
    name: "Out: the job, filed",
    text: "The job at rest: its folders with the email inside, and its row in the list. The system deletes nothing, and nothing is sent without a press.",
    say: ["One email, one job, ", "filed", "."],
    detail: "The system deletes nothing, and nothing is sent without a press.",
  },
];

export const press = {
  at: 3,
  label: "Confirm",
  done: "Confirmed",
  aria: `Confirm the job: ${proposed.number}, ${proposed.address}, ${proposed.client}.`,
  ariaDone: `${proposed.number} confirmed.`,
  held: "Press Confirm to make the job.",
  said: `${proposed.number} confirmed. Next makes the folders.`,
};

export const emailScene: SceneInfo = {
  id: "email",
  field: "office",
  line: sceneLine,
  tag: "Job set-up, sample data",
  tool: "Shown: a workflow that turns an email into a job, on made-up data.",
  steps: sceneSteps,
  still: {
    wide: "/in-action/email-still-wide.webp",
    tall: "/in-action/email-still-tall.webp",
    alt: "The scene's last step: the job's numbered folders with the email saved inside, and its row in the list of jobs.",
  },
};
