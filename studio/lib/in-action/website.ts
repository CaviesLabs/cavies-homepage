// Scene "And the website it all sits behind": its words and its made-up data. The real thing is the
// studio's business websites, as /services/business-websites describes them; its three steps name the
// scene's steps, in its words. The site followed is the home page of the page's own made-up consultancy,
// Fernhill & Co. Its projects (Penmoor Street offices, Larchfield Library, Corlett Lane homes) are made up.
// No client, no real site, no price, no fee, no traffic or ranking claim.
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "And the website it all sits behind.";
export const servicePath = "/services/business-websites";

export const business = "Fernhill & Co";
export const address = "fernhill.example";

/** Agree the priorities: the business, its audience and the pages it needs. */
export const priorities = [
  { k: "Business", v: "Fernhill & Co, a consultancy" },
  { k: "Audience", v: "Designers and building owners" },
  { k: "Pages", v: "Home, Services, Projects, Contact" },
  { k: "First job", v: "Make it easy to get in touch" },
];

/** The home page's services before launch; the month after, one more is asked for (change.added). */
export const servicesBefore = ["Review reports", "Drawings checked"];
export const sectors = [
  { name: "Commercial", project: "Penmoor Street offices" },
  { name: "Education", project: "Larchfield Library" },
  { name: "Homes", project: "Corlett Lane homes" },
];
/** The visitor's path walked before launch: home to the enquiry form. */
export const journey = ["Home", "Services", "Projects", "Contact", "Enquiry form"];
/** The change asked for the month after launch. */
export const change = { ask: "Add the new site advice service", added: "Site advice", done: "Site advice, added to Services" };

export const sceneSteps: Stop[] = [
  {
    id: "agree",
    name: "Agree the priorities",
    text: "The business, its audience and the pages it needs are agreed first: Fernhill & Co, for designers and building owners, with a home page, services, projects and a way to get in touch.",
    say: ["First, agree the ", "priorities", "."],
    detail: "The business, its audience and the pages it needs, agreed before anything is built.",
  },
  {
    id: "build",
    name: "Design, build, review: the page",
    text: "The home page is built section by section, on a laptop and on a phone at once: the services as a diagram a visitor steps through, the projects as a browser by sector, and the contact form.",
    say: ["Built section by ", "section", "."],
    detail: "The services as steps a visitor can follow, the projects by sector, and the contact form. On a laptop and a phone at once.",
  },
  {
    id: "review",
    name: "Reviewed: the key journeys",
    text: "Before launch the content and the key journeys are walked together: from the home page through the services and the projects to the enquiry form, each stop checked by a person.",
    say: ["The key journeys, walked ", "together", "."],
    detail: "From the home page to the enquiry form, each stop read together before launch.",
  },
  {
    id: "launch",
    name: "Your step: launch",
    text: "The owner of the business says go. Nothing goes live before they do.",
    say: ["Nothing goes live until ", "you", " say go."],
    detail: "You own the business. Press Launch when the site is right.",
  },
  {
    id: "out",
    name: "Launch and keep improving",
    text: "The site is live on both screens. A month later a change is asked for, a new service, and it becomes a changed section. Updates, maintenance and search work carry on inside an agreed monthly scope.",
    say: ["Live, and still ", "improving", "."],
    detail: "Updates, maintenance and search work carry on inside an agreed monthly scope.",
  },
];

export const press = {
  at: 4,
  label: "Launch",
  done: "Live",
  aria: `Launch the ${business} website, as its owner.`,
  ariaDone: `The ${business} website is live.`,
  held: "Press Launch to put the site live.",
  said: "Live. Next shows the month after.",
};

/** The link at Out, to the public page. */
export const more = { label: "How we build websites", href: servicePath };

export const websiteScene: SceneInfo = {
  id: "website",
  field: "websites",
  line: sceneLine,
  tag: "Website work, made-up business",
  tool: "Shown: how the studio builds a business website, on a made-up business.",
  steps: sceneSteps,
  link: more,
  still: {
    wide: "/in-action/website-still-wide.webp",
    tall: "/in-action/website-still-tall.webp",
    alt: "The scene's last step: the made-up Fernhill & Co home page live on a laptop and a phone, with a section changed the month after.",
  },
};
