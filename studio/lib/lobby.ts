// The lobby's target page: /lobby (version A) and /lobby/b (version B). The same page with different
// words, for Meow to pick a look and a set of labels. Noindex, out of the sitemap, linked from nowhere.
// The brief: studio-os growth/showcase/revamp/briefs/target-r1-brief.md.
import { allProjects, type Project } from "./projects";

export type LobbyVersion = "a" | "b";

export type Department = {
  id: "consulting" | "games" | "apps";
  number: string;
  /** The name in the directory and on the card. */
  name: string;
  /** The name in the page's own header. */
  short: string;
  line: string;
  things: string[];
  showpiece: { href: string; label: string };
  /** The directory's window shows the first; the card's window shows two (the consulting card's is live). */
  pictures: { src: string; width: number; height: number; alt: string }[];
};

const lines = {
  consulting: "Software and workflows built around how your business already runs.",
  games: "Our own games, and playable ads for other studios' games.",
  apps: "Websites, product interfaces and apps, designed and built.",
};

/** Stills of the live window's own shot (components/lobby/plan-world.ts), taken from the page: the card's
 * window on a laptop and on a phone (with the movement off), and a strip of the plan's lines with no words
 * for the directory's window. */
export const planStills = {
  wide: { src: "/lobby/plan-still-wide.webp", width: 1600, height: 1400, alt: "" },
  phone: { src: "/lobby/plan-still-phone.webp", width: 720, height: 720, alt: "" },
  strip: { src: "/lobby/plan-strip.webp", width: 1600, height: 500, alt: "" },
};
const planStill = { ...planStills.strip, alt: "The made-up floor plan from the In action page, in lines of light" };

const pictures = {
  consulting: [planStill],
  games: [
    { src: "/work/oddly-orderly-keys.webp", width: 1920, height: 1080, alt: "Oddly Orderly: keys by the door" },
    { src: "/work/oddly-orderly-cutlery.webp", width: 1920, height: 1080, alt: "Oddly Orderly: a cutlery drawer" },
  ],
  apps: [
    { src: "/work/emberline-parallel-calculator.webp", width: 1920, height: 1200, alt: "Emberline's radiant heat calculator with example values" },
    { src: "/work/reai-home.webp", width: 1920, height: 1200, alt: "Reai's product website" },
  ],
};

const things = {
  consulting: ["Twelve fields of work, shown live", "Five films of a whole job", "How a job runs"],
  games: ["Oddly Orderly, a cozy puzzle game", "Three playable ads to try", "Four games in development"],
  apps: ["Websites for businesses", "Product interfaces and dashboards", "Case studies with every screen"],
};

const showpieces = {
  consulting: { href: "/in-action", label: "See it in action" },
  games: { href: "/games/oddly-orderly", label: "Visit Oddly Orderly" },
  apps: { href: "#work", label: "See the work" },
};

const names: Record<LobbyVersion, Record<Department["id"], [string, string]>> = {
  a: {
    consulting: ["Implementation consulting", "Consulting"],
    games: ["Game development", "Games"],
    apps: ["Front-end engineering and apps", "Front-end"],
  },
  b: {
    consulting: ["Business systems", "Business systems"],
    games: ["Games", "Games"],
    apps: ["Websites and apps", "Websites and apps"],
  },
};

export const statement = "We build the systems. You make the calls.";

export const lobbyCopy: Record<LobbyVersion, { path: string; title: string; kicker: string; headline: string | null }> = {
  a: { path: "/lobby", title: "Lobby, version A", kicker: "Cavies Studio", headline: statement },
  b: { path: "/lobby/b", title: "Lobby, version B", kicker: "Cavies Studio. Three departments.", headline: null },
};

export const departments = (version: LobbyVersion): Department[] =>
  (["consulting", "games", "apps"] as const).map((id, k) => ({
    id,
    number: String(k + 1).padStart(2, "0"),
    name: names[version][id][0],
    short: names[version][id][1],
    line: lines[id],
    things: things[id],
    showpiece: showpieces[id],
    pictures: pictures[id],
  }));

/** One project in the reel: only what the reel shows, so the page's own script stays small. */
export type ReelProject = {
  slug: string;
  name: string;
  category: string;
  description: string;
  role: string;
  status: string | null;
  note: string;
  kind: "Product" | "Game" | "Past collaboration";
  image: string;
  width: number;
  height: number;
};

const kindOf = (p: Project): ReelProject["kind"] =>
  p.kind === "game" ? "Game" : p.kind === "collaboration" ? "Past collaboration" : "Product";

/** The 31 projects in the site's own order: products, then games, then past collaborations. */
export const reelProjects: ReelProject[] = allProjects.map((p) => ({
  slug: p.slug,
  name: p.name,
  category: p.category,
  description: p.description,
  role: p.role,
  status: p.status ?? null,
  note: p.imageNote,
  kind: kindOf(p),
  image: p.image,
  width: p.imageWidth ?? 1440,
  height: p.imageHeight ?? 960,
}));

/** The widths scripts/prepare-images.mjs writes for every picture (next.config.ts lists them). */
export const pictureWidths = [384, 640, 1080, 1536, 1920];
export const srcSetOf = (src: string) =>
  pictureWidths.map((w) => `/_img${src.replace(/\.[a-z]+$/i, "")}-${w}.webp ${w}w`).join(", ");
export const pictureAt = (src: string, w: number) => `/_img${src.replace(/\.[a-z]+$/i, "")}-${w}.webp`;
