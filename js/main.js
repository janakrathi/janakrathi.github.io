import { $, all, calm, choice, el, onView } from './util.js';
import { LAYERS, stack } from './stack.js';
import { signals } from './signals.js';
import { startCall } from './call.js';
import { startContact } from './contact.js';

/* ---------- header ---------- */
const bar = $('bar'), nav = $('nav'), menu = $('menu'), links = all('a', nav), marks = links.map(a => $(a.hash.slice(1)));
function openMenu(on) { nav.classList.toggle('open', on); bar.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); }
menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { openMenu(false); menu.focus(); } });
document.addEventListener('click', e => { if (!bar.contains(e.target)) openMenu(false); });

/* ---------- the stack in the opening ---------- */
const hero = stack($('stackHero')), dots = $('dots'), top = LAYERS.length - 1;
dots.append(...LAYERS.map((L, n) => { const b = el('button', { type: 'button', onclick: () => pick(n) }); b.setAttribute('aria-label', L.name); return b; }));
let picked;
function pick(n) {
  if (n === picked) return; const first = picked === undefined; picked = n; hero.light(n);
  [...dots.children].forEach((b, i) => { b.setAttribute('aria-pressed', i === n); });
  if (first) return; $('layerName').textContent = LAYERS[n].name; $('layerText').textContent = LAYERS[n].text;
  if (!calm) $('layerName').parentElement.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
}
hero.layers.forEach((g, n) => { g.addEventListener('click', () => pick(n)); g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && hero.ready) pick(n); }); });
$('build').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') pick(top); });
requestAnimationFrame(() => requestAnimationFrame(() => { hero.show(top); pick(top); setTimeout(() => { hero.ready = true; $('stackHero').classList.add('ready'); }, calm ? 0 : 1300); }));

/* ---------- one call, one layer at a time ---------- */
const story = stack($('stackStory')), steps = all('#steps li'), stage = document.querySelector('.stage'); let step = -1;
function follow() {
  const small = innerWidth <= 860, line = small ? stage.getBoundingClientRect().bottom + (innerHeight - stage.offsetHeight) * .42 : innerHeight * .56;
  const n = Math.max(0, steps.findLastIndex(s => s.getBoundingClientRect().top <= line)); if (n === step) return; step = n;
  story.show(n); story.light(n); story.center(n); steps.forEach((s, i) => s.classList.toggle('on', i === n));
}

/* ---------- things that follow the scroll ---------- */
let queued = false;
function onScroll() {
  queued = false; bar.classList.toggle('top', scrollY < 12); follow();
  const here = marks.findLastIndex(m => m.getBoundingClientRect().top <= innerHeight * .4), past = here >= 0 && marks[here].getBoundingClientRect().bottom < innerHeight * .4;
  links.forEach((a, i) => { const on = i === here && !past; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); onScroll();
onView(all('[data-r]'), e => e.classList.add('in'));

/* ---------- what missed calls cost ---------- */
const big = $('big'), say = $('bigSay'), ranges = ['missed', 'worth', 'share'].map($); let unit = '$', shown, frame, told;
const money = v => unit + Math.round(v).toLocaleString('en-US');
function sum(jump) {
  const [missed, worth, share] = ranges.map(r => +r.value), year = missed * 52 * share / 100 * worth;
  $('oMissed').textContent = missed; $('oWorth').textContent = money(worth); $('oShare').textContent = share + '%';
  ranges.forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
  cancelAnimationFrame(frame); const from = shown ?? year, t0 = performance.now();
  if (jump || calm) { shown = year; big.textContent = money(year); }
  else (function run(t) { const k = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - k) ** 4; shown = from + (year - from) * e; big.textContent = money(shown); if (k < 1) frame = requestAnimationFrame(run); })(t0);
  clearTimeout(told); if (!jump) told = setTimeout(() => { say.textContent = `${money(year)} in lost jobs a year`; }, 700);
}
ranges.forEach(r => r.addEventListener('input', () => sum()));
choice($('cur'), 'radio', b => { unit = b.dataset.v; sum(true); }); sum(true);

/* ---------- projects ---------- */
const reel = $('reel'), prev = $('prev'), next = $('next');
const ends = () => { prev.disabled = reel.scrollLeft < 8; next.disabled = reel.scrollLeft > reel.scrollWidth - reel.clientWidth - 8; };
const slide = d => reel.scrollBy({ left: d * (reel.children[1].offsetLeft - reel.children[0].offsetLeft), behavior: calm ? 'auto' : 'smooth' });
prev.addEventListener('click', () => slide(-1)); next.addEventListener('click', () => slide(1));
reel.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();

for (const name of ['hero', 'say', 'services', 'faq', 'contact']) signals(document.querySelector('.' + name), name);
startCall();
startContact();
$('hear').addEventListener('click', () => { if (/^Play/.test($('sound').textContent.trim())) $('sound').click(); });

// Smooth scrolling starts after arrival, so a link straight to the form lands there at once.
addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('ready'), 400));
