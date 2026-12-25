// The words of /practices, the page an outreach email or a referral lands on: an Australian fire, access,
// architectural or building services practice (app/practices). The films' posters, fields and lengths come
// from lib/workflow-demo.ts, never typed here.
//
// Meow said yes on 25 December 2026 to "such as Microsoft 365" in those words (an example, nothing more: no
// logo, no partner wording, and the name nowhere else) and to his name on this page.
import { scopeContactHref } from "@/lib/project-scope";

export const practicesPath = "/practices";
/** The hub of the free tools and, under it, each tool's page (lib/practice-tools.ts has their words). */
export const toolsPath = `${practicesPath}/tools`;
export const practicesEnquiryHref = scopeContactHref({ help: "systems" });

export const practicesSeo = {
  title: "Job systems for engineering and design practices",
  description:
    "Job systems for fire, access, architectural and building services practices in Australia. One row fills the fee proposal, report and draft email.",
  /** The Service node of the structured data. */
  serviceName: "Job systems for practices",
  serviceType: "Job registers, fee proposals, reports, calculations, schedules and email drafts",
};

export const hero = {
  first: "Enter the job once.",
  second: "Sign it at the end.",
  lead: "We build job systems for fire, access, architectural and building services practices in Australia. One row in your register fills the fee proposal, the report and the draft email. Your people check, sign and send.",
  button: "Send us one job",
  watch: "Watch one job",
  still: {
    src: "/practices/film-fire-row.webp",
    width: 1400,
    height: 788,
    alt: "Watch the fire engineering film: a job register with one row for each job, on sample data. The caption reads: A job is entered once.",
    caption: "Screen recording of real tools, on sample data.",
  },
};

export const built = {
  title: "What gets built",
  lead: "In the tools you already use, such as Microsoft 365, or in a system made for you.",
  rows: [
    { name: "One register.", line: "A job is entered once, as one row. Every fact your documents repeat lives there." },
    { name: "Fee proposals and reports.", line: "Your own templates, in your house style, filled from that row." },
    { name: "Calculations and schedules.", line: "Checks built in: a missing input stops the result. A marked-up drawing becomes a schedule." },
    { name: "Email.", line: "A message is filed to its job. Replies and reports land as drafts, with the files attached." },
  ],
  closing: "Nothing goes out until a person sends it.",
};

export const films = {
  title: "Watch a whole job",
  lead: "Each film follows one sample job from the first entry to a draft email.",
  /** The order on this page; workflowFilms keeps its own. */
  slugs: ["fire", "fire-services", "architectural", "access", "office"],
};

/** A demo and a tool at tools.cavies.studio (Meow, 25 Dec 2026: "put them on cavies studio website somehow").
 * Each opens on sample data, and its pages link back here. The register is a tool: it reads a visitor's own
 * file names. The other eight are on the hub. */
export const demos = {
  title: "See it working",
  lead: "A demo to look around, and a register tool you can use on your own drawings. Both open on sample data.",
  /** Under the lead, to the hub. */
  all: { label: "See all the free tools for practices", href: toolsPath },
  items: [
    {
      name: "Job to paid",
      line: "See what is left to claim on each stage, from fee proposal to money in.",
      href: "https://tools.cavies.studio/job-to-paid/",
      open: "Open the demo",
      about: null,
      picture: {
        src: "/practices/demo-job-to-paid.webp",
        width: 1920,
        height: 1200,
        alt: "The Job to paid demo, marked Sample data: jobs in five columns, each with what is left to claim",
      },
    },
    {
      name: "Register and transmittal",
      line: "Turn a folder of drawings into a register and a transmittal, or add the next issue to the Excel register you already keep.",
      href: "https://tools.cavies.studio/register/",
      open: "Open the tool",
      about: { label: "How it works", href: `${toolsPath}/drawing-register` },
      picture: {
        src: "/practices/demo-register.webp",
        width: 1920,
        height: 1200,
        alt: "The Register and transmittal tool, marked Sample data: a drawing register with numbers, titles, revisions and dates",
      },
    },
  ],
};

export const calculators = {
  title: "Try our own calculators",
  lead: "Emberline is our own set of fire engineering calculators. They are free, and they show every step of the working.",
  link: "Open Emberline",
  href: "https://emberline.cavies.studio/",
  picture: {
    src: "/work/emberline-parallel-calculator.webp",
    width: 1920,
    height: 1200,
    alt: "Emberline radiant heat calculator: the inputs, a table of openings across a boundary with the flux each receives, and a heat map of one opening",
    caption: "Radiant heat calculator, example values.",
  },
};

export const starting = {
  title: "How it starts",
  rows: [
    { name: "A written reply", price: "Free", line: "Send one job you do often. We write back with what we would build first, and why." },
    { name: "A call or a quick demo", price: "Free", line: "Ask for one in your message." },
    { name: "The work", price: "Monthly, tailored quote", line: "The scope and the fee are agreed before kickoff." },
  ],
};

export const who = {
  title: "Who you deal with",
  line: "Tin Tran runs Cavies Studio. A person reads every message and replies within one business day.",
};

export const questions = {
  title: "Good questions",
  items: [
    { question: "What happens to the files we send?", answer: "What you send is used only for your job and never published. We delete it when you ask, unless the law says we must keep it. Our privacy page says who handles it." },
    { question: "Do we have to change how we work?", answer: "No. We use your methods and your house style, and build around how your practice runs today." },
    { question: "Who signs the engineering?", answer: "You do. Your engineer reviews and signs everything." },
    { question: "Who owns what you build?", answer: "You do. You own the code and designs we make for you." },
  ],
};

export const last = {
  title: "Send us one job you do often.",
  line: "We will write back with what we would build first, and why. It is free, and the reply is yours to keep.",
};

/** The quiet band on /business-systems that leads here. */
export const practicesBand = {
  title: "Run a practice? ",
  accent: "Enter the job once.",
  text: "Fire, access, architectural and building services practices in Australia have a page of their own.",
  button: "For practices",
};
