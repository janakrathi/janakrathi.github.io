// "You stay in control": switch an answer off and see what a caller would hear instead.
import { $, all, calm } from './util.js';

const ANSWERS = {
  prices: ['How much is a visit?', 'The visit is $79. You get the full price before any work starts.'],
  hours: ['Are you open on Saturdays?', 'Yes, 8 am to 2 pm. Shall I find you a time?'],
  area: ['Do you come out to Oak Street?', "Yes, that's in our area. Shall I book a visit?"],
  advice: ['Is it safe to use the faucet?', "Leave it closed until the plumber has checked it. They'll tell you when it's safe."]
};
const MESSAGE = "I don't want to guess at that one. I'll pass it to the team, and they'll call you back.";

export function startControl() {
  const root = $('allow'), q = $('askQ'), a = $('askA'), state = $('askS');
  function show(input) {
    const [ask, answer] = ANSWERS[input.value]; q.textContent = ask; a.textContent = input.checked ? answer : MESSAGE;
    state.textContent = input.checked ? 'Uses the answer you approved' : 'Takes a message instead'; state.dataset.on = input.checked;
    all('label', root).forEach(l => l.classList.toggle('cur', l.contains(input)));
    if (!calm) for (const [e, delay] of [[q, 0], [a, 140]]) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }
  all('input', root).forEach(i => i.addEventListener('change', () => show(i)));
}
