import { createEngine, createRunner } from './field-engine.js';
let run; onmessage = ({ data: m }) => { if (m.type === 'start') run = createRunner(createEngine(m.canvas, m.dark, (w, h) => new OffscreenCanvas(w, h)), m); else run?.(m); };
