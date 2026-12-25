# Search and sharing

The site presents the studio as three departments, Business systems, Games, and Websites and apps, for startups and businesses in Australia and worldwide, as the home page's description in `lib/seo.ts` says. This describes the target market, not an Australian office address. Monthly engagements are quoted to scope and budget; do not reinstate old fixed rates or invent case-study budgets. Case-study metadata describes the actual work; visible pages retain concise copy and image galleries.

## Maintained signals

- Canonicals, Open Graph URLs, and the sitemap use `https://cavies.studio`.
- `www.cavies.studio` and the former `cavies.xyz` and `www.cavies.xyz` hostnames redirect to `https://cavies.studio` with HTTP 308, preserving paths and queries. `cavies.xyz` served a copy of the site from 17 to 25 November 2026 (see `cloudflare-workers.md`, "cavies.xyz"); every page of that copy carried a canonical tag pointing at `https://cavies.studio`.
- All public pages have unique search titles/descriptions and matching Open Graph/Twitter metadata. The homepage sharing image is `public/brand/social-card.png`; case studies use their own uncropped source images.
- Organization and WebSite JSON-LD identify Cavies Studio, its logo, contact address, and owner-confirmed LinkedIn profile. Case pages provide BreadcrumbList and WebPage data. Advisory screenshots do not assert Cavies designed the current Ancient8 or Solscan websites.
- The sitemap is generated from the portfolio data and includes every case-study hero and gallery image. No automatically refreshed last-modified timestamps are invented.
- Missing routes return real 404 responses with noindex, without a competing global index directive.
- Structured data is serialized with HTML-safe escaping. No fabricated reviews, ratings, funding totals, addresses, or claims of rich-result eligibility are added.

## Google Search Console

Use the URL-prefix property `https://cavies.studio/` in the owner's Google account. It covers the canonical homepage and all case studies. The public Google verification meta tag is maintained in `app/page.tsx`; keep it in place after verification. Submit `https://cavies.studio/sitemap.xml`. The site moved from cavies.xyz on 22 October 2026: keep the old `https://cavies.xyz/` property and run Search Console's Change of Address from it to the new property while the redirects are live. A broader DNS domain property is optional; do not authorize new DNS-account integrations solely for verification.

After significant page changes, inspect the homepage in Search Console and request indexing when available. Monitor indexing and query impressions as data becomes available. A sitemap submission and valid structured data do not guarantee indexing, rankings, or special search features.

When adding a project, update `lib/project-seo.ts` alongside its content. The sitemap and galleries derive from existing project data. Keep service prices, public copy, and metadata consistent. Avoid keyword stuffing or adding thin pages solely to target search terms.

## Business website enquiry path

- `/services/business-websites` is the substantive service page for businesses and service providers in Australia and worldwide. It has its own canonical and social metadata, scope, process, FAQ, and links to the Beigman Engineering case and contact page.
- The homepage is the lobby: the top (the headline, one sentence on what we do and for whom, Send what you have, See the work, and the Ways to start card), the three departments, the department cards, the work reel, then "Work with us", one card for each department's offer to a client (Business systems, Websites and apps, Playable ads), and "Good questions." (`#questions`). Each department has its own page, in the sitemap with its own title, description and canonical: `/business-systems`, `/games` and `/apps` (the addresses are `departmentPaths` in `lib/menu.ts`; the words are in `lib/departments.ts`). They use the site's social card. The Beigman case describes website design/build, ongoing maintenance and SEO support without unverified rankings or business results.
- `/contact` sends the enquiry through the Worker (`/api/enquiry`: Turnstile, then Cloudflare Email Sending to the studio mailbox) in a build with the form on, as production is; in any other build, or when sending fails, it prepares an email draft to open or copy. Enquiry text is not stored.
- Both new public routes appear in the sitemap. Preserve preview noindex, homepage Google verification, existing portfolio URLs/images, redirects, real 404s and structured-data escaping.

## The practices page

- `/practices` is where an outreach email or a referral lands: fire, access, architectural and building services practices in Australia. It is public, in the sitemap, with its own title, description and canonical through `pageMetadata`, the site's social card, and BreadcrumbList, WebPage and Service data (area served Australia; no price, rating or FAQPage). Its words are in `lib/practices.ts`. It links the Job to paid demo and the register tool at tools.cavies.studio, which are not indexed, and the tools' hub below. It is linked from a band on `/business-systems`, and is not in the menu or the footer.

## The free tools' pages

- `/practices/tools` (the hub, "Free tools for practices") and `/practices/tools/drawing-register` are public and in the sitemap, each with the pictures it shows, and each with its own title, description and canonical through `pageMetadata` and the site's social card. Their data is a breadcrumb and a `WebPage`: no rating, price or FAQPage. They are linked from `/practices`, and are not in the menu or the footer.
- The words, the list of eleven and the pages are in `lib/practice-tools.ts`. A tool with a `page` there gets its address, its sitemap entry and its link on the hub from that data. The plan is `../../docs/PLAN-tools-pages.md`: four pages, not ten, because the search check found no opening for the other six. The eleventh tool, mark-up to schedule, got the fifth page when it went live (26 December 2026), with no search check of its own. Do not add a page for one of them only to target a search term.
- The working tools at tools.cavies.studio stay out of search (`noindex`, in their own repository), so they do not compete with these pages.

## Oddly Orderly's pages

- `/games/oddly-orderly` (the game), `/games/oddly-orderly/press`, `/games/oddly-orderly/privacy` and `/games/oddly-orderly/support` are public and in the sitemap, the first two with their images. The stores and the game link to these exact URLs; don't move them.
- Each has its own title, description and sharing image through `pageMetadata` (the end card, or the capsule for the press kit). The end card shows the two otters (the game's magpie was retired in November 2026).
- The game page describes a `VideoGame` (genre, platforms, screenshots, the trailer as a `VideoObject`) published by the organization. It states no offers, prices, ratings or release date. The subpages carry a breadcrumb and a `WebPage` about the game.
- `steamUrl` in `lib/oddly-orderly.ts` is null until the Steam page is public. Setting it shows the Steam buttons and adds the store page to the game's `sameAs`; the release text ("Coming soon") is separate copy.
- `/games` is the Games department's page (since 11 Dec 2026; before, a temporary redirect to the homepage's games section). Since 25 Dec 2026 it is the list of games (`lib/games-page.ts`), and its structured data is a breadcrumb, a `WebPage` and an `ItemList` of the games (name, position, and a url only for a game with a link; no ratings, prices or dates). The navigation's Games item, "All games" on the game's pages and "Back to games" on the game case studies lead there. `/#games` stays the lobby's card.
- The pages use their own contact address, `gameContactEmail` (`lib/contact.ts`), for support, privacy and press.

## The films (`/workflow`)

- `/workflow` (the list) and its five film pages, `/workflow/<slug>`, are public and in the sitemap since 11 Dec 2026 (slice 4 of `../docs/PLAN.md`); each film page lists its poster as its image. Before that they were noindex and out of the sitemap.
- Each has its own title, description and canonical through `pageMetadata`, and one h1. The list is "One job, start to finish: the films" (`app/workflow/page.tsx`), and each film (`lib/workflow-demo.ts`) is named for its job, such as "One office job, start to finish" and "One fire engineering job, start to finish", with a description of that sample job. They do not use the site's social card: each film page shares its own picture (`socialImage` in `lib/workflow-demo.ts`, a `-og.jpg` of that film), and `/workflow` shares the office film's.
- They are linked from the films' row on `/business-systems` (`#films`), from `/work` and from `/in-action`. The lobby's "Five films of a whole job" leads to that row, not to a film.
- Every film runs on sample data with made-up names and values, and each film page says so.

## References

- [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
- [Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization)
- [Image sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps)
