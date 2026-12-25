// The lobby: the home page (/). Its words, its three departments and the short cut of projects its reel
// shows. The look was accepted on 10 Dec 2026 (docs/PLAN.md, "Meow's answer on round 1 of the target").
import { departmentNames, departmentPaths, type DepartmentId } from "./menu";
import { allProjects, type Project } from "./projects";
import { workflowFilmPath, workflowFilms } from "./workflow-demo";

export type Department = {
  id: DepartmentId;
  number: string;
  /** The name in the directory, on the card and in the site's menu. */
  name: string;
  line: string;
  /** The card's three things; one with an address is a link to that part of the department's page. */
  things: (string | { label: string; href: string })[];
  /** The department's page, where the card's "Enter the department" leads, and the card's second link. */
  enter: string;
  second?: { href: string; label: string };
  /** The card's window shows up to two (the consulting card's window is live and shows none of these). */
  pictures: { src: string; width: number; height: number; alt: string }[];
};

/** Stills of the live window's own shot (components/lobby/plan-world.ts), taken from the page: the card's
 * window on a laptop and on a phone (with the movement off). */
export const planStills = {
  wide: { src: "/lobby/plan-still-wide.webp", width: 1600, height: 1400, alt: "" },
  phone: { src: "/lobby/plan-still-phone.webp", width: 720, height: 720, alt: "" },
};

/** The lobby's headline, set with its second sentence in the serif italic. */
export const statement = "We build the systems. You make the calls.";
export const kicker = "Cavies Studio";

/** The top's one sentence under the headline, and its two actions (Meow, 12 Dec 2026: "straight into the point"). */
export const lead =
  "Business systems, games, websites and apps, for businesses in Australia and worldwide. Tell us what you need and a person replies within one business day.";

/** The top's card, "Ways to start", smallest first: lines the site already says, no price. */
export const waysToStart: { name: string; value: string; line: string }[] = [
  { name: "A written reply", value: "Free", line: "What we would build first, and why." },
  { name: "A call or a quick demo", value: "Free", line: "Ask for one in your message." },
  { name: "A scoped job", value: "Quoted up front", line: "The scope and the fee are agreed before kickoff." },
];

export const departments: Department[] = [
  {
    id: "consulting",
    number: "01",
    name: departmentNames.consulting,
    line: "Software and workflows built around how your business already runs.",
    things: [
      "Twelve fields of work, shown live",
      { label: "Five films of a whole job", href: `${departmentPaths.consulting}#films` },
      "How a job runs",
    ],
    enter: departmentPaths.consulting,
    pictures: [],
  },
  {
    id: "games",
    number: "02",
    name: departmentNames.games,
    line: "Our own games, and playable ads for other studios' games.",
    things: ["Oddly Orderly, a cozy puzzle game", "Three playable ads to try", "Our own games"],
    enter: departmentPaths.games,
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
    enter: departmentPaths.apps,
    second: { href: "#work", label: "See the work" },
    pictures: [
      { src: "/work/emberline-parallel-calculator.webp", width: 1920, height: 1200, alt: "Emberline's radiant heat calculator with example values" },
      { src: "/work/reai-home.webp", width: 1920, height: 1200, alt: "Reai's product website" },
    ],
  },
];

/** One entry in the reel: only what the reel shows, so the page's own script stays small. On the lobby
 * each is a project; on /work a film is one too (lib/work.ts). `slug` is the entry's key. */
export type ReelProject = {
  slug: string;
  href: string;
  name: string;
  category: string;
  description: string;
  role: string | null;
  status: string | null;
  note: string;
  kind: "Product" | "Game" | "Past collaboration" | "Film";
  image: string;
  width: number;
  height: number;
};

const kindOf = (p: Project): ReelProject["kind"] =>
  p.kind === "game" ? "Game" : p.kind === "collaboration" ? "Past collaboration" : "Product";

export const toReel = (p: Project): ReelProject => ({
  slug: p.slug,
  href: `/work/${p.slug}`,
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

/** A workflow film as a reel entry: its poster, its title, its field, and the words its page uses for its
 * data. The lobby's cut and /work (lib/work.ts) show the films through this. */
export const filmEntries: ReelProject[] = workflowFilms.map((film) => ({
  slug: `film/${film.slug}`,
  href: workflowFilmPath(film),
  name: film.title,
  category: film.field,
  description: film.summary,
  role: null,
  status: null,
  note: "Sample data, with made-up names and values",
  kind: "Film",
  image: film.poster,
  width: film.width,
  height: film.height,
}));

/** The lobby's short cut: Beigman Engineering, Reai, Emberline, Oddly Orderly, a film, All Brain No Luck,
 * the browser games and a second film. The order is Meow's (10 Dec 2026); on 25 Dec 2026 he approved two
 * films in the places of Butterpaw (retired) and Amoeba (shut down), and may reorder. The whole list is on
 * /work. */
export const lobbyCut = [
  "beigman-engineering",
  "reai",
  "emberline",
  "oddly-orderly",
  "film/office",
  "all-brain-no-luck",
  "browser-games",
  "film/fire",
] as const;

export const lobbyReel: ReelProject[] = lobbyCut.map((slug) => {
  const film = filmEntries.find((x) => x.slug === slug);
  if (film) return film;
  const p = allProjects.find((x) => x.slug === slug);
  if (!p) throw new Error(`The lobby's cut names ${slug}, which is not a project or a film`);
  return toReel(p);
});
