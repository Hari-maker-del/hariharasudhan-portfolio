import { ask, done, idle, next, questions, words } from './requests.js';

// Page controls for the help desk. They work with or without the 3D room.
export let state = idle;
const heard = [], box = document.getElementById('desk'), text = box.querySelector('[role=status]'), bars = box.querySelector('.bars'), picks = [...box.querySelectorAll('button')];
let timer = 0;
export const onChange = f => heard.push(f);
function show() {
  picks.forEach((b, i) => b.setAttribute('aria-pressed', i === state.q)); text.textContent = words(state);
  const n = state.q < 0 ? 4 : questions[state.q].stages.length; bars.replaceChildren(...Array.from({ length: n }, (_, i) => { const e = document.createElement('i'); e.dataset.on = state.at - 2 >= i; return e; }));
}
function tick() { state = next(state); show(); heard.forEach(f => f(state)); if (!done(state)) timer = setTimeout(tick, state.at < 2 ? 1900 : 2100); }
export function pick(i) { clearTimeout(timer); state = ask(i); show(); heard.forEach(f => f(state)); timer = setTimeout(tick, 1900); }
picks.forEach((b, i) => { b.onclick = () => pick(i); }); show();
