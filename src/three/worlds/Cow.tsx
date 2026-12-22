// Scattered dots gather into a zebu cow while a line of light reads across it. No result is shown.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BoxGeometry, BufferGeometry, BufferAttribute, Color, MeshBasicMaterial, ShaderMaterial, type Group, type Mesh } from 'three';
import { cowDots } from '../../cow';
import { at, ease, low } from '../state';

export default function Cow({ scene }: { scene: number }) {
  const { size, viewport } = useThree();
  const [geo, mat, bar, beam] = useMemo(() => {
    const n = low ? 5200 : 8000, { pos, nor } = cowDots(n), g = new BufferGeometry(), seed = new Float32Array(n * 3).map(() => Math.random());
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('aSeed', new BufferAttribute(seed, 3));
    const m = new ShaderMaterial({
      transparent: true, uniforms: { uGrow: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uScan: { value: 0 }, uDot: { value: low ? 0.185 : 0.15 }, uA: { value: new Color('#ffe9d2') }, uB: { value: new Color('#c4703c') } },
      vertexShader: `
        attribute vec3 aSeed; uniform float uGrow,uTime,uPx,uScan,uDot; uniform vec3 uA,uB; varying vec3 vC; varying float vA;
        void main(){
          float k = smoothstep(0., 1., clamp(uGrow*1.7 - aSeed.x*.45 - position.y*.022, 0., 1.));
          float an = aSeed.y*6.283, r = 3. + aSeed.z*11.; vec3 from = vec3(cos(an)*r, .08, sin(an)*r);
          vec3 p = mix(from, position, k); float air = sin(k*3.1416); p.xz += vec2(sin(an*3.), cos(an*3.))*air*2.4; p.y += air*2.*aSeed.z;
          if (position.y > 1.) p += normal*.03*sin(uTime*1.6 + position.x);
          vec4 m = modelViewMatrix*vec4(p,1.); vec3 n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*m;
          float face = dot(n, normalize(-m.xyz)); float lit = .42 + .6*clamp(dot(n, normalize(vec3(-.35,.75,.55))), 0., 1.);
          float patch_ = smoothstep(-.15, .15, sin(position.x*1.1+1.)+cos(position.y*1.3+position.x*.5)+sin(position.z*1.7+2.)-.55);
          float hit = exp(-pow((position.x-uScan)*1.6, 2.))*k;
          vC = mix(uA, uB, patch_*(1.-step(8.95, position.y)))*lit + vec3(1.,.55,.2)*hit*1.1; vA = mix(1., smoothstep(-.12, .22, face), k)*smoothstep(0.,.1,uGrow);
          gl_PointSize = (uDot+.08*hit)*(.8+.5*aSeed.z)*mix(1., .62, step(8.75, position.y))*uPx/-m.z;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; if (r>1. || vA<.04) discard; gl_FragColor = vec4(vC*(1.12-.4*r*r), vA*(1.-smoothstep(.8,1.,r)));
        #include <colorspace_fragment>
      }`,
    });
    return [g, m, new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: '#ff9a55', transparent: true, blending: AdditiveBlending, depthWrite: false })] as const;
  }, []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); bar.dispose(); beam.dispose(); }, [geo, mat, bar, beam]);
  const g = useRef<Group>(null), scan = useRef<Mesh>(null);
  useFrame(() => {
    const v = at.vis[scene], u = mat.uniforms, x = Math.sin(at.time * 0.6) * 8.6 + 0.8;
    g.current!.visible = v > 0.001; u.uGrow.value = v; u.uTime.value = at.time; u.uScan.value = v > 0.9 ? x : 99; u.uPx.value = size.height * viewport.dpr * 1.37;
    scan.current!.position.set(x, 0.12, 0); beam.opacity = ease((v - 0.85) / 0.15) * 0.9;
    g.current!.rotation.y = -0.45 + Math.sin(at.time * 0.22) * 0.12;
  });
  return <group ref={g} scale={at.narrow ? 1.0 : 1.07}><points geometry={geo} material={mat} frustumCulled={false} /><mesh ref={scan} geometry={bar} material={beam} scale={[0.09, 0.05, 8]} /></group>;
}
