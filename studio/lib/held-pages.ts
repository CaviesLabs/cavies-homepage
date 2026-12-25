// Pages that are built and tested but not public yet. This is the one switch.
//
// Off: the build has no such route (scripts/held-pages.mjs writes it only while this is on), no sitemap entry
// (app/sitemap.ts) and no link (the tools hub). tests/held-pages.build.test.mjs reads the finished build after
// every `npm run build:cf` and fails it if anything of the page is there.
//
// On: set it to true. The build then fails unless every source of the page was read on or after
// `readAgainFrom` (lib/ncc-dates.ts holds the date each was read). Meow looks at the page first.
export const nccDatesOn: boolean = false;

/** The code board's own site was in maintenance until this day, so every source is read again after it. */
export const readAgainFrom = "2027-01-04";
