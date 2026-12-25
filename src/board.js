import { words } from './notices.js';

// Page controls for the notice filter. They work with or without the 3D gallery.
export let kind = '';
export let touched = false;
const heard = [], box = document.getElementById('board'), text = box.querySelector('[role=status]'), picks = [...box.querySelectorAll('button')];
export const onChange = f => heard.push(f);
export function pick(k) { kind = k; touched = true; picks.forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === k)); text.textContent = words(k); heard.forEach(f => f(k)); }
picks.forEach(b => { b.onclick = () => pick(b.dataset.kind); });
