// The email box on strings: a hand (your mouse) takes hold of it, pulls and tilts it, and the strings snap when pulled too far.
// Nothing runs while the box is at rest.
const NS = 'http://www.w3.org/2000/svg', GRAB = 120, SNAP = 250, REST = 84, STRINGS = [.24, .345, .45, .55, .655, .76];
const HAND = ['.....##.........', '....#oo#........', '....#oo#........', '....#oo#........', '....#oo###......', '....#oo#oo###...', '....#oo#oo#oo##.', '.##.#oo#oo#oo#o#', '#oo##oooooooo#o#', '#ooo#oooooooooo#', '.#oo#oooooooooo#', '..#oooooooooooo#', '..#ooooooooooo#.', '...#oooooooooo#.', '...#ooooooooo#..', '....#oooooooo#..', '....##########..'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const svg = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };

export function tug(box, form, input) {
  const front = box.closest('section'), art = svg('svg', { class: 'strings', 'aria-hidden': 'true' }); box.prepend(art);
  const halo = svg('path', { class: 'halo' }, art), web = svg('path', { class: 'web' }, art), line = svg('path', { class: 'line' }, art), hand = svg('g', { class: 'hand' }, art);
  const pix = ch => HAND.flatMap((r, y) => [...r].map((c, x) => c === ch ? `M${x} ${y}h1v1h-1z` : '')).join(''); svg('path', { d: pix('o'), class: 'in' }, hand); svg('path', { d: pix('#'), class: 'out' }, hand);

  const spring = (k, c) => ({ x: 0, v: 0, to: 0, step(dt) { this.v += ((this.to - this.x) * k - this.v * c) * dt; this.x += this.v * dt; } });
  const tx = spring(190, 13), ty = spring(190, 12), rx = spring(150, 11), ry = spring(150, 11), rz = spring(170, 10), reach = spring(330, 30), body = [tx, ty, rx, ry, rz], mids = STRINGS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, fresh: true }));
  let W = 440, H = 56, ptr = null, at = [220, 60], held = false, over = false, ghost = null, raf = 0, last = 0, busy = 0, touched = false;

  const measure = () => { W = form.offsetWidth; H = form.offsetHeight; };
  const letGo = () => { held = false; front.classList.remove('tugging'); };
  function aim() {
    let p = ptr, live = performance.now() > busy; if (ghost) p = ghost.at; if (!p || !live) { over = false; letGo(); body.forEach(s => { s.to = 0; }); reach.to = 0; return; }
    const [x, y] = p, dx = Math.max(-x, 0, x - W), dy = Math.max(-y, 0, y - H), far = Math.hypot(dx, dy); over = !ghost && far === 0;
    if (ghost) held = ghost.hold; else if (over) held = true; else if (y < -4 || far > SNAP) held = false; else if (far < GRAB) held = true;
    if (!over && held) at = p; front.classList.toggle('tugging', held && !over && !ghost); reach.to = held && !over ? 1 : 0;
    const soft = document.activeElement === input ? .3 : 1, cx = x - W / 2, down = Math.max(0, y - H);
    if (!held) body.forEach(s => { s.to = 0; });
    else if (over) { tx.to = cx * .012 * soft; ty.to = 0; rz.to = cx * .003 * soft; ry.to = cx * .028 * soft; rx.to = -(y - H / 2) * .16 * soft; }
    else { tx.to = clamp(cx * .07, -20, 20) * soft; ty.to = clamp(down * .17, 0, 28) * soft; rz.to = clamp(cx * .05 * Math.min(1, .3 + down / 110), -9, 9) * soft; ry.to = clamp(cx * .06, -14, 14) * soft; rx.to = clamp(-down * .13, -20, 0) * soft; }
  }
  // The demonstration: a hand comes in, takes hold, pulls and lets go.
  function play(n) {
    const t = (n - ghost.t0) / 1000, [gx, gy] = ghost.to, a = [gx * .5 + W * .25, H + 44];
    if (t < .55) { const k = 1 - (1 - t / .55) ** 3; ghost.at = [a[0] + 60 * (1 - k), a[1] + 120 * (1 - k)]; ghost.alpha = Math.min(1, t * 4); ghost.hold = false; }
    else if (t < 1.35) { const k = ease((t - .55) / .8); ghost.at = [a[0] + (gx - a[0]) * k, a[1] + (gy - a[1]) * k]; ghost.hold = true; }
    else if (t < 2.05) { const q = t - 1.35; ghost.at = [gx + Math.sin(q * 9) * 16 * (1 - q), gy + Math.sin(q * 6) * 5]; ghost.hold = true; }
    else if (t < 2.7) { const q = (t - 2.05) / .65; ghost.at = [gx + 12 * q, gy + 46 * q]; ghost.hold = false; ghost.alpha = 1 - q; }
    else ghost = null;
  }
  function frame(n) {
    const dt = Math.min(.034, (n - last) / 1000 || .016); last = n; if (ghost) play(n); aim();
    for (let i = 0; i < 4; i++) { body.forEach(s => s.step(dt / 4)); reach.step(dt / 4); }
    const pull = Math.hypot(tx.x, ty.x), move = `perspective(700px) translate3d(${tx.x.toFixed(2)}px,${ty.x.toFixed(2)}px,0) rotateX(${rx.x.toFixed(2)}deg) rotateY(${ry.x.toFixed(2)}deg) rotateZ(${rz.x.toFixed(2)}deg)`;
    const calm = !ghost && !held && !over && reach.x < .01 && body.every(s => Math.abs(s.x) < .03 && Math.abs(s.v) < .3);
    form.style.transform = calm ? '' : move; form.style.setProperty('--shine', (50 + ry.x * 3.4 + rz.x * 2).toFixed(1) + '%'); form.style.setProperty('--lift', clamp(pull / 26, 0, 1).toFixed(2));
    const r = clamp(reach.x, 0, 1.06), show = r > .015; art.style.display = show || ghost ? 'block' : 'none';
    if (show) {
      const m = new DOMMatrix(move), tie = STRINGS.map(f => { const q = m.transformPoint(new DOMPoint((f - .5) * W, H / 2 - 5)); return [q.x / q.w + W / 2, q.y / q.w + H / 2]; }), base = [W / 2 + tx.x, H + ty.x - 6], tip = [base[0] + (at[0] - base[0]) * r, base[1] + (at[1] - base[1]) * r];
      const ropes = tie.map(([x, y], i) => {
        const ex = tip[0] + (i - 2.5) * 1.5, ey = tip[1] + 5 + Math.abs(i - 2.5) * 1.6, D = Math.hypot(ex - x, ey - y), s = mids[i], gx = (x + ex) / 2 + (i - 2.5) * 2.4, gy = (y + ey) / 2 + Math.max(0, REST - D) * .5;
        if (s.fresh) { s.x = gx; s.y = gy; s.vx = s.vy = 0; s.fresh = false; } for (let k = 0; k < 4; k++) { const h = dt / 4; s.vx += ((gx - s.x) * 420 - s.vx * 13) * h; s.vy += ((gy - s.y) * 420 - s.vy * 13) * h; s.x += s.vx * h; s.y += s.vy * h; }
        return { x, y, ex, ey, qx: 2 * s.x - (x + ex) / 2, qy: 2 * s.y - (y + ey) / 2 };
      });
      const on = (o, t) => { const u = 1 - t; return [u * u * o.x + 2 * u * t * o.qx + t * t * o.ex, u * u * o.y + 2 * u * t * o.qy + t * t * o.ey]; }, f = v => v.toFixed(1);
      const d = ropes.map(o => `M${f(o.x)} ${f(o.y)}Q${f(o.qx)} ${f(o.qy)} ${f(o.ex)} ${f(o.ey)}`).join('');
      const w = [.26, .5, .72].map(t => ropes.slice(1).map((o, i) => { const a = on(ropes[i], t), b = on(o, t); return `M${f(a[0])} ${f(a[1])}Q${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2 + 5 * (1 - t))} ${f(b[0])} ${f(b[1])}`; }).join('')).join('');
      halo.setAttribute('d', d); line.setAttribute('d', d); web.setAttribute('d', w); const o = clamp(r * 2.4, 0, 1); halo.style.opacity = line.style.opacity = o; web.style.opacity = o * .8;
    } else { mids.forEach(s => { s.fresh = true; }); for (const e of [halo, line, web]) e.style.opacity = 0; }
    const hp = ghost ? ghost.at : at; hand.setAttribute('transform', `translate(${(hp[0] - 11).toFixed(1)} ${(hp[1] - 1).toFixed(1)}) scale(2)`); hand.style.opacity = ghost ? ghost.alpha : held && !over ? 1 : 0;
    raf = calm ? 0 : requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const near = p => p[0] > -SNAP && p[0] < W + SNAP && p[1] > -40 && p[1] < H + SNAP + 40;
  const demo = to => { if (ghost || document.activeElement === input) return; measure(); ghost = { t0: performance.now(), to, at: [W / 2, H + 160], alpha: 0, hold: false }; wake(); };

  measure(); addEventListener('resize', measure);
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const p = local(e); if (near(p)) { touched = true; ghost = null; ptr = p; wake(); } else if (ptr) { ptr = null; wake(); } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (ptr) { ptr = null; wake(); } });
  addEventListener('scroll', () => { if (ptr) { ptr = null; wake(); } }, { passive: true });
  front.addEventListener('click', e => { if (e.pointerType !== 'touch' || e.target.closest('a,button,input,form')) return; touched = true; const p = local(e); demo([clamp(p[0], 30, W - 30), clamp(p[1], H + 90, H + 170)]); });
  input.addEventListener('input', () => { busy = performance.now() + 1500; ghost = null; wake(); setTimeout(wake, 1520); });
  // Shown once, so people without a mouse see it too.
  setTimeout(() => { const r = box.getBoundingClientRect(); if (!touched && !document.hidden && r.top > 0 && r.bottom < innerHeight - 60) demo([W * .82, H + 100]); }, 2600);
}
