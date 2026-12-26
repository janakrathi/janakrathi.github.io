// The audit form. With FORM_ENDPOINT set in config.js it sends the message; without it, it opens the visitor's email app.
import { $, calm, el, icon } from './util.js';
import { EMAIL, FORM_ENDPOINT, BOOKING_URL, WHATSAPP } from './config.js';

const RULES = {
  name: v => v ? '' : 'Add your name, so I know who to reply to.',
  email: v => !v ? 'Add your email, so I can reply.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Check this address. It should look like name@company.com.',
  message: v => v.length >= 10 ? '' : 'Add a line about your business, so I can prepare.'
};

async function copy(text, button, back) {
  let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; }
  button.textContent = ok ? 'Copied' : 'Select and copy it by hand'; setTimeout(() => { button.textContent = back; }, 2400);
}

export function startContact() {
  const form = $('form'), fields = $('fields'), done = $('done'), send = $('send');
  if (FORM_ENDPOINT) $('how2').textContent = 'I only use your details to reply to you.';
  if (BOOKING_URL) $('extra').append(el('a', { href: BOOKING_URL, textContent: 'Pick a time' }));
  if (WHATSAPP) $('extra').append(el('a', { href: 'https://wa.me/' + WHATSAPP, textContent: 'WhatsApp' }));
  $('copy').addEventListener('click', e => copy(EMAIL, e.currentTarget, 'Copy address'));

  // A question typed on the front page arrives here, ready to send.
  try { const q = sessionStorage.getItem('ask'); if (q) { form.elements.message.value = q; sessionStorage.removeItem('ask'); } } catch {}

  // Picking a service puts its name on the message; it can be taken off again.
  const about = $('about'), topic = form.elements.topic;
  function pick(name) { topic.value = name; about.firstElementChild.textContent = name && `About: ${name}`; about.hidden = !name; }
  document.querySelectorAll('[data-topic]').forEach(a => a.addEventListener('click', () => pick(a.dataset.topic)));
  $('aboutOff').addEventListener('click', () => { pick(''); form.elements.name.focus(); });

  function check(id, shake) {
    const f = form.elements[id], msg = RULES[id](f.value.trim()); $('e-' + id).textContent = msg;
    if (!msg) { f.removeAttribute('aria-invalid'); return true; }
    f.setAttribute('aria-invalid', 'true'); if (shake && !calm) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); } return false;
  }
  for (const id in RULES) {
    form.elements[id].addEventListener('blur', () => { if (form.elements[id].value.trim()) check(id); });
    form.elements[id].addEventListener('input', () => { if (form.elements[id].hasAttribute('aria-invalid')) check(id); });
  }

  function result(good, title, text, ...rest) {
    done.replaceChildren(good ? el('div', { className: 'tick' }, icon('i-check')) : '', el('h3', { textContent: title }), el('p', { textContent: text }), ...rest);
    fields.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); const r = form.getBoundingClientRect(); if (r.top < 80) form.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }
  const back = text => el('button', { type: 'button', className: 'btn alt', textContent: text, onclick: () => { done.hidden = true; fields.hidden = false; send.focus(); } });

  form.addEventListener('submit', async e => {
    e.preventDefault(); if (form.elements.website.value) return;
    const bad = Object.keys(RULES).filter(id => !check(id, true)); if (bad.length) { form.elements[bad[0]].focus(); return; }
    const v = id => form.elements[id].value.trim(), topics = [form.elements.topic.value].filter(Boolean);
    const subject = `Free audit${topics.length ? ': ' + topics[0] : ''}`, body = `Hi Janak,\n\n${v('message')}\n${topics.length ? `\nI'm asking about: ${topics[0]}\n` : ''}\n${v('name')}\n${v('email')}`;
    const copyButton = el('button', { type: 'button', className: 'btn alt', textContent: 'Copy message', onclick: ev => copy(body, ev.currentTarget, 'Copy message') });

    if (!FORM_ENDPOINT) {
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      result(false, 'One more step: press send in your email app', `Your message is written and addressed to ${EMAIL}. It reaches me when you send it. If nothing opened, copy it and email me yourself.`, el('div', { className: 'row' }, copyButton, back('Change something')), el('pre', { textContent: body }));
      return;
    }
    send.setAttribute('aria-busy', 'true'); send.textContent = 'Sending';
    try {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ name: v('name'), email: v('email'), topics, message: v('message'), subject }), signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw r.status;
      result(true, 'Your message has been sent', `Thanks, ${v('name')}. I'll reply to ${v('email')} with a few questions and times for a call.`); form.reset();
    } catch {
      result(false, "Your message didn't go through", `Nothing was lost. Try again, or copy it and email ${EMAIL}.`, el('div', { className: 'row' }, back('Try again'), copyButton));
    }
    send.removeAttribute('aria-busy'); send.textContent = 'Ask for my free audit';
  });
}
