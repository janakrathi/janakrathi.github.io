export const $ = id => document.getElementById(id);
export const all = (q, root = document) => [...root.querySelectorAll(q)];
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter(k => k != null));
  return e;
}

export function icon(id) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
  u.setAttribute('href', '#' + id); s.setAttribute('aria-hidden', 'true'); s.append(u); return s;
}

// One set of buttons, one choice: arrow keys, focus and the sliding pill.
export function choice(root, role, onPick) {
  const items = all(`[role=${role}]`, root), attr = role === 'tab' ? 'aria-selected' : 'aria-checked', pill = root.querySelector('.seg-pill');
  const place = jump => {
    const on = items.find(b => b.getAttribute(attr) === 'true'); if (!pill || !on) return;
    if (jump) pill.style.transition = 'none';
    pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`;
    if (jump) { void pill.offsetWidth; pill.style.transition = ''; }
  };
  const pick = (b, focus) => {
    items.forEach(x => { x.setAttribute(attr, x === b); x.tabIndex = x === b ? 0 : -1; });
    place(); if (focus) b.focus(); onPick(b);
  };
  items.forEach((b, i) => {
    b.addEventListener('click', () => pick(b));
    b.addEventListener('keydown', e => {
      const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (n === undefined) return; e.preventDefault(); pick(items[(n + items.length) % items.length], true);
    });
  });
  place(true); addEventListener('resize', () => place(true)); document.fonts?.ready.then(() => place(true));
  return pick;
}

// Runs once when an element comes into view.
export function onView(els, fn, margin = '0px 0px -12% 0px') {
  if (!('IntersectionObserver' in window)) return els.forEach(e => fn(e));
  const io = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); fn(x.target); } }), { rootMargin: margin });
  els.forEach(e => io.observe(e));
}
