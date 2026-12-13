// /work: the whole work reel (slice 3 of the revamp, 11 Dec 2026). Its header, the lobby's reel with every
// entry and a chip for each department, every entry as a plain row (the past collaborations under their
// own heading), then the way to start. The entries and the filter: lib/work.ts.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { WorkView } from "@/components/work/work-view";
import styles from "@/components/work/work.module.css";
import { contactHref } from "@/lib/contact";
import { allProjects } from "@/lib/projects";
import { pageMetadata } from "@/lib/seo";
import { workStructuredData } from "@/lib/structured-data";
import { workEntries, workFilters, workFirstPaintScript, workFirstPaintStyle } from "@/lib/work";
import { darkReady } from "@/lib/theme";

// done in dark (lib/theme.ts)
export const viewport = darkReady;

const title = "Work: systems, websites, apps and games";
const description =
  "Every Cavies Studio case study: business systems, websites and apps, and original games in development, with past advisory relationships listed separately.";

export const metadata = pageMetadata({ title, description, path: "/work" });

export default function WorkPage() {
  return (
    <div className={styles.page}>
      {/* the department in the address, and a reel about to go live, before the first paint (lib/work.ts) */}
      <script dangerouslySetInnerHTML={{ __html: workFirstPaintScript }} />
      <style dangerouslySetInnerHTML={{ __html: workFirstPaintStyle }} />
      <StructuredData data={workStructuredData(allProjects, description)} />
      <Navigation />
      <main id="main">
        <section className={styles.header} aria-labelledby="work-page-title">
          <span className="eyebrow">ALL WORK</span>
          <h1 id="work-page-title">
            Websites, interfaces, <em>and games.</em>
          </h1>
          <p>
            Every case study and film in one place. Product work and games are our own; past advisory relationships are
            listed separately.
          </p>
        </section>
        <WorkView entries={workEntries} filters={workFilters} />
        <section className="work-index-contact section-shell">
          <h2>
            Have a project <em>in mind?</em>
          </h2>
          <Link href={contactHref} className="button">
            Discuss your project <ArrowUpRight size={18} />
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
