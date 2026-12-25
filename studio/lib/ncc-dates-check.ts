// Holds lib/ncc-dates.ts to its own rules. tests/held-pages.build.test.mjs runs it at the end of every build,
// so a row with no source or no date read stops the build.
import { isQuestion, type Source, type StateRow, type Status, type Step } from "./ncc-dates";

const isDay = (text: unknown) => typeof text === "string" && /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text));
const government = (href: string) => {
  try {
    const { protocol, hostname } = new URL(href);
    return protocol === "https:" && hostname.endsWith(".gov.au");
  } catch {
    return false;
  }
};

type Claim = { status: Status; why?: string; sources: string[] };

/** Every fault in the rows, in words. `readFrom` is the first day a source may have been read (when it is public). */
export function rowFaults(rows: StateRow[], sources: Record<string, Source>, readFrom?: string): string[] {
  const faults: string[] = [];

  const checkClaim = (claim: Claim, where: string) => {
    if (!claim.sources?.length) faults.push(`${where}: no source`);
    for (const id of claim.sources ?? []) {
      const source = sources[id];
      if (!source) {
        faults.push(`${where}: no source called ${id}`);
        continue;
      }
      if (!government(source.href)) faults.push(`${where}: ${id} is not a government address`);
      if (!isDay(source.read)) faults.push(`${where}: ${id} has no date read`);
      else if (readFrom && source.read < readFrom) faults.push(`${where}: ${id} was last read on ${source.read}, before ${readFrom}`);
      if (source.copy && !(isDay(source.copy.saved) && source.copy.href.startsWith("https://web.archive.org/web/")))
        faults.push(`${where}: ${id} has an archive copy with no date or address`);
      if (source.copy && claim.status === "confirmed") faults.push(`${where}: confirmed, but ${id} was read from an archive copy`);
    }
    if (!["confirmed", "not confirmed", "could not be read"].includes(claim.status)) faults.push(`${where}: no status`);
    if (claim.status !== "confirmed" && !claim.why) faults.push(`${where}: ${claim.status}, with no reason`);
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

  for (const row of rows) {
    if (row.startDate !== null && !isDay(row.startDate)) faults.push(`${row.code}: no start date`);
    if (!row.edition) faults.push(`${row.code}: no edition`);
    checkClaim(row.start, `${row.code}, the date`);
    checkClaim(row.rule, `${row.code}, the rule`);
    checkStep(row.first, row.code);
  }
  return faults;
}
