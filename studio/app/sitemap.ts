import type { MetadataRoute } from "next";
import { allProjects } from "@/lib/projects";
import { projectGalleries } from "@/lib/project-galleries";
import {
  gamePaths,
  pressAssets,
  pressScreenshots,
  screenshots,
  trailer,
} from "@/lib/oddly-orderly";
import { nccDatesOn } from "@/lib/held-pages";
import { departmentPaths } from "@/lib/menu";
import { nccDatesPath } from "@/lib/ncc-dates";
import { hub, toolPagePath, toolsWithPages } from "@/lib/practice-tools";
import { practicesPath, toolsPath } from "@/lib/practices";
import { absoluteUrl } from "@/lib/seo";
import { workflowFilmPath, workflowFilms, workflowIndexPath } from "@/lib/workflow-demo";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/") },
    { url: absoluteUrl(departmentPaths.consulting) },
    { url: absoluteUrl(departmentPaths.games) },
    { url: absoluteUrl(departmentPaths.apps) },
    { url: absoluteUrl("/work") },
    { url: absoluteUrl("/in-action") },
    // the workflow films: the list, then each film's page with its poster
    { url: absoluteUrl(workflowIndexPath) },
    ...workflowFilms.map((film) => ({
      url: absoluteUrl(workflowFilmPath(film)),
      images: [absoluteUrl(film.poster)],
    })),
    { url: absoluteUrl("/services/business-websites") },
    { url: absoluteUrl(practicesPath) },
    // the free tools: the hub, then each tool's page, with the pictures each one shows
    { url: absoluteUrl(toolsPath), images: [absoluteUrl(hub.picture.src)] },
    ...toolsWithPages.map(({ page }) => ({
      url: absoluteUrl(toolPagePath(page)),
      images: [page.screen.src, page.output.picture.src].map(absoluteUrl),
    })),
    ...(nccDatesOn ? [{ url: absoluteUrl(nccDatesPath) }] : []),
    { url: absoluteUrl("/playable-ads") },
    { url: absoluteUrl("/contact") },
    { url: absoluteUrl("/privacy") },
    ...allProjects.map((project) => ({
      url: absoluteUrl(`/work/${project.slug}`),
      images: [
        project.image,
        ...(project.gallery ?? []).map((image) => image.src),
        ...(projectGalleries[project.slug] ?? []).map((image) => image.src),
      ].map(absoluteUrl),
    })),
    {
      url: absoluteUrl(gamePaths.game),
      images: [
        pressAssets.logo.src,
        trailer.poster,
        ...screenshots.map((shot) => shot.src),
      ].map(absoluteUrl),
    },
    {
      url: absoluteUrl(gamePaths.press),
      images: [
        ...pressScreenshots.map((shot) => shot.src),
        pressAssets.logo.src,
        pressAssets.icon.src,
        pressAssets.capsule.src,
      ].map(absoluteUrl),
    },
    { url: absoluteUrl(gamePaths.support) },
    { url: absoluteUrl(gamePaths.privacy) },
  ];
}
