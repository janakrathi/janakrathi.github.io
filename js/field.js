// The moving field of characters behind the page. Two small steps on the graphics card:
// 1. one pixel per character: how strong is the wave here?  2. draw the matching character in each cell.
// `source` is the portrait: waves spread out from its outline. Without one the field drifts on its own.
import { calm } from './util.js';

const RAMP = " .-~=+*x#%@", CW = 9, CH = 15, FAR = 1020;
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const WAVE = `precision highp float;
uniform vec2 grid,view,capC,capR,face,ptr,tapP;uniform float time,reveal,heat,tap,dark;uniform sampler2D dist;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 c=vec2(gl_FragCoord.x,grid.y-gl_FragCoord.y),p=c*vec2(${CW}.,${CH}.);
  float warp=n(p*.0042+vec2(time*.05,-time*.035))+.5*n(p*.011-time*.06),v;
  if(dark<.5){
    float d=texture2D(dist,c/grid).r*${FAR}.;
    v=pow(.5+.5*sin(d*mix(.034,.0205,smoothstep(420.,1100.,view.x))-time*.42+warp*4.4),1.7);
    v*=mix(.2,1.,smoothstep(12.,min(430.,view.x*.2+20.),d))*mix(.3,1.,smoothstep(.12,.72,p.y/view.y));
    v=max(v,.1+.13*warp*smoothstep(8.,60.,d));
    float t=length((p-capC)/capR);v*=smoothstep(.72,1.4,t);
    float r=distance(p,face);v*=smoothstep(reveal,reveal-170.,r);v+=.5*exp(-pow((r-reveal+60.)/46.,2.))*smoothstep(.8,1.3,t)*step(reveal,3000.);
  }else{
    float side=smoothstep(.12,.98,abs(p.x/view.x-.5)*2.);
    v=pow(.5+.5*sin(p.y*.0085+p.x*.0034-time*.34+warp*5.),2.2)*mix(.16,.92,side);v=max(v,.09*warp);
  }
  float q=distance(p,ptr);v+=heat*.62*exp(-q*q/15000.)*(.62+.38*sin(q*.075-time*5.));
  if(tap<1.4){float k=distance(p,tapP);v+=.8*exp(-pow((k-tap*620.)/44.,2.))*(1.-tap/1.4);}
  gl_FragColor=vec4(clamp(v,0.,.999),0.,0.,1.);
}`;
const DRAW = `precision highp float;
uniform vec2 size,cell,grid;uniform float dark;uniform sampler2D wave,font;
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),c=floor(px/cell);
  float v=texture2D(wave,vec2(c.x+.5,grid.y-c.y-.5)/grid).r,i=min(floor(v*${RAMP.length}.),${RAMP.length - 1}.);
  vec2 g=(vec2(i*cell.x,0.)+floor(mod(px,cell))+.5)/vec2(cell.x*${RAMP.length}.,cell.y);
  float a=texture2D(font,g).a;
  vec3 lite=v<.5?mix(vec3(.75,.85,.99),vec3(.43,.62,.95),v*2.):mix(vec3(.43,.62,.95),vec3(.11,.24,.64),v*2.-1.);
  vec3 deep=mix(vec3(.12,.19,.36),vec3(.42,.56,.96),v);
  a*=mix(1.,.3+.6*v,dark);gl_FragColor=vec4(mix(lite,deep,dark)*a,a);
}`;

export async function startField(canvas, { source, cap, dark = false } = {}) {
  const opts = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
  let slow = false, gl = canvas.getContext('webgl', { ...opts, failIfMajorPerformanceCaveat: true });
  if (!gl) { slow = true; gl = document.createElement('canvas').getContext('webgl') && canvas.getContext('webgl', opts); } // no graphics card: one still picture
  if (!gl) return null;

  const still = calm || slow, U = {}, tex = {}, later = gl.getExtension('KHR_parallel_shader_compile'), breathe = () => new Promise(r => setTimeout(r, 16));
  const begin = (name, frag) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); U[name] = { p };
  };
  // The graphics driver prepares both steps in the background; asking too early would freeze the page.
  const finish = async name => {
    const { p } = U[name]; if (later) for (let i = 0; i < 400 && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR); i++) await breathe();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('field: ' + gl.getProgramInfoLog(p));
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const u = gl.getActiveUniform(p, i).name; U[name][u] = gl.getUniformLocation(p, u); }
  };
  const texture = (name, filter) => { const t = tex[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  begin('wave', WAVE); begin('draw', DRAW); await finish('wave'); await finish('draw'); await breathe(); texture('wave', gl.NEAREST); texture('font', gl.NEAREST); texture('dist', gl.LINEAR);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const small = gl.createFramebuffer(); gl.disable(gl.BLEND);

  let L = null, dpr = 0, reveal = dark || still ? 9999 : 0, born = 0, ptr = [-999, -999], heat = 0, want = 0, tapAt = -9, tapP = [0, 0], seen = true, last = 0, raf = 0, paused = false, clock = 14;

  function font() {
    const cw = Math.round(CW * dpr), ch = Math.round(CH * dpr), c = document.createElement('canvas'); c.width = cw * RAMP.length; c.height = ch; const x = c.getContext('2d');
    x.font = `600 ${Math.round(12.5 * dpr)}px Consolas,Menlo,ui-monospace,"DejaVu Sans Mono",monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; [...RAMP].forEach((g, i) => x.fillText(g, (i + .5) * cw, ch / 2 + dpr * .5));
    gl.bindTexture(gl.TEXTURE_2D, tex.font); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); return [cw, ch];
  }
  // Distance from every cell to the outline of the portrait, in CSS pixels (two sweeps are close enough here).
  function distances(cols, rows, box) {
    if (!source) { gl.bindTexture(gl.TEXTURE_2D, tex.dist); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return; }
    const D = new Float32Array(cols * rows).fill(1e6);
    {
      const c = document.createElement('canvas'); c.width = cols; c.height = rows; const x = c.getContext('2d', { willReadFrequently: true }), r = source.getBoundingClientRect();
      try { x.drawImage(source, (r.left - box.left) / CW, (r.top - box.top) / CH, r.width / CW, r.height / CH); const a = x.getImageData(0, 0, cols, rows).data; for (let i = 0; i < D.length; i++) if (a[i * 4 + 3] > 120) D[i] = 0; } catch { /* no picture: plain waves */ }
    }
    const g = Math.hypot(CW, CH), at = (i, j, d) => i >= 0 && j >= 0 && i < cols && j < rows ? D[j * cols + i] + d : 1e6;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; D[k] = Math.min(D[k], at(i - 1, j, CW), at(i, j - 1, CH), at(i - 1, j - 1, g), at(i + 1, j - 1, g)); }
    for (let j = rows; j--;) for (let i = cols; i--;) { const k = j * cols + i; D[k] = Math.min(D[k], at(i + 1, j, CW), at(i, j + 1, CH), at(i + 1, j + 1, g), at(i - 1, j + 1, g)); }
    const out = new Uint8Array(cols * rows * 4); D.forEach((d, i) => { out[i * 4] = Math.min(255, d / FAR * 255); out[i * 4 + 3] = 255; });
    gl.bindTexture(gl.TEXTURE_2D, tex.dist); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
  }
  function layout() {
    const box = canvas.getBoundingClientRect(), w = box.width, h = box.height; if (!w || !h) return;
    const nd = Math.min(devicePixelRatio || 1, 2); let cell = L?.cell; if (nd !== dpr) { dpr = nd; cell = font(); }
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); const cols = Math.ceil(canvas.width / cell[0]), rows = Math.ceil(canvas.height / cell[1]);
    distances(cols, rows, box);
    gl.bindTexture(gl.TEXTURE_2D, tex.wave); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, small); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.wave, 0);
    const c = cap?.getBoundingClientRect(), f = source?.getBoundingClientRect();
    L = { w, h, cell, cols, rows, capC: c ? [c.left - box.left + c.width / 2, c.top - box.top + c.height / 2] : [0, 0], capR: c ? [c.width / 2 + 40, c.height / 2 + 46] : [1, 1], face: f ? [f.left - box.left + f.width * .35, f.top - box.top + f.height * .24] : [w / 2, h / 2] };
    draw();
  }
  function draw() {
    if (!L) return; const w = U.wave, d = U.draw;
    gl.bindFramebuffer(gl.FRAMEBUFFER, small); gl.viewport(0, 0, L.cols, L.rows); gl.useProgram(w.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.dist); gl.uniform1i(w.dist, 0);
    gl.uniform2f(w.grid, L.cols, L.rows); gl.uniform2f(w.view, L.w, L.h); gl.uniform2fv(w.capC, L.capC); gl.uniform2fv(w.capR, L.capR); gl.uniform2fv(w.face, L.face); gl.uniform2fv(w.ptr, ptr); gl.uniform2fv(w.tapP, tapP);
    gl.uniform1f(w.time, clock); gl.uniform1f(w.reveal, reveal); gl.uniform1f(w.heat, heat); gl.uniform1f(w.tap, clock - tapAt); gl.uniform1f(w.dark, dark ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(d.p); gl.bindTexture(gl.TEXTURE_2D, tex.wave); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.font); gl.uniform1i(d.wave, 0); gl.uniform1i(d.font, 1);
    gl.uniform2f(d.size, canvas.width, canvas.height); gl.uniform2f(d.cell, L.cell[0], L.cell[1]); gl.uniform2f(d.grid, L.cols, L.rows); gl.uniform1f(d.dark, dark ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
  // 30 pictures a second is plenty for characters; the full rate is only used while something reacts.
  function frame(now) {
    raf = requestAnimationFrame(frame); const busy = heat > .02 || want || reveal < 3000 || clock - tapAt < 1.4, gap = now - last; if (gap < (busy ? 14 : 31)) return; last = now;
    const dt = Math.min(gap, 60) / 1000; clock += dt; heat += (want - heat) * Math.min(1, dt * 7); if (want && now - moved > 1400) want = 0;
    if (reveal < 3000) { born ||= now; const t = Math.min(1, (now - born) / 1900); reveal = 3000 * t * t * (1.6 - .6 * t) + 40; if (t === 1) reveal = 9999; }
    draw();
  }
  let moved = 0; const run = () => { const on = seen && !document.hidden && !still && !paused; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } };
  const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (!still) {
    addEventListener('pointermove', e => { if (!raf || e.pointerType === 'touch') return; const p = spot(e); if (heat < .05) ptr = p; else ptr = [ptr[0] + (p[0] - ptr[0]) * .6, ptr[1] + (p[1] - ptr[1]) * .6]; want = 1; moved = performance.now(); }, { passive: true });
    addEventListener('pointerdown', e => { if (!raf) return; tapP = spot(e); tapAt = clock; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { want = 0; });
  }
  new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }).observe(canvas); document.addEventListener('visibilitychange', run);
  let wait = 0; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(layout, L ? 120 : 0); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => { paused = true; run(); canvas.hidden = true; });
  document.fonts?.ready.then(() => L && layout());
  return { pause(on) { paused = on; run(); }, get still() { return still; } };
}
