// Holds lib/ncc-dates.ts to its own rules. tests/held-pages.build.test.mjs runs it at the end of every build,
// so a row with no source, or a source with no date read, stops the build.
import { isQuestion, reasonOf, type Claim, type Source, type StateRow, type Step, type Unread } from "./ncc-dates";
import type { Quote } from "./ncc-dates-quotes";

const isDay = (text: unknown) => typeof text === "string" && /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text));
const government = (href: string) => {
  try {
    const { protocol, hostname } = new URL(href);
    return protocol === "https:" && hostname.endsWith(".gov.au");
  } catch {
    return false;
  }
};

export type Data = { states: StateRow[]; sources: Record<string, Source>; unread: Record<string, Unread>; quotes: Record<string, Quote> };
/** What a public page also has to meet: lib/held-pages.ts. */
export type Public = { readFrom: string; mayStayUnopened: Record<string, string> };

/** Every fault in how the sources were read, in words. `once` is given when the page is public. */
export function sourceFaults({ sources, unread, quotes }: Omit<Data, "states">, once?: Public): string[] {
  const faults: string[] = [];
  const allowed = once?.mayStayUnopened ?? {};
  const tooEarly = (id: string, day: string) => {
    if (once && isDay(day) && day < once.readFrom) faults.push(`${id} was last read on ${day}, before ${once.readFrom}`);
  };

  for (const [id, { href, read, copy }] of Object.entries(sources)) {
    if (!government(href)) faults.push(`${id} is not a government address`);
    if (!isDay(read)) faults.push(`${id} has no date read`);
    tooEarly(id, read);
    const quote = quotes[id];
    if (!quote?.words.trim()) faults.push(`${id} has no words quoted from it`);
    else if (quote.on !== read) faults.push(`${id} has the date read ${read}, but its words were read on ${quote.on}`);
    if (!copy) continue;
    if (!isDay(copy.saved) || !copy.href.startsWith("https://web.archive.org/web/")) faults.push(`${id} has an archive copy with no date or address`);
    if (once && !allowed[id]) faults.push(`${id} is still an archive copy`);
  }
  for (const [id, { href, tried }] of Object.entries(unread)) {
    if (!government(href)) faults.push(`${id} is not a government address`);
    if (!isDay(tried)) faults.push(`${id} has no date tried`);
    tooEarly(id, tried);
    if (once && !allowed[id]) faults.push(`${id} is still unread`);
  }
  for (const id of Object.keys(allowed)) {
    if (!allowed[id].trim()) faults.push(`${id} may stay unopened, with no reason`);
    if (!sources[id]?.copy && !unread[id]) faults.push(`${id} may stay unopened, but it was opened or is not a source`);
  }
  return faults;
}

/** Every fault in what the rows say, in words. */
export function rowFaults({ states, sources, unread }: Omit<Data, "quotes">): string[] {
  const faults: string[] = [];

  const checkClaim = (claim: Claim, where: string) => {
    const missing = claim.unread ?? [];
    if (!claim.sources?.length) faults.push(`${where}: no source`);
    const unknown = [...(claim.sources ?? []).filter((id) => !sources[id]), ...missing.filter((id) => !unread[id])];
    for (const id of unknown) faults.push(`${where}: no source called ${id}`);
    if (unknown.length) return;
    if (claim.status === "confirmed") {
      for (const id of claim.sources) if (sources[id].copy) faults.push(`${where}: confirmed, but ${id} was read from an archive copy`);
      for (const id of missing) faults.push(`${where}: confirmed, but ${id} was not read`);
    } else if (!["not confirmed", "could not be read"].includes(claim.status)) faults.push(`${where}: no status`);
    else if (!reasonOf(claim)) faults.push(`${where}: ${claim.status}, with no reason`);
  };

  const checkStep = (step: Step, where: string) => {
    if (!isQuestion(step)) {
      if (!step.answer || !step.rule) faults.push(`${where}: no answer or no rule`);
      checkClaim(step, where);
      return;
    }
    const days = step.options.filter((option) => !("label" in option)) as { from?: string; before?: string }[];
    if (days.length && days.length !== step.options.length) faults.push(`${where}: mixes days and words`);
    // the spans follow each other with no gap: open at both ends, each starting where the last one stopped
    days.forEach((span, k) => {
      if (span.from !== days[k - 1]?.before || (k === days.length - 1 && span.before) || (span.from && span.before && span.from >= span.before))
        faults.push(`${where}: the days have a gap or an overlap at option ${k + 1}`);
    });
    if (step.options.length < 2) faults.push(`${where}: a question with one answer`);
    step.options.forEach((option, k) => checkStep(option.next, `${where}, option ${k + 1}`));
  };

  for (const row of states) {
    if (row.startDate !== null && !isDay(row.startDate)) faults.push(`${row.code}: no start date`);
    if (!row.edition) faults.push(`${row.code}: no edition`);
    checkClaim(row.start, `${row.code}, the date`);
    checkClaim(row.rule, `${row.code}, the rule`);
    checkStep(row.first, row.code);
  }
  return faults;
}
