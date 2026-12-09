// The fields of the /in-action menu, in Meow's order: the eight drawing fields, then the kinds of work
// that are not drawings. Each scene (lib/in-action/<id>.ts) names its field; the navbar shows a field
// only when it has something to show (a drawing field's reading, or a scene). A new kind of work is a
// new entry here and a scene that names it: the navbar's code does not change.
// Every value here is made up: the drawing fields' three things are read off a made-up level 1 plan
// (components/in-action/scenes/menu/plan.ts draws it).

export type Thing = { label: string; value: string };

export type Field = {
  id: string;
  name: string;
  /** A drawing field: three plain things a person measures or counts on its markups. No judgement of
   * compliance. This reading is the field's first example. */
  things?: Thing[];
  /** The stage's big line in three parts (before, the accent word, after), and its small line. */
  say: [string, string, string];
  detail: string;
  /** Top left under the step, in small mono type. */
  tag: string;
};

/** The honest line on every drawing field. */
export const drawingDetail =
  "Examples on sample data of what the same steps can read. The tool recorded here is the fire openings one.";

const drawing = (id: string, name: string, things: Thing[]): Field => ({
  id,
  name,
  things,
  say: ["", name, " markups, read off a plan."],
  detail: drawingDetail,
  tag: "Made-up plan, sample data",
});

export const fields: Field[] = [
  {
    ...drawing("architectural", "Architectural", [
      { label: "Room name", value: "Open office" },
      { label: "Area", value: "30.2 m²" },
      { label: "Ceiling height", value: "2700 mm" },
    ]),
    // Architectural has its own film, so its line names that film, not the fire openings recording
    detail:
      "Examples on sample data of what the same steps can read. Its film is one room and area schedule job, on sample data.",
  },
  {
    ...drawing("access", "Access", [
      { label: "Door D04, clear opening width", value: "850 mm" },
      { label: "Door D04, latch-side clearance", value: "530 mm" },
      { label: "Corridor, clear width", value: "1200 mm" },
    ]),
    // Access has its own film too: its line names that film
    detail: "Examples on sample data of what the same steps can read. Its film is one door and ramp schedule job, on sample data.",
  },
  drawing("fire", "Fire", [
    { label: "Opening EL-001, width", value: "1800 mm" },
    { label: "Opening EL-001, height", value: "1200 mm" },
    { label: "EL-001, distance to boundary", value: "3600 mm" },
  ]),
  drawing("acoustic", "Acoustic", [
    { label: "Meeting room wall, type", value: "W2" },
    { label: "Wall length", value: "3380 mm" },
    { label: "Rating on the drawing", value: "Rw 45" },
  ]),
  drawing("electrical", "Electrical", [
    { label: "Luminaires type L1, open office", value: "6" },
    { label: "Circuit", value: "DB1-L3" },
    { label: "Switch mounting height", value: "1100 mm" },
  ]),
  drawing("plumbing", "Plumbing", [
    { label: "Fixtures, kitchen and WC", value: "3" },
    { label: "Cold water pipe", value: "DN20" },
    { label: "Run from the riser", value: "6.4 m" },
  ]),
  drawing("mechanical", "Mechanical", [
    { label: "Supply duct", value: "300 x 200" },
    { label: "Duct run, open office", value: "7.2 m" },
    { label: "Supply diffusers", value: "4" },
  ]),
  drawing("structural", "Structural", [
    { label: "Beam mark", value: "B2" },
    { label: "Section", value: "310UB40.4" },
    { label: "Span", value: "5400 mm" },
  ]),
  {
    id: "office",
    name: "Office work",
    say: ["Office work, start to ", "finish", "."],
    detail: "Pick an example. Each runs on sample data, and a person keeps the step that matters.",
    tag: "Sample data",
  },
  {
    id: "assistants",
    name: "Assistants",
    say: ["An assistant that knows when to ", "hand over", "."],
    detail: "Pick the example. It runs on sample data, and a person keeps the step that matters.",
    tag: "Sample data",
  },
  {
    id: "websites",
    name: "Websites",
    say: ["The ", "website", " it all sits behind."],
    detail: "Pick the example. It runs on a made-up business, and its owner says when it goes live.",
    tag: "Made-up business",
  },
  {
    id: "playable",
    name: "Playable ads",
    say: ["Playable ads, made from your ", "game", "."],
    detail: "Pick the example. It runs our own demo game, a real playable you can try.",
    tag: "Our own demo game",
  },
];

/** The drawing fields, in order: the plan draws their markups by this index. */
export const drawingFields = fields.filter((f) => f.things);
