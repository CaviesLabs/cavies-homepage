// How sure an answer is and where it comes from: the same in the picker's answer and in the list of states.
import { dayWords, readWords, sourceOf, statusWords, type SourceId, type Status } from "@/lib/ncc-dates";
import styles from "./ncc.module.css";

export function StatusLine({ status, why, about }: { status: Status; why?: string; about?: string }) {
  const words = about ? `${about}: ${statusWords[status].toLowerCase()}` : statusWords[status];
  return (
    <p className={styles.status} data-status={status}>
      <b>{words}.</b> {why}
    </p>
  );
}

export function SourceList({ ids }: { ids: SourceId[] }) {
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
    </ul>
  );
}
