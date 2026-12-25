// One tool's page. Its words: lib/practice-tools.ts. The look is /practices's (../page.module.css), with what
// these pages alone need in ./tools.module.css.
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { enquiry, entries, toolHref, toolPagePath, toolPageWords, toolsWithPages, type ToolWithPage } from "@/lib/practice-tools";
import { practicesPath, toolsPath } from "@/lib/practices";
import { pageMetadata } from "@/lib/seo";
import base from "../page.module.css";
import { EnquiryPart, WholePicture, pageGraph } from "./parts";
import styles from "./tools.module.css";

export const toolPageMetadata = ({ page }: ToolWithPage) =>
  pageMetadata({ title: page.title, description: page.description, path: toolPagePath(page) });

export function ToolPageView({ tool }: { tool: ToolWithPage }) {
  const { page } = tool;
  const { output } = page;
  const related = toolsWithPages.find(({ folder }) => folder === page.related);
  return (
    <>
      <StructuredData data={pageGraph({ path: toolPagePath(page), title: page.title, description: page.description, name: tool.name })} />
      <Navigation />
      <main id="main" className={base.page}>
        <section className={base.hero} aria-labelledby="tool-title">
          <div className={base.heroCopy}>
            <h1 id="tool-title">
              <span>{page.first}</span> <em>{page.second}</em>
            </h1>
            <p className={base.lead}>{page.lead}</p>
            <div className={base.actions}>
              <a href={toolHref(tool)} className={base.send}>
                {toolPageWords.open}
              </a>
              <Link prefetch={false} href={toolsPath} className={base.link}>
                {toolPageWords.all}
              </Link>
            </div>
          </div>
          <WholePicture picture={page.screen} sizes="(max-width: 1099px) 94vw, 56vw" className={base.still} first />
        </section>

        <section className={`${base.section} ${base.split} ${base.built}`} aria-labelledby="steps-title">
          <div className={base.head}>
            <h2 id="steps-title">{toolPageWords.steps}</h2>
          </div>
          <ol className={`${base.rows} ${styles.steps}`} data-steps="">
            {page.steps.map((step) => (
              <li key={step.name}>
                <h3>{step.name}</h3>
                <p>{step.line}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${base.section} ${base.split}`} aria-labelledby="output-title">
          <div className={base.head}>
            <h2 id="output-title">{toolPageWords.output}</h2>
            <p>{output.lead}</p>
            <div className={styles.outputs}>
              <ul className={base.rows}>
                {output.rows.map((row) => (
                  <li key={row.name}>
                    <h3>{row.name}</h3>
                    <p>{row.line}</p>
                  </li>
                ))}
              </ul>
              <a href={output.sample.href} download className={base.link}>
                {output.sample.label}
              </a>
              <small>{output.sample.note}</small>
            </div>
          </div>
          <WholePicture picture={output.picture} sizes="(max-width: 1099px) 92vw, 640px" className={styles.sheet} />
        </section>

        <section className={`${base.section} ${base.split}`} aria-labelledby="limits-title">
          <div className={base.head}>
            <h2 id="limits-title">{toolPageWords.limits}</h2>
          </div>
          <ul className={`${base.rows} ${styles.lines}`}>
            {page.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>

        <section className={`${base.section} ${base.split}`} aria-labelledby="entries-title">
          <div className={base.head}>
            <h2 id="entries-title">{entries.title}</h2>
          </div>
          <div className={styles.entries}>
            <p>
              {entries.line} {page.save ?? entries.save} {entries.cleared}
            </p>
            <p>{page.entries}</p>
          </div>
        </section>

        <EnquiryPart about={tool.folder} />

        <p className={styles.more}>
          {related ? (
            <Link prefetch={false} href={toolPagePath(related.page)} className={base.link}>
              {toolPageWords.related}: {related.name}
            </Link>
          ) : null}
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
