// Draws the moving characters. Plain 2D canvas, so it needs no graphics card, and it only repaints cells that changed.
// Runs in a worker where the browser allows it (field-worker.js), otherwise on the page.
const RAMP = ' .-~=+*x#%@', CW = 9, CH = 15, TONES = 2, N = RAMP.length * TONES;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rand = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = rand(i, j), q = rand(i, j + 1); return p + (rand(i + 1, j) - p) * a + ((q + (rand(i + 1, j + 1) - q) * a) - (p + (rand(i + 1, j) - p) * a)) * b; }

export function createEngine(canvas, dark, makeCanvas) {
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true }); let L = null, tiles = null, shown = null, dist, env, base, cover, faceR, sinA;

  function strip(cw, ch, dpr) {
    tiles = makeCanvas(cw * N, ch); const x = tiles.getContext('2d', { alpha: false, willReadFrequently: true }), bg = dark ? [8, 9, 11] : [255, 255, 255];
    x.fillStyle = `rgb(${bg})`; x.fillRect(0, 0, cw * N, ch); x.font = `600 ${Math.round(12.5 * dpr)}px Consolas,Menlo,"DejaVu Sans Mono",monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < N; i++) { const v = i / (N - 1); x.fillStyle = `rgb(${dark ? mix([18, 26, 46], [92, 124, 226], v ** .95) : v < .5 ? mix([188, 215, 252], [104, 154, 242], v * 2) : mix([104, 154, 242], [26, 58, 160], v * 2 - 1)})`; x.fillText(RAMP[Math.floor(i / TONES)], (i + .5) * cw, ch / 2 + dpr * .5); }
  }
  // Distance from each cell to the outline of the portrait.
  function distances(mask, cols, rows) {
    const D = new Float32Array(cols * rows).fill(1e6), g = Math.hypot(CW, CH); for (let i = 0; i < D.length; i++) if (mask[i]) D[i] = 0;
    const at = (i, j, d) => i >= 0 && j >= 0 && i < cols && j < rows ? D[j * cols + i] + d : 1e6;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; D[k] = Math.min(D[k], at(i - 1, j, CW), at(i, j - 1, CH), at(i - 1, j - 1, g), at(i + 1, j - 1, g)); }
    for (let j = rows; j--;) for (let i = cols; i--;) { const k = j * cols + i; D[k] = Math.min(D[k], at(i + 1, j, CW), at(i, j + 1, CH), at(i + 1, j + 1, g), at(i - 1, j + 1, g)); }
    return D;
  }
  function layout(l) {
    const cw = Math.round(CW * l.dpr), ch = Math.round(CH * l.dpr); if (!tiles || L.dpr !== l.dpr) strip(cw, ch, l.dpr);
    canvas.width = Math.round(l.w * l.dpr); canvas.height = Math.round(l.h * l.dpr); ctx.fillStyle = dark ? '#08090b' : '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cols = Math.ceil(canvas.width / cw), rows = Math.ceil(canvas.height / ch), n = cols * rows, sx = cw / l.dpr, sy = ch / l.dpr; L = { ...l, cw, ch, cols, rows, sx, sy };
    shown = new Uint8Array(n).fill(255); env = new Float32Array(n); base = new Float32Array(n); cover = new Float32Array(n); faceR = new Float32Array(n); sinA = new Float32Array(n);
    if (!dark) dist = distances(l.mask && l.mask.length === n ? l.mask : new Uint8Array(n), cols, rows);
    const reach = Math.min(430, l.w * .2 + 20), freq = .034 + (.0205 - .034) * step(420, 1100, l.w);
    for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
      const x = (i + .5) * sx, y = (j + .5) * sy;
      if (dark) { const side = step(.1, .95, Math.abs(x / l.w - .5) * 2); env[k] = .16 + .8 * side; sinA[k] = y * .0085 + x * .0034; cover[k] = 1; continue; }
      const d = Math.min(dist[k], 1020), t = Math.hypot((x - l.capC[0]) / l.capR[0], (y - l.capC[1]) / l.capR[1]);
      env[k] = (.24 + .76 * step(12, reach, d)) * (.38 + .62 * step(.1, .7, y / l.h)); base[k] = step(8, 60, d); cover[k] = step(.74, 1.36, t); sinA[k] = d * freq; faceR[k] = Math.hypot(x - l.face[0], y - l.face[1]);
    }
  }
  // s: clock in seconds, reveal radius, pointer, its strength, last tap and its age
  function draw(s) {
    if (!L) return 0; const { cols, rows, sx, sy, cw, ch } = L, t = s.time, heat = s.heat, [px, py] = s.ptr, [ax, ay] = s.tapP, age = s.tap, r1 = s.reveal; let changed = 0;
    for (let j = 0, k = 0; j < rows; j++) { const y = (j + .5) * sy; for (let i = 0; i < cols; i++, k++) {
      const x = (i + .5) * sx, c = cover[k]; let v = 0;
      if (c > 0 || dark) {
        const warp = noise(x * .0042 + t * .085, y * .0042 - t * .06) + .5 * noise(x * .011 - t * .11, y * .011 - t * .08);
        if (dark) { v = (.5 + .5 * Math.sin(sinA[k] - t * .72 + warp * 5)) ** 2 * env[k]; if (v < .1 * warp) v = .1 * warp; }
        else { v = (.5 + .5 * Math.sin(sinA[k] - t * .95 + warp * 4.4)) ** 1.6 * env[k]; const low = .1 + .13 * warp * base[k]; if (v < low) v = low; v *= c; if (r1 < 3000) { const f = faceR[k]; v *= 1 - step(r1 - 170, r1, f); const e = (f - r1 + 60) / 46; if (e > -3 && e < 3) v += .5 * Math.exp(-e * e) * c; } }
        if (heat > .02) { const q = (x - px) ** 2 + (y - py) ** 2; if (q < 60000) v += heat * .62 * Math.exp(-q / 15000) * (.62 + .38 * Math.sin(Math.sqrt(q) * .075 - t * 5)) * (dark ? 1 : .25 + .75 * c); }
        if (age < 1.4) { const q = (Math.hypot(x - ax, y - ay) - age * 620) / 44; if (q > -3 && q < 3) v += .8 * Math.exp(-q * q) * (1 - age / 1.4) * (dark ? 1 : c); }
      }
      const id = v <= 0 ? 0 : v >= .999 ? N - 1 : v * N | 0; if (id === shown[k]) continue; shown[k] = id; changed++; ctx.drawImage(tiles, id * cw, 0, cw, ch, i * cw, j * ch, cw, ch);
    } }
    return changed;
  }
  return { layout, draw };
}

// The clock: about 30 pictures a second, fewer on a slow computer, and none while nobody can see it.
export function createRunner(engine, { still, dark }) {
  let on = false, timer = 0, last = 0, clock = 14, born = 0, ready = false, gap = 33, cost = 8; const s = { time: 14, reveal: dark || still ? 9999 : 0, ptr: [-999, -999], heat: 0, tapP: [0, 0], tap: 9 }; let want = 0, moved = 0, tapAt = -9, push = 0;
  const now = () => performance.now();
  function tick() {
    const n = now(), dt = Math.min(n - last, 90) / 1000; last = n; clock += dt + push; push *= .82; if (push < .0005) push = 0;
    if (want && n - moved > 1400) want = 0; s.heat += (want - s.heat) * Math.min(1, dt * 7); s.time = clock; s.tap = clock - tapAt;
    if (s.reveal < 3000) { born ||= n; const k = Math.min(1, (n - born) / 1800); s.reveal = k === 1 ? 9999 : 3000 * k * k * (1.6 - .6 * k) + 40; }
    engine.draw(s); const ms = now() - n; cost += (ms - cost) * .08; gap = cost > 22 ? 66 : cost > 13 ? 45 : 33; if (on) timer = setTimeout(tick, Math.max(4, gap - ms));
  }
  const start = () => { if (on && ready && !timer && !still) { last = now(); timer = setTimeout(tick, 0); } };
  return m => {
    if (m.type === 'layout') { engine.layout(m); ready = true; engine.draw(s); start(); }
    else if (m.type === 'run') { on = m.on; if (on) start(); else { clearTimeout(timer); timer = 0; } }
    else if (m.type === 'move') { s.ptr = s.heat < .05 ? m.at : [s.ptr[0] + (m.at[0] - s.ptr[0]) * .7, s.ptr[1] + (m.at[1] - s.ptr[1]) * .7]; want = 1; moved = now(); }
    else if (m.type === 'leave') want = 0;
    else if (m.type === 'tap') { s.tapP = m.at; tapAt = clock; }
    else if (m.type === 'scroll') push = Math.min(.09, push + m.by * .00045);
  };
}
