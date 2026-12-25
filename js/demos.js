// "Try it before we talk": four simulations with sample data. Nothing here is sent anywhere.
import { $, all, calm, choice, el, icon, sleep } from './util.js';
import { CALL_DEMO } from './config.js';

export function startDemos() {
  const tabs = $('tabs'), openTab = choice(tabs, 'tab', b => { all('[role=tab]', tabs).forEach(t => { $(t.getAttribute('aria-controls')).hidden = t !== b; }); if (b.id === 't-book' && !$('chat').childElementCount) book(); });
  trades(); leads(); followUp();
  return name => openTab($('t-' + name));
}

/* ---------- 1. calls, by trade: links to the full working demo ---------- */
// Third and fourth values: who is calling, and their first words in that demo (from missed-call-demo/data.js).
const TRADES = [
  ["Plumbing","plumbing","A plumbing customer","Water's coming through my kitchen ceiling!"],
  ["Electrical","electrical","An electrical customer","Half my house just lost power, and the breaker won't reset."],
  ["Heating & air","hvac","A heating customer","Our furnace just quit, and it's freezing in here."],
  ["Auto repair","auto-repair","A garage customer","It makes a grinding noise every time I brake."],
  ["Cleaning","cleaning","A cleaning customer","I'm moving out, and I need the whole place cleaned by Friday."],
  ["Real estate","real-estate","A home buyer","Yes, the three bedroom with the blue door. Is it still for sale?"],
  ["Hair salon","salon","A salon customer","Yes, a cut and color, please. It's my first time with you."],
  ["Dental","dental","A dental patient","I think I cracked a tooth. It really hurts."],
  ["Chiropractic","chiropractic","A chiropractic patient","I threw my back out lifting a box. I can barely stand up."],
  ["Med spa","medspa","A med spa client","I've got a wedding in June, and I'm curious about Botox."],
  ["Family law","family-law","A family law client","My husband moved out, and I don't know what happens with the two kids."],
  ["Estate law","estate-law","An estate law client","My dad just went into the hospital, and he doesn't have a will."]
];
function trades() {
  const line = $('says');
  $('trades').replaceChildren(...TRADES.map(([name, id, who, says]) => {
    const a = el('a', { href: `${CALL_DEMO}?niche=${id}` }, icon('i-play'), name);
    const show = () => { if (line.textContent === says) return; $('saysWho').textContent = who; line.textContent = says; if (!calm) line.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }); };
    a.addEventListener('pointerenter', show); a.addEventListener('focus', show); return a;
  }));
}

/* ---------- 2. sort leads by the owner's rules ---------- */
const LEADS = [
  { id: 'maria', name: 'Maria', need: 'Burst pipe, water still running', miles: 6, worth: 400, urgent: true },
  { id: 'lena', name: 'Lena', need: "Blocked drain, can't use the kitchen", miles: 17, worth: 220, urgent: true },
  { id: 'tom', name: 'Tom', need: 'New bathroom next month', miles: 12, worth: 4800 },
  { id: 'greg', name: 'Greg', need: 'Replace a water heater', miles: 28, worth: 1900 },
  { id: 'anita', name: 'Anita', need: 'Dripping faucet', miles: 4, worth: 90 },
  { id: 'paul', name: 'Paul', need: 'Wants free advice', miles: 9, worth: 0 }
];
function leads() {
  const root = $('lanes'), usd = v => '$' + v.toLocaleString('en-US'), cards = {}, lanes = {};
  for (const [k, title] of [['first', 'Call first'], ['visit', 'Book a visit'], ['no', 'Say no politely']]) {
    const count = el('span'), ul = el('ul'), none = el('p', { className: 'none', textContent: 'Nobody right now' }), d = el('div', { className: 'lane' }, el('h4', {}, title, count), ul, none);
    d.dataset.l = k; lanes[k] = { ul, count, none }; root.append(d);
  }
  LEADS.forEach(l => { cards[l.id] = el('li', {}, el('b', { textContent: l.name }), l.need, el('span')); });
  function sort(first) {
    const far = +$('miles').value, min = +$('min').value, urgent = $('urgent').checked;
    $('oMiles').textContent = `${far} miles`; $('oMin').textContent = min ? usd(min) : 'Any size';
    for (const r of [$('miles'), $('min')]) r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
    const was = Object.fromEntries(LEADS.map(l => [l.id, cards[l.id].getBoundingClientRect()])), put = { first: [], visit: [], no: [] };
    for (const l of LEADS) {
      const tooFar = l.miles > far, tooSmall = l.worth < min;
      put[tooFar || tooSmall ? 'no' : l.urgent && urgent ? 'first' : 'visit'].push(l);
      cards[l.id].lastChild.textContent = tooFar ? `${l.miles} miles away, too far` : tooSmall ? (l.worth ? `Worth about ${usd(l.worth)}, too small` : 'No paid work') : `${l.miles} miles, about ${usd(l.worth)}`;
    }
    for (const k in put) { put[k].sort((a, b) => b.worth - a.worth); lanes[k].ul.replaceChildren(...put[k].map(l => cards[l.id])); lanes[k].count.textContent = put[k].length; lanes[k].none.hidden = put[k].length > 0; }
    if (first || calm) return;
    for (const l of LEADS) { const c = cards[l.id], a = was[l.id], b = c.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if (a.width && (x || y)) c.animate([{ transform: `translate(${x}px,${y}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  }
  for (const id of ['miles', 'min', 'urgent']) $(id).addEventListener('input', () => sort()); sort(true);
}

/* ---------- 3. an enquiry becomes a booked visit ---------- */
let bookRun = 0;
async function book(again) {
  const me = ++bookRun, log = $('chat'), choices = $('choices'), cal = $('cal'), busy = { 8: 'Leak repair', 10: 'Water heater check', 13: 'Lunch', 15: 'Bathroom quote' }, hour = h => h < 12 ? `${h} am` : h === 12 ? '12 pm' : `${h - 12} pm`;
  let need, slot;
  const add = (who, text) => { log.append(el('p', { className: who, textContent: text })); log.scrollTo({ top: log.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); };
  const ask = async text => { choices.replaceChildren(); await sleep(calm ? 0 : 520); if (me === bookRun) add('a', text); };
  function calendar(open, done) {
    cal.replaceChildren(...[8, 9, 10, 11, 12, 13, 14, 15].map(h => {
      const cell = done && h === slot ? el('span', { className: 'booked', textContent: done }) : busy[h] ? el('span', { className: 'busy', textContent: busy[h] }) : open ? el('button', { type: 'button', textContent: 'Free. Book this time', onclick: () => pick(h) }) : el('span', { textContent: '' });
      if (cell.tagName === 'BUTTON') cell.setAttribute('aria-label', `Book ${hour(h)}`);
      return el('li', {}, el('span', { textContent: hour(h) }), cell);
    }));
  }
  const focus = q => { if (again) (q.querySelector('button,input'))?.focus({ preventScroll: true }); again = true; };
  log.textContent = ''; $('calText').textContent = ''; calendar();
  await ask("Hi, this is the AI assistant for Oak Street Plumbing. What do you need help with?"); if (me !== bookRun) return;
  choices.replaceChildren(...['A blocked drain', 'A new faucet fitted', 'No hot water'].map(t => el('button', { type: 'button', textContent: t, onclick: () => chose(t) }))); focus(choices);
  async function chose(t) {
    need = t; add('c', t); await ask(t === 'No hot water' ? "Sorry to hear that. I'll book someone to look at it. Which time on Thursday suits you?" : 'We can do that. Which time on Thursday suits you?'); if (me !== bookRun) return;
    calendar(true); choices.replaceChildren(...[9, 11, 14].map(h => el('button', { type: 'button', textContent: hour(h), onclick: () => pick(h) }))); focus(choices);
  }
  async function pick(h) {
    slot = h; add('c', `${hour(h)}, please.`); calendar(false, 'Held for you'); await ask('Good choice. What name should I put on the visit?'); if (me !== bookRun) return;
    const input = el('input', { maxLength: 30, placeholder: 'Any name will do', autocomplete: 'off' }); input.setAttribute('aria-label', 'Name for the sample visit');
    choices.replaceChildren(el('form', { onsubmit: e => { e.preventDefault(); named(input.value.trim() || 'Sam'); } }, input, el('button', { type: 'submit', textContent: 'Add name' }))); focus(choices);
  }
  async function named(name) {
    add('c', name); calendar(false, `${name}: ${need.replace(/^(A|a) /, '').replace(/^./, c => c.toUpperCase())}`); await ask(`You're booked, ${name}. Thursday at ${hour(slot)}. I'll send you a reminder the day before.`); if (me !== bookRun) return;
    $('calText').textContent = `The owner gets a text: New visit, ${name}, Thursday ${hour(slot)}.`; choices.replaceChildren(el('button', { type: 'button', textContent: 'Start again', onclick: () => book(true) })); focus(choices);
  }
}

/* ---------- 4. follow-ups that know when to stop ---------- */
const FOLLOW = {
  none: [['Day 0', 'Quote sent', 'Hi Dana, here is your quote for the new bathroom.'], ['Day 2', 'First reminder', 'Hi Dana, any questions about the quote?'], ['Day 5', 'Second reminder', 'I can hold Friday for you until tomorrow. Would you like it?'], ['Day 10', 'Last message', "I'll close this for now. Reply any time and we'll pick it up again.", 'end']],
  reply: [['Day 0', 'Quote sent', 'Hi Dana, here is your quote for the new bathroom.'], ['Day 2', 'First reminder', 'Hi Dana, any questions about the quote?'], ['Day 3', 'Dana replies', 'Looks good. Can you start on Friday?', 'in'], ['Day 3', 'You get a text', 'Dana wants to go ahead on Friday. Call her to confirm.', 'end'], ['Day 5', 'Second reminder, cancelled', '', 'off'], ['Day 10', 'Last message, cancelled', '', 'off']],
  stop: [['Day 0', 'Quote sent', 'Hi Dana, here is your quote for the new bathroom.'], ['Day 2', 'First reminder', 'Hi Dana, any questions about the quote?'], ['Day 2', 'Dana replies', "I've gone with someone else. Please stop messaging.", 'in'], ['Day 2', 'Dana is taken off the list', 'She gets one short goodbye and nothing after that.', 'end'], ['Day 5', 'Second reminder, cancelled', '', 'off'], ['Day 10', 'Last message, cancelled', '', 'off']]
};
function followUp() {
  const show = k => $('seq').replaceChildren(...FOLLOW[k].map(([day, title, text, cls], n) => { const li = el('li', { className: cls || '' }, el('span', { textContent: day }), el('div', {}, el('b', { textContent: title }), text ? el('p', { textContent: text }) : null)); li.style.setProperty('--n', n); return li; }));
  choice($('danaPicks'), 'radio', b => show(b.dataset.v)); show('none');
}
