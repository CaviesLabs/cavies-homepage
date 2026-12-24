import { additionalProjects, collaborations } from "./additional-projects";
import { gameProjects } from "./game-projects";
export { collaborations } from "./additional-projects";
export { gameProjects } from "./game-projects";

export type Project = {
  kind?: "product" | "game" | "collaboration";
  status?: "In development" | "Retired prototype" | "On Google Play in Australia and New Zealand";
  slug: string;
  name: string;
  /** What this piece shows the studio can do for the next buyer: one sentence that begins "We can", at
   * most 110 characters, true of the work as its records say, and like no other piece's. Shown as the
   * "Proves" row on the case study and under the name on /work's list. lib/work.ts stops the build on a
   * line that breaks these rules; tests/proves.test.mjs checks them too. */
  proves: string;
  category: string;
  headline: string;
  description: string;
  image: string;
  imageWidth?: number;
  imageHeight?: number;
  color: string;
  tags: string[];
  role: string;
  context: string;
  approach: string;
  details: string[];
  story?: { heading: string; body: string }[];
  relatedService?: { href: string; label: string };
  url?: string;
  /** Public deployment linked from the case study and showcase. */
  liveLink?: { href: string; label: string };
  /** A game's own page on this site, linked from its case study and the games section. */
  gamePage?: { href: string; label: string };
  imageNote: string;
  gallery?: { src: string; caption: string; width?: number; height?: number }[];
};

const existingProjects: Project[] = [
  {
    slug: "seitrace",
    name: "Seitrace",
    proves: "We can make a whole blockchain network searchable, from a first lookup to a close look at one address.",
    category: "Blockchain explorer",
    headline: "Complex data. A clearer picture.",
    description: "A readable, searchable interface to the Sei ecosystem.",
    image: "/work/seitrace-archive-home.webp",
    imageWidth: 1600,
    imageHeight: 1487,
    color: "#e5ebee",
    tags: ["Data-rich interfaces", "Frontend"],
    role: "Cavies Studio product development",
    context:
      "An explorer has to make an entire network understandable, from a first transaction lookup to a detailed investigation of an address or contract.",
    approach:
      "Search, network statistics, activity charts, and recent blocks and transactions in one explorer interface. Seitrace was retired in April 2026; the original interface is now online as an archived demo with sample data.",
    details: [
      "Transaction and address exploration",
      "Search and structured data views",
      "Reusable interface components",
    ],
    url: "https://seitrace.com",
    liveLink: { href: "https://seitrace.com", label: "Visit seitrace.com" },
    imageNote: "Explorer homepage · Sample data",
  },
  {
    slug: "captable",
    name: "Cap Table",
    proves: "We can make a strategy game's many connected systems feel like one world and one product.",
    category: "Strategy game",
    headline: "Serious systems. Playful character.",
    description:
      "A character-led interface for an onchain corporate-ladder game.",
    image: "/work/captable.webp",
    imageWidth: 1250,
    imageHeight: 640,
    color: "#e8eddf",
    tags: ["Product interface", "Design engineering"],
    role: "From our product portfolio",
    context:
      "A strategy game brings together hiring, progression, actions, and rewards. Cap Table gives these connected systems a recognisable world of their own.",
    approach:
      "A pixel-art cast and a playful corporate identity connect the launch experience to a dashboard of game actions. Reusable interaction patterns make the many states feel like one product.",
    details: [
      "Game interface and progression flows",
      "Brand expressed in the interface",
      "Responsive web implementation",
    ],
    imageNote: "Pre-launch interface",
  },
  {
    slug: "0dte",
    name: "0DTE",
    proves: "We can give a new kind of market its own look and make its settlement rules easy to read.",
    category: "Expiry-market interface",
    headline: "Bold identity. Clear decisions.",
    description: "A distinctive interface for an onchain expiry market.",
    image: "/work/0dte.webp",
    imageWidth: 1250,
    imageHeight: 640,
    color: "#fae8bc",
    tags: ["Visual identity", "Frontend"],
    role: "From our product portfolio",
    context:
      "An expiry market introduces its own decisions, from selecting a market mood to understanding bonds and settlement. The interface needs to make that product model legible.",
    approach:
      "A bold editorial visual language extends from the landing page into market selection and settlement flows. High-contrast surfaces and progressive disclosure organise the details.",
    details: [
      "Distinctive product art direction",
      "Market selection and settlement flows",
      "Responsive frontend architecture",
    ],
    imageNote: "Pre-launch interface",
    gallery: [
      {
        src: "/work/0dte-board.webp",
        caption: "Market board · Pre-launch",
        width: 1250,
        height: 640,
      },
    ],
  },
  {
    slug: "pocket",
    name: "Pocket",
    proves: "We can make recurring crypto purchases feel simple, with a friendly identity and a focused interface.",
    category: "Consumer finance",
    headline: "Make a complex habit feel simple.",
    description: "An approachable interface for recurring crypto purchases.",
    image: "/work/pocket.webp",
    imageWidth: 1200,
    imageHeight: 630,
    color: "#e9e4f5",
    tags: ["Product design", "Web3 integration"],
    role: "Cavies Studio product development",
    context:
      "Recurring purchases introduce schedules, assets, and wallet interactions. Pocket gives these concepts a friendly home rather than exposing all the complexity at once.",
    approach:
      "A character-led identity accompanies a focused interface for dollar-cost averaging, with clear product education and a consistent visual system.",
    details: [
      "Recurring purchase experience",
      "Wallet-connected frontend",
      "Friendly product branding",
    ],
    imageNote: "Product artwork",
  },
  {
    slug: "pit",
    name: "Pit Finance",
    proves: "We can turn a vault's strategy details into a dashboard that serves a quick look and a deep one.",
    category: "Vault dashboard",
    headline: "Clarity beneath the complexity.",
    description:
      "Strategy details and wallet-connected actions in a focused vault interface.",
    image: "/work/pit.webp",
    imageWidth: 1265,
    imageHeight: 712,
    color: "#dce5f1",
    tags: ["Dashboard", "Frontend integration"],
    role: "Cavies Studio product development",
    context:
      "A vault interface needs to make strategy information, balances, and actions easy to find while preserving the detail needed to understand the product.",
    approach:
      "Overview panels, structured data, and consistent deposit and withdrawal patterns bring the workflow together. The frontend supports both high-level browsing and detailed vault exploration.",
    details: [
      "Vault discovery and overview",
      "Deposit and withdrawal interfaces",
      "Reusable dashboard components",
    ],
    imageNote: "Vault interface",
  },
];

const catalog = [...additionalProjects, ...existingProjects];
const findProject = (slug: string): Project => {
  const project = catalog.find((candidate) => candidate.slug === slug);
  if (!project) throw new Error(`Unknown portfolio project: ${slug}`);
  return project;
};

/**
 * The work list, in the owner's order of 10 December 2026: Beigman
 * Engineering, Reai, Emberline, the studio's games with Schlong after them,
 * Amoeba, vPawHook, Tyche, Tender, then every other product. Past
 * collaborations come last, in `allProjects`.
 */
export const projects: Project[] = [
  ...["beigman-engineering", "reai", "emberline"].map(findProject),
  ...gameProjects,
  ...[
    "schlong",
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
  ].map(findProject),
];
export const allProjects: Project[] = [...projects, ...collaborations];
export const projectNumber = (index: number) =>
  String(index + 1).padStart(2, "0");
