// The words and pictures of /games (app/games/page.tsx): the games a person can open today, the ones on
// the way, and what a platform or publisher needs. A game with no `href` has no button and no link.
import { gamePaths, pressAssets } from "./oddly-orderly";
import { playableAdsPath } from "./playable-ads";

export type Game = {
  name: string;
  line: string;
  /** Where it is, or when it comes. */
  where: string;
  picture: { src: string; width: number; height: number; alt: string };
  href?: string;
  button?: string;
  /** The button's accessible name, where the visible words are shared with another game's. */
  label?: string;
};

export const gamesHero = {
  title: { before: "Games you can ", accent: "play today." },
  lead: "Cavies Studio makes its own games for browsers, phones and PC.",
  playTitle: "Play now",
};

export const featuredGame: Game = {
  name: "All Brain No Luck",
  line: "Twelve puzzle challenges for the whole family. Every one is won by thinking it through.",
  where: "Google Play, Australia and New Zealand",
  picture: {
    src: "/work/all-brain-no-luck-brand.webp",
    width: 1024,
    height: 500,
    alt: "All Brain No Luck cover: a cartoon die in glasses beside the title",
  },
  href: "https://play.google.com/store/apps/details?id=xyz.cavies.allbrainnoluck",
  button: "Get it on Google Play",
};

export const playableGames: readonly Game[] = [
  {
    name: "Case Glow Up",
    line: "Paint, glitter and finish a phone case.",
    where: "YouTube Playables",
    picture: {
      src: "/games/covers/case-glow-up.webp",
      width: 800,
      height: 800,
      alt: "Case Glow Up cover: a finger pressing a sticker onto a mint green phone case",
    },
    href: "https://www.youtube.com/playables/UgkxAFNPGYIpQeMRNzGLIvtR5jWgAJxcfdYq",
    button: "Play on YouTube",
    label: "Play on YouTube: Case Glow Up",
  },
  {
    name: "Rosewater Bakery",
    line: "Decorate a cake.",
    where: "YouTube Playables",
    picture: {
      src: "/games/covers/rosewater-bakery.webp",
      width: 800,
      height: 800,
      alt: "Rosewater Bakery cover: hands adding strawberries and cream to a layer cake",
    },
    href: "https://www.youtube.com/playables/Ugkxls8f1Rav4mRAg57dBeXshBbd6zPTxccu",
    button: "Play on YouTube",
    label: "Play on YouTube: Rosewater Bakery",
  },
];

export const upcomingTitle = "On the way";

export const upcomingGames: readonly Game[] = [
  {
    name: "Oddly Orderly",
    line: "A cozy, wordless tidying puzzle about two people moving in together.",
    where: "Coming soon to Steam",
    picture: {
      src: pressAssets.capsule.src,
      width: pressAssets.capsule.width,
      height: pressAssets.capsule.height,
      alt: "Oddly Orderly cover: two otters side by side, the title and a small shelf",
    },
    href: gamePaths.game,
    button: "See the game",
  },
  {
    name: "Cat-a-Chef",
    line: "Four cats run a café. A co-op cooking game for one to four players.",
    where: "Coming soon",
    picture: {
      src: "/games/covers/cat-a-chef.webp",
      width: 1200,
      height: 630,
      alt: "Cat-a-Chef cover: cats cooking in a brick kitchen with a flame on the stove",
    },
  },
];

export const platforms = {
  title: "For platforms and publishers",
  lead: "Tell us which game you want to look at, and we will send a build.",
  ask: "Ask for a build",
  studio: "Cavies Studio, Australia. We publish our own games and work with publishing partners.",
  platforms: "Browser and Android today. Windows, macOS and Steam Deck are on the way.",
  pressKit: { label: "Oddly Orderly press kit", href: gamePaths.press },
  privacy: { label: "Privacy policy", href: "/privacy" },
};

export const adsStrip = {
  line: "Need a playable ad for your own game? We make those too.",
  link: "See playable ads",
  href: playableAdsPath,
};
