// The lobby's target page (/lobby and /lobby/b): the page's own header, the directory (which
// department), the three department cards that stack as the page scrolls, the work reel and the site's
// footer. Everything is rendered on the server; the scripts only add motion. See lib/lobby.ts.
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Footer } from "@/components/footer";
import { contactHref } from "@/lib/contact";
import { departments, lobbyCopy, pictureAt, reelProjects, srcSetOf, statement, type Department, type LobbyVersion } from "@/lib/lobby";
import { CardStack } from "./card-stack";
import { LiveWindow } from "./live-window";
import { Reel } from "./reel";
import styles from "./lobby.module.css";

const Statement = () => {
  const [first, second] = statement.split(". ");
  return (
    <>
      {first}. <em>{second}</em>
    </>
  );
};

export function LobbyPage({ version }: { version: LobbyVersion }) {
  const copy = lobbyCopy[version];
  const deps = departments(version);
  return (
    <div className={styles.page}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <Link prefetch={false} href="/" className={styles.mark} aria-label="Cavies Studio home">
          <Image src="/brand/cavies-mark.png" width={34} height={30} alt="" priority />
          <span>
            cavies<span className={styles.markStudio}>studio</span>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="This page">
          {deps.map((d) => (
            <a key={d.id} href={`#${d.id}`} className={styles.navDept}>
              <span className={styles.navNum}>{d.number}</span>
              {d.short}
            </a>
          ))}
          <a href="#work">Work</a>
        </nav>
        <Link prefetch={false} href={contactHref} className={`button button-small ${styles.talk}`}>
          Let’s talk <ArrowUpRight size={17} />
        </Link>
      </header>

      <main id="main">
        <section className={styles.directory} aria-labelledby="lobby-title">
          <div className={styles.intro}>
            {copy.headline ? (
              <>
                <p className={styles.kicker}>{copy.kicker}</p>
                <h1 id="lobby-title" className={styles.headline}>
                  <span className={styles.riseMask}>
                    <span className={styles.rise}>
                      <Statement />
                    </span>
                  </span>
                </h1>
              </>
            ) : (
              <h1 id="lobby-title" className={styles.kickerTitle}>
                {copy.kicker}
              </h1>
            )}
            <p className={styles.pick} aria-hidden="true">
              Pick a department <ArrowDownRight size={16} />
            </p>
          </div>
          <ol className={styles.rows} style={{ "--chars": Math.max(...deps.map((d) => d.name.length)) } as React.CSSProperties}>
            {deps.map((d, k) => (
              <li key={d.id} className={styles.rowItem} style={{ "--k": k } as React.CSSProperties}>
                <DirectoryRow d={d} />
              </li>
            ))}
          </ol>
        </section>

        <CardStack>
          {deps.map((d, k) => (
            <DepartmentCard key={d.id} d={d} k={k} version={version} />
          ))}
        </CardStack>

        <Reel projects={reelProjects} />
      </main>
      <Footer />
    </div>
  );
}

function DirectoryRow({ d }: { d: Department }) {
  // the consulting window is the plan, a scene, so it fills the slot; the others show a picture whole
  const cover = d.id === "consulting";
  const pic = d.pictures[0];
  return (
    <a href={`#${d.id}`} className={styles.row} data-dept={d.id}>
      <span className={styles.flood} aria-hidden="true" />
      <span className={styles.rowNum}>{d.number}</span>
      <span className={styles.rowName}>
        <span className={styles.riseMask}>
          <span className={styles.rise}>{d.name}</span>
        </span>
      </span>
      <span className={styles.rowArrow} aria-hidden="true">
        <ArrowDownRight strokeWidth={1.4} />
      </span>
      <span className={styles.rowLine}>{d.line}</span>
      <span className={styles.rowWindow} aria-hidden="true" data-cover={cover ? "" : undefined}>
        {!cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.ambient} src={pictureAt(pic.src, 384)} alt="" decoding="async" />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.windowPicture}
          src={pictureAt(pic.src, 1080)}
          srcSet={srcSetOf(pic.src)}
          sizes={cover ? "(max-width: 700px) 92vw, 60vw" : "(max-width: 700px) 60vw, 36vw"}
          width={pic.width}
          height={pic.height}
          alt=""
          decoding="async"
        />
        {cover && <span className={styles.windowTag}>Live on the In action page</span>}
      </span>
    </a>
  );
}

function DepartmentCard({ d, k, version }: { d: Department; k: number; version: LobbyVersion }) {
  const picture = d.pictures[0];
  return (
    <article id={d.id} className={styles.card} data-tone={d.id} data-card="" style={{ "--k": k } as React.CSSProperties}>
      <div className={styles.cardBody}>
        <div className={styles.cardText}>
          <p className={styles.cardNum}>
            <span>{d.number}</span> Department
          </p>
          <h2 className={styles.cardName}>{d.name}</h2>
          {version === "b" && d.id === "consulting" && (
            <p className={styles.cardStatement}>
              <Statement />
            </p>
          )}
          <p className={styles.cardLine}>{d.line}</p>
          <ul className={styles.things}>
            {d.things.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className={styles.cardLinks}>
            <a href="#" className={styles.enter}>
              Enter the department <ArrowUpRight size={17} />
            </a>
            {d.showpiece.href.startsWith("#") ? (
              <a href={d.showpiece.href} className={styles.showpiece}>
                {d.showpiece.label} <ArrowDownRight size={16} />
              </a>
            ) : (
              <Link prefetch={false} href={d.showpiece.href} className={styles.showpiece}>
                {d.showpiece.label} <ArrowUpRight size={16} />
              </Link>
            )}
          </div>
        </div>
        <div className={styles.cardWindow}>
          {d.id === "consulting" ? (
            <LiveWindow still={picture} />
          ) : (
            <Link prefetch={false} href={d.showpiece.href.startsWith("#") ? "/work" : d.showpiece.href} className={styles.stillPane} tabIndex={-1} aria-hidden="true">
              {d.pictures.slice(0, 2).map((pic, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={pic.src}
                  src={pictureAt(pic.src, 1080)}
                  srcSet={srcSetOf(pic.src)}
                  sizes="(max-width: 700px) 92vw, 50vw"
                  width={pic.width}
                  height={pic.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  data-second={i > 0 ? "" : undefined}
                />
              ))}
            </Link>
          )}
        </div>
      </div>
      <span className={styles.cardShade} aria-hidden="true" />
    </article>
  );
}
