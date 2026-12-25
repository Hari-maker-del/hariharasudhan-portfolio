import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The last stop: a rooftop at dusk. A small scene of its own, drawn only while Contact is on screen.
// The town is imagined: low houses, coconut palms, wind turbines and hills. Its lights come on as you step out.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = T.MathUtils.lerp, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';

export function rooftop({ slab, setup, calm }) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.05, 420), cube = new T.BoxGeometry(1, 1, 1), O = new T.Object3D(), col = new T.Color();
  scene.fog = new T.Fog('#33242e', 12, 185);
  let s = 90210; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296;
  const std = (color, roughness = 0.85, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const many = (geo, m, list) => { const o = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, sx, sy, sz, ry = 0, c, rz = 0], i) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(0, ry, rz); O.updateMatrix(); o.setMatrixAt(i, O.matrix); if (c) o.setColorAt(i, col.set(c)); }); o.frustumCulled = false; scene.add(o); return o; };
  const time = { value: 0 }, lit = { value: 0 };

  // ---- sky: indigo overhead, embers at the horizon, a few thin clouds, early stars
  const sky = new T.Mesh(new T.SphereGeometry(380, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: time },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying vec3 d;${NOISE}
    void main(){vec3 v=normalize(d);float e=v.y,a=v.x/max(.2,-v.z);
    vec3 c=mix(vec3(.36,.125,.05),vec3(.15,.058,.066),smoothstep(-.01,.085,e));c=mix(c,vec3(.036,.028,.062),smoothstep(.04,.18,e));c=mix(c,vec3(.006,.009,.026),smoothstep(.14,.42,e));
    float sun=exp(-pow((a-.3)*1.9,2.))*exp(-pow(max(e,0.)*9.5,1.4));c+=vec3(.75,.3,.075)*sun*.72;
    vec2 q=vec2(a*3.2+t*.004,e*34.);float k=n(q)*.55+n(q*2.3+7.)*.3+n(q*5.1)*.15;k=smoothstep(.5,.82,k)*smoothstep(.015,.07,e)*smoothstep(.34,.12,e);
    c=mix(c,mix(vec3(.05,.026,.042),vec3(.5,.185,.085),exp(-pow((a-.3)*1.3,2.))*smoothstep(.22,.03,e)),k*.62);
    vec2 g=vec2(atan(v.x,-v.z),e)*95.;vec2 id=floor(g);float r=h(id);vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+9.))-.5)*.7;
    c+=vec3(.8,.85,1.)*step(.955,r)*smoothstep(.075,.0,length(o))*smoothstep(.17,.42,e)*(.55+.35*sin(t*1.3+r*900.));
    gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.004,1.);
    #include <colorspace_fragment>
    }` })); sky.renderOrder = -1; scene.add(sky);

  // ---- hills on the horizon
  const ridge = (z, high, seed, color) => { const sh = new T.Shape(), w = 460; sh.moveTo(-w, -14); for (let x = -w; x <= w; x += 4) { const u = x * 0.011 + seed; sh.lineTo(x, high * (0.34 + 0.3 * Math.sin(u) + 0.2 * Math.sin(u * 2.3 + 1.7) + 0.09 * Math.sin(u * 5.9 + seed) + 0.035 * Math.sin(u * 14.3))); } sh.lineTo(w, -14); const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color, fog: false })); m.position.z = z; scene.add(m); };
  ridge(-330, 31, 2.2, '#3d2a31'); ridge(-280, 21, 5.4, '#2b2029'); ridge(-235, 11, 0.7, '#1d171f');
  many(cube, new T.MeshBasicMaterial({ color: '#18131a', fog: false }), [[0, -9.4, -150, 900, 0.4, 180]]);

  // ---- the town: flat roofs, stair heads, water tanks and lit windows
  const homes = [], extras = [], tanks = [], wins = [], paints = ['#7a6a68', '#8b7467', '#6b6470', '#84706e', '#756a5e', '#8d7f7a', '#5f6872'];
  for (let row = 0; row < 24; row++) { const z = -11 - row * 5.2 - row * row * 0.09, half = 13 + row * 4.6; for (let x = -half + rnd() * 3; x < half; x += 5 + rnd() * 4.2) {
    if (rnd() < 0.13) continue; const w = 3.2 + rnd() * 2.6, d = 3 + rnd() * 2, top = -5.3 + rnd() * 2.6 + (rnd() < 0.12 ? 1.2 : 0) - (row < 2 ? 0.9 : 0), hh = top + 9.2, ry = (rnd() - 0.5) * 0.3, Z = z + rnd() * 1.6, c = paints[(rnd() * 7) | 0];
    homes.push([x, top - hh / 2, Z, w, hh, d, ry, c]); const at = (dx, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), Z - dx * Math.sin(ry) + dz * Math.cos(ry)];
    for (const [dx, dz, sx, sz] of [[0, d / 2 - 0.06, w, 0.12], [0, -d / 2 + 0.06, w, 0.12], [-w / 2 + 0.06, 0, 0.12, d], [w / 2 - 0.06, 0, 0.12, d]]) { const [X, Q] = at(dx, dz); if (row < 9) extras.push([X, top + 0.24, Q, sx, 0.5, sz, ry, c]); }
    if (rnd() < 0.55) { const [X, Q] = at((rnd() - 0.5) * w * 0.5, -d * 0.2); extras.push([X, top + 0.62, Q, 1.3, 1.25, 1.4, ry, c]); if (rnd() < 0.7) tanks.push([X, top + 1.6, Q, 0.42, 0.72, 0.42]); } else if (rnd() < 0.5) { const [X, Q] = at(w * 0.28, 0); tanks.push([X, top + 0.5, Q, 0.42, 0.8, 0.42]); }
    const cols = Math.max(2, Math.round(w / 1.25)); for (let f = 0; f < 3; f++) for (let i = 0; i < cols; i++) if (rnd() < 0.62) { const [X, Q] = at((i - (cols - 1) / 2) * (w / cols), d / 2 + 0.02); wins.push([X, top - 0.95 - f * 1.5, Q, 0.46, 0.62, 1, ry]); }
  } }
  const wall = std('#ffffff', 0.95); many(cube, wall, homes); many(cube, wall, extras); many(new T.CylinderGeometry(1, 1, 1, 14), std('#15151a', 0.7), tanks);
  const pane = new T.PlaneGeometry(1, 1); pane.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(wins.map(() => rnd())), 1));
  many(pane, new T.ShaderMaterial({ uniforms: { t: time, lit }, vertexShader: 'attribute float seed;varying float s,z;void main(){s=seed;vec4 p=modelViewMatrix*instanceMatrix*vec4(position*vec3(1.+seed*.4,1.,1.),1.);z=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform float t,lit;varying float s,z;void main(){float on=smoothstep(s,s+.05,lit*.8);vec3 w=mix(vec3(1.,.5,.17),vec3(1.,.8,.52),fract(s*37.));if(fract(s*91.)>.86)w=vec3(.62,.8,1.);
    float k=.45+.55*fract(s*53.);k*=1.-.08*sin(t*(1.+3.*fract(s*17.))+s*80.);gl_FragColor=vec4(mix(vec3(.012,.01,.014),w*k*1.05,on),1.)*mix(1.,.6,smoothstep(40.,170.,z));
    #include <colorspace_fragment>
    }` }), wins);

  // ---- coconut palms
  const frond = (() => { const parts = []; for (let i = 0; i < 13; i++) { const L = 2.2 + (i % 3) * 0.25, seg = 7, p = [], idx = [], a = i / 13 * Math.PI * 2 + (i % 2) * 0.2, up = 0.95 - (i % 4) * 0.36; for (let k = 0; k <= seg; k++) { const u = k / seg, r = L * u * (1 - 0.16 * u), y = up * u * 1.25 - 1.75 * u * u, w = 0.3 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) + 0.01; for (const q of [-1, 0, 1]) p.push(Math.cos(a) * r - Math.sin(a) * w * q, y - Math.abs(q) * w * 0.7, Math.sin(a) * r + Math.cos(a) * w * q); if (k) { const b = k * 3; idx.push(b - 3, b, b - 2, b - 2, b, b + 1, b - 2, b + 1, b - 1, b - 1, b + 1, b + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g); } return mergeGeometries(parts); })();
  const trunk = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.7, -9, 0), new T.Vector3(-0.25, -5, 0), new T.Vector3(-0.05, -2, 0), new T.Vector3(0, 0, 0)]), 12, 0.13, 7); trunk.deleteAttribute('uv');
  const palm = mergeGeometries([frond, trunk]), leaf = new T.MeshStandardMaterial({ color: '#1c2420', roughness: 0.9, side: T.DoubleSide }), far = []; for (let i = 0; i < 34; i++) { const z = -20 - rnd() * 95; far.push([(rnd() - 0.5) * (30 - z * 1.5), -2.6 + rnd() * 2, z, 1, 1, 1, rnd() * 6]); } many(palm, leaf, far);
  const near = [[7.4, 2.5, -10.5, 1.15], [9.6, 1.1, -13, 1], [-8.6, 1.5, -12, 1.05]].map(([x, y, z, k]) => { const m = new T.Mesh(palm, leaf); m.position.set(x, y, z); m.scale.setScalar(k); m.rotation.y = x; scene.add(m); return m; });

  // ---- wind turbines turning on the plain
  const mast = mergeGeometries([new T.CylinderGeometry(0.16, 0.36, 24, 10).translate(0, -12, 0), new T.BoxGeometry(0.7, 0.7, 1.7).translate(0, 0.1, -0.2)].map(g => g.toNonIndexed())), blade = mergeGeometries([0, 1, 2].map(i => { const sh = new T.Shape(); sh.moveTo(-0.12, 0); sh.lineTo(-0.3, 1.4); sh.lineTo(-0.03, 7.4); sh.lineTo(0.06, 7.4); sh.lineTo(0.16, 0); return new T.ShapeGeometry(sh).rotateZ(i * Math.PI * 2 / 3); })), pale = new T.MeshBasicMaterial({ color: '#5e4c50', side: T.DoubleSide, fog: false });
  const mills = [[-34, 15, -148], [-6, 13, -168], [14, 17, -140], [35, 14, -175], [55, 16, -152], [84, 14, -178], [-66, 14, -172]].map(([x, y, z], i) => { const m = new T.Mesh(mast, pale), b = new T.Mesh(blade, pale); m.position.set(x, y, z); m.rotation.y = 0.35; b.position.z = 0.8; b.rotation.z = i * 1.3; m.add(b); scene.add(m); const lamp = new T.Mesh(new T.SphereGeometry(0.34, 10, 8), new T.MeshBasicMaterial({ color: '#ff3b26', fog: false })); lamp.position.set(0, 0.8, -0.4); m.add(lamp); return { b, lamp, at: i * 1.3, k: 0.5 + (i % 3) * 0.12 }; });

  // ---- the terrace
  const lime = std('#b9aaa0', 0.9), stone = std('#8f8078', 0.7), iron = std('#1b1a1e', 0.5, 0.7), wood = std('#6b4327', 0.55), FRONT = -2.3;
  const tile = document.createElement('canvas'); tile.width = tile.height = 512; { const x = tile.getContext('2d'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 118 + rnd() * 26; x.fillStyle = `rgb(${v + 12},${v * 0.8},${v * 0.68})`; x.fillRect(i * 128, j * 128, 128, 128); x.strokeStyle = '#3c2d28'; x.lineWidth = 4; x.strokeRect(i * 128, j * 128, 128, 128); } }
  const tiles = setup(new T.CanvasTexture(tile)); tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(8, 6);
  const ground = new T.Mesh(new T.PlaneGeometry(13, 9.6), new T.MeshStandardMaterial({ map: tiles, roughness: 0.62 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 2.4); scene.add(ground);
  many(cube, lime, [[0, 0.24, FRONT, 13, 0.48, 0.16], [-6.4, 0.24, 1, 0.16, 0.48, 6.6], [6.4, 0.24, 1, 0.16, 0.48, 6.6], [-3.75, 1.45, 4.6, 5.9, 2.9, 0.2], [3.75, 1.45, 4.6, 5.9, 2.9, 0.2], [0, 2.62, 4.6, 1.7, 0.56, 0.2], [-0.95, 1.4, 6.8, 0.12, 2.8, 4.4], [0.95, 1.4, 6.8, 0.12, 2.8, 4.4], [0, 2.62, 6.8, 2, 0.1, 4.4]]);
  many(cube, stone, [[0, 0.51, FRONT, 13.1, 0.06, 0.26], [-6.4, 0.51, 1, 0.26, 0.06, 6.6], [6.4, 0.51, 1, 0.26, 0.06, 6.6]]);
  const rails = [[0, 0.98, FRONT, 12.9, 0.045, 0.045]]; for (let x = -6.3; x < 6.4; x += 1.05) rails.push([x, 0.75, FRONT, 0.03, 0.46, 0.03]); for (const x of [-5.9, 5.9]) rails.push([x, 1.6, FRONT + 0.2, 0.05, 3.2, 0.05]); many(cube, iron, rails);
  // string lights
  const strands = [[[-5.9, 3.15, FRONT + 0.2], [5.9, 3.2, FRONT + 0.2], 0.52], [[-3.2, 2.85, 4.4], [5.9, 3.15, FRONT + 0.2], 0.4]];
  const spots = [], lineM = new T.LineBasicMaterial({ color: '#0e0c10' }); for (const [a, b, sag] of strands) { const f = u => new T.Vector3(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)); scene.add(new T.Line(new T.BufferGeometry().setFromPoints(Array.from({ length: 41 }, (_, i) => f(i / 40))), lineM)); for (let i = 1; i < 17; i++) { const p = f(i / 17); spots.push([p.x, p.y - 0.085, p.z]); } }
  const bulbs = many(new T.SphereGeometry(0.03, 14, 10), new T.MeshBasicMaterial({ color: '#ffffff', fog: false }), spots.map(p => [...p, 1, 1.25, 1, 0, '#402a18'])); many(cube, iron, spots.map(([x, y, z]) => [x, y + 0.062, z, 0.03, 0.05, 0.03]));
  const halo = document.createElement('canvas'); halo.width = halo.height = 64; { const x = halo.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,190,110,.75)'); g.addColorStop(0.25, 'rgba(255,160,80,.2)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const glow = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(spots.flat(), 3)), new T.PointsMaterial({ map: setup(new T.CanvasTexture(halo)), size: 0.8, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); scene.add(glow);
  // a table with work still open on it, and a tumbler of coffee
  const desk = new T.Group(); desk.position.set(1.3, 0, -1.0); desk.rotation.y = -0.28; scene.add(desk); const put = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); desk.add(o); return o; }, box = (x, y, z) => new T.BoxGeometry(x, y, z);
  put(slab(1.25, 0.66, 0.05, 0.04, 0.008), wood, 0, 0.72, 0, -Math.PI / 2); for (const [x, z] of [[-0.55, -0.26], [0.55, -0.26], [-0.55, 0.26], [0.55, 0.26]]) put(box(0.035, 0.7, 0.035), iron, x, 0.35, z);
  const alu = std('#8a8d94', 0.35, 0.8); put(slab(0.4, 0.27, 0.015, 0.016, 0.003), alu, -0.12, 0.748, 0.02, -Math.PI / 2); const lid = put(slab(0.4, 0.26, 0.015, 0.012, 0.003), alu, -0.12, 0.875, -0.155, -0.26);
  const code = document.createElement('canvas'); code.width = 512; code.height = 332; { const x = code.getContext('2d'); x.fillStyle = '#11141c'; x.fillRect(0, 0, 512, 332); const pal = ['#8fb4ff', '#8ff0e2', '#ffd19a', '#c9cfdb']; for (let i = 0; i < 12; i++) { let X = 34 + [0, 1, 2, 2, 1, 2, 3, 2, 1, 0, 0, 1][i] * 26; for (let k = 0; k < 2 + (i % 3); k++) { const w = 34 + rnd() * 90; x.fillStyle = pal[(i + k) % 4]; x.fillRect(X, 26 + i * 24, w, 9); X += w + 12; } } }
  const scr = new T.Mesh(new T.PlaneGeometry(0.376, 0.238), new T.MeshBasicMaterial({ map: setup(new T.CanvasTexture(code)), fog: false })); scr.position.z = 0.0075; lid.add(scr);
  const steelM = std('#c9c6c2', 0.22, 0.95); put(new T.CylinderGeometry(0.036, 0.03, 0.088, 24), steelM, 0.32, 0.785, 0.1); put(new T.CylinderGeometry(0.07, 0.055, 0.03, 28), steelM, 0.32, 0.757, 0.1); put(new T.CircleGeometry(0.031, 20), std('#3a1f10', 0.3), 0.32, 0.8295, 0.1, -Math.PI / 2);
  // chair, pulled back
  const chair = new T.Group(); chair.position.set(0.86, 0, 0.02); chair.rotation.y = 0.5; scene.add(chair); for (const [x, y, z, a, b, d] of [[0, 0.45, 0, 0.42, 0.035, 0.42], [-0.19, 0.22, -0.18, 0.03, 0.45, 0.03], [0.19, 0.22, -0.18, 0.03, 0.45, 0.03], [-0.19, 0.45, 0.19, 0.03, 0.9, 0.03], [0.19, 0.45, 0.19, 0.03, 0.9, 0.03], [0, 0.84, 0.19, 0.38, 0.07, 0.02], [0, 0.7, 0.19, 0.38, 0.07, 0.02]]) { const o = new T.Mesh(cube, wood); o.position.set(x, y, z); o.scale.set(a, b, d); chair.add(o); }
  // clay pots along the wall
  const potG = new T.CylinderGeometry(0.17, 0.12, 0.28, 24), clay = std('#8a4a2f', 0.9), green = new T.MeshStandardMaterial({ color: '#33492f', roughness: 0.8, side: T.DoubleSide }), leafG = new T.PlaneGeometry(0.07, 0.34, 1, 4); { const p = leafG.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + 0.17) / 0.34; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * (0.12 + u * 0.88)), u * 0.34, -u * u * 0.14); } leafG.computeVertexNormals(); }
  const pots = [[2.75, 1], [3.2, 0.8], [3.75, 1.1], [-2.7, 1], [-3.3, 1.15]], blades = []; many(potG, clay, pots.map(([x, k]) => [x, 0.14 * k, FRONT + 0.36, k, k, k])); const L = new T.InstancedMesh(leafG, green, pots.length * 26); let n = 0; for (const [x, k] of pots) for (let i = 0; i < 26; i++) { O.position.set(x + (rnd() - 0.5) * 0.14, 0.26 * k, FRONT + 0.36 + (rnd() - 0.5) * 0.14); O.scale.setScalar(k * (0.9 + rnd() * 0.9)); O.rotation.set((rnd() - 0.5) * 1.1, rnd() * 6.3, (rnd() - 0.5) * 0.5); O.updateMatrix(); L.setMatrixAt(n++, O.matrix); } L.frustumCulled = false; scene.add(L);

  // ---- soft shadows where things touch the floor
  const blot = document.createElement('canvas'); blot.width = blot.height = 64; { const x = blot.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(0.5, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const under = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(blot), transparent: true, depthWrite: false, fog: false }), 3 + pots.length); [[1.3, -1, 2, 1.25, -0.28], [0.86, 0.02, 0.85, 0.85, 0.5], [0, FRONT + 0.12, 16, 0.75, 0], ...pots.map(([x, k]) => [x, FRONT + 0.38, 0.75 * k, 0.6 * k, 0])].forEach(([x, z, a, b, ry], i) => { O.position.set(x, 0.004 + i * 0.0006, z); O.scale.set(a, 1, b); O.rotation.set(0, ry, 0); O.updateMatrix(); under.setMatrixAt(i, O.matrix); }); under.frustumCulled = false; scene.add(under);

  // ---- light: the last of the sun, a blue sky above, and the bulbs
  scene.add(new T.HemisphereLight('#48527c', '#1d1412', 0.75)); const sun = new T.DirectionalLight('#ff8a4a', 0.55); sun.position.set(30, 10, -100); scene.add(sun); const rim = new T.DirectionalLight('#6f7cb4', 0.28); rim.position.set(-20, 40, 60); scene.add(rim);
  const warm = [[0.2, 2.5, -0.9], [3.4, 2.4, -0.9]].map(p => { const w = new T.PointLight('#ffb066', 0, 9, 1.6); w.position.set(...p); scene.add(w); return w; }), lap = new T.PointLight('#a9c4ff', 0.35, 1.6, 2); lap.position.set(1.4, 1, -0.75); scene.add(lap);

  const off = new T.Color('#3a2413'), hot = new T.Color('#ffb565').multiplyScalar(2.6); let was = -1;
  return { scene, cam,
    /** r: 0 in the stairwell, 1 at the edge of the terrace */
    update(t, r, narrow, mx, my) {
      time.value = calm ? 0 : t; const go = ease(r / 0.9), on = clamp((r - 0.3) / 0.6); lit.value = 0.1 + 1.25 * on;
      cam.position.set(lerp(0, narrow ? 0.55 : 0.35, go) + mx * 0.14, 1.62 + my * 0.05 + (calm ? 0 : Math.sin(go * 9) * 0.012), lerp(8, narrow ? 3.3 : 2.75, go)); cam.lookAt(lerp(0, narrow ? 1.0 : 0.75, go), lerp(1.55, narrow ? 1.35 : 1.62, go), -6);
      if (Math.abs(on - was) > 0.002) { was = on; spots.forEach((_, i) => bulbs.setColorAt(i, col.copy(off).lerp(hot, clamp(on * 1.6 - (i % 10) * 0.06)))); bulbs.instanceColor.needsUpdate = true; glow.material.opacity = ease(on); warm.forEach(w => { w.intensity = 6.5 * ease(on); }); }
      if (!calm) { mills.forEach(m => { m.b.rotation.z = m.at - t * m.k; }); near.forEach((p, i) => { p.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.018; }); }
      mills.forEach((m, i) => { m.lamp.material.color.setRGB(calm || (t + i * 0.13) % 2.4 < 0.9 ? 1.6 : 0.25, 0.08, 0.05); });
    } };
}
