import './style.css';
import * as demo from './demo.js';
import * as desk from './desk.js';
import './board.js';
import './resume.js';

const root = document.documentElement, view = new URLSearchParams(location.search).get('view');
const topOf = id => document.getElementById(id).getBoundingClientRect().top + scrollY;
// in 3D, how many screens into a section its room is fully in view
const deep = { puthumai: 0.2, inside: 0.5, farm: 1.3, runbook: 1.85, campusos: 1.85, noticeboard: 1.45, contact: 1.35 };
const place = id => topOf(id) + (root.classList.contains('on3d') ? innerHeight * (deep[id] ?? 0) : 0);
let moved = false; for (const e of ['wheel', 'touchmove', 'click', 'keydown']) addEventListener(e, () => { moved = true; }, { passive: true, capture: true });

/** False when WebGL is missing, or would be drawn by the processor instead of a graphics chip. */
function hasGpu() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: view !== '3d' });
  const info = gl?.getExtension('WEBGL_debug_renderer_info'), chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl && (view === '3d' || !/swiftshader|llvmpipe|software|basic render/i.test(chip));
}
const sections = [...document.querySelectorAll('section[id]')];
function flat() { // same content, same place, no 3D
  if (!root.classList.contains('on3d')) return;
  const here = sections.findLast(s => s.getBoundingClientRect().top <= innerHeight / 2)?.id ?? 'top';
  root.classList.remove('on3d');
  document.querySelectorAll('.copy').forEach(c => c.removeAttribute('style')); if (here !== 'top') scrollTo({ top: place(here), behavior: 'instant' }); autoStart();
}
function autoStart() {
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (demo.state.status === 'idle') demo.send('start'); } }, { threshold: 0.9 }); io.observe(document.getElementById('demo'));
  const io2 = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io2.disconnect(); if (desk.state.q < 0) desk.pick(0); } }, { threshold: 0.9 }); io2.observe(document.getElementById('desk'));
}
addEventListener('flat', flat);
const toHash = behavior => { const id = location.hash.slice(1); if (id && document.getElementById(id)) scrollTo({ top: place(id), behavior }); };
if (!root.classList.contains('on3d')) autoStart();
else if (!hasGpu()) flat();
else import('./scene.js').then(() => { if (!moved) toHash('instant'); }).catch(e => { console.warn('3D could not start, showing the still page.', e); flat(); });

const menu = document.querySelector('header details');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!menu.contains(e.target) || a) menu.open = false;
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); const id = a.getAttribute('href').slice(1); history.pushState(null, '', `#${id}`); scrollTo({ top: id === 'top' ? 0 : place(id), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  const h = document.getElementById(id).querySelector('h1,h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
});
// farm views: in 3D they are stops along the scroll, on the still page they change the picture
const plots = [...document.querySelectorAll('#farm li')], shot = document.querySelector('#farm .shot');
document.getElementById('farm').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.step;
  if (root.classList.contains('on3d')) return scrollTo({ top: place('farm') + innerHeight * 0.75 * n + innerHeight * 0.25, behavior: 'smooth' });
  plots.forEach((p, i) => p.classList.toggle('on', i === n)); shot.src = `/shots/farm-${n}.webp`;
});
plots[0].classList.add('on');
addEventListener('popstate', () => (location.hash ? toHash('instant') : scrollTo(0, 0)));
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
