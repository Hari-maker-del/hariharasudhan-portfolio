// Commands run along the line as pulses. The gate shuts in front of the risky one until the visitor decides.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, MathUtils, Sprite, SpriteMaterial, CanvasTexture, SphereGeometry, CylinderGeometry, Color, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import Grow, { type Piece } from '../Grow';
import { at } from '../state';
import { post } from '../shapes';
import { bus } from '../../bus';
import { steps } from '../../runbook';

const X = (i: number) => (i - 4) * 3.5 + (i >= 4 ? 2.4 : 0); // seven stations, with room for the gate before the fifth
const GATE = (X(3) + X(4)) / 2, COL = { on: new Color('#8fc0ff'), wait: new Color('#ffb454'), off: new Color('#24407f') };

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new CanvasTexture(c);
}

export default function Gate({ scene }: { scene: number }) {
  const shape = useMemo(() => ({ box: post(), pad: new CylinderGeometry(0.5, 0.58, 1, 28).translate(0, 0.5, 0), ball: new SphereGeometry(0.42, 20, 14) }), []);
  const halo = useMemo(() => new Sprite(new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, depthWrite: false, transparent: true })), []);
  useEffect(() => () => { Object.values(shape).forEach(s => s.dispose()); halo.material.map!.dispose(); halo.material.dispose(); }, [shape, halo]);

  const { solid, pads } = useMemo(() => {
    const solid: Piece[] = [{ p: [0, 0.55, 0], s: [40, 0.14, 0.3], c: '#6fa8ff', glow: 0.7, delay: 0.1 }], pads: Piece[] = [];
    for (let x = -18; x <= 18; x += 4) solid.push({ p: [x, 0, 0], s: [0.3, 0.55, 1.3], c: '#1d3673', delay: 0.15 });
    for (const z of [-2.9, 2.9]) solid.push({ p: [GATE, 0, z], s: [1.3, 7.2, 1.3], c: '#e8f0ff', delay: 0.4 }, { p: [GATE, 0, z], s: [2.1, 0.7, 2.1], c: '#9dbcf5', delay: 0.35 });
    solid.push({ p: [GATE, 7.2, 0], s: [1.7, 1.1, 8], c: '#e8f0ff', delay: 0.7 });
    steps.forEach((_, i) => pads.push({ p: [X(i), 0, 0], s: [2.3, 0.4, 2.3], c: '#2a4c9c', delay: 0.2 + i * 0.08 }));
    return { solid, pads };
  }, []);

  const root = useRef<Group>(null), bars = useRef<Group>(null), pulse = useRef<Group>(null), lamps = useRef<(Mesh | null)[]>([]);
  const s = useRef({ x: X(0) - 6, shut: 0, hop: 0 });
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), d = bus.runbook, v = at.vis[scene], c = s.current;
    root.current!.visible = v > 0.3; root.current!.scale.setScalar(MathUtils.smoothstep(v, 0.3, 0.9));
    const waiting = d.status === 'waiting', skipped = d.results[4] === 'skipped';
    const goal = waiting ? GATE - 1.9 : d.status === 'idle' ? X(0) - 6 : d.at >= steps.length ? X(6) + 9 : X(d.at);
    if (goal < c.x - 3) c.x = X(0) - 6;
    c.x += MathUtils.clamp(goal - c.x, -9 * dt, 9 * dt);
    c.shut = MathUtils.damp(c.shut, waiting || (skipped && c.x < X(4) + 1) ? 1 : 0, waiting ? 14 : 7, dt);
    // a skipped command goes round the gate, it does not go through
    c.hop = skipped && c.x > GATE - 2 && c.x < X(4) + 2 ? Math.sin(((c.x - GATE + 2) / (X(4) + 4 - GATE)) * Math.PI) : 0;
    pulse.current!.position.set(c.x, 1.05, c.hop * 5.2);
    const beat = 1 + Math.sin(at.time * (waiting ? 9 : 4)) * 0.14;
    halo.scale.setScalar(5.4 * beat); halo.material.color.copy(waiting ? COL.wait : COL.on);
    bars.current!.children.forEach((b, i) => { b.position.y = 1.3 + i * 1.15 + (1 - c.shut) * (6.4 - i * 1.02); });
    lamps.current.forEach((m, i) => { const r = d.results[i]; (m!.material as MeshBasicMaterial).color.copy(i === 4 && (waiting || r === 'skipped') ? COL.wait : r ? COL.on : COL.off); });
  });

  // turned, so the gate faces you and the commands come towards you
  return <group rotation-y={at.narrow ? -1.02 : -0.72} position={[at.narrow ? 0.5 : 0, 0, at.narrow ? 0 : -1]} scale={at.narrow ? 0.92 : 0.95}>
    <Grow scene={scene} shape={shape.box} items={solid} /><Grow scene={scene} shape={shape.pad} items={pads} />
    <group ref={root}>
      {steps.map((c, i) => <mesh key={c} ref={m => { lamps.current[i] = m; }} position={[X(i), 0.4, 0]} scale={[1.7, 0.1, 1.7]} geometry={shape.pad}><meshBasicMaterial /></mesh>)}
      <group ref={bars}>{[0, 1, 2, 3, 4].map(i => <mesh key={i} position={[GATE, 0, 0]} scale={[0.4, 0.42, 5]} geometry={shape.box}><meshBasicMaterial color="#ffb454" /></mesh>)}</group>
      <group ref={pulse}><mesh geometry={shape.ball}><meshBasicMaterial color="#ffffff" /></mesh><primitive object={halo} /></group>
    </group>
  </group>;
}
