// /work: the whole work reel (slice 3 of the revamp, 11 Dec 2026). Every entry of the work list in the
// order of All, the five workflow films among them (Meow's 4a of 10 Dec 2026: the films are the first
// department's entries), and the filter by department, which reads `workFilter` in lib/departments.ts.
// Rendered on the server; the page's script gets only what the reel and the list show.
import { departmentNames, departmentPaths, type DepartmentId } from "./menu";
import { workFilter } from "./departments";
import { toReel, type ReelProject } from "./lobby";
import { collaborations, projects } from "./projects";
import { workflowFilmPath, workflowFilms } from "./workflow-demo";

/** One entry of the work list: what the reel shows, and the departments it is in. */
export type WorkEntry = ReelProject & { departments: string[] };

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

export const workEntries: WorkEntry[] = all.map((e) => {
  const departments = departmentIds.filter((id) => workFilter[id].includes(e.slug)).map((id) => departmentNames[id]);
  // the build stops here: every entry is in at least one department
  if (!departments.length) throw new Error(`${e.name} (${e.slug}) is in no department: add it to workFilter in lib/departments.ts`);
  return { ...e, departments };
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
