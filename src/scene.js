import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import boxes from './boxes.json';
import tables from './tables.json';
import { farmRoom, TABLE } from './farm.js';
import { campusRoom, COUNTER } from './campus.js';
import { gallery, DOORZ, HANG, WALLX } from './gallery.js';
import { isOpen } from './resume.js';
import { rooftop } from './roof.js';
import { controlRoom, DOOR, GATE } from './room.js';

const W = 4.8, H = 3, stage = document.getElementById('stage');
const forced = new URLSearchParams(location.search).get('view') === '3d';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, weak = matchMedia('(pointer: coarse)').matches;
const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; stage.append(gl.domElement);
const root = document.documentElement, more = document.getElementById('more'), giveUp = () => dispatchEvent(new Event('flat'));
gl.domElement.addEventListener('webglcontextlost', giveUp);
const BG = new T.Color('#07080b'), scene = new T.Scene(); scene.background = BG; scene.fog = new T.Fog(BG, 5, 27);
const cam = new T.PerspectiveCamera(42, 1, 0.05, 60);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = T.MathUtils.lerp;
const ease = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
{ // what the metal reflects: a row of ceiling lights and dark walls
  const s = new T.Scene(); s.background = new T.Color('#0a0c11');
  const box = (w, h, x, y, z, i, c = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  for (let z = -8; z <= 8; z += 4) box(2.2, 0.7, 0, 5, z, 9); box(1, 7, -7, 1, 4, 1.6, '#cfd8ff'); box(1, 7, 7, 1, 4, 1.6, '#cfd8ff');
  const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, 0.03).texture; p.dispose();
}
const round = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
const face = (w, h, r) => { const g = new T.ShapeGeometry(round(w, h, r), 16), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
const slab = (w, h, r, d, b) => { const g = new T.ExtrudeGeometry(round(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 16 }); g.translate(0, 0, -d / 2 + b); return g; };
const bodyG = slab(W + 0.16, H + 0.16, 0.13, 0.13, 0.022), bezelG = face(W + 0.1, H + 0.1, 0.11), screenG = face(W, H, 0.07), glassG = slab(W + 0.16, H + 0.16, 0.13, 0.05, 0.012);
const metal = () => new T.MeshPhysicalMaterial({ color: '#84888f', metalness: 1, roughness: 0.24, clearcoat: 0.3, transparent: true });

const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
const setup = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
const load = n => setup(new T.TextureLoader().load(`/shots/${n}.webp`));

// The lit image, with a soft glare across the glass
const screenMat = (map, glare = 1) => new T.ShaderMaterial({ transparent: true, uniforms: { map: { value: map }, dim: { value: 1 }, a: { value: 1 }, g: { value: glare }, sweep: { value: 0 }, bg: { value: BG } },
  vertexShader: 'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform sampler2D map;uniform float dim,a,g,sweep;uniform vec3 bg;varying vec2 v;varying vec3 n,e;
  void main(){vec4 t=texture2D(map,v);float f=pow(1.-abs(dot(normalize(n),normalize(e))),4.);
  float s=smoothstep(.0,.5,v.x+v.y*.55-sweep)*smoothstep(.75,.5,v.x+v.y*.55-sweep);
  vec3 c=mix(bg,t.rgb*.93,dim)+g*(f*.25+s*.035);gl_FragColor=vec4(c,t.a*a);
  #include <colorspace_fragment>
  }` });


// ------- the hall: real geometry, instanced -------
const Z1 = -9.02, PITCH = 0.82, X = 1.55, TALL = 2.3, bays = [Z1];
const rnd = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296)(77231);
const O = new T.Object3D(), col = new T.Color();
function many(g, m, list) { const o = new T.InstancedMesh(g, m, list.length); list.forEach(([x, y, z, sx, sy, sz, ry = 0, c], i) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(0, ry, 0); O.updateMatrix(); o.setMatrixAt(i, O.matrix); if (c) o.setColorAt(i, col.set(c)); }); o.frustumCulled = false; scene.add(o); return o; }
const cube = new T.BoxGeometry(1, 1, 1), plane = new T.PlaneGeometry(1, 1);
const steel = new T.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.85, roughness: 0.42 }), dark = new T.MeshStandardMaterial({ color: '#0c0d10', metalness: 0.5, roughness: 0.65 });
// Four server fronts: drives, vents, switch, storage
const front = fn => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#2b2e36'; x.fillRect(0, 0, 1024, 256); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffffff2e'); g.addColorStop(0.08, '#ffffff08'); g.addColorStop(0.92, '#00000000'); g.addColorStop(1, '#000000aa'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  fn(x); x.fillStyle = '#3a3d45'; for (const X of [10, 984]) { x.fillRect(X, 20, 30, 216); x.fillStyle = '#08090b'; for (const Y of [50, 206]) { x.beginPath(); x.arc(X + 15, Y, 8, 0, 7); x.fill(); } x.fillStyle = '#3a3d45'; } return setup(new T.CanvasTexture(c)); };
const fronts = [
  x => { for (let i = 0; i < 12; i++) { const X = 62 + i * 75; x.fillStyle = '#0a0b0d'; x.fillRect(X, 24, 70, 208); x.fillStyle = '#474b56'; x.fillRect(X + 5, 30, 60, 196); x.fillStyle = '#0d0e11'; for (let j = 0; j < 6; j++) x.fillRect(X + 13, 46 + j * 17, 44, 8); x.fillStyle = '#565b66'; x.fillRect(X + 13, 168, 44, 12); } },
  x => { x.fillStyle = '#050607'; for (let i = 0; i < 74; i++) for (let j = 0; j < 17; j++) { x.beginPath(); x.arc(64 + i * 12.2 + (j % 2) * 6, 30 + j * 12.4, 4.3, 0, 7); x.fill(); } },
  x => { for (let r = 0; r < 2; r++) for (let i = 0; i < 20; i++) { x.fillStyle = '#4a4e58'; x.fillRect(64 + i * 40, 50 + r * 84, 34, 66); x.fillStyle = '#050607'; x.fillRect(69 + i * 40, 57 + r * 84, 24, 46); } x.fillStyle = '#0a0b0d'; x.fillRect(880, 50, 90, 150); },
  x => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.fillStyle = '#08090b'; x.fillRect(62 + i * 228, 22 + j * 72, 220, 66); x.fillStyle = '#4b4f5a'; x.fillRect(67 + i * 228, 27 + j * 72, 210, 56); x.fillStyle = '#6b707c'; x.fillRect(82 + i * 228, 48 + j * 72, 90, 9); } },
].map(front);
const frames = [], boxesL = [], faces = [[], [], [], []], leds = [];
for (const side of [-1, 1]) for (let n = 0; n < 41; n++) {
  const z = -n * PITCH, x = side * X, ry = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  if (side > 0 && bays.some(b => Math.abs(b - z) < PITCH * 1.4)) continue;
  frames.push([x + side * 0.03, TALL / 2, z - PITCH / 2 + 0.03, 0.1, TALL, 0.05], [x + side * 0.03, TALL / 2, z + PITCH / 2 - 0.03, 0.1, TALL, 0.05], [x + side * 0.03, TALL - 0.05, z, 0.1, 0.1, PITCH], [x + side * 0.03, 0.05, z, 0.1, 0.1, PITCH]);
  boxesL.push([x + side * 0.65, TALL / 2, z, 1, TALL, PITCH]);
  let y = 0.13; while (y < TALL - 0.2) {
    const h = [0.09, 0.13, 0.18, 0.18][(rnd() * 4) | 0], v = h < 0.1 ? 2 : [0, 1, 3, 0][(rnd() * 4) | 0], gap = rnd() < 0.13, dx = 0.045 + rnd() * 0.05;
    if (y + h > TALL - 0.11) break;
    if (!gap) { boxesL.push([x + side * (dx + 0.151), y + h / 2, z, 0.3, h - 0.008, PITCH - 0.13]); faces[v].push([x + side * dx, y + h / 2, z, PITCH - 0.13, h - 0.008, 1, ry]);
      const k = 1 + ((rnd() * 3) | 0); for (let i = 0; i < k; i++) leds.push([x + side * (dx - 0.002), y + h * 0.5 + (rnd() < 0.5 ? h * 0.18 : -h * 0.18), z - side * (PITCH / 2 - 0.105 - i * 0.02), 0.011, 0.011, 1, ry, rnd() < 0.12 ? '#a48fff' : rnd() < 0.5 ? '#dce8ff' : '#8fb4ff']); }
    y += h;
  }
}
many(cube, steel, frames); many(cube, dark, boxesL);
faces.forEach((l, i) => many(plane, new T.MeshStandardMaterial({ map: fronts[i], metalness: 0.55, roughness: 0.5, bumpMap: fronts[i], bumpScale: 1.2 }), l));
const ledMat = new T.MeshBasicMaterial({ toneMapped: false }), time = { value: 0 };
ledMat.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <color_vertex>', '#include <color_vertex>\nfloat id=fract(sin(float(gl_InstanceID)*91.7)*437.5);vColor.rgb*=.45+.9*step(.35,fract(uT*(.15+id*.5)+id*7.));'); };
many(plane, ledMat, leds);

// Overhead: light panels, cable trays and cables
const LEN = 34, MID = -17;
const beams = [], glows = [], trays = [];
for (let z = 0; z > -34; z -= 2.46) { glows.push([0, 2.995, z, 0.34, 0.012, 1.7]); beams.push([0, 3.03, z, 0.44, 0.06, 1.8]); beams.push([0, 3.08, z - 1.23, 7, 0.09, 0.07]); }
for (const s of [-1, 1]) { trays.push([s * 1.72, 2.62, MID, 0.012, 0.09, LEN], [s * 2.12, 2.62, MID, 0.012, 0.09, LEN]); for (let z = 0; z > -34; z -= 0.41) trays.push([s * 1.92, 2.58, z, 0.4, 0.012, 0.03]); }
glows.forEach(g => g.push(0, '#fff')); const tubes = many(cube, new T.MeshBasicMaterial(), glows); many(cube, dark, beams); many(cube, dark, [[-3.6, 1.75, 0.55, 3.9, 3.5, 0.2], [3.6, 1.75, 0.55, 3.9, 3.5, 0.2], [0, 3.35, 0.55, 3.4, 0.5, 0.2]]); many(cube, steel, trays);
const cable = new T.MeshStandardMaterial({ color: '#15171c', roughness: 0.55 }), violet = new T.MeshStandardMaterial({ color: '#5b4aa8', roughness: 0.5 });
for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const p = []; for (let z = 0; z > -35; z -= 1.4) p.push(new T.Vector3(s * (1.77 + i * 0.037) + (rnd() - 0.5) * 0.02, 2.605 + (i % 3) * 0.02 + rnd() * 0.012, z)); scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 90, 0.014, 6), i === 4 ? violet : cable)); }
const ceil = new T.Mesh(new T.PlaneGeometry(12, 100), dark); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.5, -31); scene.add(ceil);

// A bay for each project: three racks wide, with doors that slide apart
const bay = z => {
  const w = PITCH * 3, m = new T.MeshPhysicalMaterial({ color: '#22252b', metalness: 0.9, roughness: 0.3, clearcoat: 0.4 }), doors = [];
  many(cube, steel, [[X + 0.05, TALL - 0.06, z, 0.14, 0.12, w], [X + 0.05, 0.06, z, 0.14, 0.12, w], [X + 0.05, TALL / 2, z - w / 2, 0.14, TALL, 0.07], [X + 0.05, TALL / 2, z + w / 2, 0.14, TALL, 0.07]]);
  many(cube, dark, [[X + 1.55, TALL / 2, z, 0.1, TALL, w], [X + 0.8, TALL, z, 1.5, 0.05, w], [X + 0.8, 0.02, z, 1.5, 0.04, w], [X + 0.8, TALL / 2, z - w / 2, 1.5, TALL, 0.05], [X + 0.8, TALL / 2, z + w / 2, 1.5, TALL, 0.05]]);
  const strip = new T.Mesh(cube, new T.MeshBasicMaterial({ color: '#ffffff' })); strip.scale.set(0.02, 0.02, w - 0.2); strip.position.set(X + 0.16, TALL - 0.14, z); scene.add(strip);
  for (const s of [-1, 1]) { const d = new T.Mesh(cube, m); d.scale.set(0.035, TALL - 0.26, w / 2 - 0.05); d.position.set(X + 0.09, TALL / 2, z + s * w / 4); const h = new T.Mesh(cube, steel); h.scale.set(0.9, 0.22, 0.015); h.position.set(-0.9, 0, -s * 0.44); d.add(h); d.userData = { s, z0: d.position.z, w: w / 2 }; scene.add(d); doors.push(d); }
  return o => { doors.forEach(d => { d.position.z = d.userData.z0 + d.userData.s * o * d.userData.w * 0.94; d.position.x = X + 0.09 - Math.min(1, o * 6) * 0.13; }); strip.material.color.setScalar(0.25 + o * 1.5); };
};
const open = bays.map(bay);

function panel(name) {
  const g = new T.Group(), body = new T.Mesh(bodyG, metal()), bezel = new T.Mesh(bezelG, new T.MeshBasicMaterial({ color: '#050506' })), scr = new T.Mesh(screenG, screenMat(load(name)));
  bezel.position.z = 0.0665; scr.position.z = 0.069; g.add(body, bezel, scr); g.scale.setScalar(0.42); scene.add(g); return Object.assign(g, { scr });
}
// Drawn layers use the project's own page structure and database tables
const F = "'Hanken Grotesk Variable',sans-serif";
function draw(fn) { const c = document.createElement('canvas'); c.width = 1920; c.height = 1200; const x = c.getContext('2d'); fn(x); const t = setup(new T.CanvasTexture(c)); return t; }
const structure = () => draw(x => {
  x.scale(1920 / 1440, 1200 / 900);
  for (const [t, l, y, w, h] of boxes) {
    const big = w * h > 60000, text = /^(h1|p|a|button)$/.test(t);
    if (text) { x.fillStyle = 'rgba(155,134,255,.13)'; x.fillRect(l, y, w, h); }
    x.strokeStyle = text ? 'rgba(190,176,255,.95)' : big ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.42)'; x.lineWidth = text ? 2 : 1.6; x.strokeRect(l + 1, y + 1, w - 2, h - 2);
    if ((t === 'h1' || t === 'header' || t === 'button') && h > 30) { x.fillStyle = '#fff'; x.font = `500 17px ${F}`; x.fillText(t, l + 9, y + 22); }
  }
});
const database = () => draw(x => {
  const names = ['farms', 'fields', 'crops', 'expenses', 'profiles', 'crop_scans', 'recommendations', 'yield_predictions', 'weather_cache', 'farmer_alerts', 'market_prices', 'ai_conversations'];
  names.forEach((n, i) => { const w = 424, h = 352, X = 56 + (i % 4) * 461, Y = 42 + Math.floor(i / 4) * 382;
    x.fillStyle = 'rgba(120,128,170,.24)'; x.beginPath(); x.roundRect(X, Y, w, h, 14); x.fill(); x.strokeStyle = 'rgba(210,215,245,.6)'; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = '#fff'; x.font = `600 35px ${F}`; x.fillText(n, X + 26, Y + 56);
    x.fillStyle = 'rgba(155,134,255,.9)'; x.fillRect(X, Y + 80, w, 2.5);
    x.font = `400 28px ${F}`; tables[n].slice(0, 5).forEach((c, j) => { x.fillStyle = c.endsWith('id') ? '#c3b6ff' : 'rgba(255,255,255,.9)'; x.fillText(c, X + 26, Y + 128 + j * 47); }); });
});

const hero = panel('puthumai'), agent = panel('runbook'), portal = panel('campusos'), poster = panel('noticeboard');
const glass = () => new T.MeshPhysicalMaterial({ color: '#c9cdf5', metalness: 0, roughness: 0.08, transparent: true, opacity: 0, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide });
const edge = () => { const p = round(W + 0.14, H + 0.14, 0.13).getPoints(16).map(q => new T.Vector3(q.x, q.y, 0.028)); return new T.LineLoop(new T.BufferGeometry().setFromPoints(p), new T.LineBasicMaterial({ color: '#d9dcf2', transparent: true, opacity: 0 })); };
const layer = () => { const g = new T.Group(), pane = new T.Mesh(glassG, glass()), ink = new T.Mesh(screenG, screenMat(null, 0.4)); ink.position.z = 0.03; ink.material.depthWrite = false; g.add(pane, ink); g.visible = false; hero.add(g); return Object.assign(g, { pane, ink }); };
const app = layer();
const sheet = new T.Group(); hero.add(sheet); sheet.add(hero.scr); // the interface leaves the frame as a sheet of glass
const sheetPane = new T.Mesh(glassG, glass()); sheetPane.position.z = 0.04; sheet.add(sheetPane); hero.scr.renderOrder = 5;
const edges = [edge(), edge()]; sheet.add(edges[0]); app.add(edges[1]); edges.forEach(e => { e.renderOrder = 6; });
const back = new T.Mesh(screenG, screenMat(null, 0.4)); back.position.z = 0.0675; hero.add(back); back.renderOrder = 1; app.pane.renderOrder = 2; app.ink.renderOrder = 3; sheetPane.renderOrder = 4;
document.fonts.load(`500 30px ${F}`).finally(() => { app.ink.material.uniforms.map.value = structure(); back.material.uniforms.map.value = database(); });



let shown = 0, landed = 0, last = 0, step = 1, slow = 0, seen = 0, ratio = 0;
// ------- the entrance: a kinetic wall of blades, Tamil on one side, English on the other -------
const N = 120, BW = 0.075, WZ = 2.3, WH = 3.44, blades = (() => {
  const g = new T.BoxGeometry(BW - 0.003, WH, 0.012), id = new Float32Array(N).map((_, i) => i); g.setAttribute('aI', new T.InstancedBufferAttribute(id, 1));
  const m = new T.MeshStandardMaterial({ color: '#ffffff', metalness: 0.75, roughness: 0.4 }), u = { A: { value: null }, B: { value: null }, R: { value: null }, uLight: { value: new T.Vector3(-0.6, 0.35, 0.7) }, uGlow: { value: 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aI;varying vec3 vB;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvB=vec3(normal.z>.5?(aI+uv.x)/${N}.:(aI+uv.x)/${N}.,uv.y,normal.z);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D A,B,R;uniform vec3 uLight;uniform float uGlow;varying vec3 vB;float ink;vec3 pic;')
      .replace('#include <color_fragment>', `pic=vB.z>.5?texture2D(A,vB.xy).rgb*vec3(1.,.96,.89):vB.z<-.5?texture2D(B,vB.xy).rgb:vec3(0.);
        if(vB.z<-.5){vec3 q=texture2D(R,vB.xy).rgb*2.-1.;float on=smoothstep(.02,.12,length(q.xy));float lit=.42+1.05*max(0.,dot(normalize(q),normalize(uLight)))+.55*pow(max(0.,dot(normalize(q),normalize(vec3(-uLight.x*1.3,.25,.25)))),3.);pic*=mix(1.,lit,on);}
        ink=clamp(max(pic.r,max(pic.g,pic.b)),0.,1.);float gx=vB.x*${N}.*9.;float grain=mix(fract(sin(floor(gx)*78.2)*43758.5),fract(sin(floor(gx+1.)*78.2)*43758.5),fract(gx));float tone=fract(sin(floor(vB.x*${N}.)*91.3)*437.5);
        diffuseColor.rgb=mix(vec3(.115,.115,.125)*(.8+.32*tone+.12*grain),pic*.55,smoothstep(0.,.25,ink));if(abs(vB.z)<.5)diffuseColor.rgb=vec3(.30,.30,.34);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.5+.08*grain,.62,ink);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pic*uGlow;'); };
  const o = new T.InstancedMesh(g, m, N); o.frustumCulled = false; scene.add(o); return Object.assign(o, { u });
})();
const pic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `/${n}.webp`; });
let me, relief;
const sheetOf = fill => { const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 1566; const x = cv.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, 4096, 1566); return [cv, x]; };
const PX = 4096 / (N * BW), spot = (X, Y) => [2048 + X * PX, (WH - Y) * PX]; // metres on the wall to pixels
function type(x, lines, fam, want, X, Y, align, gap, color) {
  x.textAlign = align; x.fillStyle = color; x.font = `600 200px ${fam}`; const size = 200 * want * PX / Math.max(...lines.map(l => x.measureText(l).width)); x.font = `600 ${size}px ${fam}`;
  const [px, py] = spot(X, Y); lines.forEach((l, i) => x.fillText(l, px, py + size * 0.27 + (i - (lines.length - 1) / 2) * size * gap));
}
function layout() {
  const slim = innerWidth < 860, half = Math.min(4.3, 5.4 * Math.tan(Math.PI * 21 / 180) * innerWidth / innerHeight), [a, xa] = sheetOf('#000'), [b, xb] = sheetOf('#000'), [c, xc] = sheetOf('rgb(128,128,255)');
  type(xa, slim ? ['ஹரிஹர', 'சுதன்'] : ['ஹரிஹரசுதன்'], "'Anek Tamil'", slim ? 2.2 : Math.min(5.3, half * 1.62), 0, slim ? 1.95 : 1.95, 'center', 1.12, '#f4f1ea');
  const w = slim ? 2.75 : 3.25, h = w * me.height / me.width, X = slim ? 0 : half * 0.45, base = slim ? 1.0 : 0.42, [px, py] = spot(X - w / 2, base + h), W2 = w * PX, H2 = h * PX;
  // a soft light behind the head separates dark hair from dark metal
  const [gx, gy] = spot(X, base + h * 0.62), g = xb.createRadialGradient(gx, gy, 0, gx, gy, w * 0.62 * PX); g.addColorStop(0, 'rgba(176,158,136,.62)'); g.addColorStop(0.45, 'rgba(130,116,102,.36)'); g.addColorStop(1, 'rgba(0,0,0,0)'); xb.fillStyle = g; xb.fillRect(0, 0, 4096, 1566);
  xb.drawImage(me, px, py, W2, H2); xc.drawImage(relief, px, py, W2, H2);
  // relief only inside the portrait
  xc.globalCompositeOperation = 'destination-in'; xc.drawImage(me, px, py, W2, H2); xc.globalCompositeOperation = 'destination-over'; xc.fillStyle = 'rgb(128,128,255)'; xc.fillRect(0, 0, 4096, 1566);
  type(xb, ['Hariharasudhan'], "'Hanken Grotesk Variable'", slim ? 2.12 : Math.min(3, half * 0.92), slim ? 0 : -half * 0.9, slim ? 0.72 : 1.86, slim ? 'center' : 'left', 1, '#f6f3ec');
  const t = [a, b, c].map(v => new T.CanvasTexture(v)); setup(t[0]); setup(t[1]); t[2].anisotropy = aniso; return t;
}
let born = 0, turn = { from: 0, to: 0, at: 0 }, slimNow = null; const shape = () => (innerWidth < 860 ? 'slim' : (innerWidth / innerHeight).toFixed(1));
const letter = () => { if (!born || shape() === slimNow) return; slimNow = shape(); const u = blades.u; [u.A, u.B, u.R].forEach(v => v.value?.dispose()); [u.A.value, u.B.value, u.R.value] = layout(); };
const sayBtn = document.getElementById('say');
const say = en => { turn = { from: turn.to, to: turn.to + Math.PI, at: performance.now() / 1000 }; sayBtn.textContent = en ? 'தமிழ்' : 'English'; sayBtn.lang = en ? 'ta' : 'en'; };
Promise.all([document.fonts.load(`600 50px 'Anek Tamil'`, 'ஹ'), document.fonts.load(`600 50px ${F}`), pic('portrait').then(i => { me = i; }), pic('relief').then(i => { relief = i; })]).finally(() => { born = performance.now() / 1000; letter(); if (calm) { turn = { from: Math.PI, to: Math.PI, at: 0 }; sayBtn.textContent = 'தமிழ்'; } else setTimeout(() => { if (turn.to === 0) say(true); }, 2200); });
sayBtn.onclick = () => say(Math.round(turn.to / Math.PI) % 2 === 0);
let tx0 = 0, tilt = 0, wallHalf = 3.2;
const wash = new T.PointLight('#fff1da', 0, 7, 1.5); scene.add(wash);
const cove = new T.Mesh(cube, new T.MeshBasicMaterial()); cove.scale.set(8, 0.02, 0.05); cove.position.set(0, 3.47, WZ + 0.7); scene.add(cove);
const past = new Float32Array(N);
function entrance(t, op) {
  const age = born ? t - born : 0, up = calm ? 1 : ease(age / 1.8), T0 = t - turn.at, px = tx0 * wallHalf;
  for (let i = 0; i < N; i++) {
    const x = (i + 0.5 - N / 2) * BW, k = calm ? 1 : ease((T0 - (i / N) * 1.5) / 1.15), lag = Math.abs(x) * 0.05, o = ease((op * 1.25 - lag) / 0.55), part = ease((op - 0.38) / 0.62);
    past[i] += ((calm ? 0 : tilt * 0.3 * Math.exp(-((x - px) ** 2) / 0.22)) - past[i]) * step;
    const s = Math.sign(x), a = Math.abs(x);
    O.position.set(lerp(x, s * (1.68 + a * 0.42), part), 0.02 + WH / 2, WZ); O.scale.setScalar(1);
    O.rotation.set(0, turn.from + (turn.to - turn.from) * k + past[i] + o * Math.PI / 2 * (s || 1), 0); O.updateMatrix(); blades.setMatrixAt(i, O.matrix);
  }
  blades.instanceMatrix.needsUpdate = true; blades.u.uGlow.value = 0.7 * up * (1 - op * 0.8);
  const sweep = calm ? 0.5 : clamp(T0 / 2.6); const lx = calm ? -0.6 : lerp(Math.sin(t * 0.45) * 0.75 - 0.15, tx0 * 1.3, tilt * 0.8); blades.u.uLight.value.x += (lx - blades.u.uLight.value.x) * step * 0.6;
  const settle = ease((T0 - 2.4) / 1.6); wash.position.set(lerp(lerp(-3.4, 3.4, ease(sweep)), 0, settle), lerp(2.1, 3.3, settle), WZ + lerp(1.5, 2.9, settle)); wash.intensity = up * (6 + 8 * Math.sin(Math.PI * sweep) - (narrow ? 5 : 3.6) * settle) * (1 - op);
  cove.visible = !narrow; cove.material.color.setScalar(up * 1.1 * (1 - op * 0.5));
  // corridor lights wake one after another
  for (let i = 0; i < tubes.count; i++) { const v = ease((op * 1.9 - 0.25 - i * 0.075) / 0.16); tubes.setColorAt(i, col.setRGB(1.37 * v, 1.4 * v, 1.5 * v)); } tubes.instanceColor.needsUpdate = true;
  return up;
}

// Polished tiles that mirror the hall
const floor = new Reflector(new T.PlaneGeometry(12, 100), { textureWidth: weak ? 512 : 1024, textureHeight: weak ? 512 : 1024, multisample: 4, clipBias: 0.001, shader: { name: 'floor',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, bg: { value: BG } },
  vertexShader: 'uniform mat4 textureMatrix;varying vec4 u;varying vec3 w;void main(){u=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 bg;varying vec4 u;varying vec3 w;
  float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  void main(){vec2 p=u.xy/u.w;float d=distance(w,cameraPosition),a=r(gl_FragCoord.xy)*6.28;vec3 c=vec3(0.);
  for(int i=0;i<12;i++){float k=float(i),q=sqrt((k+.5)/12.);c+=min(texture2D(tDiffuse,p+vec2(cos(k*2.4+a),sin(k*2.4+a)*2.8)*q*.0042).rgb,vec3(1.6));}c/=12.;
  vec2 g=abs(fract(w.xz/vec2(.62,.62)+vec2(.5,0.))-.5);float e=fwidth(w.z)/.62+.004;float l=1.-smoothstep(.5-e-.006,.5-e*.2,max(g.x,g.y))*.45*smoothstep(9.,2.,d);
  float t=.9+.2*r(floor(w.xz/.62+vec2(.5,0.)));vec3 n=vec3(.014,.015,.02)*t+c*(.3+.35*smoothstep(1.,14.,d))*t;
  gl_FragColor=vec4(mix(n*l,bg,smoothstep(9.,28.,d)),1.);
  #include <colorspace_fragment>
  }` } });
floor.rotation.x = -Math.PI / 2; floor.position.z = -31; scene.add(floor);

const sky = new T.HemisphereLight('#cfd9ff', '#262a34', 1.7); scene.add(sky);
const lamps = [0, 1, 2].map(i => { const l = new T.PointLight('#e4eaff', 20, 11, 1.5); scene.add(l); return l; });
const spill = new T.PointLight('#f4f1e6', 0, 4, 1.8); scene.add(spill);
const roomLamp = new T.PointLight('#cfe0ff', 0, 14, 1.4); scene.add(roomLamp);
const room = controlRoom({ scene, many, cube, steel, dark, setup, F, calm, slab, lamp: roomLamp });
const farm = farmRoom({ scene, many, cube, steel, setup, F, calm, weak });
const campus = campusRoom({ scene, setup, F, calm, slab }), hangs = gallery({ scene, setup, F, calm, slab });
{ const mirror = floor.onBeforeRender; floor.onBeforeRender = (...a) => { farm.hush(true); campus.hush(true); mirror.apply(floor, a); farm.hush(false); campus.hush(false); }; }

// ------- the walk -------
const V = (...a) => new T.Vector3(...a);
let P, narrow;
function poses() {
  narrow = innerWidth < 860; const n = narrow;
  P = { ox: n ? 0 : 0.19, oy: n ? 0.17 : 0, gap: n ? 1.75 : 1.9, ry: [-0.22, -1.0],
    cam: [V(0, 1.55, n ? 8.2 : 7.7), V(0, 1.5, Z1 + (n ? 6.4 : 3.75)), V(n ? 0 : -0.1, 2.12, Z1 + (n ? 7.6 : 4.75)), V(0, n ? 3.05 : 2.5, TABLE + (n ? 6.1 : 4.75)), V(0, n ? 1.75 : 1.72, GATE + (n ? 9 : 7.1)), V(0, n ? 1.95 : 1.78, COUNTER + (n ? 6.6 : 5)), V(WALLX + (n ? 2.1 : 1.9), n ? 1.8 : 1.65, DOORZ)],
    look: [V(0, n ? 1.6 : 1.5, -4), V(0, 1.36, Z1), V(0, 1.3, Z1), V(0, n ? 0.95 : 0.98, TABLE + (n ? 0.1 : 0)), V(0, n ? 1.3 : 1.32, GATE), V(0, n ? 0.98 : 1.4, COUNTER), V(WALLX - HANG, n ? 1.35 : 1.58, DOORZ)] };
}
const secs = [...document.querySelectorAll('#walk > section')], copies = secs.map(s => s.firstElementChild), items = [...document.querySelectorAll('#inside li')], plots = [...document.querySelectorAll('#farm li')];
const last1 = document.getElementById('contact'), talk = last1.firstElementChild; let roof, out1 = 0, out = 0;
const ears = new AbortController();
let goal = [0, 0, 0, 0, 0, 0], now = [0, 0, 0, 0, 0, 0], mode = 0, mx = 0, my = 0, tx = 0, ty = 0, on = -1;
function read() {
  const y = scrollY, vh = innerHeight, t = secs.map(s => s.offsetTop);
  goal = [y / (t[1] + vh * 0.12), (y - (t[2] - vh * 0.75)) / (secs[2].offsetHeight - vh * 0.8), (y - (t[3] - vh * 0.95)) / (vh * 2.2), (y - (t[4] - vh * 0.95)) / (vh * 2.6), (y - (t[5] - vh * 0.95)) / (vh * 2.6), (y - (t[6] - vh * 0.95)) / (vh * 2.2)].map(v => clamp(v));
  out1 = clamp((y - (last1.offsetTop - vh * 0.85)) / (vh * 2.1)); talk.style.setProperty('--o', clamp((out1 - 0.62) / 0.24).toFixed(3)); talk.style.visibility = out1 < 0.63 ? 'hidden' : '';
  mode = clamp(Math.floor((y - t[3] - vh * 1.2) / (vh * 0.75)), 0, 2); plots.forEach((e, n) => e.classList.toggle('on', n === mode));
  copies.forEach((c, i) => { const r = secs[i].getBoundingClientRect(), inn = i ? clamp(1 - (r.top + (i > 2 ? vh * 0.3 : 0)) / (vh * 0.4)) : 1, out = i < 6 ? clamp((r.bottom - vh * 0.8) / (vh * 0.2)) : 1, o = i > 2 ? Math.min(clamp((goal[i - 1] - 0.8) / 0.14), out) : i ? Math.min(inn, out) : clamp(1 - (y / vh - 0.12) / 0.3); c.style.setProperty('--o', o.toFixed(3)); c.style.visibility = o < 0.02 ? 'hidden' : ''; });
}
addEventListener('pointerleave', () => { tilt = 0; }, { signal: ears.signal }); document.addEventListener('mouseleave', () => { tilt = 0; }, { signal: ears.signal });
function size() { poses(); letter(); const w = innerWidth, h = stage.clientHeight; gl.setPixelRatio(ratio || Math.min(devicePixelRatio, weak ? 1.5 : 1.75)); gl.setSize(w, h); cam.aspect = w / h; cam.fov = narrow ? 50 : 42; cam.setViewOffset(w, h, -P.ox * w, P.oy * h, w, h); cam.updateProjectionMatrix(); read(); }
const c = V(), l = V();
// A panel starts inside its bay facing the aisle, then slides out and turns to you
function slide(p, z, o, ry) { const x = ease(o / 0.7), r = ease((o - 0.25) / 0.75); p.position.set(lerp(X + 0.75, 0, x), 1.36, z); p.rotation.y = lerp(-Math.PI / 2, ry, r); }
function pose(t) {
  const n0 = now[0], op = clamp((n0 - 0.02) / 0.3), up = entrance(t, op), walk = ease((n0 - 0.13) / 0.87), k = now[1], out = ease((n0 - 0.68) / 0.32), back1 = ease(now[2] / 0.4), b = ease(k / 0.3) * (1 - ease(now[2] / 0.22)), go = ease((now[2] - 0.06) / 0.94), on3 = ease(now[3]), inFarm = ease((now[2] - 0.5) / 0.36), out2 = 0, on4 = ease(now[4]), on5 = now[5], inn5 = ease((on5 - 0.4) / 0.45), seen = ease((now[4] - 0.3) / 0.3) * (1 - inn5), inRoom = ease((now[3] - 0.66) / 0.3) * (1 - ease((now[4] - 0.25) / 0.25)), jolt = room.update(t, inRoom, (now[3] - 0.4) / 0.14, narrow, goal[4]), storm = farm.update(t, inFarm, (now[2] - 0.52) / 0.14, mode, narrow, now[3]) || 0, warm = inFarm * (1 - ease((now[3] - 0.66) / 0.3)); campus.update(t, now[3] > 0.5 && on5 < 0.92 ? 1 : 0, seen, narrow); hangs.update(t, now[4] > 0.6, inn5, narrow, poster); poster.visible = now[4] > 0.6;
  c.copy(P.cam[0]).lerp(P.cam[1], walk).lerp(P.cam[2], ease(k / 0.3)).lerp(P.cam[3], go).lerp(P.cam[4], on3).lerp(P.cam[5], on4); if (on5 > 0) { const q = P.cam[6]; c.set(lerp(c.x, q.x, ease((on5 - 0.1) / 0.9)), lerp(c.y, q.y, on5), lerp(c.z, q.z, ease(on5 / 0.5))); } if (go > 0 && on3 === 0) c.y = lerp(P.cam[2].y, P.cam[3].y, ease((go - 0.9) / 0.1)) * (1 - 0.18 * Math.sin(Math.PI * go) ** 2); l.copy(P.look[0]).lerp(P.look[1], walk).lerp(P.look[2], ease(k / 0.3)).lerp(P.look[3], ease((go - 0.35) / 0.65)).lerp(P.look[4], ease(now[3] / 0.45)).lerp(P.look[5], ease(now[4] / 0.5)); if (on5 > 0) { const a = Math.atan2(l.x - c.x, c.z - l.z), q = P.look[6], w = ease(on5 / 0.6), r = lerp(a, Math.atan2(q.x - c.x, c.z - q.z), w), d = Math.max(3, Math.hypot(q.x - c.x, q.z - c.z)); l.set(c.x + Math.sin(r) * d, lerp(l.y, q.y, w), c.z - Math.cos(r) * d); }
  floor.scale.x = ceil.scale.x = on5 > 0 ? 3 : 1;
  if (go > 0 && go < 1 && !on5) l.z = Math.min(l.z, c.z - 4);
  if (!calm) c.y += Math.sin(c.z * 2.4) * 0.008; cam.position.set(c.x + mx * 0.16 * (1 - inn5), c.y + my * 0.07 + jolt, c.z + mx * 0.16 * inn5); cam.lookAt(l);
  const ox = P.ox * ease((n0 - 0.3) / 0.45); cam.setViewOffset(innerWidth, stage.clientHeight, -ox * innerWidth, P.oy * stage.clientHeight * (narrow ? lerp(0.35, 1, ease((n0 - 0.3) / 0.45)) : 1), innerWidth, stage.clientHeight);
  document.body.style.setProperty('--s', ease((n0 - 0.3) / 0.3).toFixed(3)); const o1 = out * (1 - back1), hall = clamp((op - 0.25) * 1.5); open[0](ease(o1 / 0.45));
  slide(hero, Z1, o1, lerp(P.ry[0], P.ry[1], b)); shown += ((room.state.status === 'done' ? 1 : 0) - shown) * (calm ? 1 : step * 0.35); agent.position.set(3.4 * ease(now[4] / 0.16), lerp(1.2, 1.32, shown), GATE + lerp(-5.4, 0.55, shown)); agent.rotation.y = -0.1 * shown; agent.scale.setScalar(lerp(0.44, 0.5, shown)); hero.visible = o1 > 0.005; agent.visible = inRoom > 0.01 && now[4] < 0.2;
  const fin = campus.finished(); landed += ((fin ? 1 : 0) - landed) * (calm ? 1 : step * 0.3); portal.visible = seen > 0.01 && landed > 0.004; portal.position.set(0, lerp(4.4, narrow ? 1.72 : 1.92, ease(landed)), COUNTER - 1.15); portal.scale.setScalar(narrow ? 0.44 : 0.5); portal.scr.material.uniforms.sweep.value = 0.6 + mx * 0.3;
  const g = P.gap; sheet.position.z = b * g * 2; app.position.z = 0.06 + b * g; app.visible = b > 0.01;
  hero.position.x -= b * Math.sin(hero.rotation.y) * g * 0.42; hero.position.z -= b * Math.cos(hero.rotation.y) * g * 0.42;
  lamps.forEach((p, i) => { const z = Math.min(c.z - 0.5, -0.9) - i * 3.6; p.position.set(0, 2.7, z); p.intensity = lerp(0, 20, hall) * (1 - 0.5 * o1) * (1 - 0.72 * inRoom) * (1 - 0.8 * warm); });
  sky.intensity = lerp(0.35 * up, 1.7, hall * ease((3.4 - c.z) / 3)); scene.environmentIntensity = lerp(0.42 * up, 1.5, hall * ease((3.4 - c.z) / 3)) - 0.7 * o1 - 0.75 * inRoom; sky.intensity *= (1 + 0.15 * seen) * (1 - 0.55 * inRoom) * (1 - 0.5 * warm); scene.environmentIntensity -= 0.75 * warm + 0.35 * seen; if (inn5 > 0.5) { spill.color.set('#ffd9a8'); spill.distance = 12; } else if (seen > 0.01) { spill.color.set('#effffb'); spill.distance = 14; } else if (warm > 0.01) { spill.color.set('#ffc489').lerp(col.set('#9fb4d2'), storm); spill.distance = 13; } else { spill.color.set('#f4f1e6'); spill.distance = 4; } if (inn5 > 0.5) spill.position.set(WALLX + 4.6, 3.1, DOORZ + 0.8); else if (seen > 0.01) spill.position.set(1.2, 2.9, COUNTER + 3.2); else if (warm > 0.01) spill.position.set(3.4, 2.5, TABLE + 0.6); else spill.position.set(-0.3, 1.4, Z1 + 0.9); scene.environmentIntensity -= 0.75 * inn5; sky.intensity *= 1 - 0.55 * inn5; spill.intensity = (inn5 > 0.5 ? (inn5 - 0.5) * 20 : 0) + seen * 9 * (inn5 > 0.5 ? 0 : 1) + warm * (narrow ? 14 : 22) * (1 - 0.6 * storm) + 1.6 * Math.max(o1 * (1 - b * 0.6), out2 * 0.4);
  const to = b > 0.5 ? (k < 0.4 ? 0 : k < 0.68 ? 1 : 2) : 0; if (to !== on) { on = to; items.forEach((e, n) => e.classList.toggle('on', n === on)); }
  const s = (n, lo) => (b < 0.5 || n === on ? 1 : lo), u = hero.scr.material.uniforms, ap = app.ink.material.uniforms, bk = back.material.uniforms, m = step;
  u.sweep.value = lerp(-0.5, 0.9, o1) + mx * 0.3; agent.scr.material.uniforms.dim.value = 0.6 + 0.4 * shown;
  u.a.value += (s(0, 0.05) - u.a.value) * m; ap.a.value += (b * s(1, on === 2 ? 0.05 : 0.6) - ap.a.value) * m; bk.a.value += (b * s(2, 0.45) - bk.a.value) * m;
  edges.forEach((e, n) => { e.material.opacity = b * (on === n ? 0.75 : 0.28); });
  const pa = app.pane.material, pb = sheetPane.material; pa.opacity += (b * (on === 2 ? 0.05 : 0.15) - pa.opacity) * m; pb.opacity += (b * (on === 0 ? 0.15 : 0.05) - pb.opacity) * m;
  time.value = calm ? 0 : t;
}
// the rooftop is built once the gallery comes near, so the first step outside does not stall
function outside(t) {
  document.body.style.setProperty('--s', 1); roof ??= rooftop({ slab, setup, calm }); const w = innerWidth, h = stage.clientHeight; roof.cam.aspect = w / h; roof.cam.fov = narrow ? 50 : 42; roof.cam.setViewOffset(w, h, -P.ox * w, P.oy * h, w, h); roof.update(t, out, narrow, mx, my);
}
// switching to the still page gives everything back: listeners, shapes, pictures and the drawing surface
function release() {
  ears.abort(); for (const s of [scene, roof?.scene]) s?.traverse(o => { o.geometry?.dispose(); o.dispose?.(); for (const m of [o.material ?? []].flat()) { for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map(u => u.value)]) if (v?.isTexture) v.dispose(); m.dispose(); } });
  scene.environment?.dispose(); gl.dispose(); gl.domElement.remove();
}
function frame(t) {
  if (!root.classList.contains('on3d')) return release();
  requestAnimationFrame(frame); const open1 = last1.getBoundingClientRect().top < innerHeight; if (document.hidden || isOpen() || (!open1 && more.getBoundingClientRect().top <= 0)) { last = t; if (!open1) out = out1; return; }
  const dt = Math.min(0.05, (t - last) / 1000), q = calm ? 1 : 1 - Math.exp(-dt * 4.5); last = t; step = 1 - Math.exp(-dt * 6);
  // keep it smooth on weaker devices by drawing fewer pixels
  if (++seen > 40) { slow = slow * 0.95 + dt * 0.05; if (slow > 0.026 && seen > 90) { ratio = Math.max(0.7, gl.getPixelRatio() * 0.8); if (ratio < gl.getPixelRatio()) gl.setPixelRatio(ratio); seen = 41; slow = 0; }
    // still stuttering at the lowest quality: the still page is the better experience
    else if (slow > 0.045 && seen > 200 && ratio <= 0.7 && !forced) return giveUp(); }
  now = now.map((v, i) => v + (goal[i] - v) * q); mx += (tx - mx) * q * 0.6; my += (ty - my) * q * 0.6; if (open1) { out += (out1 - out) * q; outside(t / 1000); gl.render(roof.scene, roof.cam); return; }
  if (!roof && now[4] > 0.9) { outside(0); gl.compileAsync(roof.scene, roof.cam); }
  pose(t / 1000); gl.render(scene, cam);
}
addEventListener('scroll', read, { passive: true, signal: ears.signal }); addEventListener('resize', size, { signal: ears.signal });
if (!weak && !calm) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; tx0 = tx; tilt = 1; ty = 1 - e.clientY / innerHeight * 2; }, { signal: ears.signal });
size(); now = [...goal]; requestAnimationFrame(frame);
