import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Color, Fog, HemisphereLight, DirectionalLight, MathUtils, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { scenes } from '../content';
import { kolam } from '../kolam';
import { bus } from '../bus';
import { ANGLE, CR, S, at, ease, facing, low, place } from './state';
import { lineMaterial, ribbon } from './ribbon';
import Dots from './Dots';

gsap.registerPlugin(ScrollTrigger);
const { lerp, damp } = MathUtils;
const forced = new URLSearchParams(location.search).get('view') === '3d';

const worlds: Record<number, React.LazyExoticComponent<React.ComponentType<{ scene: number }>>> = {
  0: lazy(() => import('./worlds/Threshold')), 1: lazy(() => import('./worlds/Field')), 2: lazy(() => import('./worlds/Board')),
  3: lazy(() => import('./worlds/Campus')), 4: lazy(() => import('./worlds/Gate')), 5: lazy(() => import('./worlds/Cow')),
};

/* ---------- Scroll ---------- */
function useScroll() {
  useEffect(() => {
    const els = scenes.map(s => document.getElementById(s.id)!), pins = els.map(e => e.querySelector<HTMLElement>('.pin')!), copies = els.map(e => e.querySelector<HTMLElement>('.copy')!);
    let rest: [number, number][] = [];
    const measure = () => {
      rest = els.map((e, i) => { const top = e.getBoundingClientRect().top + scrollY; return [top, top + Math.max(0, (i === 7 ? pins[7].offsetHeight + 0.65 * innerHeight : e.offsetHeight) - innerHeight)]; });
    };
    const read = () => {
      const y = scrollY; let g = 7;
      for (let i = 0; i < 7; i++) if (y < rest[i + 1][0]) { g = y <= rest[i][1] ? i : i + (y - rest[i][1]) / (rest[i + 1][0] - rest[i][1]); break; }
      at.goal = g;
    };
    measure();
    const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: read, onRefresh: () => { measure(); read(); } });
    read(); at.p = at.goal;
    bus.jump = i => { const from = at.p; scrollTo({ top: rest[i][0] + 1, behavior: 'instant' }); at.goal = i; if (Math.abs(from - i) > 0.02) at.fly = { from, to: i, t: 0 }; };
    // Words belong to their own world: they fade while the camera is between two
    const fade = () => copies.forEach((c, i) => {
      if (i === 6) { c.style.opacity = String(Math.max(ease((at.vis[6] - 0.3) * 2), 0)); return; }
      c.style.opacity = String(ease((at.vis[i] - 0.45) * 2.2));
    });
    gsap.ticker.add(fade);
    const focus = (e: FocusEvent) => { const i = els.findIndex(x => x.contains(e.target as Node)); if (i >= 0 && Math.abs(at.goal - i) > 0.3 && (e.target as Element).matches(':focus-visible')) bus.jump?.(i); };
    addEventListener('focusin', focus);
    return () => { st.kill(); gsap.ticker.remove(fade); removeEventListener('focusin', focus); bus.jump = null; copies.forEach(c => (c.style.opacity = '')); };
  }, []);
}

/* ---------- Camera and light ---------- */
interface Pose { pos: Vector3; look: Vector3; up: Vector3; ox: number; oy: number; near: number; far: number }
function pose(k: number, aspect: number, out: Pose) {
  const th = k * ANGLE, dir = new Vector3(Math.cos(th), 0, Math.sin(th)), tan = Math.tan(MathUtils.degToRad(20)), n = at.narrow;
  if (k === 7) { // straight above: the whole kolam
    const h = n ? (1.72 * S) / (tan * aspect) : (1.9 * S) / tan;
    const H = n ? Math.max(h, (1.72 * S) / (tan * 0.52)) : h;
    out.pos.copy(dir).multiplyScalar(-H * 0.12).setY(H); out.look.set(0, 0, 0); out.up.copy(dir);
    out.ox = n ? 0 : 0.21; out.oy = n ? 0.2 : -0.035; out.near = H * 2; out.far = H * 4; return out;
  }
  const wide = k === 0 || k === 6;
  const D = k === 0 ? 30 : k === 6 ? 27 : n ? 9.4 / (tan * aspect) : Math.max(29, 10.5 / (tan * aspect * 0.6));
  const height = k === 0 ? 5.5 : k === 6 ? 12 : D * 0.26 + 2;
  out.pos.copy(dir).multiplyScalar(CR - D).setY(height);
  out.look.copy(dir).multiplyScalar(CR).setY(k === 0 ? 5 : k === 6 ? 0 : 4.2);
  out.up.set(0, 1, 0);
  out.ox = n || wide ? 0 : 0.19; out.oy = n ? (k === 0 ? 0.17 : 0.185) : k === 0 ? 0.12 : -0.035;
  out.near = D * 1.05; out.far = D * 2.6;
  return out;
}
const blank = (): Pose => ({ pos: new Vector3(), look: new Vector3(), up: new Vector3(), ox: 0, oy: 0, near: 1, far: 2 });

function Rig() {
  const { camera, scene, size } = useThree();
  const A = useRef(blank()), B = useRef(blank()), look = useRef(new Vector3());
  const sun = useMemo(() => new DirectionalLight('#fff', 2.4), []), sky = useMemo(() => new HemisphereLight('#fff', '#333', 1.7), []);
  const cols = useMemo(() => scenes.map(s => ({ bg: new Color(s.bg), line: new Color(s.line) })), []);
  const tools = useMemo(() => ({ bg: new Color(), ray: new Raycaster(), ndc: new Vector2(), ground: new Plane(new Vector3(0, 1, 0), 0), hit: new Vector3(), up: new Vector3() }), []);

  useEffect(() => { scene.background = tools.bg; scene.fog = new Fog('#000', 10, 100); return () => { scene.background = null; scene.fog = null; }; }, [scene, tools]);
  useEffect(() => { at.narrow = size.width < 860; }, [size]);
  useEffect(() => {
    const move = (e: PointerEvent) => { at.px = (e.clientX / innerWidth) * 2 - 1; at.py = 1 - (e.clientY / innerHeight) * 2; at.pointed = 1; };
    const off = () => { at.pointed = 0; };
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
    addEventListener('pointercancel', off); document.documentElement.addEventListener('pointerleave', off);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', move); removeEventListener('pointercancel', off); document.documentElement.removeEventListener('pointerleave', off); };
  }, []);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05); at.time += dt;
    // 1. where are we between a and b
    if (at.fly) {
      const f = at.fly; f.t = Math.min(1, f.t + dt / 1.7);
      at.a = f.from; at.b = f.to; at.t = f.t; at.p = lerp(f.from, f.to, ease(f.t));
      if (f.t >= 1 || Math.abs(at.goal - f.to) > 0.6) { at.p = f.to; at.fly = null; }
    }
    if (!at.fly) {
      if (Math.abs(at.goal - at.p) > 1.4) at.p = at.goal > at.p ? at.goal - 1.4 : at.goal + 1.4; // never lag far behind a fast flick
      at.p = damp(at.p, at.goal, 7, dt); if (Math.abs(at.p - at.goal) < 0.0005) at.p = at.goal;
      at.a = Math.min(6, Math.floor(at.p)); at.b = at.a + 1; at.t = at.p - at.a;
    }
    const { a, b, t } = at, e = ease(t), fromK = Math.round(a);
    for (let i = 0; i < 8; i++) {
      const v = Math.max(i === fromK ? 1 - ease(t / 0.62) : 0, i === b ? ease((t - 0.36) / 0.62) : 0);
      at.vis[i] = v;
    }

    // 2. camera
    const cam = camera as PerspectiveCamera, asp = size.width / size.height;
    const P = pose(fromK, asp, A.current), Q = pose(b, asp, B.current), arc = Math.sin(Math.PI * t);
    if (fromK < 7 && b < 7) {
      let d = b - fromK; if (at.fly) { if (d > 4) d -= 8; if (d < -4) d += 8; }
      const th = (fromK + d * e) * ANGLE, rp = lerp(Math.hypot(P.pos.x, P.pos.z) * Math.sign(P.pos.dot(new Vector3(Math.cos(fromK * ANGLE), 0, Math.sin(fromK * ANGLE)))), Math.hypot(Q.pos.x, Q.pos.z) * Math.sign(Q.pos.dot(new Vector3(Math.cos(b * ANGLE), 0, Math.sin(b * ANGLE)))), e);
      // between worlds, come down to the line and look along it; on a jump, lift over it instead
      const ride = at.fly ? 0 : arc, r = lerp(rp, 0.5 * S, ride * 0.55), h = lerp(lerp(P.pos.y, Q.pos.y, e), 5, ride * 0.7) + (at.fly ? arc * 34 : 0);
      cam.position.set(Math.cos(th) * r, h, Math.sin(th) * r);
      look.current.set(Math.cos(th) * CR, lerp(P.look.y, Q.look.y, e) - ride * 5.5, Math.sin(th) * CR);
      look.current.x += -Math.sin(th) * ride * 13; look.current.z += Math.cos(th) * ride * 13;
      cam.up.set(0, 1, 0);
    } else {
      cam.position.lerpVectors(P.pos, Q.pos, e); look.current.lerpVectors(P.look, Q.look, e);
      cam.up.copy(tools.up.lerpVectors(P.up, Q.up, ease(t * 1.15))).normalize();
    }
    const calm = 1 - at.vis[7];
    cam.position.y += (Math.sin(at.time * 0.4) * 0.18 + at.py * 0.5 * at.pointed) * calm;
    cam.lookAt(look.current);
    cam.translateX((Math.sin(at.time * 0.27) * 0.35 + (low ? 0 : at.px * 0.9)) * calm); cam.lookAt(look.current);
    cam.setViewOffset(size.width, size.height, -lerp(P.ox, Q.ox, e) * size.width, lerp(P.oy, Q.oy, e) * size.height, size.width, size.height);

    // 3. colour, fog, light
    const m = ease((t - 0.3) / 0.4);
    tools.bg.lerpColors(cols[fromK].bg, cols[b].bg, m); at.line.lerpColors(cols[fromK].line, cols[b].line, m);
    const fog = scene.fog as Fog; fog.color.copy(tools.bg); fog.near = lerp(P.near, Q.near, e); fog.far = lerp(P.far, Q.far, e);
    const th = lerp(fromK, b, e) * ANGLE;
    sun.position.set(cam.position.x - Math.sin(th) * 22, 30, cam.position.z + Math.cos(th) * 22); sun.target.position.copy(look.current); sun.target.updateMatrixWorld();
    sky.groundColor.copy(tools.bg);

    // 4. pointer on the ground
    cam.updateMatrixWorld();
    if (at.pointed) { tools.ray.setFromCamera(tools.ndc.set(at.px, at.py), cam); if (tools.ray.ray.intersectPlane(tools.ground, tools.hit)) at.pointer.copy(tools.hit); }
    else at.pointer.set(0, 0, 999);
  }, -1);
  return <><primitive object={sun} /><primitive object={sun.target} /><primitive object={sky} /></>;
}

/* ---------- The line itself ---------- */
function TheLine() {
  const [geo, mat] = useMemo(() => {
    const n = low ? 720 : 1200, pts: number[] = [];
    for (let i = 0; i <= n; i++) { const [x, y] = kolam(i / n); pts.push(x * S, y * S); }
    return [ribbon([pts], 1.5, { closed: true, flat: true }), lineMaterial(0.13, 0.42)] as const;
  }, []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame(({ scene }) => {
    const u = mat.uniforms, fog = scene.fog as Fog, end = at.vis[7];
    u.uColor.value.copy(at.line);
    // The part you have travelled is lit; at the end it closes
    u.uHead.value = lerp(0.045 + at.p / 8, 1, end); u.uDim.value = 0.3;
    u.uSpark.value = (at.time * 0.022) % 1; u.uNear.value = fog.near; u.uFar.value = fog.far;
    u.uCore.value = lerp(0.13, 0.42, end); u.uFade.value = 1 - at.vis[0] * 0.6 - at.vis[6] * 0.85;
    u.uHot.value = at.vis[2] > 0.3 || end > 0.3 ? 1 : 1.35;
  });
  return <mesh geometry={geo} material={mat} position-y={0.06} frustumCulled={false} />;
}

/** Only the worlds next to the visitor exist. The rest are unmounted, which frees their GPU memory. */
function Worlds() {
  const [near, set] = useState('0,1');
  useFrame(() => {
    const keep = new Set([Math.round(at.p), Math.round(at.goal), Math.floor(at.p), Math.ceil(at.p), Math.round(at.p) + 1, ...(at.fly ? [Math.round(at.fly.from), at.fly.to] : [])]);
    const k = [...keep].filter(i => worlds[i]).sort().join(); if (k !== near) set(k);
  });
  return <>{near.split(',').filter(Boolean).map(s => { const i = +s, W = worlds[i]; return <Suspense key={i} fallback={null}><group position={place(i)} rotation-y={facing(i)}><W scene={i} /></group></Suspense>; })}</>;
}

const Bloom = lazy(() => import('./Bloom'));

function Ready() {
  const n = useRef(0);
  useFrame(() => { if (++n.current === 3) document.documentElement.classList.add('on3d'); });
  useEffect(() => () => document.documentElement.classList.remove('on3d'), []);
  return null;
}

export default function Stage({ onFail }: { onFail: () => void }) {
  const [dpr, setDpr] = useState(Math.min(devicePixelRatio, low ? 1.5 : 2));
  const [bloom, setBloom] = useState(!low);
  const [awake, setAwake] = useState(true);
  useScroll();
  useEffect(() => { const f = () => setAwake(!document.hidden); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  // Nothing to draw once the drawing board covers the screen
  const [covered, setCovered] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setCovered(e.boundingClientRect.top <= 0), { threshold: [0, 0.01, 0.5, 1] }); const d = document.querySelector('.draw'); if (d) io.observe(d); return () => io.disconnect(); }, []);

  return (
    <div className="stage" aria-hidden="true">
      <Canvas flat dpr={dpr} frameloop={awake && !covered ? 'always' : 'never'} camera={{ fov: 40, near: 0.5, far: 700 }} gl={{ antialias: !low || devicePixelRatio < 2, powerPreference: 'high-performance', stencil: false }} style={{ pointerEvents: 'none' }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onFail, { once: true })}>
        <PerformanceMonitor ms={300} iterations={6} threshold={0.7} bounds={() => [38, 58]} onDecline={({ fps }) => {
          // still stuttering at the lowest quality: the 2D page is the better experience
          if (dpr <= 0.81 && fps < 18 && !forced) { onFail(); return; }
          setBloom(false); setDpr(d => Math.max(0.8, d * 0.8)); }} />
        <Rig /><TheLine /><Dots /><Worlds /><Ready />
        {bloom && <Suspense fallback={null}><Bloom /></Suspense>}
      </Canvas>
    </div>
  );
}
