/**
 * The workflow demo film's page (app/workflow/page.tsx): its address, its film and its chapters.
 *
 * The address lives here and in the route folder's name (app/workflow). To rename the page, rename
 * the folder and change `workflowDemoPath` to match. The page is noindex, out of the sitemap and
 * linked from nowhere until Meow says otherwise.
 *
 * The film and its poster are static files at fixed paths. A new cut replaces the two files in
 * public/showcase/ under the same names; the page reads nothing else from them. Keep the film under
 * 25 MiB (26,214,400 bytes), the most a Workers static asset may be.
 */
export const workflowDemoPath = "/workflow";

export const workflowDemoFilm = {
  src: "/showcase/workflow-demo.mp4",
  poster: "/showcase/workflow-demo-poster.webp",
  width: 1920,
  height: 1080,
  title: "One job, start to finish: the workflow demo film",
};

/** What each part of the film shows, so the page says the same without the video. */
export const workflowDemoChapters = [
  {
    title: "The register",
    description:
      "A new job is entered once, as one row in an Excel register: the facts every document repeats.",
  },
  {
    title: "The proposal and the report",
    description:
      "In Word, the fee proposal fills from that row. So does the report: title page, headers and numbers.",
  },
  {
    title: "The calculation",
    description:
      "In Excel, the inputs sit in one place. A missing input stops the result until it is put back.",
  },
  {
    title: "Our own calculator",
    description:
      "The same numbers in our calculator, with every step of the working shown. A marked-up drawing becomes a schedule.",
  },
  {
    title: "A drafted section",
    description:
      "Claude drafts one section of the report from the brief and lists what the engineer must decide.",
  },
  {
    title: "The draft email",
    description:
      "Everything lands as a draft email in Outlook with the files attached. A person reviews, signs and sends.",
  },
];
