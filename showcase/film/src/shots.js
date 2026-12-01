// The cut. Every shot boundary is a hard cut on a whole frame (30 fps). Cards are full-screen type.
// [name, seconds, which shot's camera a card borrows]
const list = [
  ['cardA', 3.6, 'pile'],    // "Every business runs on work nobody was hired to do."
  ['pile', 3.2],             // the desk; an enquiry lands
  ['press', 2.6],            // one press
  ['cardB', 1.7, 'munch'],   // "The cavies do the rest."
  ['munch', 4.4],            // they eat the pile
  ['enquiry', 3.8],          // the enquiry: numbered, filed
  ['board', 2.6],            // logged
  ['draft', 3.8],            // the proposal drafts itself
  ['send', 3.6],             // nothing goes out until you say so
  ['cardC', 1.6, 'won'],     // "The client says yes."
  ['won', 4.4],              // the reply comes in; you press Won
  ['job', 4.6],              // the whole job sets itself up
  ['cardD', 1.7, 'inbox'],   // "Then the everyday work."
  ['inbox', 4.2],            // documents come in: filed, ticked off, chased
  ['report', 5.2],           // a report drafted and checked; you sign it off
  ['sheet', 3.8],            // calculations run and check themselves
  ['money', 4.0],            // invoices numbered, filed, tallied
  ['night', 4.4],            // long runs overnight, results checked
  ['wide', 3.8],             // built inside the tools you already use
  ['end', 5.6],              // the pitch
];
export const SHOTS = {};
let at = 0;
export const ORDER = list.map(([name, len, cam]) => { const s = { name, a: Math.round(at * 30) / 30, b: Math.round((at + len) * 30) / 30, cam }; at += len; SHOTS[name] = s; return s; });
export const DURATION = ORDER[ORDER.length - 1].b;
export const shotAt = (t) => ORDER.find((s) => t < s.b - 1e-6) || ORDER[ORDER.length - 1];
