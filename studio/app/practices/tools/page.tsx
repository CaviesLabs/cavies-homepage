// /practices/tools: the eleven tools at tools.cavies.studio in one plain list. A tool with a page of its own is
// linked to it, the others open. Words and list: lib/practice-tools.ts.
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { nccDatesOn } from "@/lib/held-pages";
import { nccDates, nccDatesPath } from "@/lib/ncc-dates";
import { enquiry, entries, hub, toolHref, toolPagePath, tools, type Tool } from "@/lib/practice-tools";
import { practicesPath, toolsPath } from "@/lib/practices";
import { pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";
import base from "../page.module.css";
import { EnquiryPart, WholePicture, pageGraph } from "./parts";
import styles from "./tools.module.css";

const { title, description } = hub;
export const metadata = pageMetadata({ title, description, path: toolsPath });
export const viewport = darkReady;

function ToolLink({ tool }: { tool: Tool }) {
  const name = <span className="visually-hidden">: {tool.name}</span>;
  return tool.page ? (
    <Link prefetch={false} href={toolPagePath(tool.page)} className={base.link}>
      {hub.about}
      {name}
    </Link>
  ) : (
    <a href={toolHref(tool)} className={base.link}>
      {tool.demo ? hub.openDemo : hub.open}
      {name}
    </a>
  );
}

export default function ToolsPage() {
  return (
    <>
      <StructuredData data={pageGraph({ path: toolsPath, title, description })} />
      <Navigation />
      <main id="main" className={base.page}>
        <section className={base.hero} aria-labelledby="tools-title">
          <div className={base.heroCopy}>
            <h1 id="tools-title">
              <span>{hub.first}</span> <em>{hub.second}</em>
            </h1>
            <p className={base.lead}>{hub.lead}</p>
            <div className={base.actions}>
              <Link prefetch={false} href={practicesPath} className={base.link}>
                {enquiry.practices}
              </Link>
            </div>
          </div>
          <WholePicture picture={hub.picture} sizes="(max-width: 1099px) 94vw, 56vw" className={base.still} first />
        </section>

        <section className={base.section} aria-labelledby="list-title">
          <div className={base.head}>
            <h2 id="list-title">{hub.listTitle}</h2>
          </div>
          <ul className={`${base.rows} ${styles.tools}`} data-tools="">
            {tools.map((tool) => (
              <li key={tool.folder}>
                <h3>{tool.name}</h3>
                <p>
                  {tool.line}
                  {tool.demo ? <span className={styles.mark}>{hub.demoMark}</span> : null}
                </p>
                <ToolLink tool={tool} />
              </li>
            ))}
          </ul>
          {nccDatesOn ? (
            <p className={styles.more}>
              <Link prefetch={false} href={nccDatesPath} className={base.link}>
                {nccDates.link}
              </Link>
            </p>
          ) : null}
        </section>

        <section className={`${base.section} ${base.split}`} aria-labelledby="entries-title">
          <div className={base.head}>
            <h2 id="entries-title">{entries.title}</h2>
          </div>
          <div className={styles.entries}>
            <p>
              {entries.line} {entries.save} {entries.cleared} {entries.nothing}
            </p>
            <p>{entries.suits}</p>
          </div>
        </section>

        <EnquiryPart about="tools" />
      </main>
      <Footer />
    </>
  );
}
