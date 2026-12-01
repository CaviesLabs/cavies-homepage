// The cut. Every shot boundary is a hard cut on a whole frame (30 fps). Cards are full-screen type.
const list = [
  ['cardA', 3.0, 'pile'],   // "Every business runs on work nobody was hired to do."
  ['pile', 2.2],            // the desk; an enquiry lands
  ['press', 1.7],           // one press
  ['cardB', 0.9, 'run'],    // "The rest does itself."
  ['run', 2.2],             // the cavies take the enquiry
  ['folder', 1.9],          // numbered, filed
  ['board', 1.5],           // logged
  ['draft', 3.0],           // the proposal drafts itself
  ['send', 2.8],            // nothing goes out until you say so
  ['cardC', 1.3, 'job'],    // "The client says yes."
  ['job', 3.6],             // the whole job sets itself up
  ['night', 3.8],           // long runs overnight, results checked
  ['wide', 3.2],            // built inside the tools you already use
  ['end', 4.9],             // the pitch
];
export const SHOTS = {};
let at = 0;
export const ORDER = list.map(([name, len, cam]) => { const s = { name, a: Math.round(at * 30) / 30, b: Math.round((at + len) * 30) / 30, cam }; at += len; SHOTS[name] = s; return s; });
export const DURATION = ORDER[ORDER.length - 1].b;
export const shotAt = (t) => ORDER.find((s) => t < s.b - 1e-6) || ORDER[ORDER.length - 1];
