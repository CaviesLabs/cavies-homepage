"use client";

// /work below its header: the lobby's reel, whole, with a chip for each department, then every entry as a
// plain row. One filter drives both. It is in the address (/work?department=games), read once on load and
// replaced on each press, so a press adds no history entry; an unknown value shows All. A press is
// announced politely. Without JavaScript the reel is hidden (lobby.module.css) and the list is the page.
// With reduced motion there is no stage: the reel is not drawn, and the chips sit under the list's own
// heading, so the page shows one heading, "All work.", then the chips, then the rows.
//
// The HTML is All's. Before the first paint the page's own small script marks the document with the
// department in the address, and styles follow the mark (lib/work.ts); the hydrating render draws All, as
// the HTML has it, and the render after it draws the department, and takes the mark away in the same
// commit. The address is read in a layout effect: reached by a link inside the site, the page's first render
// comes before the router has written the new address, and a layout effect comes after it and before the
// first paint, so no frame shows All.
import { useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Reel } from "@/components/lobby/reel";
import reelStyles from "@/components/lobby/lobby.module.css";
import { motionReduced, onMotionChange, onServer } from "@/lib/motion";
import type { WorkEntry, WorkFilter } from "@/lib/work";
import styles from "./work.module.css";

const listId = "list";

export function WorkView({ entries, filters }: { entries: WorkEntry[]; filters: WorkFilter[] }) {
  // the department in the address when the page was opened ("all" for none or an unknown one); null until read
  const [asked, setAsked] = useState<string | null>(null);
  useLayoutEffect(() => {
    const q = new URLSearchParams(window.location.search).get("department");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser, and only after the router has written it
    setAsked(filters.some((f) => f.id !== "all" && f.id === q) ? (q as string) : "all");
  }, [filters]);
  // a chip pressed since
  const [pressed, setPressed] = useState<string | null>(null);
  const filter = pressed ?? asked ?? "all";
  const ready = asked !== null;
  const [status, setStatus] = useState("");
  // reduced motion: the page has no stage (the reel hides itself in CSS before this is known)
  const calm = useSyncExternalStore(onMotionChange, motionReduced, onServer);

  // the page's first-paint mark of the department (lib/work.ts) goes in the commit that draws it
  useLayoutEffect(() => {
    if (ready) document.documentElement.removeAttribute("data-department");
  }, [ready]);

  const current = filters.find((f) => f.id === filter) ?? filters[0];
  const shown = useMemo(() => current.order.map((i) => entries[i]), [current, entries]);
  // the chips each entry is under, All aside, and its place under each (from 1): the first paint's styles
  // show, order and number the rows by them (lib/work.ts)
  const under = useMemo(() => {
    const map = new Map<string, Under>();
    entries.forEach((e, i) => {
      const its = filters.filter((f) => f.id !== "all" && f.order.includes(i));
      map.set(e.slug, {
        ids: its.map((f) => f.id).join(" "),
        places: Object.fromEntries(its.map((f) => [`--at-${f.id}`, f.order.indexOf(i) + 1])),
      });
    });
    return map;
  }, [entries, filters]);

  const press = (id: string) => {
    if (id === filter) return;
    const f = filters.find((x) => x.id === id) ?? filters[0];
    setPressed(f.id);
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
                <button key={f.id} type="button" data-filter={f.id} aria-pressed={f.id === current.id} onClick={() => press(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <p role="status" className="visually-hidden">
              {status}
            </p>
          </div>
        )}
        <Rows entries={work} from={0} under={under} />
        {past.length > 0 && (
          <div id="collaborations" className={styles.past} data-in={[...new Set(past.flatMap((e) => under.get(e.slug)?.ids.split(" ") ?? []))].join(" ")}>
            <div className={styles.pastHead}>
              <h2 className={styles.title}>
                Past <em>collaborations.</em>
              </h2>
              <p>Product advisory &amp; collaboration.</p>
            </div>
            <Rows entries={past} from={work.length} under={under} />
          </div>
        )}
      </section>
    </>
  );
}

type Under = { ids: string; places: Record<string, number> };

function Rows({ entries, from, under }: { entries: WorkEntry[]; from: number; under: Map<string, Under> }) {
  return (
    <ol className={styles.rows}>
      {entries.map((e, k) => (
        <li key={e.slug} data-work-row="" data-in={under.get(e.slug)?.ids} style={under.get(e.slug)?.places as React.CSSProperties}>
          <Link prefetch={false} href={e.href} className={styles.row} aria-describedby={`proves-${e.slug}`}>
            <span className={styles.num} data-work-num="">
              {String(from + k + 1).padStart(2, "0")}
            </span>
            <span className={styles.thumb}>
              <Image src={e.image} width={e.width} height={e.height} sizes="(max-width: 700px) 30vw, 160px" alt="" />
            </span>
            <span className={styles.text}>
              <span className={styles.kind}>{e.category}</span>
              <span className={styles.name}>{e.name}</span>
              {/* the link's description, not its name: aria-hidden keeps it out of the name and stays readable by aria-describedby */}
              <span className={styles.proves} id={`proves-${e.slug}`} aria-hidden="true">
                <span className={styles.provesLabel}>Proves</span> {e.proves}
              </span>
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
