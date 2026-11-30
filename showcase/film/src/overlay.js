// Captions, the running checklist and the end card. All set from t, no CSS transitions, so any frame can be drawn alone.
import { E, seg, clamp } from './kit.js';

const CAPTIONS = [
  { a: 0.5, b: 4.5, big: true, h: 'Every business runs on work<br><em>nobody was hired to do.</em>' },
  { a: 4.9, b: 8.2, e: 'Monday, 9:02 am', h: 'A new enquiry arrives.' },
  { a: 8.45, b: 10.7, e: 'This time', h: 'You press one button.' },
  { a: 11.1, b: 15.0, e: 'The system does the rest', h: 'It gets a number, a folder<br>and a place in the pipeline.' },
  { a: 15.3, b: 19.0, e: 'Drafted with AI, in your own wording', h: 'The proposal writes itself.' },
  { a: 19.3, b: 23.4, e: 'You stay in charge', h: 'Nothing is sent until you say so.' },
  { a: 23.8, b: 27.0, e: 'Three weeks later', h: 'The client says yes.' },
  { a: 27.4, b: 33.5, e: 'Folders · starting documents · fees locked away', h: 'The whole job sets itself up.' },
  { a: 34.7, b: 38.5, e: 'After hours', h: 'The long runs go overnight.' },
  { a: 38.8, b: 42.8, e: 'After hours', h: 'Every result is checked<br>before you see it.' },
  { a: 44.4, b: 49.6, tr: true, e: 'Microsoft 365 · Google Workspace · Claude · your own software', h: 'Built inside the tools<br>you already use.' },
];
const CHECKS = [['Numbered', 12.2], ['Filed', 13.4], ['Logged', 14.3], ['Drafted', 18.5], ['Sent', 21.0]];

export function buildOverlay(root) {
  const caps = CAPTIONS.map((c) => {
    const el = document.createElement('div'); el.className = 'cap' + (c.big ? ' big' : '') + (c.tr ? ' tr' : '');
    el.innerHTML = `${c.e ? `<div class="eyebrow">${c.e}</div>` : ''}<div class="head">${c.h}</div>`;
    root.appendChild(el); return el;
  });
  const list = document.createElement('div'); list.className = 'checks';
  const items = CHECKS.map(([label]) => { const el = document.createElement('div'); el.className = 'check'; el.innerHTML = `<span class="dot"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="#39292d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>${label}</span>`; list.appendChild(el); return el; });
  root.appendChild(list);
  const end = document.createElement('div'); end.className = 'end';
  end.innerHTML = `<img class="mark" src="./organization-logo.png" alt=""><div class="word"><b>cavies</b> studio</div><div class="pitch">We build the systems<br>that do your <em>paperwork.</em></div><div class="url">cavies.studio</div>`;
  root.appendChild(end);
  const parts = [...end.children];

  return {
    update(t, night) {
      root.style.setProperty('--fg', night > 0.5 ? '#f7f7f2' : '#39292d');
      root.style.setProperty('--scrim', night > 0.5 ? '#1d1720' : '#eeeee7');
      root.style.setProperty('--accent', night > 0.5 ? '#dcf59b' : '#69313e');
      let scrim = 0;
      CAPTIONS.forEach((c, i) => {
        const kin = E.out5(seg(t, c.a, c.a + 0.6)), kout = seg(t, c.b - 0.35, c.b);
        const o = clamp(kin * 1.4) * (1 - kout); const el = caps[i];
        el.style.opacity = o; el.style.transform = `translateY(${(1 - kin) * 34 - kout * 14}px)`; el.style.visibility = o > 0.001 ? 'visible' : 'hidden';
        if (!c.tr) scrim = Math.max(scrim, o);
      });
      root.style.setProperty('--scrimO', scrim * 0.85);
      const lo = clamp(seg(t, 11.6, 12.0)) * (1 - seg(t, 22.9, 23.3));
      list.style.opacity = lo; list.style.visibility = lo > 0.001 ? 'visible' : 'hidden';
      CHECKS.forEach(([, at], i) => {
        const k = seg(t, at, at + 0.35); const el = items[i];
        el.style.opacity = 0.32 + 0.68 * k; el.style.setProperty('--on', E.back(k)); el.style.transform = `translateX(${(1 - E.out5(seg(t, 11.6 + i * 0.07, 12.1 + i * 0.07))) * 40}px)`;
      });
      const ek = seg(t, 49.8, 50.7); end.style.opacity = ek; end.style.visibility = ek > 0 ? 'visible' : 'hidden';
      parts.forEach((p, i) => { const k = E.out5(seg(t, 50.5 + i * 0.28, 51.3 + i * 0.28)); p.style.opacity = k; p.style.transform = `translateY(${(1 - k) * 28}px)`; });
    },
  };
}
