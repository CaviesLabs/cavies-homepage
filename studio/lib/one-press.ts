// The /one-press page: the accepted film "One press" (one-press-story-fur-r8.mp4) cut into three pieces at
// the two holds, so the visitor makes the film's own three presses. Where the files come from and how to make
// them again: docs/one-press.md. Every time here is in seconds of the film (30 frames a second).

export const onePressPath = "/one-press";

/** Frames of the film. A piece ends on its hold frame; the next starts on the frame after it. */
export const fps = 30;
export const holdFrames = [728, 1236] as const;
export const lastFrame = 1786;
export const pieceStarts = [0, holdFrames[0] + 1, holdFrames[1] + 1] as const;

/** wide: the film as it is, 16:9, captions in the picture. square: the clips' square picture, no captions. */
export type Shape = "wide" | "square";
export const shapes: Record<Shape, { width: number; height: number }> = {
  wide: { width: 1920, height: 1080 },
  square: { width: 1080, height: 1080 },
};
const base = "/one-press";
export const pieceSrc = (shape: Shape, piece: number) =>
  `${base}/${shape}-${piece + 1}.mp4`;
export type Still = "start" | "hold-1" | "hold-2" | "end";
export const stillSrc = (shape: Shape, still: Still) =>
  `${base}/${shape}-${still}.webp`;
/** Each piece's poster is the frame it follows: the first frame, then each hold. */
export const pieceStill: readonly Still[] = ["start", "hold-1", "hold-2"];

/**
 * Where each thing to press sits in its hold frame, in percent of the picture (left, top, width, height),
 * measured on the frames themselves: the button at 728, Send at 1236, "Get your time back now" at 1786.
 * The square's are the wide ones less each shot's window (press-one 380, send-one 60, the end card set
 * again at the square's own size by clips.py).
 */
export type Box = { left: number; top: number; width: number; height: number };
export type Target = "button" | "send" | "cta";
export const targets: Record<Shape, Record<Target, Box>> = {
  wide: {
    button: { left: 38.0, top: 49.1, width: 24.5, height: 25.0 },
    send: { left: 8.6, top: 57.0, width: 14.0, height: 9.1 },
    cta: { left: 22.2, top: 35.2, width: 55.7, height: 18.5 },
  },
  square: {
    button: { left: 32.4, top: 47.8, width: 42.6, height: 26.3 },
    send: { left: 9.8, top: 57.0, width: 24.8, height: 9.1 },
    cta: { left: 6.1, top: 36.5, width: 88.0, height: 13.9 },
  },
};

/**
 * The five finished things, each counted when the film shows it done: the helper's happy hop at the end of
 * its list shot (the shot's start plus its pop in showcase/film/src/story.js, listPose).
 */
export const jobsDoneAt = [
  { job: "Proposal", at: 28.7333 + 1.4 },
  { job: "Filing", at: 31.0 + 1.45 },
  { job: "Report", at: 33.3 + 1.4 },
  { job: "Spreadsheet", at: 35.5667 + 1.4 },
  { job: "Invoice", at: 37.8667 + 1.45 },
] as const;
export const jobsDone = (time: number) =>
  jobsDoneAt.filter((job) => job.at <= time).length;

/**
 * The film's captions (showcase/film/src/overlay.js, the story cut) at the film's times: a caption shows from
 * its shot's start to its shot's end; each word comes in at its line's time plus 0.08 s a word. The list
 * gains one word at each of its five shots. "No more missed moments." is on the photo only, before the
 * end card (2.3 s into photo-end).
 */
export type Word = { text: string; at: number };
export type Caption = {
  from: number;
  to: number;
  lines: { words: Word[]; em?: boolean }[];
};
const line = (text: string, at: number, em = false) => ({
  em,
  words: text.split(" ").map((word, i) => ({ text: word, at: at + i * 0.08 })),
});
const shot = {
  allNight: [8.1333, 13.8667],
  call: [13.8667, 16.7333],
  handshake: [16.7333, 20.1333],
  handover: [20.1333, 23.5667],
  pressOne: [23.5667, 26.4333],
  go: [26.4333, 28.7333],
  list: [28.7333, 40.1333],
  sendOne: [40.1333, 44.1333],
  done: [44.1333, 48.1333],
  dinner: [48.1333, 51.5667],
  photo: [51.5667, 51.5667 + 2.3],
} as const;
const caption = (
  [from, to]: readonly [number, number],
  ...lines: [text: string, at: number, em?: boolean][]
): Caption => ({
  from,
  to,
  lines: lines.map(([text, at, em]) => line(text, from + at, em)),
});
const listStarts = [28.7333, 31.0, 33.3, 35.5667, 37.8667];
export const captions: Caption[] = [
  caption(shot.allNight, ["Work piling up?", 0.72], ["Life on hold?", 3.8333, true]),
  caption(shot.call, ["It starts", 0.45], ["with one call.", 0.6]),
  caption(shot.handshake, ["We learn how", 0.45], ["your work runs.", 0.75]),
  caption(shot.handover, ["We build a system", 0.35], ["that fits.", 0.65]),
  caption(shot.pressOne, ["You press one button.", 0.3]),
  caption(shot.go, ["The cavies do the rest.", 0.2]),
  {
    from: shot.list[0],
    to: shot.list[1],
    lines: [
      {
        words: ["Proposals.", "Filing.", "Reports.", "Spreadsheets.", "Invoices."].map(
          (text, i) => ({ text, at: listStarts[i] + 0.08 }),
        ),
      },
    ],
  },
  caption(shot.sendOne, ["Everything is one click.", 0.3]),
  caption(shot.done, ["No more late nights.", 0.75]),
  caption(shot.dinner, ["No more", 0.35], ["skipped dinners.", 0.55]),
  caption(shot.photo, ["No more", 0.7], ["missed moments.", 0.92]),
];
export const captionAt = (time: number) =>
  captions.find((c) => c.from <= time && time < c.to) ?? null;

/** The music's credit, word for word from docs/PROVENANCE.md. */
export const musicCredit = {
  title: "Stylin'",
  artist: "JMHBM",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  source: "Free Music Archive",
  sourceUrl: "https://freemusicarchive.org/music/beat-mekanik/single/stylin/",
} as const;
