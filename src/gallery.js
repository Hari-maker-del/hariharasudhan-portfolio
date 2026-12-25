import * as T from 'three';
import { notices } from './notices.js';
import * as board from './board.js';

// The gallery beside the help desk: framed notices hang on cables around the real app. Choosing a kind brings those forward.
export const DOORZ = -65.2, WALLX = 4.8, HANG = -8.5;
const DEEP = 10.2, WIDE = 7.8, HIGH = 3.9;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

export function gallery({ scene, setup, F, calm, slab }) {
  // inside the group you look along -z; in the building that is towards +x
  const g = new T.Group(), art = new T.Group(), cube = new T.BoxGeometry(1, 1, 1), O = new T.Object3D(); g.position.set(WALLX, 0, DOORZ); g.rotation.y = -Math.PI / 2; g.add(art); scene.add(g);
  const many = (to, geo, m, list) => { const o = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, sx, sy, sz, rx = 0], i) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(rx, 0, 0); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }); o.frustumCulled = false; to.add(o); return o; };
  const std = (color, roughness, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness }), side = std('#3b322b', 0.9), oak = std('#4b3322', 0.5), black = std('#14110f', 0.5, 0.4), frameM = std('#1c1815', 0.35, 0.5), brass = std('#a98a55', 0.3, 0.9), lamp = new T.MeshBasicMaterial({ color: '#ffe9c9' });
  const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return setup(new T.CanvasTexture(c)); };
  const glows = []; const basic = (map, more) => { const m = new T.MeshBasicMaterial({ map, ...more }); glows.push(m); return m; };
  // where each frame hangs: two either side of the screen, three below
  const W = 0.92, H = 1.04, spots = [[-2.06, 2.24], [-2.06, 1.0], [-1.02, 0.78], [0, 0.78], [1.02, 0.78], [2.06, 1.0], [2.06, 2.24]];
  // ---- room: warm plaster, an oak dado and a wall washed by spotlights
  many(g, cube, side, [[-WIDE / 2, HIGH / 2, -DEEP / 2, 0.12, HIGH, DEEP], [WIDE / 2, HIGH / 2, -DEEP / 2, 0.12, HIGH, DEEP], [-WIDE / 4 - 0.55, HIGH / 2, -0.05, WIDE / 2 - 1.1, HIGH, 0.1], [WIDE / 4 + 0.55, HIGH / 2, -0.05, WIDE / 2 - 1.1, HIGH, 0.1], [0, HIGH / 2 + 1.22, -0.05, 2.3, HIGH - 2.44, 0.1]]);
  const ceil = []; for (let i = 0; i < 12; i++) ceil.push([0, HIGH - 0.09, -0.6 - i * 0.84, WIDE, 0.18, 0.1]); many(g, cube, oak, ceil); many(g, cube, black, [[0, HIGH + 0.04, -DEEP / 2, WIDE, 0.04, DEEP]]);
  const wash = paint(1024, 512, x => { x.fillStyle = '#3a2d23'; x.fillRect(0, 0, 1024, 512); const px = X => (X / WIDE + 0.5) * 1024, py = Y => (1 - Y / HIGH) * 512; x.globalCompositeOperation = 'lighter'; for (const X of [-2, -1, 0, 1, 2]) { x.save(); x.translate(px(X), py(3.3)); x.scale(1, 2.3); const k = x.createRadialGradient(0, 14, 4, 0, 40, 118); k.addColorStop(0, 'rgba(255,214,160,.42)'); k.addColorStop(0.5, 'rgba(220,160,104,.16)'); k.addColorStop(1, 'rgba(200,140,90,0)'); x.fillStyle = k; x.fillRect(-140, -60, 280, 260); x.restore(); } });
  const end = new T.Mesh(new T.PlaneGeometry(WIDE, HIGH), basic(wash)); end.position.set(0, HIGH / 2, -DEEP + 0.07); g.add(end); many(g, cube, oak, [[0, 0.09, -DEEP + 0.1, WIDE, 0.18, 0.05]]);
  // picture rail, spotlights and a bench
  many(g, cube, black, [[0, 3.42, HANG + 1.5, 5.6, 0.05, 0.05]]); const can = new T.CylinderGeometry(0.055, 0.055, 0.2, 20); many(g, can, black, [-2, -1, 0, 1, 2].map(x => [x, 3.3, HANG + 1.46, 1, 1, 1, 0.75])); many(g, new T.CircleGeometry(0.045, 20), lamp, [-2, -1, 0, 1, 2].map(x => [x, 3.226, HANG + 1.391, 1, 1, 1, Math.PI / 2 + 0.75 - Math.PI]));
  many(g, cube, oak, [[0, 0.44, HANG + 2.5, 1.9, 0.07, 0.44]]); many(g, cube, black, [[-0.8, 0.2, HANG + 2.5, 0.05, 0.42, 0.38], [0.8, 0.2, HANG + 2.5, 0.05, 0.42, 0.38]]);
  // ---- the notices
  const wrap = (x, s, w) => { const out = []; let l = ''; for (const t of s.split(' ')) { if (l && x.measureText(`${l} ${t}`).width > w) { out.push(l); l = t; } else l = l ? `${l} ${t}` : t; } return [...out, l]; };
  const frameG = slab(W + 0.1, H + 0.1, 0.012, 0.05, 0.006), paper = new T.PlaneGeometry(W, H), wire = new T.LineBasicMaterial({ color: '#8d7c66', transparent: true, opacity: 0.5 });
  const frames = notices.map((n, i) => {
    const map = paint(736, 832, x => { x.fillStyle = '#f4eee2'; x.fillRect(0, 0, 736, 832); x.fillStyle = '#6d4a14'; x.font = `600 44px ${F}`; x.fillText(n.kind, 60, 104); if (n.pinned) { x.textAlign = 'right'; x.fillText('Pinned', 676, 104); x.textAlign = 'left'; }
      x.fillStyle = '#1d1712'; x.fillRect(60, 138, 616, 4); x.font = `600 80px ${F}`; let y = 244; for (const l of wrap(x, n.title, 630)) { x.fillText(l, 58, y); y += 88; } x.fillStyle = '#4c4238'; x.font = `450 45px ${F}`; y += 8; for (const l of wrap(x, n.body, 620)) { x.fillText(l, 60, y); y += 60; } x.fillStyle = '#6d4a14'; x.font = `600 44px ${F}`; x.fillText(n.who, 60, 770); });
    const o = new T.Group(), f = new T.Mesh(frameG, frameM), m = new T.MeshBasicMaterial({ map }), p = new T.Mesh(paper, m); p.position.z = 0.027; o.add(f, p); if (n.pinned) { const pin = new T.Mesh(new T.SphereGeometry(0.022, 16, 12), brass); pin.position.set(0, H / 2 - 0.035, 0.04); o.add(pin); }
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); const cable = new T.LineSegments(wg, wire); cable.frustumCulled = false; art.add(o, cable); const [X, Y] = spots[i]; o.position.set(X, Y, HANG); return { o, m, cable, x: X, y: Y, on: 1, kind: n.kind };
  });
  let last = 0, armed = 0;
  return {
    frames,
    /** seen: whether to draw at all, inn: how far in, screen: the panel with the real app */
    update(t, seen, inn, narrow, screen) {
      const dt = Math.min(0.05, t - last || 0.016), e = r => (calm ? 1 : 1 - Math.exp(-dt * r)); last = t; g.visible = seen; if (!seen) return;
      if (inn > 0.97 && !board.touched && (armed += dt) > 1.6) board.pick('Examination');
      art.scale.setScalar(narrow ? 0.56 : 0.86); art.position.set(0, narrow ? 0.75 : 0.27, HANG * (narrow ? 0.44 : 0.14)); const b = 0.05 + 0.95 * inn; glows.forEach(m => m.color.setScalar(b)); lamp.color.set('#ffe9c9').multiplyScalar(1.3 * b);
      const k = board.kind, mine = frames.filter(f => f.kind === k), n = mine.length;
      frames.forEach((f, i) => {
        const pick = k && f.kind === k, j = mine.indexOf(f), X = pick ? (j - (n - 1) / 2) * 1.62 : f.x * (k ? 1.04 : 1), Y = pick ? (narrow ? 1.75 : 1.62) : f.y, Z = pick ? HANG + 0.95 : HANG - (k ? 0.35 : 0), S = pick ? (n > 1 ? 1.5 : 1.65) : 1, q = e(2.6);
        f.o.position.x += (X - f.o.position.x) * q; f.o.position.y += (Y - f.o.position.y) * q; f.o.position.z += (Z - f.o.position.z) * q; f.o.scale.setScalar(f.o.scale.x + (S - f.o.scale.x) * q); f.on += ((k ? (pick ? 1 : 0.07) : 0.88) - f.on) * q; f.m.color.setRGB(1, 0.985, 0.96).multiplyScalar(f.on * b);
        f.o.rotation.z = calm ? 0 : Math.sin(t * 0.7 + i * 1.7) * 0.004; f.o.rotation.y = calm ? 0 : Math.sin(t * 0.5 + i) * 0.02;
        const p = f.cable.geometry.attributes.position, s = f.o.scale.x, w = W * 0.36 * s, top = f.o.position.y + (H / 2 + 0.04) * s; for (const [a, d] of [[0, -w], [2, w]]) { p.setXYZ(a, f.o.position.x + d, top, f.o.position.z); p.setXYZ(a + 1, f.o.position.x + d, 6, f.o.position.z); } p.needsUpdate = true;
      });
      // the app itself hangs in the middle, stepping back while a notice is being read
      const u = screen.scr.material.uniforms; u.dim.value += ((k ? 0.08 : 1) * b - u.dim.value) * e(3); const s = narrow ? 0.29 : 0.41; screen.scale.setScalar(s); screen.rotation.y = -Math.PI / 2; screen.position.set(WALLX - HANG - 0.05, narrow ? 2.0 : 2.16, DOORZ);
      return smooth(inn);
    },
  };
}
