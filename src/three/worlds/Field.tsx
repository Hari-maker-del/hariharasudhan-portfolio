// Dots become rows of paddy, and the sun comes up behind them.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, PlaneGeometry, ShaderMaterial, SphereGeometry, type Mesh } from 'three';
import Grow, { type Piece } from '../Grow';
import { at, ease, low } from '../state';
import { post, tuft } from '../shapes';

const sway = `
  float hgt = position.y*s.y; vec2 away = p.xz-uPoint.xz; float push = exp(-dot(away,away)/5.);
  p.x += hgt*hgt*(.055*sin(uTime*1.3 + iPos.x*.35 + iPos.z*.2) + .02*sin(uTime*2.9+iId));
  p.xz += normalize(away+.001)*push*hgt*.55;`;
const ripen = `
  tint = mix(iCol*.6, iCol, smoothstep(0., .5, uv.y));
  tint = mix(tint, vec3(1., .62, .16), uv.x*smoothstep(.55, .72, uv.y)*.9); glow += uv.x*smoothstep(.6,.8,uv.y)*.16;`;

export default function Field({ scene }: { scene: number }) {
  const shapes = useMemo(() => ({ plant: tuft(low ? 5 : 7, low ? 3 : 5), post: post(), hill: new SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2) }), []);
  useEffect(() => () => Object.values(shapes).forEach(s => s.dispose()), [shapes]);
  const { plants, soil } = useMemo(() => {
    const plants: Piece[] = [], soil: Piece[] = [], step = low ? 0.95 : 0.62; let n = 1; const rnd = () => (Math.sin(n++ * 127.1) * 43758.5453) % 1;
    for (let r = 0; r < 12; r++) {
      const x = -9.35 + r * 1.7;
      soil.push({ p: [x, 0, -1], s: [1.35, 0.2, 19.4], c: '#3b2a1b', delay: r / 14 });
      for (let z = -10; z < 8.4; z += step) { const j = Math.abs(rnd()); plants.push({ p: [x + (j - 0.5) * 0.3, 0.3, z + (Math.abs(rnd()) - 0.5) * 0.4], s: [1.5, 2.1 + j * 0.8, 1.5], c: j > 0.5 ? '#4cc96a' : '#83e08c', yaw: j * 6.3, delay: (z + 10) / 24 + j * 0.25 }); }
    }
    return { plants, soil };
  }, []);
  const hills = useMemo<Piece[]>(() => [
    { p: [-22, -0.5, -23], s: [19, 5.4, 7], c: '#175a34', delay: 0.8 }, { p: [21, -0.5, -25], s: [21, 7, 7], c: '#1a6239', delay: 0.9 }, { p: [1, -0.5, -29], s: [18, 3.6, 5], c: '#1f7042', delay: 0.7 },
  ], []);

  const sun = useRef<Mesh>(null);
  const [disc, light] = useMemo(() => [new PlaneGeometry(60, 60), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uFade: { value: 0 }, uColor: { value: new Color('#ff9a3c') } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uFade; uniform vec3 uColor; void main(){ float r = length(vUv-.5)*60.; float w = fwidth(r);
      float d = 1.-smoothstep(6.4-w, 6.4+w, r), h = pow(max(0.,1.-r/30.),2.6)*.75; gl_FragColor = vec4(mix(uColor, vec3(1.,.8,.45), d)*uFade*max(d, h), 1.);
      #include <colorspace_fragment>
    }`,
  })], []);
  useEffect(() => () => { disc.dispose(); light.dispose(); }, [disc, light]);
  useFrame(() => { const v = at.vis[scene]; sun.current!.visible = v > 0; light.uniforms.uFade.value = ease(v * 1.2); sun.current!.position.y = -9 + ease(v) * (at.narrow ? 14.5 : 16); });

  return (
    <>
      <mesh ref={sun} geometry={disc} material={light} position={[0, 0, -31]} />
      <Grow scene={scene} shape={shapes.hill} items={hills} />
      <Grow scene={scene} shape={shapes.post} items={soil} />
      <Grow scene={scene} shape={shapes.plant} items={plants} move={sway} tone={ripen} />
    </>
  );
}
