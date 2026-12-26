import { $, all, calm, el, icon, onView, sleep } from './util.js';
import { startField } from './field.js';
import { TRADES } from './trades.js';
import { CALL_DEMO } from './config.js';

/* ---------- strip: the trades, and what their customers say ---------- */
function belt(box, label, make, speed) {
  const list = el('ul', {}, ...TRADES.map(t => el('li', {}, make(t)))), track = el('div', {}, list); list.setAttribute('aria-label', label); box.append(track);
  if (calm) return;
  const fill = () => {
    const w = list.offsetWidth; if (!w) return; const need = Math.ceil(innerWidth / w) + 1;
    while (track.childElementCount < need) { const c = list.cloneNode(true); c.removeAttribute('aria-label'); c.setAttribute('aria-hidden', 'true'); all('a', c).forEach(a => { a.tabIndex = -1; }); track.append(c); }
    track.style.setProperty('--w', w + 'px'); track.style.setProperty('--t', w / speed + 's');
  };
  fill(); addEventListener('resize', fill); document.fonts?.ready.then(fill);
}
const to = id => `${CALL_DEMO}?niche=${id}`;

/* ---------- the question goes along to the form on the business page ---------- */
$('ask').addEventListener('submit', e => {
  const q = $('q').value.trim(); if (!q) { e.preventDefault(); $('q').focus(); return; }
  try { sessionStorage.setItem('ask', q); } catch { /* the form simply opens empty */ }
});

/* ---------- entrances ---------- */
all('.cards li').forEach((e, i) => e.style.setProperty('--d', i % 2 * .09 + 's'));
onView(all('[data-r]'), e => e.classList.add('in'));

/* ---------- the last card types what owners ask for ---------- */
const LINES = ['answer my missed calls', 'chase my old quotes', 'book visits while I work', 'sort my new leads'];
let held = false, near = false;
if (!calm) { new IntersectionObserver(l => { near = l.at(-1).isIntersecting; }).observe($('typed')); type(); }
async function type() {
  const out = $('typed');
  for (let i = 1; ; i = (i + 1) % LINES.length) {
    await sleep(2600); while (held || !near || document.hidden) await sleep(400);
    while (out.textContent) { out.textContent = out.textContent.slice(0, -1); await sleep(20); }
    for (const ch of LINES[i]) { out.textContent += ch; await sleep(48); }
  }
}

/* ---------- moving characters: after the page is up, so they never slow it down ---------- */
const fields = [], me = $('me');
requestAnimationFrame(() => setTimeout(() => {
  belt($('belt1'), 'Trades', ([name, id]) => el('a', { href: to(id) }, icon('t-' + id), name), 34);
  belt($('belt2'), 'What their customers say', ([, id, , says]) => el('a', { href: to(id) }, `“${says}”`), 26);
}));
const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 900 }) : f => setTimeout(f, 200);
Promise.race([me.decode?.().catch(() => 0), sleep(2500)]).then(() => later(() => {
  const go = async (...a) => { try { const f = await startField(...a); if (f) { fields.push(f); if (held) f.pause(true); } } catch (e) { console.warn(e); } };
  go($('field'), { source: me, cap: $('cap') }).then(() => sleep(1900)).then(() => later(() => go($('field2'), { dark: true })));
}));
$('hold').addEventListener('click', e => { held = !held; document.body.classList.toggle('held', held); fields.forEach(f => f.pause(held)); e.currentTarget.setAttribute('aria-pressed', held); e.currentTarget.textContent = held ? 'Play motion' : 'Pause motion'; });
