/**
 * The workflow demo film's page (app/workflow/workflow-film-page.tsx): its addresses, its film and
 * its chapters.
 *
 * The film lives at `workflowDemoPath` (app/workflow/fire). `/workflow` (app/workflow) shows the same
 * page for now, with its canonical address set to the film's; later it becomes the list of examples.
 * Both are noindex, out of the sitemap and linked from nowhere until Meow says otherwise.
 *
 * The film, its poster and its social picture are static files in public/showcase/. A new cut gets
 * new file names (never the old ones), so no cached copy of an earlier cut is ever served; the
 * `/showcase/workflow-demo*` rule in public/_headers must keep matching them. Keep the film under
 * 25 MiB (26,214,400 bytes), the most a Workers static asset may be.
 *
 * No product is named in the words: the film shows real tools, but the point is that the work fits
 * whichever ones a business uses.
 */
export const workflowDemoPath = "/workflow/fire";
export const workflowIndexPath = "/workflow";

export const workflowDemoFilm = {
  src: "/showcase/workflow-demo-fire.mp4",
  poster: "/showcase/workflow-demo-fire-poster.webp",
  socialImage: "/showcase/workflow-demo-fire-og.jpg",
  width: 1920,
  height: 1080,
  title: "One job, start to finish: the workflow demo film",
};

/** The music under the film, credited under the player as its CC BY 4.0 licence asks. */
export const workflowDemoMusic = {
  credit: 'Music: "Dreamer" by Kevin MacLeod (incompetech.com).',
  licence: "Creative Commons Attribution 4.0",
  licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
};

/** What each part of the film shows, in the film's own words, so the page says the same without the video. */
export const workflowDemoChapters = [
  {
    title: "The register",
    description:
      "A job is entered once, as one row: twelve facts that every document repeats. It can live in the tools you already use, or in a system built for you.",
  },
  {
    title: "The proposal and the report",
    description:
      "The fee proposal fills from that row. So does the report: title page, headers, numbers.",
  },
  {
    title: "The calculation",
    description:
      "Inputs in one place. Checks built in: a missing input stops the result. A table and a paragraph, ready for the report.",
  },
  {
    title: "Our own calculator",
    description:
      "The same numbers in our own calculator, with every step of the working shown. A marked-up drawing becomes a schedule. Anything incomplete is stopped.",
  },
  {
    title: "A drafted section",
    description:
      "An AI model drafts one section of the report from the brief and lists what the engineer must decide. The model is your choice, or one you host.",
  },
  {
    title: "The draft email",
    description:
      "It all lands as a draft email, files attached. A person reviews, signs and sends.",
  },
];
