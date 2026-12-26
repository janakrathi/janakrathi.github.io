import { $, all, calm, onView, sleep } from './util.js';
import { startField } from './field.js';
import { tug } from './tug.js';

/* ---------- strip: tools and topics. Each row glides to a stop under the cursor or a finger ---------- */
function belt(box, speed) {
  const track = box.firstElementChild, list = track.firstElementChild; if (calm) return;
  const fill = () => {
    const w = list.offsetWidth; if (!w) return; const need = Math.ceil(innerWidth / w) + 1;
    while (track.childElementCount < need) { const c = list.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.append(c); }
    track.style.setProperty('--w', w + 'px'); track.style.setProperty('--t', w / speed + 's');
  };
  fill(); addEventListener('resize', fill); document.fonts?.ready.then(fill);
  let rate = 1, goal = 1, raf = 0, last = 0;
  const ease = n => { const k = Math.min(1, (n - last) / 110); last = n; rate += (goal - rate) * k; if (Math.abs(goal - rate) < .02) rate = goal; track.getAnimations().forEach(a => a.updatePlaybackRate(rate)); raf = rate === goal ? 0 : requestAnimationFrame(ease); };
  const set = g => () => { goal = g; if (!raf) { last = performance.now(); raf = requestAnimationFrame(ease); } };
  const stop = set(0), start = set(1); box.addEventListener('pointerenter', stop); box.addEventListener('pointerleave', start);
}

/* ---------- the question goes along to the form on the business page ---------- */
$('ask').addEventListener('submit', e => {
  const q = $('q').value.trim(); if (!q) { e.preventDefault(); $('q').focus(); return; }
  try { sessionStorage.setItem('ask', q); } catch { /* the form simply opens empty */ }
});

/* ---------- the email box hangs on strings ---------- */
if (!calm) tug($('tug'), $('ask'), $('q'));

/* ---------- entrances ---------- */
all('.cards li').forEach((e, i) => e.style.setProperty('--d', i % 2 * .09 + 's'));
onView(all('[data-r]'), e => e.classList.add('in'));

/* ---------- the last card types what owners ask for ---------- */
const LINES = ['answer my missed calls', 'chase my old quotes', 'book visits while I work', 'sort my new leads'];
let near = false;
if (!calm) { new IntersectionObserver(l => { near = l.at(-1).isIntersecting; }).observe($('typed')); type(); }
async function type() {
  const out = $('typed');
  for (let i = 1; ; i = (i + 1) % LINES.length) {
    await sleep(2600); while (!near || document.hidden) await sleep(400);
    while (out.textContent) { out.textContent = out.textContent.slice(0, -1); await sleep(20); }
    for (const ch of LINES[i]) { out.textContent += ch; await sleep(48); }
  }
}

/* ---------- moving characters: after the page is up, so they never slow it down ---------- */
const me = $('me');
requestAnimationFrame(() => setTimeout(() => all('.belt').forEach((b, i) => belt(b, i ? 32 : 38))));
const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 900 }) : f => setTimeout(f, 200);
Promise.race([me.decode?.().catch(() => 0), sleep(2500)]).then(() => later(() => {
  const go = async (...a) => { try { await startField(...a); } catch (e) { console.warn(e); } };
  go($('field'), { source: me, cap: $('cap') }).then(() => sleep(1900)).then(() => later(() => go($('field2'), { dark: true })));
}));
