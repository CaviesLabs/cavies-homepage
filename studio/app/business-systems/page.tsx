// 01 Business systems: the room the lobby's first card opens into. Its centrepiece is the lobby's live
// window onto the In action stage, large (loaded when it comes into view; a still with reduced motion,
// without WebGL 2 or without JavaScript). Then the twelve fields of the stage, how a job runs, the five
// workflow films (posters only, each to its page), its work.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DepartmentPage, departmentStyles as styles, FilmRow, Rows, Section, Start, WorkFoot, WorkGrid } from "@/components/department/department-page";
import { LiveWindow } from "@/components/lobby/live-window";
import { capabilitiesTitle, departmentSeo, departmentWork, filmsRow, jobSteps } from "@/lib/departments";
import { inActionPath } from "@/lib/in-action";
import { fields } from "@/lib/in-action/fields";
import { planStills } from "@/lib/lobby";
import { departmentPaths } from "@/lib/menu";
import { practicesBand, practicesPath } from "@/lib/practices";
import { pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";

export const metadata = pageMetadata({ ...departmentSeo.consulting, path: departmentPaths.consulting });
export const viewport = darkReady;

// The stage opens on its menu, where the visitor picks a field: it cannot open on one from an address
// today, so every row leads to the page.
const fieldRows = fields.map((f) => ({
  name: f.name,
  line: f.say.join(""),
  tag: f.tag,
  href: inActionPath,
}));

export default function BusinessSystemsPage() {
  return (
    <DepartmentPage
      id="consulting"
      second={{ href: inActionPath, label: "Step inside" }}
      show={
        <div className={styles.window}>
          <LiveWindow still={planStills.wide} phoneStill={planStills.phone} eager keyboard={false} />
        </div>
      }
    >
      <section className={styles.section} aria-labelledby="practices-title">
        <div className={styles.band}>
          <div>
            <h2 id="practices-title">
              {practicesBand.title}
              <em>{practicesBand.accent}</em>
            </h2>
            <p>{practicesBand.text}</p>
          </div>
          <Link prefetch={false} href={practicesPath} className={styles.button}>
            {practicesBand.button} <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <Section id="fields" title={capabilitiesTitle.before} accent={capabilitiesTitle.accent} note="Twelve fields of work, shown live. Each opens the In action page, where you pick the field.">
        <Rows rows={fieldRows} />
      </Section>
      <Section id="how" title="How a job " accent="runs.">
        <ol className={styles.steps}>
          {jobSteps.map((s, k) => (
            <li key={s.title}>
              <span className={styles.stepNum}>{String(k + 1).padStart(2, "0")}</span>
              <h3>{s.accent ? <em>{s.title}</em> : s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="films" title={filmsRow.title.before} accent={filmsRow.title.accent} note={filmsRow.line}>
        <FilmRow />
      </Section>
      <Section id="work" title="Selected " accent="work.">
        <WorkGrid slugs={departmentWork.consulting} pair />
        <WorkFoot id="consulting" />
      </Section>
      <Start title="Tell us about" accent="your work." links={[{ href: "/#pricing", label: "Ways to work with us" }]} />
    </DepartmentPage>
  );
}
