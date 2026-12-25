// The words of /practices/tools (the hub) and of each tool's page under it (app/practices/tools), and the
// list of the eleven tools at tools.cavies.studio. The plan: docs/PLAN-tools-pages.md at the repo's root.
//
// A tool with a `page` has a page of its own, and the hub, the sitemap and the route follow from that: to add
// one, write its `page` here and put its pictures and sample file in public/practices/tools/. A tool without
// one is opened straight from the hub.
//
// The words: short and honest, "practices" with no size word, no invented numbers, no product of another
// company named unless the tool's own page names it, and nothing about phones or browsers that has not been tried.
import { toolsPath } from "@/lib/practices";
import type { ToolEnquiryKey } from "@/lib/tool-enquiry";

const toolsOrigin = "https://tools.cavies.studio";

type Picture = { src: string; width: number; height: number; alt: string; caption: string };

export type ToolPage = {
  slug: string;
  title: string;
  description: string;
  /** The h1 in two lines, each short enough for a phone. */
  first: string;
  second: string;
  lead: string;
  /** One real screen on sample data, whole and flat. */
  screen: Picture;
  steps: { name: string; line: string }[];
  output: {
    lead: string;
    rows: { name: string; line: string }[];
    picture: Picture;
    /** One file the tool made from its sample data, byte for byte. */
    sample: { href: string; label: string; note: string };
  };
  limits: string[];
  /** What this tool keeps, after the words every page has. */
  entries: string;
  /** In place of `entries.save`, where saving a file is not what this tool offers. */
  save?: string;
  /** In place of all the shared words, where the tool keeps nothing in the browser. */
  keeps?: string;
  /** One other tool with a page, by its folder. */
  related?: ToolFolder;
};

/** The tool's folder at tools.cavies.studio, which is also its key in an enquiry link. */
export type ToolFolder = Exclude<ToolEnquiryKey, "tools">;

export type Tool = {
  folder: ToolFolder;
  name: string;
  line: string;
  /** Job to paid runs on a made-up practice and keeps nothing. */
  demo?: boolean;
  page?: ToolPage;
};

export const toolHref = (tool: Tool) => `${toolsOrigin}/${tool.folder}/`;
export const toolPagePath = (page: ToolPage) => `${toolsPath}/${page.slug}`;

/** The hub's order: the five that get a page first, the demo last. */
export const tools: Tool[] = [
  {
    folder: "register",
    name: "Drawing register and transmittal",
    line: "Turn a folder of drawings into a register and a transmittal, or add the next issue to the Excel register you already keep.",
    page: {
      slug: "drawing-register",
      title: "Drawing register from file names, free in your browser",
      description:
        "Turn a folder of drawings into a register and a transmittal, or add the next issue to the Excel register you already keep. Free, with no account.",
      first: "Drawing register",
      second: "and transmittal",
      lead: "Turn a folder of drawings into a register and a transmittal, or add the next issue to the Excel register you already keep. Free, in your browser, with no account.",
      screen: {
        src: "/practices/tools/drawing-register.webp",
        width: 1920,
        height: 1697,
        alt: "The register screen: 14 drawings with their numbers, titles, revisions and dates. Four are marked for a look: titles that differ, a missing revision, dates out of order and a duplicate file",
        caption: "The register screen. Sample data.",
      },
      steps: [
        { name: "Choose the drawings", line: "Pick the folder or the files, or paste a list of file names. The tool reads the number, revision and title from each name." },
        { name: "Check the register", line: "One row for each drawing, with its current revision and date. Gaps between revisions, duplicates and names it could not read are marked." },
        { name: "Make the transmittal", line: "Say who it is for and why. One press ticks only what changed since their last issue." },
        { name: "Save or print", line: "Save the register to Excel and print the transmittal. If you already keep a register in Excel, open it and save a copy with the issue added as one new column." },
      ],
      output: {
        lead: "Files you can keep, send and change without the tool.",
        rows: [
          { name: "A register", line: "In Excel or CSV: each drawing, its current revision, and what went out in each issue." },
          { name: "A transmittal", line: "A numbered sheet to print or save to Excel, with a line to sign for receipt." },
        ],
        picture: {
          src: "/practices/tools/drawing-register-transmittal.webp",
          width: 1364,
          height: 1518,
          alt: "A transmittal sheet: its number, date, project, recipient and reason, six drawings with their revisions, and a line to sign for receipt",
          caption: "A transmittal made by the tool. Sample data.",
        },
        sample: {
          href: "/practices/tools/sample-drawing-register.xlsx",
          label: "Download a sample register",
          note: "Excel file, 31 KB. Made by the tool from its sample data.",
        },
      },
      limits: [
        "It reads file names, folder names and dates. It does not open your drawings.",
        "It opens .xlsx registers, not the older .xls.",
        "It does not send anything. You send the drawings and the transmittal yourself.",
        "It suits one job or one afternoon. It is not a practice's main record.",
      ],
      entries: "The tool keeps your transmittals, not the list of drawings, so choose the folder again next time. You can save the record of transmittals to a file and open it again later.",
      related: "review-comments",
    },
  },
  {
    folder: "review-comments",
    name: "Drawing review comments",
    line: "Comments on each drawing, answered, closed and carried to the next revision.",
    page: {
      slug: "drawing-review-comments",
      title: "Drawing review comments, tracked to the next revision",
      description:
        "Record comments on each drawing, the answers and the close-outs, and carry open comments to the next revision. Free, with no account.",
      first: "Drawing review",
      second: "comments",
      lead: "Comments on each drawing, answered, closed and carried to the next revision. Free, in your browser, with no account.",
      screen: {
        src: "/practices/tools/drawing-review-comments.webp",
        width: 1920,
        height: 1924,
        alt: "The comments screen filtered to drawing H-101, revision C: three open comments. One raised on revision B is marked as carried to revision C, with the author's reason for not agreeing",
        caption: "The open comments on one drawing. Sample data.",
      },
      steps: [
        { name: "Add the comments", line: "Type them one at a time, or copy rows from a spreadsheet and paste them in. Each takes a drawing number, a place on the sheet and a level: Must fix, Should fix or Note." },
        { name: "Record the answers", line: "Mark each one agreed, not agreed or done. Not agreed asks for a reason, and done for the revision it was done in." },
        { name: "Close them out", line: "Close a comment when the reviewer is satisfied. The name in the name box and the date are recorded with it." },
        { name: "Carry the rest forward", line: "When a drawing is reissued, type its new revision. Comments still open stay with the drawing and are marked as carried." },
      ],
      output: {
        lead: "A sheet to send back, and the same comments as a file.",
        rows: [
          { name: "A response sheet", line: "Comments, answers and status by drawing, to print or save as a PDF. Comments closed at earlier revisions are left off unless you ask for them." },
          { name: "A CSV file", line: "The comments on the sheet, one row each, to open in a spreadsheet." },
        ],
        picture: {
          src: "/practices/tools/drawing-review-comments-sheet.webp",
          width: 1364,
          height: 2489,
          alt: "A response sheet for a sample project: comments grouped by drawing, each with its revision and place, the author's response and its status, and lines for who reviewed, who responded and the date",
          caption: "A response sheet made by the tool. Sample data.",
        },
        sample: {
          href: "/practices/tools/sample-drawing-review-comments.csv",
          label: "Download a sample comment file",
          note: "CSV file, 2 KB. Made by the tool from its sample data.",
        },
      },
      limits: [
        "It does not open your drawings or read the mark-ups on a PDF. A comment is words, and the place you give it.",
        "It does not open a spreadsheet file. You copy the rows and paste them in.",
        "It does not send or share anything. The other side sees your comments when you send them the sheet or the file.",
        "It has no sign-in, so anyone using the page can answer or close a comment.",
        "It holds one project at a time. It suits one job or one afternoon, and it is not a practice's main record.",
      ],
      entries: "The tool keeps the project's details, your name, the drawings and the comments. To save a copy of every comment, tick Include closed at earlier revisions on the response sheet, then save the CSV. Pasting it back brings the comments, answers and close-outs, but not the project's details, the comment numbers, a newer revision that no comment was raised on or the revision a comment was closed at.",
      related: "register",
    },
  },
  {
    folder: "fee-proposal",
    name: "Fee proposal builder",
    line: "Hours and rates by stage, turned into a one-page fee letter.",
    page: {
      slug: "fee-proposal",
      title: "Engineering fee proposal: hours by stage to a one-page letter",
      description:
        "Put in rates and hours by stage, and get a one-page fee proposal letter to print or save as a PDF, with GST worked out. Free, with no account.",
      first: "Fee proposal",
      second: "builder",
      lead: "Hours and rates by stage, turned into a one-page fee letter. Free, in your browser, with no account.",
      screen: {
        src: "/practices/tools/fee-proposal.webp",
        width: 1920,
        height: 1512,
        alt: "The fee proposal screen for a sample job: four roles with their rates, the hours of each role in four stages, and the fee of each stage with GST and the total",
        caption: "Rates and hours by stage. Sample data: the rates and fees are the sample practice's, not ours.",
      },
      steps: [
        { name: "Set your roles and rates", line: "Name each role and give it an hourly rate, excluding GST." },
        { name: "Put in the hours", line: "Type each role's hours in each stage. The tool works out the fee of each stage, the GST at 10% and the total." },
        { name: "Say what is in and out", line: "Add the job, the client and who signs. Tick the inclusions, exclusions and assumptions that apply, change their words or write your own." },
        { name: "Print the letter", line: "Check it on screen, then print it, or save it as a PDF from the print window." },
      ],
      output: {
        lead: "A letter to send, and the stage table as a file.",
        rows: [
          { name: "A fee letter", line: "The fee by stage with GST, hours shown or left off, what is and is not included, your assumptions and a place to accept. Laid out for one A4 page, and the tool says so when it runs longer." },
          { name: "A stage table", line: "A CSV file with each stage's hours by role, its fee, the GST and the total." },
        ],
        picture: {
          src: "/practices/tools/fee-proposal-letter.webp",
          width: 1364,
          height: 1931,
          alt: "The fee letter of a sample job as it prints on one A4 page: the client, four stages with hours and fees, GST and the total, what is and is not included, assumptions, and places to sign",
          caption: "A fee letter made by the tool. Sample data: the fees are the sample practice's, not ours.",
        },
        sample: {
          href: "/practices/tools/sample-fee-stage-table.csv",
          label: "Download a sample stage table",
          note: "CSV file, under 1 KB. Made by the tool from its sample data.",
        },
      },
      limits: [
        "It does not suggest a rate or a number of hours. Those are yours.",
        "It does not save the letter as a file you can edit. It is printed, or saved as a PDF.",
        "It takes no logo or letterhead. Your practice's name and details are typed as text.",
        "GST is fixed at 10%, and amounts are shown with a dollar sign.",
        "It does not send anything or check your wording. Read the letter before you send it.",
        "It keeps one proposal of your own at a time. It suits one job or one afternoon, and it is not a practice's main record.",
      ],
      save: "save the letter as a PDF when you finish.",
      entries: "The tool keeps one proposal of your own. It cannot save it to a file and open it again, so save the letter as a PDF before you change it for the next job. Clear my entries also removes your rates and practice details. The CSV holds the stage table only, not the words of the letter.",
      related: "variations",
    },
  },
  {
    folder: "variations",
    name: "Variation notice and register",
    line: "Work asked for outside the fee: noticed, sent, approved and invoiced.",
    page: {
      slug: "variations",
      title: "Consultant variation notice and register",
      description:
        "Write a variation notice to your client for work outside the agreed fee, and keep a register of what was sent, approved and invoiced. Free, with no account.",
      first: "Variation notice",
      second: "and register",
      lead: "A notice to your client for work asked for outside the fee, and a register of what was sent, approved and invoiced. Free, in your browser, with no account.",
      screen: {
        src: "/practices/tools/variation-notice.webp",
        width: 1920,
        height: 1659,
        alt: "A variation notice for a sample job: the client, the job, who asked, what changed, why it is outside the agreed fee, the estimated hours and fee, and lines to approve it",
        caption: "A notice before it is sent. Sample data: the fee is the sample practice's, not ours.",
      },
      steps: [
        { name: "Add the job", line: "Give your practice name, your hourly rate, and the job with its client." },
        { name: "Note the change", line: "Write what changed, why it is outside the agreed fee, who asked and when, and the hours you expect. A fee left blank is those hours at your rate." },
        { name: "Send the notice", line: "Print it or save it as a PDF, or copy it as text into your own message. Then mark it sent." },
        { name: "Record the answer", line: "Mark it approved or declined, and invoiced when it is. Notices left unanswered for as many days as you set are listed." },
      ],
      output: {
        lead: "A notice for the client, and a register for each job.",
        rows: [
          { name: "A notice", line: "The change, the reason, the estimated hours and the fee excluding GST, with lines for the client to sign when printed." },
          { name: "A register", line: "Each job's variations with their state, estimate and hours spent, to print or to save as a CSV file." },
        ],
        picture: {
          src: "/practices/tools/variation-register.webp",
          width: 1364,
          height: 1395,
          alt: "The variations register of a sample job as it prints: five variations with what changed, who asked, the state, the estimate and the hours spent, then three totals",
          caption: "The register of one job, as it prints. Sample data: the amounts are the sample practice's, not ours.",
        },
        sample: {
          href: "/practices/tools/sample-variation-register.csv",
          label: "Download a sample register",
          note: "CSV file, 4 KB. Made by the tool from its sample data.",
        },
      },
      limits: [
        "It does not send the notice. You send it, then mark it as sent.",
        "It is your own record of what was asked and agreed, not legal advice. It does not check your agreement with the client.",
        "It does not make invoices or work out GST on a variation. Invoiced is a box you tick.",
        "It takes no logo or letterhead. Your practice's name is printed as text.",
        "It does not open a spreadsheet or its own CSV file. A register you keep elsewhere has to be typed in.",
        "It suits one job or one afternoon. It is not a practice's main record.",
      ],
      entries: "The tool keeps your practice name, your rate, your jobs and their variations. To save a copy of every variation, choose All jobs on the register and save the CSV. The tool cannot open that file again, and the file does not list your practice name or rate.",
      related: "fee-proposal",
    },
  },
  {
    folder: "markup-schedule",
    name: "Mark-up to schedule",
    line: "The marks on a PDF drawing, counted and totalled into a schedule in Excel.",
    page: {
      slug: "markup-schedule",
      title: "Marked-up PDF drawing to a counted schedule in Excel",
      description:
        "Count the marks on a marked-up PDF drawing into an Excel schedule. A mark it reads but cannot place is listed with the reason. Free, with no account.",
      first: "Mark-up",
      second: "to schedule",
      lead: "The marks on a drawing, counted and totalled into a schedule you can save to Excel. Free, in your browser, with no account.",
      screen: {
        src: "/practices/tools/markup-schedule.webp",
        width: 1920,
        height: 1778,
        alt: "The mark-up to schedule screen on a sample job: a notice that two marks are stopped, a schedule of hydraulic fixtures by level, and the drawing with the five ground floor basins outlined",
        caption: "The schedule of a sample job, beside its drawing. Sample data.",
      },
      steps: [
        { name: "Open the drawing", line: "Choose a marked-up PDF, the mark-up list as a CSV file, or both. The file is read in your browser and stays on your computer. You can also open a made-up example." },
        { name: "Pick the schedule", line: "There are six: hydraulic fixtures, electrical devices, mechanical equipment, fire devices, doors and ramps, and rooms and areas. It starts with the one that reads the most of your marks, and you can change it." },
        { name: "Check it against the drawing", line: "Choose a row to see its marks outlined on the drawing. Where a schedule counts by type, type the count you expect and it says whether the drawing matches." },
        { name: "Save to Excel", line: "Download the schedule as an Excel file with live formulas." },
      ],
      output: {
        lead: "An Excel file you can keep, send and change without the tool.",
        rows: [
          { name: "A schedule", line: "Counted and totalled. The sample is hydraulic fixtures by level, with the tags and page of each, then the totals by type." },
          { name: "The stopped marks", line: "A mark it reads but cannot place is listed as stopped, with the reason, never guessed, and left out of every total." },
        ],
        picture: {
          src: "/practices/tools/markup-schedule-excel.webp",
          width: 1364,
          height: 1073,
          alt: "The schedule sheet of a sample job in Excel: a note that two marks are stopped, hydraulic fixtures by level with their tags and pages, a total for each level and the totals by type",
          caption: "The schedule sheet of an Excel file made by the tool. Sample data.",
        },
        sample: {
          href: "/practices/tools/sample-mark-up-schedule.xlsx",
          label: "Download a sample schedule",
          note: "Excel file, 5 KB. Made by the tool from its sample data.",
        },
      },
      limits: [
        "It counts and adds up what is marked. It does not check a design.",
        "From a PDF, it reads marks saved by Bluebeam Revu. It cannot read marks flattened into the drawing. Export the mark-up list from the original as a CSV file instead.",
        "The six schedules are fixed, and you cannot set up your own. The hydraulic one takes the fixture type from a mark's subject and the level from its space, and reads a set list of types.",
        "Doors and ramps, and rooms and areas, read only marks with the subject Door, Ramp or Room. Other marks are listed as not read, with no reason, and left out.",
        "It has been tried on example drawings made for it, not yet on a practice's own drawings. Check your first schedule against your own mark-up list.",
      ],
      keeps: "A file you open stays on your computer, and we cannot see it. There is no account, and the tool keeps nothing: close the page and the job is gone, so download the Excel file when you finish.",
      entries: "To change a schedule later, open the drawing or the list again. Counts you typed have to be typed again.",
      related: "register",
    },
  },
  {
    folder: "deliverables-due",
    name: "Deliverables due",
    line: "What each job owes, what is late, and a Monday list for each person.",
  },
  {
    folder: "site-inspection",
    name: "Site inspection list",
    line: "Items seen on site with photos, closed on the second visit, and a report to print.",
  },
  {
    folder: "hours-to-invoice",
    name: "Hours to invoice",
    line: "A month's timesheet rows, turned into one draft invoice for each job.",
  },
  {
    folder: "rfi-log",
    name: "RFI and question log",
    line: "Who owes an answer, how late it is, and a message ready to copy.",
  },
  {
    folder: "who-is-on-what",
    name: "Who is on what",
    line: "Eight weeks of people and jobs, and who has room.",
  },
  {
    folder: "job-to-paid",
    name: "Job to paid",
    line: "See what is left to claim on each stage, from fee proposal to money in.",
    demo: true,
  },
];

export type ToolWithPage = Tool & { page: ToolPage };
export const toolsWithPages = tools.filter((tool): tool is ToolWithPage => Boolean(tool.page));

/** The hub. */
export const hub = {
  /** Its name in breadcrumbs and in links to it. */
  name: "Free tools for practices",
  title: "Free tools for engineering and design practices",
  description:
    "Free tools for engineering and design practices: drawing register, review comments, fee proposal, variations, site inspection and more. No account.",
  first: "Free tools",
  second: "for practices",
  lead: "Ten tools and one demo for the paperwork around a job. They open in your browser, with sample data to try and no account.",
  picture: {
    src: "/practices/tools/drawing-register.webp",
    width: 1920,
    height: 1697,
    alt: "The drawing register tool: a list of drawings with their numbers, titles, revisions and dates",
    caption: "The drawing register. Sample data.",
  },
  listTitle: "Pick a job",
  about: "How it works",
  open: "Open the tool",
  openDemo: "Open the demo",
  demoMark: "Demo on sample data",
};

/** The words every tool page shares. */
export const toolPageWords = {
  open: "Open the tool",
  all: "All the free tools",
  steps: "How it works",
  output: "What you get",
  limits: "What it does not do",
  related: "Another tool",
};

export const entries = {
  title: "Your entries",
  line: "What you type stays in this browser, on this device. We cannot see it. There is no account and no backup, so",
  /** How `line` ends, unless a tool's page says otherwise. */
  save: "save the file when you finish.",
  cleared: "Clearing the browser's data deletes it.",
  /** The hub only: the entries in its list that keep nothing. */
  nothing: "Job to paid and Mark-up to schedule keep nothing: what you type there is gone when you close them.",
  /** The hub only: a tool's page says it in its own limits. */
  suits: "The tools suit one job or one afternoon. They are not a practice's main record.",
};

export const enquiry = {
  title: "Want this built around how your practice works?",
  line: "Tell us about one job you do often. We write back with what we would build first, and why. The reply is free.",
  button: "Send us one job",
  practices: "What we build for practices",
};
