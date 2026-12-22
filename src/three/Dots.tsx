// The pulli: soft glowing dots. One set belongs to the kolam, one to the threshold floor.
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial, Vector3, type Fog } from 'three';
import { dots } from '../kolam';
import { S, at } from './state';

export const dotMaterial = () => new ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uColor: { value: new Color() }, uPoint: { value: new Vector3() }, uTime: { value: 0 }, uFade: { value: 1 }, uPx: { value: 1 }, uLift: { value: 0 }, uNear: { value: 10 }, uFar: { value: 100 }, uFlat: { value: 0 } },
  vertexShader: `
    attribute float aSize; uniform vec3 uPoint; uniform float uTime,uPx,uLift,uNear,uFar; varying float vA, vHot;
    void main(){
      vec4 w = modelMatrix*vec4(position,1.); vec2 d = w.xz-uPoint.xz; float near = exp(-dot(d,d)/14.);
      float wave = sin(uTime*.9 + w.x*.22 + w.z*.31);
      w.y += uLift*(near*2.4 + wave*.12); vHot = near*uLift;
      vec4 m = viewMatrix*w; gl_Position = projectionMatrix*m;
      gl_PointSize = aSize*uPx*(1.+vHot*1.2)/-m.z; vA = (1.-smoothstep(uNear,uFar,-m.z))*(.78+.22*wave*uLift);
    }`,
  fragmentShader: `
    uniform vec3 uColor; uniform float uFade,uFlat; varying float vA, vHot;
    void main(){ float r = length(gl_PointCoord-.5)*2.; if (r > 1.) discard;
      float core = 1.-smoothstep(.3,.42,r), halo = pow(1.-r,2.)*.55*(1.-uFlat);
      gl_FragColor = vec4(mix(uColor, vec3(1.), clamp(core*.55 + vHot*.6, 0., 1.)), clamp(core+halo,0.,1.)*vA*uFade);
      #include <colorspace_fragment>
    }`,
});

export function useDots(make: () => { pos: number[]; size: number[] }) {
  const mat = useMemo(dotMaterial, []);
  const geo = useMemo(() => { const { pos, size } = make(), g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aSize', new Float32BufferAttribute(size, 1)); return g; }, []); // eslint-disable-line
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  const { size, viewport } = useThree();
  useFrame(({ scene }) => {
    const u = mat.uniforms, fog = scene.fog as Fog;
    u.uTime.value = at.time; u.uPoint.value.copy(at.pointer); u.uPx.value = size.height * viewport.dpr * 1.37; u.uNear.value = fog.near; u.uFar.value = fog.far; u.uColor.value.copy(at.line);
  });
  return [geo, mat] as const;
}

export default function KolamDots() {
  const [geo, mat] = useDots(() => { const pos: number[] = [], size: number[] = []; for (const [x, z, s] of dots()) { if (Math.abs(Math.hypot(x, z) - 1.09) < 0.01) continue; pos.push(x * S, 0.12, z * S); size.push(s * 1.25); } return { pos, size }; });
  const [mid, midMat] = useDots(() => { const pos: number[] = [], size: number[] = []; for (const [x, z, s] of dots()) if (Math.abs(Math.hypot(x, z) - 1.09) < 0.01) { pos.push(x * S, 0.12, z * S); size.push(s * 1.7); } return { pos, size }; });
  useFrame(() => { midMat.uniforms.uFade.value = at.vis[7]; mat.uniforms.uFade.value = 0.9 * (1 - at.vis[0]) * (1 - at.vis[6]);
    for (const m of [mat, midMat]) m.uniforms.uPx.value *= 1 + at.vis[7] * 2.6; mat.uniforms.uFlat.value = midMat.uniforms.uFlat.value = at.vis[2]; mat.uniforms.uLift.value = 0.35; });
  return <><points geometry={geo} material={mat} frustumCulled={false} /><points geometry={mid} material={midMat} frustumCulled={false} /></>;
}
