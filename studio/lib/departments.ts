// The three department pages (slice 2 of the revamp, 11 Dec 2026): each department's work by slug, and
// the words of its page. The names, numbers, lines and the cards' three things are the lobby's
// (lib/lobby.ts); the addresses are in lib/menu.ts. The filter on /work reads `workFilter`, its own list.
// Words are the site's own wherever they fit; the new lines are listed in the slice's report.
import type { DepartmentId } from "./menu";

/** Each department's work, in Meow's order of 10 Dec 2026. A project may sit in more than one. */
export const departmentWork: Record<DepartmentId, readonly string[]> = {
  // Their case studies say it: an assistant that answers from an agent's own listings and hands over,
  // and calculators with a drafting pilot an engineer reviews. Both are the studio's own products.
  consulting: ["emberline", "reai"],
  games: ["oddly-orderly", "butterpaw", "all-brain-no-luck", "browser-games"],
  apps: ["beigman-engineering", "reai", "emberline", "amoeba", "vpawhook", "tyche", "tender", "seitrace"],
};

/** The filter on /work (slice 3, the seat's calls of 11 Dec 2026 in docs/PLAN.md): every entry of the work
 * list in each department it belongs to, in that department's order. A case study is its slug, a film is
 * `film/<slug>` (lib/workflow-demo.ts). Reai and Emberline are in two. The past collaborations sit in
 * Websites and apps, last. lib/work.ts stops the build if an entry is in none, or a name here is no entry.
 * The department pages' grids keep their own short lists (`departmentWork`). */
export const workFilter: Record<DepartmentId, readonly string[]> = {
  consulting: ["film/office", "film/fire", "film/fire-services", "film/architectural", "film/access", "emberline", "reai"],
  games: ["oddly-orderly", "butterpaw", "all-brain-no-luck", "browser-games", "schlong"],
  apps: [
    "beigman-engineering",
    "reai",
    "emberline",
    "amoeba",
    "vpawhook",
    "tyche",
    "tender",
    "seitrace",
    "paperdash",
    "skew",
    "heavendash",
    "0dte",
    "chat",
    "chirp",
    "pit",
    "brrr",
    "claimhq",
    "captable",
    "pocket",
    "ancient8",
    "solscan",
  ],
};

/** Websites and apps: how many of its work lead, large and whole, as the page's centrepiece. */
export const appsShowcaseCount = 4;

/** A capability: a plain row with its line, and a link where a page exists. */
export type Capability = { name: string; line: string; href?: string };

/** The heading over each page's capabilities. */
export const capabilitiesTitle = { before: "What this department ", accent: "does." };

/** The heading over the other two departments. */
export const othersTitle = "Other departments";

/** Business systems: how a job runs, in words the site already has (the scope builder, the lobby's
 * headline, the In action page). */
export const jobSteps: { title: string; accent?: boolean; text: string }[] = [
  { title: "Agree the priorities", text: "Scope, monthly fee, and delivery capacity agreed before kickoff." },
  {
    title: "We build the systems.",
    text: "A drawing becomes a report, an email becomes a job, an invoice goes out, customers get an answer.",
  },
  { title: "You make the calls.", accent: true, text: "A person keeps the step that matters." },
];

/** Business systems: the films' row (slice 4, Meow's 4a of 10 Dec 2026), between how a job runs and the
 * work. The heading is the plan's; the line under it is /workflow's own; the note joins the film pages' two
 * phrases ("Screen recordings of real tools", "on sample data, with made-up names and values"). The cards
 * are lib/workflow-demo.ts, in its order. */
export const filmsRow = {
  title: { before: "Watch a whole ", accent: "job." },
  line: "Each film follows one sample job, from the first entry to a draft email that a person reviews, signs and sends.",
  note: "Screen recordings of real tools, on sample data, with made-up names and values.",
  watch: "Watch the film",
  all: "All five films",
};

/** Games: its capabilities, from the card's three things. */
export const gamesCapabilities: Capability[] = [
  {
    name: "Oddly Orderly, a cozy puzzle game",
    line: "Tactile puzzles about arranging everyday objects, with more than one way to put things in place.",
    href: "/games/oddly-orderly",
  },
  {
    name: "Three playable ads to try",
    line: "A playable ad is a short piece of your game that a person can play inside an ad.",
    href: "/playable-ads",
  },
  { name: "Four games in development", line: "Our own games, each with its case study.", href: "#work" },
];

/** Websites and apps: its capabilities, from the card's three things and the plans' own lines. */
export const appsCapabilities: Capability[] = [
  {
    name: "Websites for businesses",
    line: "Business websites, landing pages, and redesigns, with a focused monthly scope.",
    href: "/services/business-websites",
  },
  {
    name: "Product interfaces and dashboards",
    line: "Design and frontend development for apps, dashboards, and customer portals.",
  },
  { name: "Case studies with every screen", line: "Every case study in one place.", href: "/work" },
];

/** Each page's title and description (docs/seo.md). */
export const departmentSeo: Record<DepartmentId, { title: string; description: string }> = {
  consulting: {
    title: "Business systems: software and workflows",
    description:
      "Software and workflows built around how your business already runs. Twelve fields of work, shown live on sample data. A person keeps the step that matters.",
  },
  games: {
    title: "Games and playable ads",
    description:
      "Our own games, and playable ads for other studios' games. Play a demo ad on the page, and see Oddly Orderly and three more games in development.",
  },
  apps: {
    title: "Websites and apps: design and frontend engineering",
    description:
      "Websites, product interfaces and apps, designed and built for businesses in Australia and worldwide. Case studies with every screen.",
  },
};
