// The site's menu, the departments' names and their pages' addresses, kept apart from lib/lobby.ts so the
// menu's script does not carry the projects. The names are version B's, picked on 10 Dec 2026
// (docs/PLAN.md).
export const departmentNames = {
  consulting: "Business systems",
  games: "Games",
  apps: "Websites and apps",
} as const;

export type DepartmentId = keyof typeof departmentNames;

/** Each department's page (slice 2, 11 Dec 2026). The seat's call: an address changes here, in one line. */
export const departmentPaths: Record<DepartmentId, string> = {
  consulting: "/business-systems",
  games: "/games",
  apps: "/apps",
};

export const departmentNumbers: Record<DepartmentId, string> = {
  consulting: "01",
  games: "02",
  apps: "03",
};

/** The menu: each department to its page, then Work. */
export const menuLinks: { href: string; label: string; number: string | null }[] = [
  ...(["consulting", "games", "apps"] as const).map((id) => ({
    href: departmentPaths[id],
    label: departmentNames[id],
    number: departmentNumbers[id],
  })),
  { href: "/work", label: "Work", number: null },
];
