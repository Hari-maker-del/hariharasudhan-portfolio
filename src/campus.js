import * as T from 'three';
import { done, questions, services } from './requests.js';
import * as desk from './desk.js';

// The help desk: a question lands on the counter, the right cabinet opens, and a ticket travels along the lit rail.
export const CDOOR = -61.3, COUNTER = -69;
const END = -72.6, TOP = 1.02, RAIL = 0.27, BACK = -1.85, CW = 0.9;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

export function campusRoom({ scene, setup, F, calm, slab, aniso }) {
  const g = new T.Group(), hall = new T.Group(), cube = new T.BoxGeometry(1, 1, 1), O = new T.Object3D(); g.position.z = COUNTER; scene.add(g, hall);
  const many = (to, geo, m, list) => { const o = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(0, ry, 0); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }); o.frustumCulled = false; to.add(o); return o; };
  const std = (color, roughness, metalness = 0, more) => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...more });
  const plaster = std('#1b2624', 0.9), rib = std('#16302e', 0.6, 0.1), stone = std('#d3d8d6', 0.34, 0, { clearcoat: 0.5, clearcoatRoughness: 0.3 }), flute = std('#1a3a37', 0.5), ink = std('#12201f', 0.6), trim = std('#8d989c', 0.3, 0.9), leaf = std('#17413d', 0.62);
  const glow = new T.MeshBasicMaterial({ color: '#d9fff8' }), lamp = new T.MeshBasicMaterial({ color: '#ffffff' }), depth = CDOOR - END, mid = (CDOOR + END) / 2;
  // ---- the hall: ribbed side walls, plaster back wall, long ceiling lights
  many(hall, cube, plaster, [[-3.9, 1.75, CDOOR, 5.3, 3.5, 0.2], [3.9, 1.75, CDOOR, 5.3, 3.5, 0.2], [0, 2.95, CDOOR, 2.7, 1.1, 0.2], [0, 1.75, END, 9.4, 3.5, 0.2], [-4.7, 1.75, mid, 0.1, 3.5, depth], [4.7, 1.75, (CDOOR - 64.05) / 2, 0.1, 3.5, CDOOR + 64.05], [4.7, 1.75, (END - 66.35) / 2, 0.1, 3.5, -66.35 - END], [4.7, 2.97, -65.2, 0.1, 1.06, 2.3]]);
  const ribs = []; for (const x of [-4.62, 4.62]) for (let z = CDOOR - 0.3; z > END; z -= 0.24) { const door = x > 0 && Math.abs(z + 65.2) < 1.2; ribs.push([x, door ? 2.97 : 1.75, z, 0.1, door ? 1.06 : 3.5, 0.13]); } for (let x = -4.5; x < 4.55; x += 0.24) ribs.push([x, 1.75, END + 0.13, 0.13, 3.5, 0.08]); many(hall, cube, rib, ribs);
  many(hall, cube, lamp, [-2.6, 0, 2.6].map(x => [x, 3.4, mid, 0.09, 0.03, depth - 1])); many(hall, cube, ink, [-2.6, 0, 2.6].map(x => [x, 3.45, mid, 0.17, 0.09, depth - 0.9]));
  many(hall, cube, new T.MeshBasicMaterial({ color: '#ffdcae' }), [[4.6, 1.22, -64.05, 0.12, 2.44, 0.025], [4.6, 1.22, -66.35, 0.12, 2.44, 0.025], [4.6, 2.45, -65.2, 0.12, 0.025, 2.32]]);
  // ---- the counter: fluted front, stone top, light under the lip
  const LEN = 4.6, half = new T.CylinderGeometry(1, 1, 1, 14, 1, false, -Math.PI / 2, Math.PI); many(g, half, flute, Array.from({ length: 66 }, (_, i) => [(i - 32.5) * LEN / 66, 0.5, 0.33, LEN / 134, 0.88, LEN / 134])); many(g, cube, flute, [[0, 0.5, 0, LEN, 0.88, 0.66]]);
  const top = new T.Mesh(slab(LEN + 0.16, 0.94, 0.06, 0.07, 0.014), stone); top.rotation.x = -Math.PI / 2; top.position.set(0, TOP - 0.035, 0); g.add(top); many(g, cube, ink, [[0, 0.04, 0, LEN - 0.1, 0.08, 0.6]]); many(g, cube, glow, [[0, 0.935, 0.375, LEN, 0.012, 0.03]]);
  many(g, cube, ink, [[0, 2.98, 0.1, 3.6, 0.05, 0.07], [-1.5, 3.4, 0.1, 0.008, 0.84, 0.008], [1.5, 3.4, 0.1, 0.008, 0.84, 0.008]]); many(g, cube, lamp, [[0, 2.95, 0.1, 3.56, 0.012, 0.05]]);
  // ---- cabinets: a lit niche behind every door
  const text = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = setup(new T.CanvasTexture(c)); draw(x); t.needsUpdate = true; return { c, x, t }; };
  const plate = (w, h, map, more) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, ...more }));
  { const w = text(256, 256, x => { const k = x.createRadialGradient(128, 128, 10, 128, 128, 128); k.addColorStop(0, '#7fe6d6b0'); k.addColorStop(0.55, '#4fb8aa38'); k.addColorStop(1, '#4fb8aa00'); x.fillStyle = k; x.fillRect(0, 0, 256, 256); }), p = plate(8.4, 3.6, w.t, { blending: T.AdditiveBlending, opacity: 0.55 }); p.position.set(0, 1.95, BACK - 0.5); g.add(p); }
  const SP = 0.98, CY = 1.86, CH = 1.5, at = i => (i - 2) * SP, frame = [], rows = [];
  many(g, cube, ink, [[0, CY, BACK - 0.41, SP * 5 + 0.1, CH + 0.1, 0.04]]); for (let i = 0; i <= 5; i++) frame.push([(i - 2.5) * SP, CY, BACK - 0.2, 0.07, CH + 0.12, 0.44]); for (const y of [CY - CH / 2, CY + CH / 2]) frame.push([0, y, BACK - 0.2, SP * 5 + 0.07, 0.06, 0.44]); many(g, cube, rib, frame); many(g, cube, rib, [[0, 0.55, BACK - 0.2, SP * 5 + 0.07, 1.1, 0.44]]);
  const cabs = services.map((n, i) => {
    const light = new T.MeshBasicMaterial({ color: '#000' }), hinge = new T.Group(), x = at(i); many(g, cube, light, [[x, CY, BACK - 0.39, SP - 0.09, CH - 0.06, 0.01]]);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 13; k++) { const h = 0.24 + ((k * 7 + r * 3 + i * 5) % 5) * 0.022; rows.push([x - 0.37 + k * 0.057, CY - CH / 2 + 0.06 + r * 0.48 + h / 2, BACK - 0.27, 0.036, h, 0.2]); }
    for (let r = 1; r < 3; r++) frame.push(0); many(g, cube, rib, [1, 2].map(r => [x, CY - CH / 2 + 0.03 + r * 0.48, BACK - 0.24, SP - 0.08, 0.02, 0.28]));
    const door = new T.Mesh(slab(SP - 0.09, CH - 0.08, 0.02, 0.035, 0.006), leaf); door.position.set((SP - 0.09) / 2, 0, 0); hinge.position.set(x - (SP - 0.09) / 2, CY, BACK + 0.03); hinge.add(door);
    const sign = text(768, 160, c => { c.font = `600 112px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e9fffb'; c.fillText(n, 384, 84, 740); }), s = plate(0.86, 0.179, sign.t); s.position.set((SP - 0.09) / 2, 0.46, 0.024); hinge.add(s);
    const pull = new T.Mesh(cube, trim); pull.scale.set(0.014, 0.34, 0.03); pull.position.set(SP - 0.17, -0.05, 0.035); hinge.add(pull); g.add(hinge); return { hinge, light, s, o: 0 };
  }); many(g, cube, std('#c9d3d0', 0.7), rows);
  many(g, cube, glow, [[0, CY + CH / 2 + 0.05, BACK + 0.03, SP * 5, 0.012, 0.012]]);
  // ---- rail with one stop per stage
  const rail = new T.Mesh(cube, new T.MeshBasicMaterial({ color: '#9db0ac' })), run = new T.Mesh(cube, new T.MeshBasicMaterial({ color: '#0b8f82' })); rail.scale.set(3.6, 0.006, 0.018); rail.position.set(0, TOP + 0.004, RAIL); run.position.set(0, TOP + 0.007, RAIL); g.add(rail, run);
  const puck = new T.CylinderGeometry(0.05, 0.05, 0.014, 32), stops = Array.from({ length: 4 }, () => { const m = new T.MeshBasicMaterial({ color: '#9db0ac' }), p = new T.Mesh(puck, m), l = text(512, 112, () => {}), s = plate(0.8, 0.175, l.t); s.rotation.x = -0.62; p.add(new T.Object3D()); g.add(p, s); return { p, m, l, s }; });
  const RX = 1.62, spot = (k, n) => lerp(-RX, RX, n > 1 ? k / (n - 1) : 0);
  // ---- the question and the ticket
  const card = (w, h, color) => { const o = new T.Group(), b = new T.Mesh(slab(w, h, 0.03, 0.022, 0.005), new T.MeshBasicMaterial({ color, transparent: true })), l = text(1024, Math.round(1024 * h / w), () => {}), s = plate(w, h, l.t); s.position.z = 0.0125; o.add(b, s); g.add(o); return { o, b, l, s, p: new T.Vector3(0, 3, 0.2), r: 0, k: 1, a: 0 }; };
  const ask = card(2.1, 0.46, '#d9fff8'), pass = card(0.92, 0.59, '#f3f7f6');
  const fit = (x, s, size, weight, max, fam = F) => { x.font = `${weight} ${size}px ${fam}`; const w = x.measureText(s).width; if (w > max) x.font = `${weight} ${size * max / w}px ${fam}`; };
  const paint = s => {
    if (s.q < 0) return; const q = questions[s.q], n = q.stages.length; let { x, t, c } = ask.l; x.clearRect(0, 0, c.width, c.height); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#0a1d1b'; fit(x, q.text, 64, 500, 920, q.lang ? "'Anek Tamil'" : F); x.fillText(q.text, 512, c.height / 2 + 4); t.needsUpdate = true;
    ({ x, t, c } = pass.l); x.clearRect(0, 0, c.width, c.height); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#0d5d58'; x.fillRect(0, 0, 0, 0); x.fillStyle = '#10201f'; fit(x, q.ticket, 100, 600, 880); x.fillText(q.ticket, 72, 170); x.fillStyle = '#4a5f5d'; fit(x, q.to, 68, 450, 880); x.fillText(q.to, 72, 280); x.fillStyle = '#c9d6d3'; x.fillRect(72, 368, 880, 4); if (s.at > 1) { x.fillStyle = '#0a6f68'; x.beginPath(); x.arc(94, 490, 22, 0, 7); x.fill(); fit(x, q.stages[s.at - 2], 76, 600, 760); x.fillText(q.stages[s.at - 2], 140, 494); } t.needsUpdate = true;
    stops.forEach((o, i) => { o.p.visible = o.s.visible = i < n; if (i >= n) return; o.p.position.set(spot(i, n), TOP + 0.008, RAIL); o.s.position.set(spot(i, n), TOP - 0.115, 0.505); const { x, t } = o.l; x.clearRect(0, 0, 512, 112); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s.at - 2 >= i ? '#a9fff0' : '#d5e0dd'; x.font = `500 66px ${F}`; x.fillText(q.stages[i], 256, 58); t.needsUpdate = true; o.s.rotation.x = 0; });
  };
  let s = desk.state; const begin = n => { if (n.at === 0) { ask.p.set(0, 2.5, 1.5); ask.a = 0; ask.k = 1; pass.a = 0; } s = n; paint(s); }; desk.onChange(begin); if (s.q < 0) paint({ q: 0, at: -1 }); else paint(s);

  let last = 0, armed = false, bar = 0; const v = new T.Vector3(), dim = new T.Color('#9db0ac'), lit = new T.Color('#d9fff8'), teal = new T.Color('#0b8f82'), warm = new T.Color('#fff3dc');
  return {
    finished: () => done(s),
    hush(on) { stops.forEach(o => { o.s.material.opacity = on ? 0 : 1; }); },
    update(t, seen, inn, narrow) {
      const dt = Math.min(0.05, t - last || 0.016); last = t; g.visible = hall.visible = seen > 0; if (!g.visible) return; const e = r => (calm ? 1 : 1 - Math.exp(-dt * r));
      if (inn > 0.97 && !armed) { armed = true; if (s.q < 0) desk.pick(0); }
      const z = narrow ? 0.62 : 0.74; g.scale.set(z, narrow ? 0.86 : 0.94, narrow ? 0.8 : 0.9); g.position.x = 0; const b = 0.08 + 0.92 * inn; lamp.color.setScalar(1.25 * b); glow.color.copy(lit).multiplyScalar(b);
      const q = s.q < 0 ? null : questions[s.q], n = q ? q.stages.length : 4;
      cabs.forEach((c, i) => { const open = q && q.service === i && s.at >= 1 && s.at < 3; c.o += ((open ? 1 : 0) - c.o) * e(4); c.hinge.rotation.y = -1.75 * smooth(c.o); c.light.color.copy(warm).multiplyScalar(0.12 + 1.1 * smooth(c.o * 1.5)); c.s.material.opacity = (q && s.at >= 1 && q.service !== i ? 0.62 : 1) * b; });
      if (q) {
        const cx = at(q.service), stage = s.at - 2;
        // the question hangs over the counter, then goes into the cabinet that answers it
        if (s.at === 0) v.set(0, TOP + 0.5, 0.3); else v.set(cx, CY - 0.1, BACK + (s.at === 1 && cabs[q.service].o < 0.75 ? 0.75 : -0.22)); ask.p.lerp(v, e(s.at ? 3.4 : 4)); ask.k += ((s.at ? 0.5 : 1) - ask.k) * e(3.4); ask.a += ((s.at < 2 && ask.p.z > BACK - 0.1 ? 1 : 0) - ask.a) * e(6);
        if (stage < 0) { pass.p.set(cx, CY - 0.1, BACK - 0.1); pass.k = 0.6; } else { v.set(spot(stage, n), TOP + 0.36, RAIL - 0.03); pass.p.lerp(v, e(3)); pass.k += (1 - pass.k) * e(3); } pass.a += ((stage >= 0 ? 1 : 0) - pass.a) * e(6);
        bar += ((stage < 0 ? 0 : n > 1 ? stage / (n - 1) : 1) - bar) * e(3); stops.forEach((o, i) => o.m.color.lerp(stage >= i ? teal : dim, e(4)));
      }
      run.scale.set(Math.max(0.001, 2 * RX * bar), 0.007, 0.022); run.position.x = -RX + RX * bar; rail.scale.x = 2 * RX;
      for (const c of [ask, pass]) { c.o.position.copy(c.p); if (!calm) c.o.position.y += Math.sin(t * 1.3 + (c === ask ? 0 : 2)) * 0.008; c.o.scale.set(c.k * (narrow ? 1.28 : 1.1), c.k, 1); c.o.rotation.x = -0.05; c.b.material.opacity = c.s.material.opacity = c.a * b; c.o.visible = c.a > 0.01; }
    },
  };
}
