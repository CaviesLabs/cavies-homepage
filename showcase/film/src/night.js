// The night of all-night (story cut), as pure maths with no three.js, so sound.mjs (node) shares it with story.js.
// Pass 4: the corner clock stepped through the night on the quarter hours (CLOCK_STEPS): every quarter for the first
// and the last hour, every hour between, each held the same time from RUN[0] to RUN[1] seconds into the shot. The wall
// clock's hands, the sky and the light run smoothly through the same times (hoursAt).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const CLOCK_STEPS = [21.8, 22, 22.25, 22.5, 22.75, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 32.25, 32.5, 32.75, 33];   // hours from midnight (past 24 for the morning)
export const RUN = [1.4, 6.4], STEP_T = (RUN[1] - RUN[0]) / (CLOCK_STEPS.length - 1);
export const stepAt = (lt) => (lt < RUN[0] ? 0 : Math.min(CLOCK_STEPS.length - 1, 1 + Math.floor((lt - RUN[0]) / STEP_T)));
// the smooth time: from one step's time to the next across that step's hold, eased, so the hands never jump
export const hoursAt = (lt) => { if (lt < RUN[0] - STEP_T) return CLOCK_STEPS[0]; const u = (lt - RUN[0] + STEP_T) / STEP_T, i = Math.min(CLOCK_STEPS.length - 2, Math.floor(u));
  return lerp(CLOCK_STEPS[i], CLOCK_STEPS[i + 1], io(clamp(u - i))); };
export const minutesAt = (lt) => hoursAt(lt) * 60;
// the night, by the hour: the moon crosses the window from 9:48 PM and sets about 4 AM; the room comes up from 3:30 AM
// to 8:30 AM; the sun is up from about 6 AM and climbs to 9 AM
export const moonK = (lt) => seg(hoursAt(lt), 21.8, 28.2), sunK = (lt) => seg(hoursAt(lt), 29.8, 33), dayK = (lt) => io(seg(hoursAt(lt), 27.5, 32.5));
// Fur r4 (Meow, 7 Dec 2026: "exactly 60s or just under"): all-night is 10 beats (5.73 s), was 12 (6.83 s). The ping, the
// drop and the head sinking keep their time (to AN_KEEP s); the night after it runs AN_RATE times as fast, so everything
// it did still happens, in order, and the morning holds as it did. AN(lt) is the shot's time in r3's terms; every time
// above (RUN, the owner's moves in story.js) is in r3's terms. AN_INV goes back (sound.mjs's cues).
export const AN_KEEP = 1.8, AN_R3 = (467 - 262) / 30, AN_LEN = (416 - 244) / 30, AN_RATE = (AN_R3 - AN_KEEP) / (AN_LEN - AN_KEEP);
export const AN = (lt) => (lt < AN_KEEP ? lt : AN_KEEP + (lt - AN_KEEP) * AN_RATE);
export const AN_INV = (r) => (r < AN_KEEP ? r : AN_KEEP + (r - AN_KEEP) / AN_RATE);
// "Life on hold?" joins the caption as the night turns to day: the first frame the room is 0.45 of the way to the
// morning (r4; was 0.5, before the night ran faster: the whole line now stands 1.29 s before the cut, not 1.22)
export const ALL_NIGHT_TURN = (() => { for (let lt = 0; lt < 7; lt += 1 / 30) if (dayK(AN(lt)) >= 0.45) return Math.round(lt * 30) / 30; return 5; })();
