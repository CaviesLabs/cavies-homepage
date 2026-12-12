/**
 * The workflow demo films: one entry per film. Each entry is one page at `/workflow/<slug>`
 * (app/workflow/[film]) and one card on the list at `workflowIndexPath` (app/workflow). The next
 * film is a new entry here, not a new page.
 *
 * Every address is indexable and in the sitemap (app/sitemap.ts), with its own title, description and
 * social picture: Meow's 4a of 10 Dec 2026, built in slice 4 of the revamp. The films' row on
 * /business-systems shows each card, in this order (components/department, `FilmRow`); each film is an
 * entry of the work list on /work (lib/work.ts); the In action page links them.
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
  /** What the film shows the studio can do for the next buyer, as a case study's `proves` (lib/projects.ts):
   * the "Proves" row on the film's page and its line on /work's list. */
  proves: string;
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

// The list shows the films in this order.
export const workflowFilms: WorkflowFilm[] = [
  {
    slug: "office",
    field: "Office work",
    proves: "We can turn one enquiry, entered once, into a quote, an agreement and a draft email a person signs off.",
    summary:
      "From one enquiry to a quote, a service agreement, a plan comparison and a drafted section.",
    src: "/showcase/workflow-demo-office.mp4",
    poster: "/showcase/workflow-demo-office-poster.webp",
    socialImage: "/showcase/workflow-demo-office-og.jpg",
    width: 1920,
    height: 1080,
    seconds: 96,
    label: "One job, start to finish: the office workflow demo film",
    socialAlt: "One job, start to finish: a still from the office workflow demo film",
    title: "One office job, start to finish",
    description:
      "A short film of one sample enquiry going from a register entry to a quote, a service agreement, a plan comparison and a draft email. A person reviews, signs and sends.",
    lead: "An enquiry goes from a single entry in a register to a quote, a service agreement, a plan comparison and a draft email, in the tools a business already uses. A person reviews, signs and sends. This example is a service business quoting a customer, on sample data, with made-up names and values.",
    chapters: [
      {
        title: "The register",
        description:
          "An enquiry is entered once, as one row: twelve facts that every document repeats. It can live in the tools you already use, or in a system built for you.",
      },
      {
        title: "The quote and the agreement",
        description: "The quote fills from that row. So does the agreement.",
      },
      {
        title: "The plan comparison",
        description:
          "Inputs in one place. Checks built in: a missing input stops the result. A table and a paragraph, ready for the agreement.",
      },
      {
        title: "A drafted section",
        description:
          "An AI model drafts a section from the enquiry and lists what the account manager must decide. The model is your choice, or one you host.",
      },
      {
        title: "The draft email",
        description:
          "It all lands as a draft email, files attached. A person reviews, signs and sends.",
      },
    ],
  },
  {
    slug: "fire",
    field: "Fire engineering",
    proves: "We can fill a fee proposal and a report from one line of a job register, with the working shown.",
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
    title: "One fire engineering job, start to finish",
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
    slug: "fire-services",
    field: "Fire services",
    proves: "We can count devices off a marked-up drawing, zone by zone, and show where the designer's count differs.",
    summary:
      "Marked-up layouts become a device schedule, zone by zone, beside the fee proposal and the report.",
    src: "/showcase/workflow-demo-fire-services.mp4",
    poster: "/showcase/workflow-demo-fire-services-poster.webp",
    socialImage: "/showcase/workflow-demo-fire-services-og.jpg",
    width: 1920,
    height: 1080,
    seconds: 182,
    label: "One job, start to finish: the fire services workflow demo film",
    socialAlt:
      "One job, start to finish: a still from the fire services workflow demo film",
    title: "One fire services job, start to finish",
    description:
      "A short film of one sample job going from a drawing to a fee proposal, a report, a count sheet, a device schedule and a draft email. A person reviews, signs and sends.",
    lead: "A drawing comes in. The job goes from a single entry in a register to a fee proposal, a report, a count sheet, a device schedule and a draft email, in the tools a practice already uses. A person reviews, signs and sends. This example is a device schedule counted off sample layouts, with made-up names and values. It counts, groups and compares with the designer's own list.",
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
        title: "The count sheet",
        description:
          "Inputs in one place. Checks built in: a missing count stops the totals. A table and a paragraph, ready for the report.",
      },
      {
        title: "The schedule",
        description:
          "The marked-up drawing becomes a schedule, zone by zone. Click a row to see it on the drawing. Type your own count, and it shows where they differ. An incomplete mark is stopped, never guessed.",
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
  {
    slug: "architectural",
    field: "Architectural",
    proves: "We can turn a marked-up drawing into a room and area schedule that stops at an unfinished mark, never guesses.",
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
  {
    slug: "access",
    field: "Access",
    proves: "We can check the doors and ramps on a drawing against limits the consultant sets, and do the sums.",
    summary:
      "A marked-up drawing becomes a schedule of doors and ramps, beside the fee proposal and the report.",
    src: "/showcase/workflow-demo-access.mp4",
    poster: "/showcase/workflow-demo-access-poster.webp",
    socialImage: "/showcase/workflow-demo-access-og.jpg",
    width: 1920,
    height: 1080,
    seconds: 179,
    label: "One job, start to finish: the access workflow demo film",
    socialAlt:
      "One job, start to finish: a still from the access workflow demo film",
    title: "One access job, start to finish",
    description:
      "A short film of one sample job going from a drawing to a fee proposal, a report, a calculation, a door and ramp schedule and a draft email. A person reviews, signs and sends.",
    lead: "A drawing comes in. The job goes from a single entry in a register to a fee proposal, a report, a calculation, a door and ramp schedule and a draft email, in the tools a practice already uses. A person reviews, signs and sends. This example is a review of doors and ramps on a sample drawing, with made-up names and values. The limits are typed in by the consultant.",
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
        title: "The calculation",
        description:
          "Inputs in one place. Checks built in: a missing input stops the result. A table and a paragraph, ready for the report.",
      },
      {
        title: "The schedule",
        description:
          "The marked-up drawing becomes a schedule. You enter the limits. It does the sums. Click a row to see it on the drawing. An incomplete mark is stopped, never guessed.",
      },
      {
        title: "A drafted section",
        description:
          "An AI model drafts one section from the brief and lists what the consultant must decide. The model is your choice, or one you host.",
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

/** A film's length as the card shows it, such as "2:50". */
export const workflowFilmLength = (film: WorkflowFilm) =>
  `${Math.floor(film.seconds / 60)}:${String(film.seconds % 60).padStart(2, "0")}`;

/** The same length in words, for screen readers, such as "2 minutes 50 seconds". */
export const workflowFilmSpokenLength = (film: WorkflowFilm) => {
  const minutes = Math.floor(film.seconds / 60);
  const seconds = film.seconds % 60;
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ${seconds} ${seconds === 1 ? "second" : "seconds"}`;
};

/** The music under every film, credited under the player as its CC BY 4.0 licence asks. */
export const workflowDemoMusic = {
  credit: 'Music: "Dreamer" by Kevin MacLeod (incompetech.com).',
  licence: "Creative Commons Attribution 4.0",
  licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
};
