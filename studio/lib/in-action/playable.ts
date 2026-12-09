// Scene "A game becomes an ad you can play": its words. The game is the studio's own demo, Tide Jars, the
// same file the /playable-ads page plays (public/playable-ads/demos/tide-jars/index.html, its `generic`
// network build). Nothing here is a client's. The steps follow the public page: the game's art and its store
// link come in, it becomes a short playable that ends on one button to the store page, the visitor plays it,
// and one build is exported for each network the page names.
import { adNetworks, playableAdsPath } from "../playable-ads";
import type { SceneInfo, Stop } from "./index";

export const sceneLine = "A game becomes an ad you can play.";

/** The demo the scene plays: the lightest of the three, upright, with large shapes; one tap lifts a jar. */
export const demo = {
  id: "tide-jars",
  name: "Tide Jars",
  genre: "Puzzle",
  /** The file itself (the address with its folder's index, so a dev server serves it too). */
  file: `${playableAdsPath}/demos/tide-jars/index.html`,
  /** Its size in the repo, in bytes (the file as committed, checked by tests/in-action-plan.test.mjs). */
  bytes: 178384,
  /** The store link the demo carries in its own settings: the button never follows it here. */
  storeLink: "cavies.studio/playable-ads",
  /** Stills of the demo, taken from the running file (public/in-action/): its first screen and its art. */
  still: "/in-action/playable-game.webp",
};

/** Kilobytes as the page shows them (1000 bytes each, as the demos' copy script prints them). */
export const kb = (bytes: number) => `${Math.round(bytes / 1000)} KB`;

/** The networks, as words, in the public page's order. One sheet each at Out. */
export const networks = adNetworks;

export const sceneSteps: Stop[] = [
  {
    id: "in",
    name: "In: the game's art and its link",
    text: "The game's art and its store link come in. On the public page: send the game's art and its store link, or let us record it. Here the game is our own demo, Tide Jars.",
    say: ["The game's ", "art", " comes in."],
    detail: "Send the game's art and its store link, or let us record it.",
  },
  {
    id: "built",
    name: "Built: a short playable",
    text: "It becomes a short playable of the game that ends on one button to the store page. A phone forms around it.",
    say: ["It becomes an ad you can ", "play", "."],
    detail: "A short playable of your game that ends on one button to your store page.",
  },
  {
    id: "play",
    name: "Your step: play it",
    text: "The visitor presses Play and the real demo runs inside the phone. One tap is a move. Its last button shows where the store page would open; on this page it stays here.",
    say: ["Now ", "you", " play it."],
    detail: "Press Play, then tap a jar. Its last button shows where the store page would open.",
  },
  {
    id: "out",
    name: "Out: one file per network",
    text: `One build, a file for each network the public page names: ${networks.join(", ")}. Each sheet shows the size of our demo's build in this site's files. One round of changes is part of the job, and the buyer decides what runs.`,
    say: ["One build, a file for each ", "network", "."],
    detail: "One round of changes is part of the job. You decide what runs.",
  },
];

/** The visitor's step: its words. */
export const play = {
  at: 3,
  label: "Play",
  aria: `Play ${demo.name}, our own demo game, inside the phone`,
  frameTitle: `${demo.name}: our own demo game, a real playable ad`,
  /** Said when Next is pressed before a tap: the second Next goes on without playing. */
  held: "Tap the game once, or press Go on without playing.",
  playing: "It is yours. Tap a jar to lift it, and tap another to pour.",
  /** Said after the first tap or key in the game. Any tap counts, a missed one too, so it claims no move. */
  moved: "You are playing it. Play on, or press Next.",
  /** The demo's last button: where the store page would open. It never leaves this page. */
  store: "Here the store page would open. On this page it stays shut.",
  /** While the 3D is not there: the still and the public page. */
  open: "Play it on the playable ads page",
  failed: "The game did not load. It plays on the playable ads page.",
};

export const playableScene: SceneInfo = {
  id: "playable",
  field: "playable",
  line: sceneLine,
  tag: "Our own demo game, a real playable",
  tool: "Shown: how a playable ad is made from a game, with our own demo game, Tide Jars.",
  steps: sceneSteps,
  link: { label: "How we make playable ads", href: playableAdsPath },
  still: {
    wide: "/in-action/playable-still-wide.webp",
    tall: "/in-action/playable-still-tall.webp",
    alt: "The scene's last step: one sheet for each ad network, Unity Ads, AppLovin, Google App campaigns, TikTok and Meta, each with the file's size.",
  },
};
