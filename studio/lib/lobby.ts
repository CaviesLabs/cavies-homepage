// The lobby: the home page (/). Its words, its three departments and the short cut of projects its reel
// shows. The look was accepted on 10 Dec 2026 (docs/PLAN.md, "Meow's answer on round 1 of the target").
import { departmentNames, type DepartmentId } from "./menu";
import { allProjects, type Project } from "./projects";

export type Department = {
  id: DepartmentId;
  number: string;
  /** The name in the directory, on the card and in the site's menu. */
  name: string;
  line: string;
  things: string[];
  /** Where the card leads until the department pages exist (slice 2), and its second link. */
  enter: string;
  second?: { href: string; label: string };
  /** The directory's window shows the first; the card's window shows two (the consulting card's is live). */
  pictures: { src: string; width: number; height: number; alt: string }[];
};

/** Stills of the live window's own shot (components/lobby/plan-world.ts), taken from the page: the card's
 * window on a laptop and on a phone (with the movement off), and a strip of the plan's lines with no words
 * for the directory's window. */
export const planStills = {
  wide: { src: "/lobby/plan-still-wide.webp", width: 1600, height: 1400, alt: "" },
  phone: { src: "/lobby/plan-still-phone.webp", width: 720, height: 720, alt: "" },
  strip: { src: "/lobby/plan-strip.webp", width: 1600, height: 500, alt: "" },
};

/** The lobby's headline, set with its second sentence in the serif italic. */
export const statement = "We build the systems. You make the calls.";
export const kicker = "Cavies Studio";

export const departments: Department[] = [
  {
    id: "consulting",
    number: "01",
    name: departmentNames.consulting,
    line: "Software and workflows built around how your business already runs.",
    things: ["Twelve fields of work, shown live", "Five films of a whole job", "How a job runs"],
    enter: "/in-action",
    pictures: [{ ...planStills.strip, alt: "The made-up floor plan from the In action page, in lines of light" }],
  },
  {
    id: "games",
    number: "02",
    name: departmentNames.games,
    line: "Our own games, and playable ads for other studios' games.",
    things: ["Oddly Orderly, a cozy puzzle game", "Three playable ads to try", "Four games in development"],
    enter: "/games/oddly-orderly",
    second: { href: "/playable-ads", label: "Playable ads" },
    pictures: [
      { src: "/work/oddly-orderly-keys.webp", width: 1920, height: 1080, alt: "Oddly Orderly: keys by the door" },
      { src: "/work/oddly-orderly-cutlery.webp", width: 1920, height: 1080, alt: "Oddly Orderly: a cutlery drawer" },
    ],
  },
  {
    id: "apps",
    number: "03",
    name: departmentNames.apps,
    line: "Websites, product interfaces and apps, designed and built.",
    things: ["Websites for businesses", "Product interfaces and dashboards", "Case studies with every screen"],
    enter: "/services/business-websites",
    second: { href: "#work", label: "See the work" },
    pictures: [
      { src: "/work/emberline-parallel-calculator.webp", width: 1920, height: 1200, alt: "Emberline's radiant heat calculator with example values" },
      { src: "/work/reai-home.webp", width: 1920, height: 1200, alt: "Reai's product website" },
    ],
  },
];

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

const toReel = (p: Project): ReelProject => ({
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
});

/** The lobby's short cut, in Meow's order (10 Dec 2026): Beigman Engineering, Reai, Emberline, the studio's
 * games (Oddly Orderly first), then Amoeba, vPawHook and Tyche, until there are eight. The whole list is
 * on /work. */
export const lobbyCut = [
  "beigman-engineering",
  "reai",
  "emberline",
  "oddly-orderly",
  "butterpaw",
  "all-brain-no-luck",
  "browser-games",
  "amoeba",
] as const;

export const lobbyReel: ReelProject[] = lobbyCut.map((slug) => {
  const p = allProjects.find((x) => x.slug === slug);
  if (!p) throw new Error(`The lobby's cut names ${slug}, which is not a project`);
  return toReel(p);
});

/** The widths scripts/prepare-images.mjs writes for every picture (next.config.ts lists them). */
export const pictureWidths = [384, 640, 1080, 1536, 1920];
export const srcSetOf = (src: string) =>
  pictureWidths.map((w) => `/_img${src.replace(/\.[a-z]+$/i, "")}-${w}.webp ${w}w`).join(", ");
export const pictureAt = (src: string, w: number) => `/_img${src.replace(/\.[a-z]+$/i, "")}-${w}.webp`;
