// Instanced pieces that all start life as a dot on the ground and grow into place.
import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshLambertMaterial, type BufferGeometry } from 'three';
import { at } from './state';

export interface Piece { p: [number, number, number]; s: [number, number, number]; c: string; yaw?: number; delay?: number; glow?: number; id?: number }

interface Props {
  scene: number; shape: BufferGeometry; items: Piece[];
  /** GLSL that may change: vec3 p, s; float yaw, tilt, glow. Reads iPos, iId, e (growth 0..1), uTime, uSince, uPoint */
  move?: string;
  /** GLSL that may change vec3 tint, using position */
  tone?: string;
  uniforms?: Record<string, { value: unknown }>;
}

export default function Grow({ scene, shape, items, move = '', tone = '', uniforms }: Props) {
  const mesh = useMemo(() => {
    const g = new InstancedBufferGeometry(); g.index = shape.index; g.attributes = { ...shape.attributes }; g.instanceCount = items.length;
    const f = (n: number, get: (i: Piece, k: number) => number[]) => new InstancedBufferAttribute(new Float32Array(items.flatMap(get)), n);
    const col = new Color();
    g.setAttribute('iPos', f(3, i => i.p)); g.setAttribute('iScale', f(3, i => i.s));
    g.setAttribute('iCol', f(3, i => col.set(i.c).toArray()));
    g.setAttribute('iMeta', f(4, (i, k) => [i.yaw ?? 0, i.delay ?? 0, i.glow ?? 0, i.id ?? k]));
    const u = { uGrow: { value: 0 }, uTime: { value: 0 }, uSince: { value: 0 }, uPoint: { value: at.pointer.clone() }, ...uniforms };
    const m = new MeshLambertMaterial({ side: DoubleSide });
    m.customProgramCacheKey = () => move + tone;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec3 iPos, iScale, iCol; attribute vec4 iMeta;
          uniform float uGrow, uTime, uSince; uniform vec3 uPoint; varying vec3 vTint; varying float vGlow;
          ${Object.keys(uniforms ?? {}).map(k => `uniform float ${k};`).join('')}
          float bounce(float x){ float c = 1.4; return 1. + (c+1.)*pow(x-1.,3.) + c*pow(x-1.,2.); }`)
        .replace('#include <beginnormal_vertex>', `
          float iId = iMeta.w, yaw = iMeta.x, tilt = 0., glow = iMeta.z;
          float g0 = clamp(uGrow*1.55 - iMeta.y*.55, 0., 1.), e = g0 <= 0. ? 0. : bounce(smoothstep(0., 1., g0));
          vec3 s = mix(vec3(.2)*smoothstep(0., .12, uGrow), iScale, e), p = vec3(iPos.x, mix(.05, iPos.y, e), iPos.z), tint = iCol;
          ${move} ${tone}
          vTint = tint; vGlow = glow;
          mat3 rY = mat3(cos(yaw),0.,-sin(yaw), 0.,1.,0., sin(yaw),0.,cos(yaw)), rX = mat3(1.,0.,0., 0.,cos(tilt),sin(tilt), 0.,-sin(tilt),cos(tilt));
          vec3 objectNormal = rY*(rX*(normal/max(s, vec3(.001))));`)
        .replace('#include <begin_vertex>', 'vec3 transformed = rY*(rX*(position*s)) + p;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying float vGlow;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTint*vGlow;');
    };
    const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.userData.u = u;
    return mesh;
  }, [shape, items, move, tone, uniforms]);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as MeshLambertMaterial).dispose(); }, [mesh]);
  useFrame((_, dt) => {
    const u = mesh.userData.u, g = at.vis[scene];
    mesh.visible = g > 0.001; u.uGrow.value = g; u.uTime.value = at.time;
    u.uSince.value = g > 0.85 ? u.uSince.value + Math.min(dt, 0.05) : 0;
    if (mesh.visible && mesh.parent) { u.uPoint.value.copy(at.pointer); mesh.parent.worldToLocal(u.uPoint.value); }
  });
  return <primitive object={mesh} dispose={null} />;
}
