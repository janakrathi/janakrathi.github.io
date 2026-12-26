// The faint moving marks behind some sections: a sheet of dots that swells, and trails of calls travelling in.
// Plain 2D canvas. It draws only while its section is on screen, about 30 times a second.
import { calm } from './util.js';

const TRAIL = ['>', '-', '-', '.', '+', '.', '.', '-', '.', '.', '+', '.', '.', '.']; // one repeat, front first
const GAP = 23, SPEED = 34;                    // pixels between marks, pixels a second
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = k => (k = Math.max(0, Math.min(1, k))) * k * (3 - 2 * k);

// Where things sit, from the section's width and height. sheet: x, y, w, h. trails: SVG paths, each drawn as three lines.
const PLACES = {
  hero: (w, h, small) => small ? { sheet: [w * .02, h * .5, w * .98, h * .46], trails: [] }
    : { sheet: [w * .47, h * .3, w * .56, h * .72], trails: [[`M${w + 30} ${h * .3}H${w * .8}`, 3], [`M${w * .4} ${h + 20}V${h * .93}Q${w * .4} ${h * .88} ${w * .43} ${h * .88}H${w * .62}`, 3]] },
  say: (w, h, small) => small ? { sheet: [w * .3, h * .1, w * .8, h * .55], trails: [] }
    : { sheet: [-w * .04, h * .56, w * .6, h * .46], trails: [[`M-30 ${h * .8}H${w * .3}Q${w * .32} ${h * .8} ${w * .33} ${h * .76}L${w * .36} ${h * .66}Q${w * .37} ${h * .62} ${w * .39} ${h * .62}H${w * .54}`, 3]] },
  services: (w, h, small) => small ? { sheet: [w * .3, h * .03, w * .85, 330], trails: [] }
    : { sheet: [w * .5, h * .02, w * .5, h * .62], trails: [[`M${w + 30} ${h * .09}H${w * .88}Q${w * .86} ${h * .09} ${w * .85} ${h * .11}L${w * .81} ${h * .17}Q${w * .8} ${h * .19} ${w * .78} ${h * .19}H${w * .5}`, 3]] },
  faq: (w, h, small) => small ? { sheet: [w * .25, h * .03, w * .9, 330], trails: [] }
    : { sheet: [-w * .02, h * .4, w * .5, h * .62], trails: [[`M-30 ${h * .62}H${w * .13}Q${w * .15} ${h * .62} ${w * .16} ${h * .66}L${w * .2} ${h * .78}Q${w * .21} ${h * .82} ${w * .235} ${h * .82}H${w * .5}`, 3]] },
  contact: (w, h, small) => small ? { sheet: [w * .2, 0, w * .95, 380], trails: [] }
    : { sheet: [-w * .02, h * .5, w * .54, h * .48], trails: [[`M-30 ${h * .72}H${w * .3}Q${w * .32} ${h * .72} ${w * .33} ${h * .68}L${w * .36} ${h * .56}Q${w * .37} ${h * .52} ${w * .39} ${h * .52}H${w * .52}`, 3]] }
};

export function signals(section, name) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path'); cv.className = 'sig'; cv.setAttribute('aria-hidden', 'true'); section.prepend(cv);
  let W = 0, H = 0, dots = [], trails = [], seen = false, last = 0, clock = 0, mx = -999, my = -999, soft = 1;

  function lay() {
    const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (w === W && h === H) return; W = w; H = h;
    cv.width = Math.round(w * r); cv.height = Math.round(h * r); g.setTransform(r, 0, 0, r, 0, 0); g.lineWidth = 1.4; g.lineCap = 'round';
    const small = w <= 860; soft = small ? .7 : 1; const { sheet: [sx, sy, sw, sh], trails: T } = PLACES[name](w, h, small), step = small ? 25 : 28, cols = Math.round(sw / step), rows = Math.round(sh / (step * .92)); dots = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows, a = u * 2 - 1, b = v * 2 - 1, edge = smooth((1 - a * a - b * b) * 1.5); if (edge < .03) continue;
      const k = hash(i, j); dots.push({ x: sx + u * sw + (j % 2) * step * .5, y: sy + v * sh, u, v, edge, sh, mark: k < .83 ? '.' : k < .92 ? '+' : k < .97 ? 'x' : '/' });
    }
    trails = [];
    for (const [d, n] of T) { ruler.setAttribute('d', d); const L = ruler.getTotalLength(), N = Math.ceil(L / 4), P = new Float32Array((N + 1) * 4);
      for (let i = 0; i <= N; i++) { const p = ruler.getPointAtLength(i * 4), q = ruler.getPointAtLength(Math.min(L, i * 4 + 1)), o = ruler.getPointAtLength(Math.max(0, i * 4 - 1)), m = Math.hypot(q.x - o.x, q.y - o.y) || 1; P.set([p.x, p.y, (q.x - o.x) / m, (q.y - o.y) / m], i * 4); }
      for (let k = 0; k < n; k++) trails.push({ P, L, off: (k - (n - 1) / 2) * 30, start: k * 61 }); }
  }

  function mark(m, x, y, dx, dy) {
    if (m === '.') return g.fillRect(x - 1.15, y - 1.15, 2.3, 2.3);
    const s = 4.2; g.beginPath();
    if (m === '+') { g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); }
    else if (m === 'x') { g.moveTo(x - 3.4, y - 3.4); g.lineTo(x + 3.4, y + 3.4); g.moveTo(x + 3.4, y - 3.4); g.lineTo(x - 3.4, y + 3.4); }
    else if (m === '/') { g.moveTo(x - 3.4, y + 2.6); g.lineTo(x + 3.4, y - 2.6); }
    else if (m === '-') { g.moveTo(x - dx * s, y - dy * s); g.lineTo(x + dx * s, y + dy * s); }
    else { const bx = x - dx * 5, by = y - dy * 5; g.moveTo(bx - dy * 4.6, by + dx * 4.6); g.lineTo(x + dx, y + dy); g.lineTo(bx + dy * 4.6, by - dx * 4.6); }
    g.stroke();
  }

  function draw() {
    g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#a9b8ec'; const t = clock;
    for (const d of dots) {
      const lift = Math.sin(d.u * 5.2 + t * .75) * Math.cos(d.v * 3.6 - t * .5), y = d.y - lift * Math.min(34, d.sh * .09), x = d.x + Math.cos(d.v * 4 + t * .4) * 7;
      const near = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 150), a = d.edge * (.07 + .36 * ((lift + 1) / 2) ** 2) + near * d.edge * .5; if (a < .02) continue;
      g.globalAlpha = Math.min(.9, a * soft); mark(d.mark, x, y);
    }
    for (const { P, L, off, start } of trails) {
      const move = (t * SPEED + start) % (GAP * TRAIL.length), n = Math.floor((L + GAP * TRAIL.length) / GAP);
      for (let i = -TRAIL.length; i < n; i++) {
        const s = i * GAP + move; if (s < 0 || s > L) continue; const q = Math.min(P.length / 4 - 1, Math.round(s / 4)) * 4, dx = P[q + 2], dy = P[q + 3], m = TRAIL[((-i - 1) % TRAIL.length + TRAIL.length) % TRAIL.length];
        const ends = smooth(s / 70) * smooth((L - s) / 110); g.globalAlpha = ends * (m === '>' ? .8 : m === '-' ? .55 : .4); if (ends > .02) mark(m, P[q] - dy * off, P[q + 1] + dx * off, dx, dy);
      }
    }
    g.globalAlpha = 1;
  }

  function loop(now) { if (!seen || document.hidden) { last = 0; run = false; return; } requestAnimationFrame(loop); if (last && now - last < 31) return; clock += last ? Math.min(.1, (now - last) / 1000) : 0; last = now; draw(); }
  let run = false; const go = () => { if (!run && seen && !document.hidden && !calm) { run = true; last = 0; requestAnimationFrame(loop); } };
  clock = hash(name.length, 3) * 40; lay(); draw();
  new ResizeObserver(() => { lay(); draw(); }).observe(cv);
  new IntersectionObserver(l => { seen = l[l.length - 1].isIntersecting; go(); }).observe(section);
  document.addEventListener('visibilitychange', go);
  section.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
  section.addEventListener('pointerleave', () => { mx = my = -999; });
}
