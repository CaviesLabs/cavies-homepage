// Type: captions and the end card. Words arrive one at a time. Everything is set from t, with no CSS
// transitions, so any frame can be drawn alone. No frame is type alone: every caption sits over a scene
// (the three full-screen cards became the scenes arrive, yes and everyday on 2 Dec 2026).
import { E, seg } from './kit.js';
import { SHOTS as S } from './shots.js';

// A line is { text, t: seconds after the shot starts (optional), em: italic accent, join: stay on this line }.
// shot: one shot, or a list of shots the caption is held across (its words count from the first one's start).
// e: the small label line; for a held caption, one label per shot, each arriving at its own shot's start.
const CAPS = [
  { shot: ['before-morning', 'before-lunch', 'before-night'], tl: true, e: { 'before-morning': '6:40 AM', 'before-lunch': '1:05 PM', 'before-night': '9:47 PM' },
    lines: [{ text: 'Every business runs on work', t: 0.4 }, { text: 'nobody was hired to do.', em: true, t: 1.2 }] },
  { shot: 'pile', e: 'Monday, 9:02 am', lines: [{ text: 'A new enquiry.', t: 0.5 }] },
  { shot: 'press', lines: [{ text: 'You press one button.', t: 0.4 }] },
  { shot: 'arrive', lines: [{ text: 'The cavies do the rest.', t: 0.25 }] },
  { shot: 'munch', e: 'Meet the cavies', lines: [{ text: 'They eat paperwork.', t: 1.1 }] },
  { shot: 'enquiry', lines: [{ text: 'Numbered.', t: 1.5, join: true }, { text: 'Filed.', t: 2.2 }] },
  { shot: 'board', lines: [{ text: 'Logged in the pipeline.', t: 0.6 }] },
  { shot: 'draft', tl: true, e: 'With AI, in your own wording', lines: [{ text: 'The proposal', t: 0.3 }, { text: 'drafts itself.', t: 0.5 }] },
  { shot: 'send', e: 'You stay in charge', lines: [{ text: 'Nothing goes out', t: 0.2 }, { text: 'until you say so.', t: 0.5 }] },
  { shot: 'yes', lines: [{ text: 'The client says yes.', t: 0.55 }] },
  { shot: 'won', e: 'One more press', lines: [{ text: 'You press Won.', t: 1.7 }] },
  { shot: 'job', e: 'Folders · your templates · fees locked away', lines: [{ text: 'The whole job sets itself up.', t: 0.3 }] },
  { shot: 'everyday', lines: [{ text: 'Then the everyday work.', t: 0.25 }] },
  { shot: 'inbox', e: 'Emails and documents', lines: [{ text: 'Documents come in.', t: 0.3 }, { text: 'Filed, ticked off, chased.', t: 1.5 }] },
  { shot: 'report', e: 'Consulting work, from your templates', lines: [{ text: 'Drafted and checked.', t: 0.3 }, { text: 'You sign it off.', t: 2.75 }] },
  { shot: 'sheet', e: 'Spreadsheets', lines: [{ text: 'Calculations run', t: 0.3 }, { text: 'and check themselves.', t: 1.5 }] },
  { shot: 'money', e: 'Invoices and figures', lines: [{ text: 'Invoices numbered,', t: 0.3 }, { text: 'filed and tallied.', t: 1.4 }] },
  { shot: 'night', tl: true, e: 'After hours', lines: [{ text: 'The long runs go overnight.', t: 0.3 }, { text: 'Every result is checked.', t: 2.0 }] },
  { shot: 'wide', tr: true, e: 'Microsoft 365 · Google Workspace · Claude · your own software', lines: [{ text: 'Built inside the tools', t: 0.2 }, { text: 'you already use.', t: 0.55 }] },
  { shot: 'after-lunch', e: '1:05 PM', lines: [{ text: 'Lunch break.', t: 0.4 }] },
  { shot: 'after-evening', e: '5:02 PM', lines: [{ text: 'Home for dinner.', t: 0.4 }] },
  { shot: 'after-morning', e: '6:40 AM', lines: [{ text: 'Breakfast.', t: 0.4 }] },
];
// Chips that tick as the job sets itself up: [label, seconds into the job shot]
const CHIPS = [['Job J-0188', 0.5], ['Folders', 1.6], ['Your templates', 2.9], ['Fees locked', 3.4]];
const STEP = 0.08; // seconds between words

function build(parent, def, cls) {
  const el = document.createElement('div'); el.className = cls;
  if (def.e) { const e = document.createElement('div'); e.className = 'eyebrow'; e.textContent = typeof def.e === 'string' ? def.e : ''; el.appendChild(e); def.eEl = e; }
  const head = document.createElement('div'); head.className = 'head'; el.appendChild(head);
  def.words = [];
  let line = null;
  def.lines.forEach((ln, li) => {
    if (!line) { line = document.createElement('div'); line.className = 'line'; head.appendChild(line); }
    ln.text.split(' ').forEach((w, wi) => {
      const sp = document.createElement('span'); sp.className = 'w' + (ln.em ? ' em' : ''); sp.textContent = w; line.appendChild(sp); line.appendChild(document.createTextNode(' '));
      def.words.push({ el: sp, t: (ln.t ?? li * 0.3) + wi * STEP });
    });
    if (!ln.join) line = null;
  });
  if (def.small) { const s = document.createElement('div'); s.className = 'small'; s.textContent = def.small; el.appendChild(s); def.smallEl = s; }
  parent.appendChild(el); def.el = el;
}

export function buildOverlay(root) {
  const scrim = document.createElement('div'); scrim.className = 'scrim'; root.appendChild(scrim);
  CAPS.forEach((c) => build(root, c, 'cap' + (c.tr ? ' tr' : '') + (c.tl ? ' tl' : '')));
  const list = document.createElement('div'); list.className = 'checks';
  const chips = CHIPS.map(([label]) => { const el = document.createElement('div'); el.className = 'check'; el.innerHTML = `<span class="dot"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="#39292d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>${label}</span>`; list.appendChild(el); return el; });
  root.appendChild(list);
  const end = document.createElement('div'); end.className = 'end';
  end.innerHTML = '<div class="brand"><img class="mark" src="./organization-logo.png" alt=""><div class="word"><b>cavies</b> studio</div></div><div class="pitch"><span>We</span> <span>build</span> <span>the</span> <span>systems</span><br><span>that</span> <span>do</span> <span>the</span> <span class="em">boring</span> <span class="em">work.</span></div><div class="calls">You make the calls.</div><div class="day">Get your day back.</div><div class="url">cavies.studio</div>';
  root.appendChild(end);
  const brand = end.querySelector('.brand'), url = end.querySelector('.url'), calls = end.querySelector('.calls'), dayLine = end.querySelector('.day'), pw = [...end.querySelectorAll('.pitch span')];
  const word = (el, k) => { el.style.opacity = k; el.style.transform = `translateY(${(1 - k) * 0.35}em)`; };

  return {
    update(t, night, shot) {
      root.style.setProperty('--fg', night ? '#f7f7f2' : '#39292d');
      root.style.setProperty('--scrim', night ? '#1d1720' : '#eeeee7');
      root.style.setProperty('--accent', night ? '#dcf59b' : '#69313e');
      let side = '';
      for (const c of CAPS) {
        const span = Array.isArray(c.shot) ? c.shot : [c.shot];
        const on = span.includes(shot.name); c.el.style.visibility = on ? 'visible' : 'hidden';
        if (!on) continue;
        const lt = t - S[span[0]].a, lts = t - shot.a;   // words count from the first shot; a label from its own shot
        side = c.tr ? 'tr' : c.tl ? 'tl' : 'bl';
        if (c.eEl) { if (typeof c.e !== 'string') c.eEl.textContent = c.e[shot.name] || ''; word(c.eEl, E.out5(seg(lts, 0.05, 0.5))); }
        c.words.forEach((w) => word(w.el, E.out5(seg(lt, w.t, w.t + 0.45))));
        if (c.smallEl) word(c.smallEl, E.out5(seg(lt, 0.7, 1.15)));
      }
      scrim.className = 'scrim ' + side; scrim.style.visibility = side === 'bl' || side === 'tl' ? 'visible' : 'hidden';
      list.style.visibility = shot.name === 'job' ? 'visible' : 'hidden';
      if (shot.name === 'job') CHIPS.forEach(([, at], i) => { const lt = t - shot.a, k = seg(lt, at, at + 0.35), el = chips[i]; el.style.opacity = 0.34 + 0.66 * k; el.style.setProperty('--on', E.back(k)); el.style.transform = `translateX(${(1 - E.out5(seg(lt, 0.1 + i * 0.08, 0.6 + i * 0.08))) * 60}px)`; });
      const on = shot.name === 'end'; end.style.visibility = on ? 'visible' : 'hidden';
      if (on) {
        const lt = t - S.end.a;
        word(brand, E.out5(seg(lt, 0.9, 1.4)));
        pw.forEach((el, i) => word(el, E.out5(seg(lt, 1.2 + i * 0.1, 1.7 + i * 0.1))));
        word(calls, E.out5(seg(lt, 2.4, 2.9)));
        word(dayLine, E.out5(seg(lt, 3.0, 3.5)));
        word(url, E.out5(seg(lt, 3.6, 4.1)));
      }
    },
  };
}
