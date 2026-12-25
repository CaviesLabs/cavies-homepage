// Pages that are built and tested but not public yet. This is the one switch.
//
// Off: the build has no such route (scripts/held-pages.mjs writes it only while this is on), no sitemap entry
// (app/sitemap.ts) and no link (the tools hub). tests/held-pages.build.test.mjs reads the finished build after
// every `npm run build:cf` and fails it if anything of the page is there.
//
// On: set it to true. The build then fails while any source of the page (lib/ncc-dates.ts) was last read before
// `readAgainFrom`, or did not open and is not in `mayStayUnopened`. The steps: docs/NCC-REREAD.md. Meow looks at
// the page first.
export const nccDatesOn: boolean = false;

/** The code board's own site was in maintenance until this day, so every source is read again after it. */
export const readAgainFrom = "2027-01-04";

/**
 * The only pages that may still be an archive copy, or unread, on a public page: the source's name in
 * lib/ncc-dates.ts, and why. Empty is right. A name here changes no words: the page still says "not confirmed".
 */
export const mayStayUnopened: Record<string, string> = {};
