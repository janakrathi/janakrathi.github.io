// Only the sign-in lives here. The rest of HQ is sent by the server after a correct name and password.
(() => {
  const API = document.currentScript.dataset.api, KEY = 'hq-login', $ = (s) => document.querySelector(s);
  const read = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }, keep = (v) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch {} };
  let token = read(), started = false;
  const door = (msg = '') => { $('#door').hidden = false; $('#wrong').textContent = msg; document.title = 'HQ'; };
  const ask = (path, body) => fetch(API + path, { method: body ? 'POST' : 'GET', headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }).catch(() => { throw new Error('Could not reach HQ. Check your internet and try again.'); });
  window.HQ = {
    async fetch(path, body) { const r = await ask(path, body); if (r.status === 401) { keep(''); if (started) location.reload(); throw new Error('Sign in again'); } return r; },
    async logout() { try { await ask('/api/logout', {}); } catch {} keep(''); location.reload(); },
  };
  async function start() {
    const r = await ask('/app'); if (r.status === 401) { token = ''; keep(''); return door(); } if (!r.ok) throw new Error('HQ could not open. Try again in a minute.');
    const { js, css } = await r.json(); started = true; $('#door').hidden = true; const s = document.createElement('style'); s.textContent = css; document.head.append(s);
    await import(URL.createObjectURL(new Blob([js], { type: 'text/javascript' })));
  }
  $('#login').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, b = f.querySelector('button'), d = Object.fromEntries(new FormData(f)); b.disabled = true; b.textContent = 'Signing in'; $('#wrong').textContent = '';
    try { token = ''; const r = await ask('/login', d), j = await r.json(); if (!r.ok) throw new Error(j.error); token = j.token; keep(token); await start(); f.reset(); } catch (x) { door(x.message); f.elements.pass.select(); } finally { b.disabled = false; b.textContent = 'Sign in'; }
  });
  addEventListener('storage', (e) => { if (e.key === KEY && !e.newValue && started) location.reload(); });
  if (token) start().catch((x) => door(x.message)); else door();
})();
