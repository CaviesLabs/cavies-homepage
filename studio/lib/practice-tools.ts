// The words of /practices/tools (the hub) and of each tool's page under it (app/practices/tools), and the
// list of the ten tools at tools.cavies.studio. The plan: docs/PLAN-tools-pages.md at the repo's root.
//
// A tool with a `page` has a page of its own, and the hub, the sitemap and the route follow from that: to add
// one, write its `page` here and put its pictures and sample file in public/practices/tools/. A tool without
// one is opened straight from the hub.
//
// The words: short and honest, "practices" with no size word, no invented numbers, no product of another
// company named, and nothing about phones or browsers that has not been tried.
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

/** The hub's order: the four that get a page first, the demo last. */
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
    },
  },
  {
    folder: "review-comments",
    name: "Drawing review comments",
    line: "Comments on each drawing, answered, closed and carried to the next revision.",
  },
  {
    folder: "fee-proposal",
    name: "Fee proposal builder",
    line: "Hours and rates by stage, turned into a one-page fee letter.",
  },
  {
    folder: "variations",
    name: "Variation register and notice",
    line: "Work asked for outside the fee: noticed, sent, approved and invoiced.",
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
  lead: "Nine tools and one demo for the paperwork around a job. They open in your browser, on sample data, with no account.",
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
  line: "What you type stays in this browser, on this device. We cannot see it. There is no account and no backup, so save the file when you finish.",
  cleared: "Clearing the browser's data deletes it.",
  /** The hub only: the one entry in its list that has no file to save, in the demo's own words. */
  demo: "Job to paid keeps nothing: what you type there is gone when you close it.",
  /** The hub only: a tool's page says it in its own limits. */
  suits: "The tools suit one job or one afternoon. They are not a practice's main record.",
};

export const enquiry = {
  title: "Want this built around how your practice works?",
  line: "Tell us about one job you do often. We write back with what we would build first, and why. The reply is free.",
  button: "Send us one job",
  practices: "What we build for practices",
};
