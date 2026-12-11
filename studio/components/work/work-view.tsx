"use client";

// /work below its header: the lobby's reel, whole, with a chip for each department, then every entry as a
// plain row. One filter drives both. It is in the address (/work?department=games), read once on load and
// replaced on each press, so a press adds no history entry; an unknown value shows All. A press is
// announced politely. Without JavaScript the reel is hidden (lobby.module.css) and the list is the page.
// With reduced motion there is no stage: the reel is not drawn, and the chips sit under the list's own
// heading, so the page shows one heading, "All work.", then the chips, then the rows.
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Reel } from "@/components/lobby/reel";
import reelStyles from "@/components/lobby/lobby.module.css";
import type { WorkEntry, WorkFilter } from "@/lib/work";
import styles from "./work.module.css";

const listId = "list";

export function WorkView({ entries, filters }: { entries: WorkEntry[]; filters: WorkFilter[] }) {
  const [filter, setFilter] = useState("all");
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  // reduced motion: the page has no stage (the reel hides itself in CSS before this is known)
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setCalm(motion.matches);
    set();
    motion.addEventListener("change", set);
    return () => motion.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("department");
    const found = filters.find((f) => f.id !== "all" && f.id === asked);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (found) setFilter(found.id);
    setReady(true);
  }, [filters]);

  const current = filters.find((f) => f.id === filter) ?? filters[0];
  const shown = useMemo(() => current.order.map((i) => entries[i]), [current, entries]);

  const press = (id: string) => {
    if (id === filter) return;
    const f = filters.find((x) => x.id === id) ?? filters[0];
    setFilter(f.id);
    setStatus(f.id === "all" ? `Showing all ${entries.length}.` : `Showing ${f.order.length} of ${entries.length}: ${f.label}.`);
    const url = new URL(window.location.href);
    if (f.id === "all") url.searchParams.delete("department");
    else url.searchParams.set("department", f.id);
    window.history.replaceState(window.history.state, "", url);
  };

  const work = shown.filter((e) => e.kind !== "Past collaboration");
  const past = shown.filter((e) => e.kind === "Past collaboration");

  return (
    <>
      {!calm && (
        <Reel
          projects={shown}
          filters={filters.map(({ id, label }) => ({ id, label }))}
          filter={current.id}
          onFilter={press}
          status={status}
          end={{ href: `#${listId}`, label: "All work as a list" }}
        />
      )}
      <section id={listId} className={styles.list} data-ready={ready ? "" : undefined} aria-labelledby="list-title">
        <h2 id="list-title" className={styles.title}>
          All <em>work.</em>
        </h2>
        {calm && (
          <div className={styles.calmChips}>
            <div className={reelStyles.filters} role="group" aria-label="Filter by department">
              {filters.map((f) => (
                <button key={f.id} type="button" aria-pressed={f.id === current.id} onClick={() => press(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <p role="status" className="visually-hidden">
              {status}
            </p>
          </div>
        )}
        <Rows entries={work} from={0} />
        {past.length > 0 && (
          <div id="collaborations" className={styles.past}>
            <div className={styles.pastHead}>
              <h2 className={styles.title}>
                Past <em>collaborations.</em>
              </h2>
              <p>Product advisory &amp; collaboration.</p>
            </div>
            <Rows entries={past} from={work.length} />
          </div>
        )}
      </section>
    </>
  );
}

function Rows({ entries, from }: { entries: WorkEntry[]; from: number }) {
  return (
    <ol className={styles.rows}>
      {entries.map((e, k) => (
        <li key={e.slug} data-work-row="">
          <Link prefetch={false} href={e.href} className={styles.row}>
            <span className={styles.num}>{String(from + k + 1).padStart(2, "0")}</span>
            <span className={styles.thumb}>
              <Image src={e.image} width={e.width} height={e.height} sizes="(max-width: 700px) 30vw, 160px" alt="" />
            </span>
            <span className={styles.text}>
              <span className={styles.kind}>{e.category}</span>
              <span className={styles.name}>{e.name}</span>
              <span className={styles.line}>{e.description}</span>
              <span className={styles.labels}>{labelsOf(e)}</span>
            </span>
            <span className={styles.dept}>{e.departments.join(" · ")}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** The labels the site gives an entry today: a film and its made-up data, a game in development, a past
 * collaboration. */
const labelsOf = (e: WorkEntry) =>
  [e.kind === "Film" ? `Film · ${e.note}` : null, e.status, e.kind === "Past collaboration" ? e.kind : null].filter(Boolean).join(" · ") ||
  null;
