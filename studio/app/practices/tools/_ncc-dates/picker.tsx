"use client";

// Pick the state, answer what its rule needs, read the edition. All of it comes from lib/ncc-dates.ts, and
// nothing is sent or kept.
import { useRef, useState } from "react";
import { OptionRow } from "@/components/option-row";
import { nccDates, optionLabel, reportLine, states, walk } from "@/lib/ncc-dates";
import styles from "./ncc.module.css";
import { SourceList, StatusLine } from "./sources";

const stateOptions = states.map(({ code }) => ({ id: code, label: code }));

export function EditionPicker() {
  const [code, setCode] = useState("");
  const [picks, setPicks] = useState<number[]>([]);
  const [copied, setCopied] = useState("");
  const line = useRef<HTMLParagraphElement>(null);

  const row = states.find((state) => state.code === code);
  const { asked, outcome } = row ? walk(row, picks) : { asked: [], outcome: undefined };
  const report = row ? reportLine(row, picks) : "";

  function choose(next: string, answers: number[]) {
    setCode(next);
    setPicks(answers);
    setCopied("");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(nccDates.copied);
    } catch {
      if (line.current) window.getSelection()?.selectAllChildren(line.current);
      setCopied(nccDates.copyFailed);
    }
  }

  return (
    <div className={styles.picker}>
      <OptionRow label={nccDates.state} name="ncc-state" variant="stacked" labelClassName={styles.ask} options={stateOptions} value={code} onChange={(next) => choose(next, [])} />

      {asked.map(({ question, pick }, k) => (
        <fieldset key={`${code}-${picks.slice(0, k).join("-")}`} className={styles.question}>
          <legend className={styles.ask}>{question.ask}</legend>
          {question.options.map((option, n) => (
            <label key={optionLabel(option)}>
              <input type="radio" name={`ncc-${k}`} checked={pick === n} onChange={() => choose(code, [...picks.slice(0, k), n])} />
              <span>{optionLabel(option)}</span>
            </label>
          ))}
        </fieldset>
      ))}

      <div className={styles.answer} aria-live="polite" data-answer={outcome?.kind ?? ""}>
        {row && outcome ? (
          <>
            <p className={styles.place}>{row.name}</p>
            <h3>{outcome.answer}</h3>
            <p>{outcome.rule}</p>
            {outcome.notes?.map((note) => <p key={note}>{note}</p>)}
            <StatusLine claim={outcome} />
            <h4>{nccDates.sources}</h4>
            <SourceList ids={outcome.sources} unread={outcome.unread} />
            <h4>{nccDates.copyTitle}</h4>
            <p ref={line} className={styles.line}>
              {report}
            </p>
            <button type="button" className="button button-small" onClick={copy}>
              {nccDates.copy}
            </button>
            <span className={styles.copied}>{copied}</span>
            <p className={styles.advice}>{nccDates.advice}</p>
          </>
        ) : (
          <p className={styles.waiting}>{nccDates.waiting}</p>
        )}
      </div>
    </div>
  );
}
