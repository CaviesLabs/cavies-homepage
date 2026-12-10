// The site's menu and the departments' names, kept apart from lib/lobby.ts so the menu's script does not
// carry the projects. The names are version B's, picked on 10 Dec 2026 (docs/PLAN.md).
export const departmentNames = {
  consulting: "Business systems",
  games: "Games",
  apps: "Websites and apps",
} as const;

export type DepartmentId = keyof typeof departmentNames;

/** The menu: each department to its card on the lobby (until the department pages exist), then Work. */
export const menuLinks: { href: string; label: string; number: string | null }[] = [
  { href: "/#consulting", label: departmentNames.consulting, number: "01" },
  { href: "/#games", label: departmentNames.games, number: "02" },
  { href: "/#apps", label: departmentNames.apps, number: "03" },
  { href: "/work", label: "Work", number: null },
];
