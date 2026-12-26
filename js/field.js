// The moving field of characters behind the page. This file measures the page and passes on the mouse, taps and scrolling;
// field-engine.js does the drawing, in a worker where possible, so it never holds up scrolling.
import { calm } from './util.js';

export function startField(canvas, { source, cap, dark = false } = {}) {
  let send, worker;
  const local = () => import('./field-engine.js').then(({ createEngine, createRunner }) => { const run = createRunner(createEngine(canvas, dark, (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })), { still: calm, dark }); send = run; });
  const ready = canvas.transferControlToOffscreen && window.Worker && window.OffscreenCanvas
    ? Promise.resolve().then(() => { worker = new Worker(new URL('./field-worker.js', import.meta.url), { type: 'module' }); const c = canvas.transferControlToOffscreen(); worker.postMessage({ type: 'start', canvas: c, dark, still: calm }, [c]); send = m => worker.postMessage(m); })
    : local();

  function layout() {
    const b = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); if (!b.width || !b.height) return; let mask = null;
    if (source) {
      const cw = Math.round(9 * dpr), ch = Math.round(15 * dpr), cols = Math.ceil(Math.round(b.width * dpr) / cw), rows = Math.ceil(Math.round(b.height * dpr) / ch), c = document.createElement('canvas'); c.width = cols; c.height = rows;
      const x = c.getContext('2d', { willReadFrequently: true }), r = source.getBoundingClientRect(), sx = cw / dpr, sy = ch / dpr, top = r.top - b.top + (source.parentNode.getBoundingClientRect().bottom - r.bottom); // where it stands once it has slid in
      try { x.drawImage(source, (r.left - b.left) / sx, top / sy, r.width / sx, r.height / sy); const a = x.getImageData(0, 0, cols, rows).data; mask = new Uint8Array(cols * rows); for (let i = 0; i < mask.length; i++) mask[i] = a[i * 4 + 3] > 120; } catch { /* no picture: plain waves */ }
    }
    const c = cap?.getBoundingClientRect(), f = source?.getBoundingClientRect();
    send({ type: 'layout', w: b.width, h: b.height, dpr, mask, capC: c ? [c.left - b.left + c.width / 2, c.top - b.top + c.height / 2] : [0, 0], capR: c ? [c.width / 2 + 40, c.height / 2 + 46] : [1, 1], face: f ? [f.left - b.left + f.width / 2, f.top - b.top + f.height * .24] : [b.width / 2, b.height / 2] });
  }
  return ready.then(() => {
    let seen = false, paused = false, on = false, wait = 0, first = true, lastY = scrollY, move = null;
    const run = () => { const now = seen && !document.hidden && !paused; if (now !== on) send({ type: 'run', on: on = now }); };
    const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { first = false; layout(); }, first ? 0 : 140); }).observe(canvas);
    new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }).observe(canvas); document.addEventListener('visibilitychange', run);
    if (!calm) {
      addEventListener('pointermove', e => { if (!on || e.pointerType === 'touch') return; if (!move) requestAnimationFrame(() => { send({ type: 'move', at: at(move) }); move = null; }); move = e; }, { passive: true });
      addEventListener('pointerdown', e => { if (on) send({ type: 'tap', at: at(e) }); }, { passive: true });
      addEventListener('scroll', () => { const y = scrollY, by = Math.abs(y - lastY); lastY = y; if (on && by < 1500) send({ type: 'scroll', by }); }, { passive: true });
      document.documentElement.addEventListener('pointerleave', () => send({ type: 'leave' }));
    }
    return { pause(p) { paused = p; run(); } };
  });
}
