import * as T from 'three';
import { steps } from './runbook.ts';
import * as demo from './demo.js';

// The control room: every command passes a steel gate, and a risky one is held until you decide.
export const DOOR = -45.2, GATE = -55.5;
const GW = 2.5, GH = 2.35, AMBER = new T.Color('#ff9d3c'), COOL = new T.Color('#cfe0ff'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

export function controlRoom({ scene, many, cube, steel, dark, setup, F, calm, slab, lamp }) {
  let shake = 0, lock = 0, last = 0;
  const wall = new T.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.35, roughness: 0.62 }), heavy = new T.MeshPhysicalMaterial({ color: '#5a5e67', metalness: 0.95, roughness: 0.34, clearcoat: 0.25 }), bolt = new T.MeshStandardMaterial({ color: '#b9bec9', metalness: 1, roughness: 0.18 });
  // shell: end of the corridor, side walls and the gate wall, in panels with shadow gaps
  const L = [], z0 = DOOR, zc = (DOOR + GATE) / 2, len = DOOR - GATE;
  L.push([-3.6, 1.75, z0, 5.2, 3.5, 0.18], [3.6, 1.75, z0, 5.2, 3.5, 0.18], [0, 2.95, z0, 2, 1.1, 0.18]);
  for (const x of [-1, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) L.push([x * 4.6, 0.58 + j * 1.17, z0 - 0.75 - i * 1.48, 0.12, 1.14, 1.45]);
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) L.push([x * (GW / 2 + 0.92 + i * 1.18), 0.58 + j * 1.17, GATE - 0.2, 1.15, 1.14, 0.12]);
  L.push([0, 3.05, GATE - 0.2, GW + 0.64, 0.9, 0.12]); many(cube, wall, L);
  // gate frame, deep reveal and the lit passage behind it
  many(cube, heavy, [[-GW / 2 - 0.16, GH / 2 + 0.1, GATE, 0.32, GH + 0.2, 0.5], [GW / 2 + 0.16, GH / 2 + 0.1, GATE, 0.32, GH + 0.2, 0.5], [0, GH + 0.16, GATE, GW + 0.64, 0.3, 0.5], [0, 0.05, GATE, GW + 0.64, 0.1, 0.55]]);
  many(cube, wall, [[-GW / 2 - 0.05, GH / 2, GATE - 3, 0.1, GH, 5.5], [GW / 2 + 0.05, GH / 2, GATE - 3, 0.1, GH, 5.5], [0, GH + 0.05, GATE - 3, GW, 0.1, 5.5]]);
  const inside = new T.MeshBasicMaterial({ color: '#dfe8ff' }), ribs = []; for (let i = 0; i < 5; i++) { const z = GATE - 0.9 - i * 1.05; ribs.push([-GW / 2 + 0.03, GH / 2, z, 0.03, GH - 0.1, 0.04], [GW / 2 - 0.03, GH / 2, z, 0.03, GH - 0.1, 0.04], [0, GH - 0.03, z, GW - 0.1, 0.03, 0.04]); } many(cube, inside, ribs);

  // status light set into the frame
  const signal = new T.MeshBasicMaterial({ color: COOL.clone() }); many(cube, signal, [[-GW / 2 - 0.16, GH / 2, GATE + 0.255, 0.035, GH - 0.2, 0.01], [GW / 2 + 0.16, GH / 2, GATE + 0.255, 0.035, GH - 0.2, 0.01], [0, GH + 0.16, GATE + 0.255, GW - 0.1, 0.035, 0.01]]);
  // two steel leaves with ribs, and six bolts that shoot across the seam
  const leaf = side => { const g = new T.Group(), w = GW / 2, add = (m, a, b, c, x, y, z) => { const o = new T.Mesh(cube, m); o.scale.set(a, b, c); o.position.set(x, y, z); g.add(o); };
    add(heavy, w, GH, 0.16, side * w / 2, GH / 2, 0); for (let i = 0; i < 5; i++) add(steel, w - 0.16, 0.05, 0.05, side * (w / 2 + 0.02), 0.3 + i * 0.44, 0.1); add(steel, 0.09, GH, 0.24, side * 0.05, GH / 2, 0); for (let i = 0; i < 2; i++) add(dark, 0.05, GH - 0.3, 0.03, side * (0.42 + i * 0.44), GH / 2, 0.085); scene.add(g); return g; };
  const leaves = [leaf(-1), leaf(1)], cyl = new T.CylinderGeometry(0.055, 0.055, 0.62, 20); cyl.rotateZ(Math.PI / 2);
  const bolts = [0.42, 1.18, 1.94].map(y => { const b = new T.Mesh(cyl, bolt), h = new T.Mesh(cube, steel); h.scale.set(0.34, 0.2, 0.16); b.position.set(0, y, 0.2); scene.add(b, h); return { b, h, y }; });
  // corridor doors that let you in
  const glass = new T.MeshPhysicalMaterial({ color: '#2b3040', metalness: 0.6, roughness: 0.22, clearcoat: 1 }), ins = [-1, 1].map(k => { const d = new T.Mesh(cube, glass); d.scale.set(1, 2.4, 0.05); d.position.set(k * 0.5, 1.2, z0); scene.add(d); return d; });
  many(cube, signal, [[-1.02, 1.2, z0 + 0.1, 0.02, 2.4, 0.01], [1.02, 1.2, z0 + 0.1, 0.02, 2.4, 0.01], [0, 2.41, z0 + 0.1, 2.06, 0.02, 0.01]]);
  // the track the commands ride on
  many(cube, steel, [[-0.86, 0.09, zc - 0.6, 0.06, 0.18, len - 2.4], [0.86, 0.09, zc - 0.6, 0.06, 0.18, len - 2.4]]); many(cube, signal, [[-0.82, 0.185, zc - 0.6, 0.012, 0.012, len - 2.4], [0.82, 0.185, zc - 0.6, 0.012, 0.012, len - 2.4]]);
  // operator desks to each side
  const desk = [], mon = []; for (const x of [-1, 1]) for (let i = 0; i < 2; i++) { const z = z0 - 5.4 - i * 2.2; desk.push([x * 3.35, 0.74, z, 1.5, 0.05, 0.8], [x * 3.35, 0.36, z, 1.4, 0.7, 0.5]); for (const k of [-1, 1]) { desk.push([x * 3.35 + k * 0.36, 1.08, z - 0.2, 0.66, 0.4, 0.03]); mon.push([x * 3.35 + k * 0.36, 1.08, z - 0.183, 0.62, 0.36, 0.004]); } } many(cube, dark, desk); many(cube, new T.MeshBasicMaterial({ color: '#141b2b' }), mon);

  // one steel-edged glass plate per command
  const plateG = slab(1.9, 0.44, 0.05, 0.05, 0.01), faceG = new T.PlaneGeometry(1.84, 0.4);
  const plates = steps.map((cmd, i) => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 224; const tex = setup(new T.CanvasTexture(cv)), g = new T.Group(), body = new T.Mesh(plateG, new T.MeshPhysicalMaterial({ color: '#343944', metalness: 0.8, roughness: 0.28, transparent: true })), ink = new T.Mesh(faceG, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); ink.position.z = 0.028; g.add(body, ink); scene.add(g);
    const paint = (mark, hot) => { const x = cv.getContext('2d'); x.clearRect(0, 0, 1024, 224); x.fillStyle = hot ? '#3a2208' : '#10141d'; x.fillRect(0, 0, 1024, 224); x.textBaseline = 'middle'; let z = 84; x.font = `500 ${z}px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`; const w = x.measureText(cmd).width; if (w > 800) { z *= 800 / w; x.font = `500 ${z}px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`; } x.fillStyle = hot ? '#ffc98f' : '#f0f4ff'; x.fillText(cmd, 52, mark ? 88 : 114); if (mark) { x.font = `500 40px ${F}`; x.fillStyle = hot ? '#ffb469' : '#9fb0d0'; x.fillText(mark, 54, 176); } tex.needsUpdate = true; };
    paint(''); return { g, body, ink, paint, p: new T.Vector3(0, 0.3, GATE + 4 + i), rx: -1, a: 0 };
  });

  // the page owns the demo; the room only acts it out
  let s = demo.state; const paint = () => plates.forEach((p, i) => p.paint(s.results[i] === 'skipped' ? 'Skipped' : i === s.at && s.status === 'waiting' ? 'Waiting for you' : '', i === 4 && (s.status === 'waiting' && s.at === 4 || s.results[4] === 'skipped')));
  demo.onChange((next, action) => { s = next; if (action === 'start') plates.forEach((p, i) => { p.p.set(0, 0.32, GATE + 5 + i); p.a = 0; }); paint(); }); paint();

  let gate = 0.15, armed = false;
  return {
    get state() { return s; },
    update(t, near, enter, narrow, leave) {
      const dt = Math.min(0.05, t - last || 0.016); last = t; if (near > 0.985 && !leave && !armed) { armed = true; if (s.status === 'idle') demo.send('start'); }
      // walking on without deciding counts as Skip: nothing risky runs unasked
      if (leave > 0.02 && s.status === 'waiting') demo.send('skip'); const k = calm ? 1 : 1 - Math.exp(-dt * 4.2), held = s.status === 'waiting', want = held ? 0 : s.status === 'idle' && !leave ? 0.2 : 1;
      ins.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (0.5 + smooth(enter) * 0.98); });
      const was = gate; gate += (want - gate) * (calm ? 1 : 1 - Math.exp(-dt * (held ? 13 : 3.2))); if (held && was > 0.06 && gate <= 0.06 && !calm) shake = 1; shake *= Math.exp(-dt * 7);
      lock += ((held && gate < 0.05 ? 1 : 0) - lock) * (calm ? 1 : 1 - Math.exp(-dt * 11));
      leaves[0].position.set(-gate * (GW / 2 - 0.1), 0.05, GATE); leaves[1].position.set(gate * (GW / 2 - 0.1), 0.05, GATE);
      bolts.forEach(({ b, h, y }, i) => { const e = gate * (GW / 2 - 0.1), l = clamp(lock * 1.5 - i * 0.2); b.position.set(-e - 0.3 + l * 0.3, y, GATE + 0.17); h.position.set(-e - 0.34, y, GATE + 0.17); b.visible = h.visible = gate < 0.45; });
      const pulse = held && !calm ? 0.82 + 0.18 * Math.sin(t * 3) : 1; signal.color.lerp(held ? AMBER : COOL, k); lamp.color.lerp(held ? AMBER : COOL, k); lamp.position.set(0, 2.5, GATE + 2.4); lamp.intensity = near * (held ? 26 : 13) * pulse;
      plates.forEach((p, i) => { const r = s.results[i], d = i - s.at; let x = 0, y = 0.34, z = GATE + 1.9 + d * 0.86, rx = -0.95, a = d > (narrow ? 1 : 2) ? 0 : 1 - d * 0.2;
        if (s.status === 'idle') { z = GATE + 2.8 + i * 0.86; a = i > 2 ? 0 : 1 - i * 0.2; }
        else if (r === 'skipped') { x = narrow ? 1.05 : 1.3; y = 0.5; z = GATE + 1.6; rx = -0.35; a = narrow ? 0.85 : 1; }
        else if (r) { y = 1.25; z = GATE - 4.6; rx = 0; a = 0; }
        else if (d === 0) { y = 1.3; z = GATE + (held ? 1.35 : 0.9); rx = -0.04; a = 1; }
        const q = calm ? 1 : 1 - Math.exp(-dt * (r ? 2.6 : 4)); p.p.x += (x - p.p.x) * q; p.p.y += (y - p.p.y) * q; p.p.z += (z - p.p.z) * q; p.rx += (rx - p.rx) * q; const go = r && r !== 'skipped' ? clamp((p.p.z - GATE + 4) / 2.5) : a; p.a += (go - p.a) * (calm ? 1 : q * 1.6);
        p.g.position.copy(p.p); p.g.rotation.x = p.rx; p.g.rotation.y = r === 'skipped' ? -0.35 : 0; p.g.scale.setScalar(r === 'skipped' ? 0.55 : 1); p.body.material.opacity = p.ink.material.opacity = clamp(p.a); p.g.visible = p.a > 0.01 && near > 0.02; });
      return shake * Math.sin(t * 60) * 0.018;
    },
  };
}
