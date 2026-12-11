// /work: the whole work reel (slice 3 of the revamp, 11 Dec 2026). Every entry of the work list in the
// order of All, the five workflow films among them (Meow's 4a of 10 Dec 2026: the films are the first
// department's entries), and the filter by department, which reads `workFilter` in lib/departments.ts.
// Rendered on the server; the page's script gets only what the reel and the list show.
import { departmentNames, departmentPaths, type DepartmentId } from "./menu";
import { workFilter } from "./departments";
import { toReel, type ReelProject } from "./lobby";
import { collaborations, projects } from "./projects";
import { workflowFilmPath, workflowFilms } from "./workflow-demo";

/** One entry of the work list: what the reel shows, the departments it is in, and what it proves (the line
 * under its name in the plain list; the reel does not show it). */
export type WorkEntry = ReelProject & { departments: string[]; proves: string };

/** A chip: its value in the address (`/work?department=<id>`, none for All), its name, and its entries in
 * order, as places in `workEntries`. */
export type WorkFilter = { id: string; label: string; order: number[] };

const departmentIds: DepartmentId[] = ["consulting", "games", "apps"];

/** A film as an entry: its poster, its title, its field, and the words its page uses for its data. */
const films: ReelProject[] = workflowFilms.map((film) => ({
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

// All: Beigman Engineering, Reai, Emberline, the games, Schlong, Amoeba, vPawHook, Tyche, then the five
// films, then the other products as lib/projects.ts has them, then the past collaborations.
const tyche = projects.findIndex((p) => p.slug === "tyche");
if (tyche < 0) throw new Error("The work list places the films after Tyche, which is not a project");
const all: ReelProject[] = [
  ...projects.slice(0, tyche + 1).map(toReel),
  ...films,
  ...projects.slice(tyche + 1).map(toReel),
  ...collaborations.map(toReel),
];

const keys = new Set(all.map((e) => e.slug));
for (const id of departmentIds)
  for (const key of workFilter[id])
    if (!keys.has(key)) throw new Error(`workFilter.${id} names ${key}, which is not on the work list`);

// What each entry proves: a case study's `proves`, a film's own. The build stops on a line that does not
// begin "We can", is longer than 110 characters, holds an em-dash or a digit, or is the same as another's (Meow's 12 Dec 2026 ask:
// "Proves", from booleanandbean.com).
export const provesMaxLength = 110;
const provesOf = new Map<string, string>([
  ...[...projects, ...collaborations].map((p) => [p.slug, p.proves] as const),
  ...workflowFilms.map((f) => [`film/${f.slug}`, f.proves] as const),
]);
const provesSeen = new Set<string>();
for (const e of all) {
  const line = provesOf.get(e.slug) ?? "";
  if (!line.startsWith("We can ") || line.length > provesMaxLength || /[\u2014\d]/.test(line) || provesSeen.has(line))
    throw new Error(
      `${e.name}: its proves line must begin "We can", be at most ${provesMaxLength} characters, hold no em-dash or digit and be its own`,
    );
  provesSeen.add(line);
}

export const workEntries: WorkEntry[] = all.map((e) => {
  const departments = departmentIds.filter((id) => workFilter[id].includes(e.slug)).map((id) => departmentNames[id]);
  // the build stops here: every entry is in at least one department
  if (!departments.length) throw new Error(`${e.name} (${e.slug}) is in no department: add it to workFilter in lib/departments.ts`);
  return { ...e, departments, proves: provesOf.get(e.slug) as string };
});

const placeOf = (key: string) => workEntries.findIndex((e) => e.slug === key);

export const workFilters: WorkFilter[] = [
  { id: "all", label: "All", order: workEntries.map((_, i) => i) },
  ...departmentIds.map((id) => ({
    id: departmentPaths[id].replace(/^\//, ""),
    label: departmentNames[id],
    order: workFilter[id].map(placeOf),
  })),
];

/** The address of a department's own cut of /work: the one its chip makes. */
export const workDepartmentHref = (id: DepartmentId) => `/work?department=${departmentPaths[id].replace(/^\//, "")}`;

// /work's first paint (open items B, 11 Dec 2026). The page is a static export, so its HTML is All's. A
// small script in the page, run as the page is read and before its first paint, marks the document: with
// the department asked for in the address (data-department), and, where the reel will go live (scripting
// on, motion allowed), that it is about to (data-reel="pending"). The styles below follow the first mark:
// the list shows that department's rows, in its order and numbered from 01 (each row carries its place
// in each department as --at-<id>), its chip is drawn as the one chosen, and the reel's band is that
// department's length. lobby.module.css follows the second: the band takes the stage's
// full height and shape from the first paint, so nothing moves when the reel goes live. The app takes both
// marks away once it has drawn the same (components/work/work-view.tsx, components/lobby/reel.tsx). If the
// app's scripts fail (a script that does not load), or are slow (no live reel eight seconds after this
// script ran, whether or not the page has loaded), the second mark goes, and the band is only as tall as its
// title and chips.
const departmentFilters = workFilters.filter((f) => f.id !== "all");

export const workFirstPaintScript = `(function(){try{var d=document.documentElement,q=new URLSearchParams(location.search).get("department");if(${JSON.stringify(departmentFilters.map((f) => f.id))}.indexOf(q)>=0)d.setAttribute("data-department",q);if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.setAttribute("data-reel","pending");var drop=function(){if(!document.querySelector("#work[data-live]"))d.removeAttribute("data-reel")};addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="SCRIPT")drop()},true);setTimeout(drop,8000)}catch(e){}})()`;

export const workFirstPaintStyle = [
  ...departmentFilters.map((f) => {
    const mark = `html[data-department="${f.id}"]`;
    return (
      `${mark} #work{--count:${f.order.length}!important}` +
      `${mark} #list [data-work-row]:not([data-in~="${f.id}"]),${mark} #collaborations:not([data-in~="${f.id}"]){display:none}` +
      `${mark} #list [data-work-row]{order:var(--at-${f.id})}` +
      `${mark} #list [data-work-num]::after{counter-reset:work-at var(--at-${f.id});content:counter(work-at,decimal-leading-zero);font-size:12px}` +
      `${mark} #work button[data-filter="${f.id}"]{background:var(--ink);border-color:var(--ink);color:var(--paper)}`
    );
  }),
  `html[data-department] #work button[data-filter="all"]{background:var(--paper);border-color:var(--line);color:var(--ink)}`,
  `html[data-department] #list ol{display:flex;flex-direction:column}`,
  `html[data-department] #list [data-work-num]{font-size:0}`,
].join("");
