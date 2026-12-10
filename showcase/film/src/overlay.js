// Type: captions and the end card. Words arrive one at a time. Everything is set from t, with no CSS
// transitions, so any frame can be drawn alone. No frame is type alone: every caption sits over a scene
// (the three full-screen cards became the scenes arrive, yes and everyday on 2 Dec 2026).
import { E, seg, bump } from './kit.js';
import { SHOTS as S, STORY, BEAT, R9 } from './shots.js';
import { storyClock, ALL_NIGHT_TURN } from './story.js';

// A line is { text, t: seconds after the shot starts (optional), em: italic accent, join: stay on this line }.
// shot: one shot, or a list of shots the caption is held across (its words count from the first one's start).
// e: the small label line; for a held caption, one label per shot, each arriving at its own shot's start.
const OLD_CAPS = [
  // fade: [shot, from, to] (seconds into that shot): the opening line goes as the camera moves in on the phone (pass 2)
  { shot: ['before-morning', 'before-lunch', 'before-night'], tl: true, fade: ['before-night', 1.0, 1.35], e: { 'before-morning': '6:40 AM', 'before-lunch': '1:05 PM', 'before-night': '9:47 PM' },
    lines: [{ text: 'Every business runs on work', t: 0.4 }, { text: 'nobody was hired to do.', em: true, t: 1.2 }] },
  { shot: 'pile', e: 'Monday, 9:02 am', lines: [{ text: 'A new enquiry.', t: 0.5 }] },
  { shot: 'press', lines: [{ text: 'You press one button.', t: 0.4 }] },
  { shot: 'arrive', lines: [{ text: 'The cavies do the rest.', t: 0.25 }] },
  { shot: 'munch', e: 'Meet the cavies', lines: [{ text: 'They eat paperwork.', t: 1.1 }] },
  { shot: 'enquiry', lines: [{ text: 'Numbered.', t: 1.2, join: true }, { text: 'Filed.', t: 1.75 }] },
  { shot: 'board', lines: [{ text: 'Logged in the pipeline.', t: 0.6 }] },
  { shot: 'draft', tl: true, e: 'With AI, in your own wording', lines: [{ text: 'The proposal', t: 0.3 }, { text: 'drafts itself.', t: 0.5 }] },
  { shot: 'send', e: 'You stay in charge', lines: [{ text: 'Nothing goes out', t: 0.2 }, { text: 'until you say so.', t: 0.5 }] },
  { shot: 'yes', lines: [{ text: 'The client says yes.', t: 0.55 }] },
  { shot: 'won', e: 'One more press', lines: [{ text: 'You press Won.', t: 1.5 }] },
  { shot: 'job', e: 'Folders · your templates · fees locked away', lines: [{ text: 'The whole job sets itself up.', t: 0.3 }] },
  { shot: 'everyday', lines: [{ text: 'Then the everyday work.', t: 0.25 }] },
  { shot: 'inbox', e: 'Emails and documents', lines: [{ text: 'Documents come in.', t: 0.3 }, { text: 'Filed, ticked off, chased.', t: 1.5 }] },
  { shot: 'report', e: 'Consulting work, from your templates', lines: [{ text: 'Drafted and checked.', t: 0.3 }, { text: 'You sign it off.', t: 2.75 }] },
  { shot: 'sheet', e: 'Spreadsheets', lines: [{ text: 'Calculations run', t: 0.3 }, { text: 'and check themselves.', t: 1.5 }] },
  { shot: 'money', e: 'Invoices and figures', lines: [{ text: 'Invoices numbered,', t: 0.3 }, { text: 'filed and tallied.', t: 1.4 }] },
  { shot: 'night', tl: true, e: 'After hours', lines: [{ text: 'The long runs go overnight.', t: 0.3 }, { text: 'Every result is checked.', t: 2.0 }] },
  { shot: 'wide', tr: true, e: 'Microsoft 365 · Google Workspace · Claude · your own software', lines: [{ text: 'Built inside the tools', t: 0.2 }, { text: 'you already use.', t: 0.55 }] },
  { shot: 'after-lunch', e: '1:05 PM', lines: [{ text: 'Lunch break.', t: 0.4 }] },
  { shot: 'after-evening', e: '5:02 PM', lines: [{ text: 'Done for the day.', t: 0.4 }] },
  { shot: 'after-dinner', e: '6:30 PM', lines: [{ text: 'Home for dinner.', t: 0.35 }] },
  { shot: 'after-morning', e: '6:40 AM', lines: [{ text: 'Breakfast.', t: 0.4 }] },
];
// The story cut (TREATMENT-3.md; pass 4 of the animatic, 5 Dec 2026): the captions carry no time; the corner clock
// does. The pains are asked at the start and the cures said at the end, one for one. The list is one line that gains a
// word at each of its five cuts (each word counts from the list's first shot). tl: top left, where the clock is not
// shown (shots 5 to 16), so the caption is clear of the people and the desk. panel: on its own dark panel, readable
// on any room (all-night: the room runs from night to day behind it, so no colour of the room is safe for long); it
// never dips. view: only in that view of the shot (photo-end: the photo, not the end card).
// The last "No more" line, over the new photo in photo-end (fur r3, 6 Dec 2026; was "No more photos without you."). The one
// place its wording lives: it is set as two lines, "No more" and the rest. Meow may still pick "No more memories without you."
export const END_LINE = 'No more missed moments.';
const END_HEAD = 'No more';
const LIST = ['list-draft', 'list-file', 'list-report', 'list-sheet', 'list-invoice'];
const STORY_CAPS = STORY ? [
  { shot: 'all-night', panel: true, tl: true, lines: [{ text: 'Work piling up?', t: 0.72, join: true }, { text: 'Life on hold?', em: true, t: ALL_NIGHT_TURN }] },
  { shot: 'call', lines: [{ text: 'It starts', t: 0.45 }, { text: 'with one call.', t: 0.6 }] },
  { shot: 'handshake', tl: true, lines: [{ text: 'We learn how', t: 0.45 }, { text: 'your work runs.', t: 0.75 }] },
  { shot: 'handover', tl: true, lines: [{ text: 'We build a system', t: 0.35 }, { text: 'that fits.', t: 0.65 }] },
  { shot: 'press-one', lines: [{ text: 'You press one button.', t: 0.3 }] },
  { shot: 'go', lines: [{ text: 'The cavies do the rest.', t: 0.2 }] },
  { shot: LIST, list: true, lines: [{ text: ['Proposals.', 'Filing.', 'Reports.', 'Spreadsheets.', 'Invoices.'].join(' '), words: LIST.map((n) => S[n].a - S[LIST[0]].a + 0.08), join: true }] },
  { shot: 'send-one', lines: [{ text: 'Everything is one click.', t: 0.3 }] },
  // r9 (TREATMENT-4.md, the seat's picks; Meow may change the words): next's on all-night's dark panel, in its place, the mirror
  ...(R9 ? [{ shot: 'yes', lines: [{ text: 'Reply the same day.', t: 0.05 }] },   // on the cut: whole from 0.74 s, 2.1 s to the cut
    { shot: 'next', panel: true, tl: true, lines: [{ text: 'Room for more clients.', t: 0.75 }] }] : []),
  { shot: 'done', lines: [{ text: 'No more late nights.', t: 0.75 }] },
  { shot: 'dinner', lines: [{ text: 'No more', t: 0.35 }, { text: 'skipped dinners.', t: 0.55 }] },   // two lines: on one the full stop met the puppy
  // r3: the words start earlier (0.7 s, were 1.35), so the whole line stands 0.85 s before the cut to the end card
  { shot: 'photo-end', view: 'photo-end', tr: true, lines: [{ text: END_HEAD, t: 0.7 }, { text: END_LINE.slice(END_HEAD.length).trim(), t: 0.92 }] },
] : [];
const CAPS = STORY ? STORY_CAPS : OLD_CAPS;
// the corner clock (story cut only): which shots make it land larger for a moment (the 9:47 PM mirror)
const CLOCK_BIG = ['night-desk'];
const CLOCK = false;   // fur r3: no corner clock in any shot
// Chips that tick as the job sets itself up: [label, seconds into the job shot]
const CHIPS = [['Job J-0188', 0.5], ['Folders', 1.6], ['Your templates', 2.9], ['Fees locked', 3.4]];
const STEP = 0.08; // seconds between words

function build(parent, def, cls) {
  const el = document.createElement('div'); el.className = cls;
  if (def.e) { const e = document.createElement('div'); e.className = 'eyebrow'; e.textContent = typeof def.e === 'string' ? def.e : ''; el.appendChild(e); def.eEl = e; }
  const head = document.createElement('div'); head.className = 'head'; el.appendChild(head);
  def.words = [];
  let line = null;
  def.chips = [];
  def.lines.forEach((ln, li) => {
    if (!line) { line = document.createElement('div'); line.className = 'line'; head.appendChild(line); }
    // a panel caption: each line is its own chip, side by side on one row, that comes in with its first word
    if (def.panel) { const chip = document.createElement('span'); chip.className = 'chip'; line.appendChild(chip); def.chips.push({ el: chip, i: def.words.length }); }
    const into = def.panel ? def.chips[def.chips.length - 1].el : line;
    ln.text.split(' ').forEach((w, wi) => {
      const sp = document.createElement('span'); sp.className = 'w' + (ln.em ? ' em' : ''); sp.textContent = w; into.appendChild(sp); if (wi < ln.text.split(' ').length - 1 || !def.panel) into.appendChild(document.createTextNode(' '));
      def.words.push({ el: sp, t: ln.words ? ln.words[wi] : (ln.t ?? li * 0.3) + wi * STEP });
    });
    if (!ln.join) line = null;
  });
  if (def.small) { const s = document.createElement('div'); s.className = 'small'; s.textContent = def.small; el.appendChild(s); def.smallEl = s; }
  parent.appendChild(el); def.el = el;
}

export function buildOverlay(root) {
  const scrim = document.createElement('div'); scrim.className = 'scrim'; root.appendChild(scrim);
  CAPS.forEach((c) => build(root, c, 'cap' + (c.tr ? ' tr' : '') + (c.tl ? ' tl' : '') + (c.br ? ' br' : '') + (c.list ? ' list' : '') + (c.panel ? ' panel' : '')));
  const clock = document.createElement('div'); clock.className = 'clock'; root.appendChild(clock);
  const list = document.createElement('div'); list.className = 'checks';
  const chips = CHIPS.map(([label]) => { const el = document.createElement('div'); el.className = 'check'; el.innerHTML = `<span class="dot"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="#39292d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>${label}</span>`; list.appendChild(el); return el; });
  root.appendChild(list);
  const end = document.createElement('div'); end.className = 'end';
  if (STORY) {
    // pass 4: two lines, then the call to action, then the address; each lands on a beat of the card
    end.innerHTML = `<div class="brand"><img class="mark" src="./organization-logo.png" alt=""><div class="word"><b>cavies</b> studio</div></div><div class="pitch"><span>We</span> <span>build</span> <span>the</span> <span>systems.</span></div><div class="calls">You make the calls.</div><div class="cta">Get your time back now</div><div class="url">cavies.studio</div>`;
    // story fur r2 (Meow: "cavies.studio should be highlighted a bit more"): the address in a pill again, smaller than the
    // call to action. ?url=1 lime (as before pass 4), 2 wine with paper text, 3 an ink outline, 0 pass 4's plain text
    const UV = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('url')) || '6';
    end.classList.add('story', 'p4'); if (UV !== '0') end.classList.add(`u${UV}`);
    // 6 Dec, Meow: "perhaps we don't need cavies.studio at the bottom, instead cavies studio at the top becomes cavies.studio".
    // ?url=4 the lockup reads cavies.studio and no address stands under the call to action; 5 the same, larger; 6 larger, all in ink (the default)
    if (+UV >= 4) end.querySelector('.word').innerHTML = '<b>cavies</b>.studio';
  } else end.innerHTML = `<div class="brand"><img class="mark" src="./organization-logo.png" alt=""><div class="word"><b>cavies</b> studio</div></div><div class="pitch"><span>We</span> <span>build</span> <span>the</span> <span>systems</span><br><span>that</span> <span>do</span> <span>the</span> <span class="em">boring</span> <span class="em">work.</span></div><div class="calls">You make the calls.</div><div class="day">Get your day back.</div><div class="url">cavies.studio</div>`;
  root.appendChild(end);
  const brand = end.querySelector('.brand'), url = end.querySelector('.url'), calls = end.querySelector('.calls'), dayLine = end.querySelector('.day'), cta = end.querySelector('.cta'), pw = [...end.querySelectorAll('.pitch span')];
  // night (0 or 1) sets the caption's colours; all-night's runs from 1 to 0 (see dip below)
  const mix = (a, b, k) => '#' + [0, 2, 4].map((i) => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - k) + parseInt(b.slice(1 + i, 3 + i), 16) * k).toString(16).padStart(2, '0')).join('');
  const word = (el, k) => { el.style.opacity = k; el.style.transform = `translateY(${(1 - k) * 0.35}em)`; };

  return {
    update(t, night, shot, view) {
      // a fractional night (all-night): the caption dips out as the room passes mid-grey, its colours change at the
      // bottom of the dip, and it comes back (about 0.4 s), so it is never mid-grey on a mid-grey room
      const nv = Math.min(1, Math.max(0, Number(night) || 0)), nk = nv > 0.5 ? 1 : 0, dip = Math.min(1, Math.abs(nv - 0.5) / 0.07);
      root.style.setProperty('--fg', mix('#39292d', '#f7f7f2', nk));
      root.style.setProperty('--scrim', mix('#eeeee7', '#1d1720', nk));
      root.style.setProperty('--accent', mix('#69313e', '#dcf59b', nk));
      let side = '', fadeK = 1;
      for (const c of CAPS) {
        const span = Array.isArray(c.shot) ? c.shot : [c.shot];
        const on = span.includes(shot.name) && (!c.view || c.view === view); c.el.style.visibility = on ? 'visible' : 'hidden';
        if (!on) continue;
        const lt = t - S[span[0]].a, lts = t - shot.a;   // words count from the first shot; a label from its own shot
        side = c.panel ? '' : c.tr ? 'tr' : c.tl ? 'tl' : c.br ? 'br' : 'bl';
        fadeK = c.fade && shot.name === c.fade[0] ? 1 - seg(lts, c.fade[1], c.fade[2]) : 1; if (!c.panel) fadeK *= dip; c.el.style.opacity = fadeK;
        c.chips.forEach((ch) => { const w0 = c.words[ch.i].t, k = E.out5(seg(lt, w0 - 0.06, w0 + 0.34)); ch.el.style.opacity = k; ch.el.style.transform = `translateY(${(1 - k) * 0.2}em)`; });
        if (c.eEl) { if (typeof c.e !== 'string') c.eEl.textContent = c.e[shot.name] || ''; word(c.eEl, E.out5(seg(lts, 0.05, 0.5))); }
        c.words.forEach((w) => word(w.el, E.out5(seg(lt, w.t, w.t + 0.45))));
        if (c.smallEl) word(c.smallEl, E.out5(seg(lt, 0.7, 1.15)));
      }
      scrim.className = 'scrim ' + side; scrim.style.visibility = side === 'bl' || side === 'tl' || side === 'br' ? 'visible' : 'hidden'; scrim.style.opacity = 0.85 * fadeK;
      list.style.visibility = shot.name === 'job' ? 'visible' : 'hidden';
      if (shot.name === 'job') CHIPS.forEach(([, at], i) => { const lt = t - shot.a, k = seg(lt, at, at + 0.35), el = chips[i]; el.style.opacity = 0.34 + 0.66 * k; el.style.setProperty('--on', E.back(k)); el.style.transform = `translateX(${(1 - E.out5(seg(lt, 0.1 + i * 0.08, 0.6 + i * 0.08))) * 60}px)`; });
      // the end card comes in after the inner cut: the first view of 'end' is the photo, with no type over it
      const END = STORY ? 'photo-end' : 'end';
      const on = view === `${END}:2`; end.style.visibility = on ? 'visible' : 'hidden';
      // the corner clock: the same corner in every shot of the story cut but the end card; it changes hard at a cut
      // fur r3 (Meow, 6 Dec 2026: "let's remove the time from the top left corner entirely"): the scenes carry the time
      // (the phone, the wall clock, the window), so the corner clock is never shown. CLOCK brings it back.
      const ck = STORY && CLOCK && !on && storyClock(shot.name, t - shot.a);
      clock.style.visibility = ck ? 'visible' : 'hidden';
      if (ck) {
        clock.textContent = `${ck[0]}:${String(ck[1]).padStart(2, '0')} ${ck[2]}`;
        clock.className = 'clock' + (night > 0.5 ? ' night' : '');
        const big = CLOCK_BIG.includes(shot.name) ? 1 - E.io(seg(t - shot.a, 0.5, 1.15)) : 0;
        clock.style.transform = `scale(${1 + 0.75 * big})`;
      }
      if (on && STORY) {
        // pass 4: each element lands on a beat of the card (at(n): n beats into it)
        const lt = t - S[END].a - S[END].mid, at = (n) => n * BEAT;
        word(brand, E.out5(seg(lt, at(0) + 0.1, at(0) + 0.55)));
        pw.forEach((el, i) => word(el, E.out5(seg(lt, at(1) + i * 0.07, at(1) + 0.45 + i * 0.07))));
        word(calls, E.out5(seg(lt, at(3), at(3) + 0.45)));
        const kc = seg(lt, at(5), at(5) + 0.5); cta.style.opacity = E.out5(kc); cta.style.transform = `translateY(${(1 - E.out5(kc)) * 0.4}em) scale(${0.86 + 0.14 * E.back(kc) + 0.035 * bump(lt, at(6), at(6) + 0.5)})`;
        word(url, E.out5(seg(lt, at(6), at(6) + 0.45)));
      } else if (on) {
        const lt = t - S[END].a - S[END].mid;
        word(brand, E.out5(seg(lt, 0.25, 0.7)));
        pw.forEach((el, i) => word(el, E.out5(seg(lt, 0.45 + i * 0.09, 0.9 + i * 0.09))));
        word(calls, E.out5(seg(lt, 1.6, 2.05)));
        if (dayLine) word(dayLine, E.out5(seg(lt, 2.15, 2.6)));
        word(url, E.out5(seg(lt, 2.7, 3.15)));
      }
    },
  };
}
