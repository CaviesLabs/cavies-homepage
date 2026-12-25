// /practices: where an outreach email or a referral lands. Words: lib/practices.ts. The films' posters,
// fields and lengths: lib/workflow-demo.ts.
import Link from "next/link";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { contactEmail } from "@/lib/contact";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import {
  built,
  calculators,
  demos,
  films,
  hero,
  last,
  practicesEnquiryHref,
  practicesPath,
  practicesSeo,
  questions,
  starting,
  who,
} from "@/lib/practices";
import { absoluteUrl, pageMetadata, siteName, siteUrl } from "@/lib/seo";
import { darkReady } from "@/lib/theme";
import { workflowFilmBySlug, workflowFilmLength, workflowFilmPath, workflowFilmSpokenLength } from "@/lib/workflow-demo";
import styles from "./page.module.css";

const { title, description } = practicesSeo;
export const metadata = pageMetadata({ title, description, path: practicesPath });
export const viewport = darkReady;

const url = absoluteUrl(practicesPath);
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: siteName, item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: practicesSeo.serviceName, item: url },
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
      mainEntity: { "@id": `${url}#service` },
    },
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: practicesSeo.serviceName,
      description,
      url,
      serviceType: practicesSeo.serviceType,
      provider: { "@id": `${siteUrl}/#organization` },
      areaServed: { "@type": "Country", name: "Australia" },
    },
  ],
};

const filmList = films.slugs.map((slug) => workflowFilmBySlug(slug)!);
const firstFilm = filmList[0];

export default function PracticesPage() {
  const still = hero.still;
  const shot = calculators.picture;
  return (
    <>
      <StructuredData data={structuredData} />
      <Navigation />
      <main id="main" className={styles.page}>
        <section className={styles.hero} aria-labelledby="practices-title">
          <div className={styles.heroCopy}>
            <h1 id="practices-title">
              <span>{hero.first}</span> <em>{hero.second}</em>
            </h1>
            <p className={styles.lead}>{hero.lead}</p>
            <div className={styles.actions}>
              <Link prefetch={false} href={practicesEnquiryHref} className={styles.send}>
                {hero.button}
              </Link>
              <Link prefetch={false} href={workflowFilmPath(firstFilm)} className={styles.link}>
                {hero.watch}, {Math.floor(firstFilm.seconds / 60)} min {firstFilm.seconds % 60} s
              </Link>
            </div>
          </div>
          <figure className={styles.still}>
            <Link prefetch={false} href={workflowFilmPath(firstFilm)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pictureAt(still.src, 1080)}
                srcSet={srcSetOf(still.src)}
                sizes="(max-width: 1099px) 94vw, 56vw"
                width={still.width}
                height={still.height}
                alt={still.alt}
                fetchPriority="high"
              />
            </Link>
            <figcaption>
              <span>{still.caption}</span>
              <b>
                {firstFilm.field}, {workflowFilmLength(firstFilm)}
              </b>
            </figcaption>
          </figure>
        </section>

        <section className={`${styles.section} ${styles.split} ${styles.built}`} aria-labelledby="built-title">
          <div className={styles.head}>
            <h2 id="built-title">{built.title}</h2>
            <p>{built.lead}</p>
          </div>
          <div>
            <ul className={styles.rows}>
              {built.rows.map((row) => (
                <li key={row.name}>
                  <h3>{row.name}</h3>
                  <p>{row.line}</p>
                </li>
              ))}
            </ul>
            <p className={styles.closing}>{built.closing}</p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="films-title">
          <div className={`${styles.head} ${styles.filmsHead}`}>
            <h2 id="films-title">{films.title}</h2>
            <p>{films.lead}</p>
          </div>
          <ul className={styles.films} data-films="">
            {filmList.map((film) => (
              <li key={film.slug}>
                <Link prefetch={false} href={workflowFilmPath(film)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pictureAt(film.poster, 640)}
                    srcSet={srcSetOf(film.poster)}
                    sizes="(max-width: 699px) 150px, (max-width: 1099px) 240px, 18vw"
                    width={film.width}
                    height={film.height}
                    alt={film.socialAlt}
                    loading="lazy"
                    decoding="async"
                  />
                  <span>
                    <strong>{film.field}</strong>
                    <span className={styles.length}>
                      <span className="visually-hidden">Length {workflowFilmSpokenLength(film)}</span>
                      <span aria-hidden="true">{workflowFilmLength(film)}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="demos-title">
          <div className={`${styles.head} ${styles.filmsHead}`}>
            <h2 id="demos-title">{demos.title}</h2>
            <div>
              <p>{demos.lead}</p>
              <Link prefetch={false} href={demos.all.href} className={styles.link}>
                {demos.all.label}
              </Link>
            </div>
          </div>
          <ul className={styles.demos} data-demos="">
            {demos.items.map((demo) => (
              <li key={demo.name}>
                <a href={demo.href} className={styles.demoPicture} tabIndex={-1} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pictureAt(demo.picture.src, 1080)}
                    srcSet={srcSetOf(demo.picture.src)}
                    sizes="(max-width: 699px) 92vw, 46vw"
                    width={demo.picture.width}
                    height={demo.picture.height}
                    alt={demo.picture.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </a>
                <h3>{demo.name}</h3>
                <p>{demo.line}</p>
                <span className={styles.demoLinks}>
                  <a href={demo.href} className={styles.link}>
                    {demo.open}
                    <span className="visually-hidden">: {demo.name}</span>
                  </a>
                  {demo.about ? (
                    <Link prefetch={false} href={demo.about.href} className={styles.link}>
                      {demo.about.label}
                      <span className="visually-hidden">: {demo.name}</span>
                    </Link>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${styles.section} ${styles.split}`} aria-labelledby="calculators-title">
          <div className={styles.head}>
            <h2 id="calculators-title">{calculators.title}</h2>
            <p>{calculators.lead}</p>
            <a href={calculators.href} className={styles.link}>
              {calculators.link}
            </a>
          </div>
          <figure className={styles.calculator}>
            <a href={calculators.href}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pictureAt(shot.src, 1080)}
                srcSet={srcSetOf(shot.src)}
                sizes="(max-width: 1099px) 92vw, 58vw"
                width={shot.width}
                height={shot.height}
                alt={shot.alt}
                loading="lazy"
                decoding="async"
              />
            </a>
            <figcaption>{shot.caption}</figcaption>
          </figure>
        </section>

        <section className={`${styles.section} ${styles.split} ${styles.starting}`} aria-labelledby="starting-title">
          <div className={styles.head}>
            <h2 id="starting-title">{starting.title}</h2>
          </div>
          <ul className={styles.rows}>
            {starting.rows.map((row) => (
              <li key={row.name}>
                <h3>{row.name}</h3>
                <span className={styles.price}>{row.price}</span>
                <p>{row.line}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${styles.section} ${styles.split}`} aria-labelledby="who-title">
          <div className={styles.head}>
            <h2 id="who-title">{who.title}</h2>
          </div>
          <div>
            <p className={styles.who}>{who.line}</p>
            <a href={`mailto:${contactEmail}`} className={styles.link}>
              {contactEmail}
            </a>
          </div>
        </section>

        <section className={`${styles.section} ${styles.split}`} aria-labelledby="questions-title">
          <div className={styles.head}>
            <h2 id="questions-title">{questions.title}</h2>
          </div>
          <div className={`faq-list ${styles.faq}`}>
            {questions.items.map(({ question, answer }, k) => (
              <details key={question} open={k === 0}>
                <summary>
                  {question}
                  <span className="faq-plus" aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.last} aria-labelledby="last-title">
          <h2 id="last-title">{last.title}</h2>
          <p>{last.line}</p>
          <Link prefetch={false} href={practicesEnquiryHref} className="button">
            {hero.button}
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
