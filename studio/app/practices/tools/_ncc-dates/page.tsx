// /practices/tools/ncc-2025-adoption-dates: which edition of the National Construction Code applies, by state.
// Its words and every row: lib/ncc-dates.ts. This folder is private (its name starts with _): the route is written
// by scripts/held-pages.mjs while the switch in lib/held-pages.ts is on.
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { nccDates, nccDatesPath, reasonOf, states, statusWords } from "@/lib/ncc-dates";
import { enquiry, toolPageWords } from "@/lib/practice-tools";
import { practicesPath, toolsPath } from "@/lib/practices";
import { pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";
import base from "../../page.module.css";
import { EnquiryPart, pageGraph } from "../parts";
import shared from "../tools.module.css";
import styles from "./ncc.module.css";
import { EditionPicker } from "./picker";
import { SourceList, StatusLine } from "./sources";

const { title, description, name } = nccDates;
export const metadata = pageMetadata({ title, description, path: nccDatesPath });
export const viewport = darkReady;

export default function NccDatesPage() {
  return (
    <>
      <StructuredData data={pageGraph({ path: nccDatesPath, title, description, name })} />
      <Navigation />
      <main id="main" className={base.page}>
        <section className={`${base.hero} ${styles.hero}`} aria-labelledby="ncc-title">
          <div className={base.heroCopy}>
            <h1 id="ncc-title">
              <span>{nccDates.first}</span> <em>{nccDates.second}</em>
            </h1>
            <p className={base.lead}>{nccDates.lead}</p>
            <div className={base.actions}>
              <a href="#pick" className={base.send}>
                {nccDates.pickTitle}
              </a>
              <Link prefetch={false} href={toolsPath} className={base.link}>
                {toolPageWords.all}
              </Link>
            </div>
          </div>
          <div className={styles.glance}>
            <dl>
              {states.map(({ code, name: state, start }) => (
                <div key={code}>
                  <dt>{state}</dt>
                  <dd>
                    {start.words}
                    {start.status === "confirmed" ? null : <small>{statusWords[start.status]}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            <p>{nccDates.glance}</p>
          </div>
        </section>

        <section id="pick" className={`${base.section} ${base.split} ${styles.pick}`} aria-labelledby="pick-title">
          <div className={base.head}>
            <h2 id="pick-title">{nccDates.pickTitle}</h2>
            <p>{nccDates.pickLead}</p>
            <noscript>
              <p>{nccDates.noScript}</p>
            </noscript>
          </div>
          <EditionPicker />
        </section>

        <section className={`${base.section} ${base.split}`} aria-labelledby="states-title">
          <div className={base.head}>
            <h2 id="states-title">{nccDates.listTitle}</h2>
            <p>{nccDates.listLead}</p>
          </div>
          <ul className={`${base.rows} ${styles.states}`} data-states="">
            {states.map(({ code, name: state, start, rule }) => (
              <li key={code}>
                <h3>{state}</h3>
                <div>
                  <p className={styles.date}>{start.words}</p>
                  <StatusLine claim={start} />
                  <p>{rule.words}</p>
                  {rule.status === start.status && reasonOf(rule) === reasonOf(start) ? null : <StatusLine claim={{ ...rule, about: "The rule" }} />}
                  <SourceList ids={[...new Set([...start.sources, ...rule.sources])]} unread={[...new Set([...(start.unread ?? []), ...(rule.unread ?? [])])]} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${base.section} ${base.split}`} aria-labelledby="about-title">
          <div className={base.head}>
            <h2 id="about-title">{nccDates.about}</h2>
          </div>
          <div className={shared.entries}>
            <p>{nccDates.advice}</p>
            <p>{nccDates.scope}</p>
          </div>
        </section>

        <EnquiryPart about="tools" />

        <p className={shared.more}>
          <Link prefetch={false} href={toolsPath} className={base.link}>
            {toolPageWords.all}
          </Link>
          <Link prefetch={false} href={practicesPath} className={base.link}>
            {enquiry.practices}
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
