// The games department's page: the games a person can open today, the ones on the way, and how a platform
// or publisher asks for a build. Words and pictures: lib/games-page.ts. Every picture is whole, at its own
// shape.
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  departmentStructuredData,
  departmentStyles as room,
  OtherDepartments,
  WorkFoot,
} from "@/components/department/department-page";
import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { StructuredData } from "@/components/structured-data";
import { gameContactEmail, gameContactHref } from "@/lib/contact";
import { departmentSeo } from "@/lib/departments";
import { adsStrip, featuredGame, type Game, gamesHero, platforms, playableGames, upcomingGames, upcomingTitle } from "@/lib/games-page";
import { departmentNames, departmentPaths } from "@/lib/menu";
import { pictureAt, srcSetOf } from "@/lib/pictures";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { darkReady } from "@/lib/theme";
import styles from "./page.module.css";

export const metadata = pageMetadata({ ...departmentSeo.games, path: departmentPaths.games });
export const viewport = darkReady;

function Cover({ game, sizes, eager = false }: { game: Game; sizes: string; eager?: boolean }) {
  const { src, width, height, alt } = game.picture;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={styles.cover}
      src={pictureAt(src, 1080)}
      srcSet={srcSetOf(src)}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? undefined : "lazy"}
      decoding="async"
    />
  );
}

/** A game's button: a site page by Link, a store by a plain anchor. */
function Play({ game, className }: { game: Game; className: string }) {
  if (!game.href) return null;
  return game.href.startsWith("/") ? (
    <Link prefetch={false} href={game.href} className={className} aria-label={game.label}>
      {game.button} <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  ) : (
    <a href={game.href} className={className} aria-label={game.label}>
      {game.button} <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}

function GameRow({ game }: { game: Game }) {
  return (
    <article className={styles.game}>
      <div>
        <h3>{game.name}</h3>
        <p className={styles.gameLine}>{game.line}</p>
        <p className={styles.where}>{game.where}</p>
        <Play game={game} className={`${room.button} ${styles.button}`} />
      </div>
      <div className={styles.pic}>
        <Cover game={game} sizes="(max-width: 1100px) 92vw, 600px" />
      </div>
    </article>
  );
}

export default function GamesPage() {
  return (
    <div className={room.page}>
      <StructuredData data={structuredData()} />
      <Navigation current={departmentPaths.games} />
      <main id="main">
        <section className={room.room} data-tone="games" aria-labelledby="games-title">
          <div className={`${room.panel} ${styles.hero}`}>
            <div>
              <h1 id="games-title" className={styles.title}>
                {gamesHero.title.before}
                <em>{gamesHero.title.accent}</em>
              </h1>
              <p className={styles.lead} data-room-line="">
                {gamesHero.lead}
              </p>
            </div>
            <section id="play" className={styles.first} aria-labelledby="play-title">
              <h2 id="play-title">{gamesHero.playTitle}</h2>
              <Cover game={featuredGame} sizes="(max-width: 1100px) 92vw, 600px" eager />
              <h3>{featuredGame.name}</h3>
              <p className={styles.firstLine}>{featuredGame.line}</p>
              <p className={styles.firstWhere}>{featuredGame.where}</p>
              <Play game={featuredGame} className={`${room.talk} ${styles.button}`} />
            </section>
          </div>
        </section>

        <div className={styles.rows}>
          {playableGames.map((g) => (
            <GameRow key={g.name} game={g} />
          ))}
        </div>

        <section className={styles.next} aria-labelledby="next-title">
          <h2 id="next-title">{upcomingTitle}</h2>
          {upcomingGames.map((g) => (
            <GameRow key={g.name} game={g} />
          ))}
        </section>

        <section id="platforms" className={styles.platforms} aria-labelledby="platforms-title">
          <div>
            <h2 id="platforms-title">{platforms.title}</h2>
            <p>{platforms.lead}</p>
            <a href={gameContactHref(platforms.ask)} className={`${room.button} ${styles.button}`}>
              {platforms.ask} <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
          <dl>
            <div>
              <dt>Studio</dt>
              <dd>{platforms.studio}</dd>
            </div>
            <div>
              <dt>Platforms</dt>
              <dd>{platforms.platforms}</dd>
            </div>
            <div>
              <dt>Press kit</dt>
              <dd>
                <Link prefetch={false} href={platforms.pressKit.href}>
                  {platforms.pressKit.label}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Privacy</dt>
              <dd>
                <Link prefetch={false} href={platforms.privacy.href}>
                  {platforms.privacy.label}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>
                <a href={`mailto:${gameContactEmail}`}>{gameContactEmail}</a>
              </dd>
            </div>
          </dl>
        </section>

        <aside className={styles.strip}>
          <p>{adsStrip.line}</p>
          <Link prefetch={false} href={adsStrip.href}>
            {adsStrip.link}
          </Link>
        </aside>

        <div className={styles.all}>
          <WorkFoot id="games" />
        </div>

        <OtherDepartments id="games" />
      </main>
      <Footer current={departmentPaths.games} />
    </div>
  );
}

/** The department page's breadcrumb and WebPage, and the games in the order the page shows them. */
function structuredData() {
  const base = departmentStructuredData("games", departmentNames.games);
  const games = [featuredGame, ...playableGames, ...upcomingGames];
  return {
    ...base,
    "@graph": [
      ...base["@graph"],
      {
        "@type": "ItemList",
        "@id": `${absoluteUrl(departmentPaths.games)}#games`,
        itemListElement: games.map((g, k) => ({
          "@type": "ListItem",
          position: k + 1,
          name: g.name,
          ...(g.href && { url: absoluteUrl(g.href) }),
        })),
      },
    ],
  };
}
