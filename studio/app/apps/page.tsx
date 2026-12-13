// 03 Websites and apps: the room the lobby's third card opens into. Meow's pick 5a (10 Dec 2026):
// pictures of real work now, a live centrepiece later in its own slice. The centrepiece is the first of
// its work shown large, each picture whole, flat and at its own shape (the site's rule: no crop, no tilt
// at rest, no overlap that hides a screen), Beigman Engineering, Reai and Emberline leading.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  DepartmentPage,
  departmentStyles as styles,
  projectOf,
  Rows,
  Section,
  Start,
  WorkFoot,
  WorkGrid,
  WorkPicture,
} from "@/components/department/department-page";
import { appsCapabilities, appsShowcaseCount, capabilitiesTitle, departmentSeo, departmentWork } from "@/lib/departments";
import { departmentPaths } from "@/lib/menu";
import { pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";

// done in dark (lib/theme.ts)
export const viewport = darkReady;

export const metadata = pageMetadata({ ...departmentSeo.apps, path: departmentPaths.apps });

const showcase = departmentWork.apps.slice(0, appsShowcaseCount).map(projectOf);
const rest = departmentWork.apps.slice(appsShowcaseCount);
const count = String(showcase.length).padStart(2, "0");

export default function AppsPage() {
  const [first, ...more] = showcase;
  return (
    <DepartmentPage
      id="apps"
      second={{ href: "/work", label: "All work" }}
      show={
        <figure className={styles.shot}>
          <Link prefetch={false} href={`/work/${first.slug}`} className={styles.shotLink} aria-label={`${first.name}: case study`}>
            <WorkPicture p={first} sizes="(max-width: 1000px) 92vw, 60vw" eager />
          </Link>
          <figcaption className={styles.shotCaption}>
            <span className={styles.shotNum}>01 / {count}</span>
            <strong>{first.name}</strong>
            <span>{first.category}</span>
            {first.imageNote !== first.category && <span className={styles.shotNote}>{first.imageNote}</span>}
          </figcaption>
        </figure>
      }
      below={
        <ol className={styles.more} start={2} aria-label="Featured work">
          {more.map((p, k) => (
            <li key={p.slug} className={styles.moreRow}>
              <div className={styles.moreText}>
                <span className={styles.kind}>
                  {String(k + 2).padStart(2, "0")} / {count} · {p.category}
                </span>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                {p.imageNote !== p.category && <p className={styles.shotNote}>{p.imageNote}</p>}
                <Link prefetch={false} href={`/work/${p.slug}`} className={styles.caseLink}>
                  Case study <ArrowUpRight size={15} />
                </Link>
              </div>
              <Link prefetch={false} href={`/work/${p.slug}`} className={styles.shotLink} tabIndex={-1} aria-hidden="true">
                <span className={styles.shot}>
                  <WorkPicture p={p} sizes="(max-width: 1000px) 92vw, 60vw" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      }
    >
      <Section id="does" title={capabilitiesTitle.before} accent={capabilitiesTitle.accent}>
        <Rows rows={appsCapabilities} />
      </Section>
      <Section id="work" title="Selected " accent="work.">
        <WorkGrid slugs={rest} />
        <WorkFoot id="apps" />
      </Section>
      <Start title="Tell us about" accent="your work." links={[{ href: "/#pricing", label: "Ways to work with us" }]} />
    </DepartmentPage>
  );
}
