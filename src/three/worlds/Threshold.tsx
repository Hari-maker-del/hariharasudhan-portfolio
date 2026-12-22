// The line writes the name in Tamil, then in English, then rests in Tamil.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial, type Group } from 'three';
import names from '../../data/name.json';
import { at, ease, low } from '../state';
import { lineMaterial, ribbon } from '../ribbon';
import { useDots } from '../Dots';

/** Light around the line: many faint round sprites, so tight corners stay clean */
function halo(paths: number[][]) {
  const pos: number[] = [], u: number[] = []; const total = paths.reduce((n, p) => n + p.length / 2, 0); let k = 0;
  for (const p of paths) for (let i = 0; i < p.length; i += 2) { pos.push(p[i], p[i + 1], 0); u.push(k++ / total); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new Float32BufferAttribute(u, 1)); return g;
}
const haloMaterial = (uniforms: Record<string, { value: unknown }>) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...uniforms, uSize: { value: 1 } },
  vertexShader: `attribute float aU; uniform float uHead,uTail,uSize,uSpark; varying float vA; void main(){ vec4 m = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*m;
    float hot = exp(-pow((aU-uSpark)*90., 2.)); vA = step(aU,uHead)*step(uTail,aU)*(.055+hot*.1); gl_PointSize = uSize*(1.+hot*.9)/-m.z; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uFade; varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; if (r>1.) discard; gl_FragColor = vec4(uColor*pow(1.-r,2.)*vA*uFade, 1.); }`,
});

const WRITE = 2.6, HOLD = 2.4, CLEAR = 0.7;

export default function Threshold({ scene }: { scene: number }) {
  const { size, viewport } = useThree(), narrow = size.width < 860, g = useRef<Group>(null), clock = useRef(0);
  const set = useMemo(() => (narrow ? ['ta2', 'en2'] as const : ['ta1', 'en1'] as const).map(k => ({ ...names[k], geo: ribbon(names[k].c, 0.021), mat: lineMaterial(0.62, 0) })).map(s => ({ ...s, soft: halo(s.c), softMat: haloMaterial(s.mat.uniforms) })), [narrow]);
  useEffect(() => () => set.forEach(s => { s.geo.dispose(); s.mat.dispose(); s.soft.dispose(); s.softMat.dispose(); }), [set]);

  const [floor, floorMat] = useDots(() => {
    const pos: number[] = [], sz: number[] = [], step = low ? 2.1 : 1.6;
    for (let x = -34; x <= 34; x += step) for (let z = -26; z <= 24; z += step) { pos.push(x, 0.05, z); sz.push(0.26); }
    return { pos, size: sz };
  });

  // Fit the name to the screen: camera stands 30 units away with a 40 degree view
  const wide = 2 * Math.tan(Math.PI / 9) * 30 * (size.width / size.height);
  const scale = Math.min((wide * (narrow ? 0.86 : 0.8)) / Math.max(set[0].w, set[1].w), narrow ? 9 : 7.6 / 1.0);

  useFrame((_, raw) => {
    const v = at.vis[scene]; clock.current += Math.min(raw, 0.05);
    g.current!.visible = v > 0.001;
    let t = clock.current; const lap = WRITE + HOLD + CLEAR, turn = Math.min(2, Math.floor(t / lap)); t -= turn * lap;
    const last = turn === 2, i = turn % 2;
    set.forEach(({ mat, softMat }, k) => {
      softMat.uniforms.uSize.value = 0.46 * scale * size.height * viewport.dpr * 1.37;
      const u = mat.uniforms; u.uFade.value = k === i ? v : 0; u.uColor.value.copy(at.line); u.uHot.value = 1.35;
      u.uHead.value = ease(t / WRITE) * 1.001; u.uTail.value = last ? -1 : t > WRITE + HOLD ? ease((t - WRITE - HOLD) / CLEAR) : -1;
      u.uSpark.value = t < WRITE ? u.uHead.value : -5;
    });
    floorMat.uniforms.uFade.value = v * 0.85; floorMat.uniforms.uLift.value = 1;
  });

  return (
    <group ref={g}>
      <points geometry={floor} material={floorMat} frustumCulled={false} />
      <group scale={scale} position={[0, 5.4 - (set[0].h * scale) / 2 + 0.6, 0]}>{set.map((s, k) => <group key={k}><points geometry={s.soft} material={s.softMat} frustumCulled={false} /><mesh geometry={s.geo} material={s.mat} frustumCulled={false} /></group>)}</group>
    </group>
  );
}
