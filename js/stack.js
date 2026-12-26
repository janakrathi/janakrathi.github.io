// The block stack: four layers of a phone agent, drawn as plain SVG so it stays smooth without a graphics card.
export const LAYERS = [
  { side: 'Connect', name: 'Your tools', text: 'It works with the phone, calendar and inbox you already have.', blocks: [['phone', 'Phone'], ['calendar', 'Calendar'], ['mail', 'Inbox']] },
  { side: 'Know', name: 'Your answers', text: 'Prices, hours and advice come from you. You approve them first.', blocks: [['tag', 'Prices'], ['clock', 'Hours']] },
  { side: 'Decide', name: 'Your rules', text: 'You choose what counts as urgent and when a person takes over.', blocks: [['sliders', 'Your rules']] },
  { side: 'Answer', name: 'The AI agent', text: 'It answers the call, books the visit and texts you the details.', blocks: [['sparkles', 'AI agent']] }
];

const NS = 'http://www.w3.org/2000/svg';
const X = [330, 56], Z = [112, -54], O = [44, 346], H = 50, STEP = 70, GAP = .02; // width, depth, front corner, block height, layer height
const at = (x, z, y) => [O[0] + x * X[0] + z * Z[0], O[1] + x * X[1] + z * Z[1] - y];
const pts = l => l.map(p => p.map(n => n.toFixed(1)).join()).join(' ');
function add(parent, tag, attrs, text) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; parent.append(e); return e; }

export function stack(svg) {
  svg.setAttribute('viewBox', '0 0 536 446');
  const id = 'sh' + Math.random().toString(36).slice(2, 7), defs = add(svg, 'defs', {}), grad = add(defs, 'radialGradient', { id });
  add(grad, 'stop', { offset: 0, 'stop-color': '#000', 'stop-opacity': .6 }); add(grad, 'stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0 });
  const all = add(svg, 'g', { class: 'all' }); add(all, 'ellipse', { cx: 266, cy: 372, rx: 268, ry: 66, fill: `url(#${id})`, stroke: 'none' });
  const pen = document.createElement('canvas').getContext('2d'), labels = [];
  const layers = LAYERS.map((L, n) => {
    const g = add(all, 'g', { class: 'layer' }), y = n * STEP, w = 1 / L.blocks.length; g.style.setProperty('--n', n);
    L.blocks.forEach(([ic, name], i) => {
      const a = i * w + (i ? GAP / 2 : 0), b = (i + 1) * w - (i < L.blocks.length - 1 ? GAP / 2 : 0), T = y + H;
      add(g, 'polygon', { class: 's', points: pts([at(b, 0, y), at(b, 1, y), at(b, 1, T), at(b, 0, T)]) });
      add(g, 'polygon', { class: 't', points: pts([at(a, 0, T), at(b, 0, T), at(b, 1, T), at(a, 1, T)]) });
      add(g, 'polygon', { class: 'f', points: pts([at(a, 0, y), at(b, 0, y), at(b, 0, T), at(a, 0, T)]) });
      add(g, 'polyline', { class: 'e', points: pts([at(a, 0, T), at(b, 0, T), ...(i === L.blocks.length - 1 ? [at(b, 1, T)] : [])]) });
      const [cx, cy] = at((a + b) / 2, 0, y + H / 2), k = add(g, 'g', { class: 'l', transform: `matrix(1 ${(X[1] / X[0]).toFixed(4)} 0 1 ${cx.toFixed(1)} ${cy.toFixed(1)})` });
      labels.push([name, add(k, 'use', { href: '#i-' + ic, width: 19, height: 19, y: -9.5 }), add(k, 'text', { y: 6.5, style: L.blocks.length > 2 ? 'font-size:16.5px' : '' }, name), L.blocks.length > 2 ? 16.5 : 18.5]);
    });
    const [sx, sy] = at(1, .5, y + H / 2); add(g, 'text', { class: 'v', 'text-anchor': 'middle', y: 6, transform: `matrix(.9 ${(.9 * Z[1] / Z[0]).toFixed(4)} 0 1 ${sx.toFixed(1)} ${sy.toFixed(1)})` }, L.side);
    if (n === LAYERS.length - 1) { // the ringing phone, lying on top
      const [px, py] = at(.5, .5, y + H), p = add(g, 'g', { class: 'ring', transform: `matrix(1 ${(X[1] / X[0]).toFixed(4)} ${(-Z[0] / 215).toFixed(4)} ${(-Z[1] / 215).toFixed(4)} ${px.toFixed(1)} ${py.toFixed(1)})` });
      add(p, 'circle', { class: 'o', r: 84 }); add(p, 'circle', { class: 'o o2', r: 84 }); const body = { x: -62, y: -33, width: 124, height: 66, rx: 13 };
      add(p, 'rect', { ...body, class: 'edge', transform: 'translate(7 13)' }); add(p, 'rect', { ...body, class: 'body' });
      add(p, 'circle', { class: 'who', cx: -33, r: 14 }); add(p, 'path', { class: 'who line', d: 'M-8-6h30M-8 8h18' }); add(p, 'circle', { class: 'take', cx: 42, r: 9 });
    }
    return g;
  });
  const fit = () => { for (const [name, ic, tx, size] of labels) { pen.font = `500 ${size}px Geist, Arial, sans-serif`; const w = pen.measureText(name).width + 27; ic.setAttribute('x', -w / 2); tx.setAttribute('x', -w / 2 + 27); } };
  fit(); document.fonts?.ready.then(fit);
  let up = -1, lit = -1;
  // show(n): layers 0 to n are in place. light(n): layer n is lit, and the ones above lift to open the stack.
  function draw() {
    layers.forEach((g, n) => { g.classList.toggle('in', n <= up); g.classList.toggle('on', n === lit); g.style.setProperty('--lift', n > lit && lit >= 0 ? '-12px' : '0px'); });
  }
  return { layers, show(n) { up = n; draw(); }, light(n) { lit = n; draw(); }, center(n) { all.style.transform = `translateY(${-(LAYERS.length - 1 - n) * STEP / 2}px)`; } };
}
