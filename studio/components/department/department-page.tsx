// A department page: the room its lobby card opens into. Top to bottom: the first screen in the card's
// tone (its number, its name as the page's one h1, its line, "Let's talk"), with the centrepiece in it;
// what the department does; its work; the way to start; the other two departments in the lobby's row
// style; the footer. Rendered on the server; only the centrepiece (the live window) has scripts. /games
// uses the room's styles and some parts, with its own first screen (app/games/page.tsx).
// Words: lib/departments.ts and lib/lobby.ts. Addresses: lib/menu.ts.
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { contactHref } from "@/lib/contact";
import { type Capability, departmentSeo, filmsRow, othersTitle } from "@/lib/departments";
import { departments } from "@/lib/lobby";
import { departmentNames, departmentPaths, type DepartmentId } from "@/lib/menu";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import { allProjects, type Project } from "@/lib/projects";
import { absoluteUrl, siteName, siteUrl } from "@/lib/seo";
import { workDepartmentHref } from "@/lib/work";
import {
  workflowFilmLength,
  workflowFilmPath,
  workflowFilms,
  workflowFilmSpokenLength,
  workflowIndexPath,
} from "@/lib/workflow-demo";
import styles from "./department.module.css";

/** A link that stays on the page (#...) is a plain anchor; any other is a Link. */
function Go({ href, className, children, label }: { href: string; className?: string; children: React.ReactNode; label?: string }) {
  return href.startsWith("#") ? (
    <a href={href} className={className} aria-label={label}>
      {children}
    </a>
  ) : (
    <Link prefetch={false} href={href} className={className} aria-label={label}>
      {children}
    </Link>
  );
}

export function DepartmentPage({
  id,
  show,
  below,
  second,
  children,
}: {
  id: DepartmentId;
  /** The centrepiece, or the way into it, beside the first screen's words. */
  show: React.ReactNode;
  /** More of the centrepiece, inside the room under the first screen. */
  below?: React.ReactNode;
  /** The first screen's second link, beside "Let's talk". */
  second?: { href: string; label: string };
  /** The calm sections: what it does, its work, the way to start. */
  children: React.ReactNode;
}) {
  const d = departments.find((x) => x.id === id)!;
  const path = departmentPaths[id];
  return (
    <div className={styles.page}>
      <StructuredData data={departmentStructuredData(id, d.name)} />
      <Navigation current={path} />
      <main id="main">
        <section className={styles.room} data-tone={id} aria-labelledby="department-title">
          <div className={styles.panel}>
            <div className={styles.head}>
              <div className={styles.text}>
                <p className={styles.num}>
                  <span>{d.number}</span> Department
                </p>
                <div>
                  <h1 id="department-title" className={styles.name}>
                    {d.name}
                  </h1>
                  <p className={styles.line} data-room-line="">
                    {d.line}
                  </p>
                </div>
                <div className={styles.actions}>
                  <Link prefetch={false} href={contactHref} className={styles.talk}>
                    Let’s talk <ArrowUpRight size={17} />
                  </Link>
                  {second && (
                    <Go href={second.href} className={styles.second}>
                      {second.label} {second.href.startsWith("#") ? <ArrowDownRight size={16} /> : <ArrowUpRight size={16} />}
                    </Go>
                  )}
                </div>
              </div>
              <div className={styles.show}>{show}</div>
            </div>
            {below}
          </div>
        </section>

        {children}

        <OtherDepartments id={id} />
      </main>
      <Footer current={path} />
    </div>
  );
}

/** The other two departments, in the lobby's row style: the foot of a department's page. */
export function OtherDepartments({ id }: { id: DepartmentId }) {
  const others = departments.filter((x) => x.id !== id);
  return (
    <nav className={styles.others} aria-label={othersTitle}>
      <h2 className={styles.othersTitle}>{othersTitle}</h2>
      <ul className={styles.otherRows}>
        {others.map((o) => (
          <li key={o.id}>
            <Link prefetch={false} href={departmentPaths[o.id]} className={styles.other}>
              <span className={styles.flood} aria-hidden="true" />
              <span className={styles.otherNum}>{o.number}</span>
              <span className={styles.otherName}>{o.name}</span>
              <span className={styles.otherArrow} aria-hidden="true">
                <ArrowUpRight strokeWidth={1.4} />
              </span>
              <span className={styles.otherLine}>{o.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A breadcrumb and the page, as the other pages of the site have (docs/seo.md). */
export function departmentStructuredData(id: DepartmentId, name: string) {
  const url = absoluteUrl(departmentPaths[id]);
  const { title, description } = departmentSeo[id];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: siteName, item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name, item: url },
        ],
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
    ],
  };
}

/** A calm section with its heading: the accent word in the serif italic, as on the lobby. */
export function Section({
  id,
  title,
  accent,
  after,
  note,
  children,
}: {
  id: string;
  title: string;
  accent?: string;
  after?: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.sectionHead}>
        <h2 id={`${id}-title`}>
          {title}
          {accent && <em>{accent}</em>}
          {after}
        </h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Capabilities as plain rows: a name, its line, and a link where a page exists. */
export function Rows({ rows, numbered = true }: { rows: (Capability & { tag?: string; label?: string })[]; numbered?: boolean }) {
  return (
    <ol className={styles.rows}>
      {rows.map((r, k) => {
        const inner = (
          <>
            <span className={styles.rowNum}>{numbered ? String(k + 1).padStart(2, "0") : ""}</span>
            <span className={styles.rowName}>{r.name}</span>
            <span className={styles.rowLine}>
              {r.line}
              {r.tag && <span className={styles.rowTag}>{r.tag}</span>}
            </span>
            {r.href ? (
              <span className={styles.rowArrow} aria-hidden="true">
                {r.href.startsWith("#") ? <ArrowDownRight strokeWidth={1.6} /> : <ArrowUpRight strokeWidth={1.6} />}
              </span>
            ) : (
              <span />
            )}
          </>
        );
        return (
          <li key={r.name}>
            {r.href ? (
              <Go href={r.href} className={styles.row} label={r.label}>
                {inner}
              </Go>
            ) : (
              <div className={styles.row}>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export const projectOf = (slug: string): Project => {
  const p = allProjects.find((x) => x.slug === slug);
  if (!p) throw new Error(`A department names ${slug}, which is not a project`);
  return p;
};

/** One picture of real work, whole and at its own shape (the site's rule: no crop, no tilt). */
export function WorkPicture({ p, sizes, eager = false }: { p: Project; sizes: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pictureAt(p.image, 1080)}
      srcSet={srcSetOf(p.image)}
      sizes={sizes}
      width={p.imageWidth ?? 1440}
      height={p.imageHeight ?? 960}
      alt={`${p.name}: ${p.imageNote}`}
      loading={eager ? undefined : "lazy"}
      decoding="async"
    />
  );
}

/** Real work: each picture whole, its name, kind and line, a link to its case study (and a game's page). */
export function WorkGrid({ slugs, pair = false }: { slugs: readonly string[]; pair?: boolean }) {
  return (
    <ul className={styles.work} data-pair={pair ? "" : undefined}>
      {slugs.map((slug) => {
        const p = projectOf(slug);
        return (
          <li key={slug} className={styles.workCard}>
            <Link prefetch={false} href={`/work/${slug}`} className={styles.workPicture} tabIndex={-1} aria-hidden="true">
              <WorkPicture p={p} sizes={pair ? "(max-width: 700px) 92vw, 46vw" : "(max-width: 700px) 92vw, 30vw"} />
            </Link>
            <p className={styles.workMeta}>
              <span>{p.category}</span>
              {(p.status || p.imageNote !== p.category) && (
                <span className={styles.workMetaLine}>
                  {p.status && <span className={styles.status}>{p.status}</span>}
                  {p.imageNote !== p.category && <span>{p.imageNote}</span>}
                </span>
              )}
            </p>
            <h3>{p.name}</h3>
            <p>{p.description}</p>
            <p className={styles.workLinks}>
              <Link prefetch={false} href={`/work/${slug}`}>
                Case study <ArrowUpRight size={15} />
              </Link>
              {p.gamePage && (
                <Link prefetch={false} href={p.gamePage.href}>
                  {p.gamePage.label} <ArrowUpRight size={15} />
                </Link>
              )}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** The foot of a department's work: one link into its own cut of /work, the address its chip there makes. */
export function WorkFoot({ id }: { id: DepartmentId }) {
  return (
    <div className={styles.workFoot}>
      <Link prefetch={false} href={workDepartmentHref(id)} className={styles.link}>
        {`All work in ${departmentNames[id]}`} <ArrowUpRight size={16} />
      </Link>
    </div>
  );
}

/** The films' row (Business systems): each film's poster, whole and at its own shape, its field and length,
 * its title and line, a link to its page; then the note on made-up data and the link to all the films. Only
 * posters, lazily: no film is fetched here. The cards share five grid rows, as the work grid's do. */
export function FilmRow() {
  return (
    <>
      <ul className={styles.films}>
        {workflowFilms.map((film, k) => {
          const href = workflowFilmPath(film);
          return (
            <li key={film.slug} className={styles.filmCard}>
              <Link prefetch={false} href={href} className={styles.filmPicture} tabIndex={-1} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pictureAt(film.poster, 1080)}
                  srcSet={srcSetOf(film.poster)}
                  sizes={k === 0 ? "(max-width: 700px) 92vw, (max-width: 1279px) 62vw, 20vw" : "(max-width: 700px) 92vw, (max-width: 1279px) 46vw, 20vw"}
                  width={film.width}
                  height={film.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </Link>
              <p className={styles.filmLabel} data-film-label="">
                <span>{film.field}</span>
                <span>
                  <span className="visually-hidden">Length {workflowFilmSpokenLength(film)}</span>
                  <span aria-hidden="true">{workflowFilmLength(film)}</span>
                </span>
              </p>
              <h3>{film.title}</h3>
              <p data-film-line="">{film.summary}</p>
              <p className={styles.workLinks} data-film-link="">
                <Link prefetch={false} href={href}>
                  {filmsRow.watch}
                  <span className="visually-hidden">: {film.field}</span> <ArrowUpRight size={15} />
                </Link>
              </p>
            </li>
          );
        })}
      </ul>
      <div className={styles.filmsFoot}>
        <p>{filmsRow.note}</p>
        <Link prefetch={false} href={workflowIndexPath} className={styles.link}>
          {filmsRow.all} <ArrowUpRight size={16} />
        </Link>
      </div>
    </>
  );
}

/** The way to start: "Let's talk", and the plans or a quote where they fit. */
export function Start({ title, accent, links }: { title: string; accent: string; links: { href: string; label: string }[] }) {
  return (
    <section className={styles.section} aria-labelledby="start-title">
      <div className={styles.start}>
        <h2 id="start-title">
          {title} <em>{accent}</em>
        </h2>
        <div className={styles.startLinks}>
          <Link prefetch={false} href={contactHref} className={styles.button}>
            Let’s talk <ArrowUpRight size={17} />
          </Link>
          {links.map((l) => (
            <Go key={l.href} href={l.href} className={styles.link}>
              {l.label} <ArrowUpRight size={16} />
            </Go>
          ))}
        </div>
      </div>
    </section>
  );
}

export { styles as departmentStyles };
