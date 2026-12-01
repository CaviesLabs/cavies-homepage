// Type: full-screen cards, captions and the end card. Words arrive one at a time. Everything is set from t,
// with no CSS transitions, so any frame can be drawn alone.
import { E, seg } from './kit.js';
import { SHOTS as S } from './shots.js';

// A line is { t: seconds after the caption starts (optional), em: italic accent, text }.
const CARDS = [
  { shot: 'cardA', cls: 'paper', lines: [{ text: 'Every business runs on work' }, { text: 'nobody was hired to do.', em: true, t: 1.0 }] },
  { shot: 'cardB', cls: 'wine', lines: [{ text: 'The rest does itself.' }] },
  { shot: 'cardC', cls: 'lime', small: 'You press Won.', lines: [{ text: 'The client says yes.' }] },
];
const CAPS = [
  { shot: 'pile', e: 'Monday, 9:02 am', lines: [{ text: 'A new enquiry.', t: 0.4 }] },
  { shot: 'press', lines: [{ text: 'You press one button.', t: 0.25 }] },
  { shot: 'folder', tl: true, lines: [{ text: 'Numbered.', t: 0.3, join: true }, { text: 'Filed.', t: 1.0 }] },
  { shot: 'board', lines: [{ text: 'Logged in the pipeline.', t: 0.4 }] },
  { shot: 'draft', tl: true, e: 'With AI, in your own wording', lines: [{ text: 'The proposal', t: 0.2 }, { text: 'drafts itself.', t: 0.4 }] },
  { shot: 'send', e: 'You stay in charge', lines: [{ text: 'Nothing goes out' }, { text: 'until you say so.', t: 0.35 }] },
  { shot: 'job', e: 'Folders · starting documents · fees locked away', lines: [{ text: 'The whole job sets itself up.', t: 0.25 }] },
  { shot: 'night', tl: true, e: 'After hours', lines: [{ text: 'The long runs go overnight.', t: 0.2 }, { text: 'Every result is checked.', t: 1.7 }] },
  { shot: 'wide', tr: true, e: 'Microsoft 365 · Google Workspace · Claude · your own software', lines: [{ text: 'Built inside the tools' }, { text: 'you already use.', t: 0.35 }] },
];
const STEP = 0.07; // seconds between words

function build(parent, def, cls) {
  const el = document.createElement('div'); el.className = cls;
  if (def.e) { const e = document.createElement('div'); e.className = 'eyebrow'; e.textContent = def.e; el.appendChild(e); def.eEl = e; }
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
  CARDS.forEach((c) => build(root, c, 'card ' + c.cls));
  const end = document.createElement('div'); end.className = 'end';
  end.innerHTML = '<div class="brand"><img class="mark" src="./organization-logo.png" alt=""><div class="word"><b>cavies</b> studio</div></div><div class="pitch"><span>We</span> <span>build</span> <span>the</span> <span>systems</span><br><span>that</span> <span>do</span> <span>your</span> <span class="em">paperwork.</span></div><div class="url">cavies.studio</div>';
  root.appendChild(end);
  const brand = end.querySelector('.brand'), url = end.querySelector('.url'), pw = [...end.querySelectorAll('.pitch span')];
  const word = (el, k) => { el.style.opacity = k; el.style.transform = `translateY(${(1 - k) * 0.35}em)`; };

  return {
    update(t, night, shot) {
      root.style.setProperty('--fg', night ? '#f7f7f2' : '#39292d');
      root.style.setProperty('--scrim', night ? '#1d1720' : '#eeeee7');
      root.style.setProperty('--accent', night ? '#dcf59b' : '#69313e');
      let bottom = false;
      for (const defs of [CAPS, CARDS]) for (const c of defs) {
        const on = c.shot === shot.name; c.el.style.visibility = on ? 'visible' : 'hidden';
        if (!on) continue;
        const lt = t - shot.a;
        if (defs === CAPS && !c.tr && !c.tl) bottom = true;
        if (c.eEl) word(c.eEl, E.out5(seg(lt, 0.05, 0.45)));
        c.words.forEach((w) => word(w.el, E.out5(seg(lt, w.t, w.t + 0.4))));
        if (c.smallEl) word(c.smallEl, E.out5(seg(lt, 0.55, 0.95)));
        if (defs === CARDS) c.el.querySelector('.head').style.transform = `scale(${1 + 0.03 * seg(t, shot.a, shot.b)})`;
      }
      scrim.style.visibility = bottom ? 'visible' : 'hidden';
      const on = shot.name === 'end'; end.style.visibility = on ? 'visible' : 'hidden';
      if (on) {
        const lt = t - S.end.a;
        word(brand, E.out5(seg(lt, 0.15, 0.6)));
        pw.forEach((el, i) => word(el, E.out5(seg(lt, 0.45 + i * 0.09, 0.9 + i * 0.09))));
        word(url, E.out5(seg(lt, 1.5, 1.95)));
      }
    },
  };
}
