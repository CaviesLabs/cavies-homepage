// How sure an answer is and where it comes from: the same in the picker's answer and in the list of states.
import { dayWords, readWords, reasonsOf, sourceOf, statusOf, unreadOf, type Claim, type SourceId, type UnreadId } from "@/lib/ncc-dates";
import styles from "./ncc.module.css";

/** `after` is a claim whose own line stands just above: its reasons are not said twice. */
export function StatusLine({ claim, after }: { claim: Claim; after?: Claim }) {
  const said = after ? reasonsOf(after) : [];
  const reasons = reasonsOf(claim).filter((reason) => !said.includes(reason));
  if (after?.status === claim.status && !reasons.length) return null;
  return (
    <p className={styles.status} data-status={claim.status}>
      <b>{statusOf(claim)}.</b> {reasons.join(" ")}
    </p>
  );
}

export function SourceList({ ids, unread = [] }: { ids: SourceId[]; unread?: UnreadId[] }) {
  return (
    <ul className={styles.sources}>
      {ids.map((id) => {
        const source = sourceOf(id);
        return (
          <li key={id}>
            <a href={source.href}>
              {source.publisher}: {source.title}
            </a>
            <small>
              {readWords(source).replace(/^r/, "R")}.{" "}
              {source.copy ? (
                <a href={source.copy.href} aria-label={`Open the copy of ${source.title} saved ${dayWords(source.copy.saved)}`}>
                  Open the copy
                </a>
              ) : null}
            </small>
          </li>
        );
      })}
      {unread.map((id) => {
        const { href, publisher, title, tried } = unreadOf(id);
        return (
          <li key={id}>
            <a href={href}>
              {publisher}: {title}
            </a>
            <small>Not read: it did not open on {dayWords(tried)}.</small>
          </li>
        );
      })}
    </ul>
  );
}
