// The live call in the hero. It plays silently by itself; "Play with sound" plays the same call with its recorded voices.
import { $, all, calm, el } from './util.js';

const NUMBER = '(512) 555-0178';
const LINES = [
  ['a', "Hi, thanks for calling. I'm the AI assistant. What can I help you with?"],
  ['c', "Water's coming through my kitchen ceiling!", { need: 'Water through kitchen ceiling', urgency: 'Urgent, today' }],
  ['a', "Okay, first, turn your main water valve clockwise until it stops. It's usually near the meter. Can you reach it?"],
  ['c', "Got it. It's slowing down.", { note: 'Main valve is now off' }],
  ['a', 'Nice work. I can have a plumber there between eight and nine this morning. Does that work?'],
  ['c', "Yes. It's Marcus Bell, 512 555 0178.", { name: 'Marcus Bell', phone: NUMBER, book: true }],
  ['a', "Thanks, Marcus. You're booked, and the plumber has your notes. Keep that valve closed until they arrive."]
];
const STAGES = ['Customer calls', 'AI answers', 'Lead qualified', 'Visit booked', 'You get a text'];

export function startCall() {
  const box = $('console'), log = $('log'), rail = $('rail'), cv = $('wave'), hold = $('hold'), sound = $('sound');
  const panes = { call: box.querySelector('.p-call'), lead: box.querySelector('.p-lead'), day: box.querySelector('.p-day') };
  let run = 0, loud = false, held = false, seen = true, talking = 0, clock = 0, ctx, analyser, source, rings = [];
  const buffers = {};

  /* ----- what is on screen ----- */
  function stage(n) { box.dataset.stage = n; rail.dataset.now = STAGES[n]; [...rail.children].forEach((li, i) => li.classList.toggle('on', i <= n)); }
  function light(p) { panes[p].classList.remove('lit'); void panes[p].offsetWidth; panes[p].classList.add('lit'); }
  function field(k, v) { const d = box.querySelector(`[data-f=${k}]`), dd = d.querySelector('dd'); dd.textContent = ''; dd.append(k === 'urgency' ? el('mark', { textContent: v }) : v); d.classList.add('on'); }
  function time(ms) { const s = Math.floor(ms / 1000); $('callTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function finished() { stage(4); $('slot').classList.add('on'); $('ownerText').classList.add('on'); all('[data-f]', box).forEach(d => d.classList.add('on')); }
  function clear() { log.textContent = ''; log.classList.add('live'); clock = 0; talking = 0; $('slot').classList.remove('on'); $('ownerText').classList.remove('on'); all('[data-f]', box).forEach(d => d.classList.remove('on')); }
  function label(el, icon, text) { el.querySelector('use').setAttribute('href', '#i-' + icon); const s = el.querySelector('span'); if (s) s.textContent = text; else el.setAttribute('aria-label', text); }

  /* ----- time that stops when the call is paused or out of sight ----- */
  const stopped = () => held || (!seen && !loud) || document.hidden;
  function wait(ms, me) {
    return new Promise(done => { let left = ms, last = performance.now(); (function step() { const now = performance.now(); if (me !== run) return done(); if (!stopped()) { left -= now - last; if (box.dataset.stage > 0 && box.calling) { clock += now - last; time(clock); } } last = now; if (left <= 0) done(); else setTimeout(step, 40); })(); });
  }

  /* ----- sound ----- */
  function wake() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ctx) { ctx = new AC(); analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = .65; analyser.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
  }
  const load = i => buffers[i] ||= fetch(new URL(`../audio/plumbing-${i}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(() => { delete buffers[i]; return null; });
  function hush() { [source, ...rings].forEach(n => { try { n?.stop(); } catch {} }); source = null; rings = []; }
  function ring(sec) { if (!ctx) return; for (const f of [440, 480]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .02); g.gain.setValueAtTime(.07, t + sec - .03); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(g).connect(analyser); o.start(t); o.stop(t + sec); rings.push(o); } }

  /* ----- one spoken line: bubbles fill word by word, in time with the voice ----- */
  async function speak(i, me) {
    const [who, text] = LINES[i], words = text.split(' '), p = el('p', { className: who });
    let ms = Math.max(900, text.length * 34);
    if (loud) {
      const buf = await Promise.race([load(i), new Promise(r => setTimeout(r, 2500))]); if (me !== run) return; // slow connection: show the words, skip the voice
      if (buf && ctx.state === 'running') { ms = buf.duration * 1000; source = ctx.createBufferSource(); source.buffer = buf; source.connect(analyser); source.start(); }
    }
    const spans = words.map((w, k) => el('em', { textContent: w + (k < words.length - 1 ? ' ' : '') })); p.append(...spans); log.append(p); log.scrollTop = log.scrollHeight;
    talking = who === 'a' ? 1 : .7;
    for (const s of spans) { s.className = 'on'; await wait(ms * .96 / words.length, me); if (me !== run) return; }
    talking = 0; await wait(ms * .04 + 260, me);
  }

  async function play() {
    const me = ++run; hush(); clear(); box.calling = false; held = false; label(hold, 'pause', 'Pause the simulation'); hold.hidden = calm && !loud; time(0);
    if (loud) LINES.forEach((_, i) => load(i));
    stage(0); light('call'); $('callState').textContent = 'Incoming call, ' + NUMBER; box.classList.add('ringing');
    for (let k = 0; k < (loud ? 2 : 1); k++) { if (loud) ring(1.3); await wait(1900, me); if (me !== run) return; }
    box.classList.remove('ringing'); box.calling = true; stage(1); light('call'); $('callState').textContent = 'Your AI receptionist is on the call';
    for (let i = 0; i < LINES.length; i++) {
      await speak(i, me); if (me !== run) return;
      const got = LINES[i][2]; if (!got) continue;
      const { book, ...fields } = got; if (box.dataset.stage < 2) stage(2); light('lead');
      for (const k in fields) { field(k, fields[k]); await wait(230, me); if (me !== run) return; }
      if (book) { await wait(450, me); if (me !== run) return; stage(3); light('day'); $('slot').classList.add('on'); await wait(350, me); if (me !== run) return; }
    }
    box.calling = false; $('callState').textContent = 'Call finished'; await wait(300, me); if (me !== run) return;
    stage(4); light('day'); $('ownerText').classList.add('on');
    if (loud) { loud = false; label(sound, 'play', 'Play again with sound'); hold.hidden = true; return; } // after the real voices, stay on the result
    await wait(6500, me); if (me === run) play();
  }

  sound.addEventListener('click', () => {
    if (loud) { loud = false; run++; hush(); box.calling = false; box.classList.remove('ringing'); talking = 0; label(sound, 'play', 'Play with sound'); if (calm) finished(); else play(); return; }
    loud = true; wake(); label(sound, 'pause', 'Stop the call'); play();
    const r = box.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) box.scrollIntoView({ block: r.height > innerHeight - 90 ? 'start' : 'end', behavior: calm ? 'auto' : 'smooth' });
  });
  hold.addEventListener('click', () => { held = !held; if (ctx) held ? ctx.suspend() : ctx.resume(); label(hold, held ? 'play' : 'pause', held ? 'Continue the simulation' : 'Pause the simulation'); });

  /* ----- the voice line ----- */
  const g = cv.getContext('2d'), bins = new Uint8Array(128), level = new Float32Array(56);
  function draw(t) {
    if (seen && !document.hidden) {
      const r = Math.max(1, devicePixelRatio || 1), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r), n = level.length;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      g.clearRect(0, 0, w, h); if (loud && analyser) analyser.getByteFrequencyData(bins);
      const gap = Math.round(3 * r), bw = Math.max(1, (w - gap * (n - 1)) / n);
      for (let i = 0; i < n; i++) {
        const edge = Math.sin(Math.PI * (i + .5) / n), want = loud && analyser ? bins[2 + Math.round(Math.abs(i - n / 2) * 1.2)] / 255 : held ? 0 : talking * edge * (.35 + .65 * Math.abs(Math.sin(t / 190 + i * .8) * Math.sin(t / 310 + i * 1.7)));
        level[i] += (want - level[i]) * .28; const bh = Math.max(2 * r, level[i] * h); g.fillStyle = level[i] > .05 ? '#9db0ff' : '#33405f'; g.fillRect(i * (bw + gap), (h - bh) / 2, bw, bh);
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  if ('IntersectionObserver' in window) new IntersectionObserver(l => { seen = l[0].isIntersecting; }).observe(box);
  finished(); if (!calm) { clear(); stage(0); $('callState').textContent = 'Incoming call, ' + NUMBER; time(0); setTimeout(() => { if (!loud) play(); }, 1000); }
}
