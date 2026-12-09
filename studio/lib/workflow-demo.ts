/**
 * The workflow demo films: one entry per film. Each entry is one page at `/workflow/<slug>`
 * (app/workflow/[film]) and one card on the list at `workflowIndexPath` (app/workflow). The next
 * film is a new entry here, not a new page.
 *
 * Every address is noindex, out of the sitemap and linked from nowhere else on the site until Meow
 * says otherwise.
 *
 * Each film, its poster and its social picture are static files in public/showcase/. A new cut gets
 * new file names (never the old ones), so no cached copy of an earlier cut is ever served; the
 * `/showcase/workflow-demo*` rule in public/_headers must keep matching them. Keep each film under
 * 25 MiB (26,214,400 bytes), the most a Workers static asset may be.
 *
 * No product is named in the words: the films show real tools, but the point is that the work fits
 * whichever ones a business uses. Every job, name and value in them is made up.
 */
export const workflowIndexPath = "/workflow";

export type WorkflowFilm = {
  /** The page's address is `/workflow/<slug>`. */
  slug: string;
  /** The field the sample job is in, as the list's card names it. */
  field: string;
  /** One line for the list's card. */
  summary: string;
  src: string;
  poster: string;
  socialImage: string;
  width: number;
  height: number;
  /** The film's length in whole seconds, rounded down as the player shows it, shown on the card. */
  seconds: number;
  /** The video's accessible name, and the social picture's alt text. */
  label: string;
  socialAlt: string;
  /** The page's title and description, for the head and link previews. */
  title: string;
  description: string;
  /** The sentences under the page's heading. The last says what the sample job is. */
  lead: string;
  /** What each part of the film shows, in the film's own words, so the page says the same without the video. */
  chapters: { title: string; description: string }[];
};

export const workflowFilms: WorkflowFilm[] = [
  {
    slug: "fire",
    field: "Fire engineering",
    summary:
      "From one register row to a fee proposal, a report, a calculation and a drafted section.",
    src: "/showcase/workflow-demo-fire.mp4",
    poster: "/showcase/workflow-demo-fire-poster.webp",
    socialImage: "/showcase/workflow-demo-fire-og.jpg",
    width: 1920,
    height: 1080,
    seconds: 170,
    label: "One job, start to finish: the workflow demo film",
    socialAlt: "One job, start to finish: a still from the workflow demo film",
    title: "One job, start to finish",
    description:
      "A short film of one sample job going from a register entry to a fee proposal, a report, a calculation and a draft email. A person reviews, signs and sends.",
    lead: "One job goes from a single entry in a register to a fee proposal, a report, a calculation and a draft email, in the tools a practice already uses. A person reviews, signs and sends. This example is a fire engineering job on sample data, with made-up names and values.",
    chapters: [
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
    ],
  },
  {
    slug: "architectural",
    field: "Architectural",
    summary:
      "A marked-up drawing becomes a room and area schedule, beside the fee proposal and the report.",
    src: "/showcase/workflow-demo-architectural.mp4",
    poster: "/showcase/workflow-demo-architectural-poster.webp",
    socialImage: "/showcase/workflow-demo-architectural-og.jpg",
    width: 1920,
    height: 1080,
    seconds: 184,
    label: "One job, start to finish: the architectural workflow demo film",
    socialAlt:
      "One job, start to finish: a still from the architectural workflow demo film",
    title: "One architectural job, start to finish",
    description:
      "A short film of one sample job going from a drawing to a fee proposal, a report, an area calculation, a room schedule and a draft email. A person reviews, signs and sends.",
    lead: "A drawing comes in. The job goes from a single entry in a register to a fee proposal, a report, an area calculation, a room schedule and a draft email, in the tools a practice already uses. A person reviews, signs and sends. This example is a room and area schedule job for an architectural practice, on sample data, with made-up names and values.",
    chapters: [
      {
        title: "The register",
        description:
          "A drawing comes in. The job is entered once, as one row: twelve facts that every document repeats. It can live in the tools you already use, or in a system built for you.",
      },
      {
        title: "The proposal and the report",
        description:
          "The fee proposal fills from that row. So does the report: title page, headers, numbers.",
      },
      {
        title: "The area calculation",
        description:
          "Inputs in one place. Checks built in: a missing input stops the result. A table and a paragraph, ready for the report.",
      },
      {
        title: "The schedule",
        description:
          "The marked-up drawing becomes a schedule. Click a row to see the room on the drawing. An incomplete mark is stopped, never guessed.",
      },
      {
        title: "A drafted section",
        description:
          "An AI model drafts one section from the brief and lists what the designer must decide. The model is your choice, or one you host.",
      },
      {
        title: "The draft email",
        description:
          "It all lands as a draft email, files attached. A person reviews, signs and sends.",
      },
    ],
  },
];

export const workflowFilmPath = (film: WorkflowFilm) =>
  `${workflowIndexPath}/${film.slug}`;

export const workflowFilmBySlug = (slug: string) =>
  workflowFilms.find((film) => film.slug === slug);

/** A film's length as the card shows it, such as "2:51". */
export const workflowFilmLength = (film: WorkflowFilm) =>
  `${Math.floor(film.seconds / 60)}:${String(film.seconds % 60).padStart(2, "0")}`;

/** The music under every film, credited under the player as its CC BY 4.0 licence asks. */
export const workflowDemoMusic = {
  credit: 'Music: "Dreamer" by Kevin MacLeod (incompetech.com).',
  licence: "Creative Commons Attribution 4.0",
  licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
};
