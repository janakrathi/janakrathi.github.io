import { $, all, calm, choice, onView } from './util.js';
import { startCall } from './call.js';
import { startDemos } from './demos.js';
import { startContact } from './contact.js';
import { startControl } from './control.js';

/* ---------- header ---------- */
const bar = $('bar'), nav = $('nav'), menu = $('menu'), sticky = $('sticky');
const sections = all('main > section'), links = all('a', nav);
function openMenu(on) { nav.classList.toggle('open', on); bar.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); }
menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { openMenu(false); menu.focus(); } });
document.addEventListener('click', e => { if (!bar.contains(e.target)) openMenu(false); });

/* ---------- things that follow the scroll ---------- */
const drift = all('[data-drift]'), hero = sections[0], contact = $('contact');
let queued = false;
function onScroll() {
  queued = false; const y = scrollY, h = innerHeight;
  bar.classList.toggle('top', y < 12);
  const under = sections.findLast(s => s.offsetTop <= y + 34) || hero; bar.dataset.theme = under.dataset.theme;
  const here = sections.findLast(s => s.offsetTop <= y + h * .4);
  links.forEach(a => { const on = here && a.hash === '#' + here.id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const show = y > hero.offsetHeight * .6 && y + h < contact.offsetTop + 120;
  if (sticky.classList.toggle('on', show)) { sticky.removeAttribute('aria-hidden'); sticky.tabIndex = 0; } else { sticky.setAttribute('aria-hidden', 'true'); sticky.tabIndex = -1; }
  if (!calm && y < hero.offsetHeight) drift.forEach(g => { g.style.transform = `translate(${-y * g.dataset.drift / 420}px,${y * g.dataset.drift / 160}px)`; });
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); onScroll();

/* ---------- entrances ---------- */
all('.facts,.tues,.steps,.work,.bento').forEach(g => all(':scope > [data-r]', g).forEach((e, i) => e.style.setProperty('--d', (g.className === 'bento' ? i % 2 : i) * .07 + 's')));
onView(all('[data-r]'), e => e.classList.add('in'));

/* ---------- the four moments of the day ---------- */
all('#tues li').forEach((li, i) => li.style.setProperty('--n', i));
const day = choice($('dayTabs'), 'radio', b => { $('tues').dataset.mode = b.dataset.v; });

/* ---------- service cards ---------- */
all('.eq').forEach(e => { for (let k = 0; k < 46; k++) e.append(document.createElement('i')); });
all('.eq i').forEach((i, k) => { const v = .28 + .72 * Math.abs(Math.sin(k * 1.9) * Math.cos(k * .55)); i.style.setProperty('--h', (v * .75).toFixed(2)); i.style.setProperty('--h2', v.toFixed(2)); i.style.setProperty('--k', k % 16); });
if (!calm) {
  const play = c => { if (c.busy) return; c.busy = true; c.classList.remove('play'); void c.offsetWidth; c.classList.add('play'); setTimeout(() => { c.busy = false; }, 3400); };
  onView(all('[data-play]'), play, '0px 0px -30% 0px');
  all('[data-play]').forEach(c => c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') play(c); }));
}

startCall();
startControl();
const openDemo = startDemos();
all('[data-demo]').forEach(a => a.addEventListener('click', () => openDemo(a.dataset.demo)));
startContact();
// A card about missed calls ticks "Missed calls" in the form
all('[data-topic]').forEach(a => a.addEventListener('click', () => { document.querySelector(`[name=topic][value="${a.dataset.topic}"]`).checked = true; }));

addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('ready'), 400));
