import { demo, idle, steps } from './runbook.ts';

// The Approve / Skip demo: plain page controls that work with or without the 3D room.
export let state = idle;
const heard = [], box = document.getElementById('demo'), text = box.querySelector('p'), act = box.querySelector('.act'), bars = [...box.querySelectorAll('li')];
let timer = 0;
export const onChange = f => heard.push(f);
const code = c => { const e = document.createElement('code'); e.textContent = c; return e; };
const button = (label, a, cls) => { const e = document.createElement('button'); e.type = 'button'; e.className = cls; e.textContent = label; e.onclick = () => { send(a); (act.querySelector('button:enabled') ?? text).focus({ preventScroll: true }); }; return e; };
function show() {
  const s = state, now = code(steps[s.at] ?? ''); box.dataset.status = s.status;
  bars.forEach((b, i) => { b.dataset.state = s.results[i] ?? (i === s.at && s.status !== 'idle' ? s.status : 'todo'); });
  text.replaceChildren(...{ idle: ['Seven commands, one of them risky.'], running: [now, ' is safe, so it passes.'], waiting: [now, ' could delete a file. The gate is locked. Let it through?'], done: [`Finished. You ${s.results[4]} `, code('rm old.log'), '.'] }[s.status]);
  if (s.status === 'waiting') act.replaceChildren(button('Approve', 'approve', 'btn'), button('Skip', 'skip', 'btn line'));
  else { const b = button(s.status === 'running' ? 'Running' : s.results.length ? 'Run it again' : 'Run the sample', 'start', 'btn line'); b.disabled = s.status === 'running'; act.replaceChildren(b); }
}
export function send(a) { state = demo(state, a); clearTimeout(timer); if (state.status === 'running') timer = setTimeout(() => send('tick'), 1500); show(); heard.forEach(f => f(state, a)); }
text.tabIndex = -1; show();
