// A flat, glowing line: a bright core with a soft falloff, drawn on from start to end.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial, NormalBlending } from 'three';

/** Each path is a list of [x, y, x, y, ...]. `flat` lays it on the ground (x, z). */
export function ribbon(paths: ArrayLike<number>[], half: number, { closed = false, flat = false } = {}) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const len = paths.map(p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; });
  const total = len.reduce((a, b) => a + b, 0) + (closed ? 0 : 0);
  let run = 0;
  for (const p of paths) {
    const n = p.length / 2, base = pos.length / 3; let s = 0;
    for (let i = 0; i < n; i++) {
      const loop = closed || (Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < 1e-4);
      const a = i ? i - 1 : loop ? n - 2 : 0, b = i < n - 1 ? i + 1 : loop ? 1 : n - 1;
      const x = p[i * 2], y = p[i * 2 + 1];
      if (i) s += Math.hypot(x - p[i * 2 - 2], y - p[i * 2 - 1]);
      let dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      for (const v of [-1, 1]) {
        const X = x - dy * half * v, Y = y + dx * half * v;
        flat ? pos.push(X, 0, Y) : pos.push(X, Y, 0); uv.push((run + s) / total, v);
      }
      if (i < n - 1) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    run += s;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

export function lineMaterial(core: number, glow = 0.5) {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending,
    uniforms: { uColor: { value: new Color('#fff') }, uHead: { value: 1 }, uTail: { value: 0 }, uDim: { value: 0 }, uFade: { value: 1 }, uCore: { value: core }, uGlow: { value: glow }, uSpark: { value: -1 }, uNear: { value: 1e5 }, uFar: { value: 2e5 }, uHot: { value: 1 } },
    vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 m = modelViewMatrix*vec4(position,1.); vD = -m.z; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `
      varying vec2 vUv; varying float vD;
      uniform vec3 uColor; uniform float uHead,uTail,uDim,uFade,uCore,uGlow,uSpark,uNear,uFar,uHot;
      void main(){
        float d = abs(vUv.y), w = fwidth(vUv.y);
        float core = 1.-smoothstep(uCore-w, uCore+w, d);
        float halo = pow(max(0., 1.-d), 2.6)*uGlow;
        float lit = max(step(vUv.x, uHead)*step(uTail, vUv.x), uDim);
        float du = abs(vUv.x-uSpark); du = min(du, 1.-du);
        float spark = exp(-du*du*26000.);
        float a = clamp((core + halo)*lit + spark*(core+halo*2.), 0., 1.);
        a *= uFade*(1.-smoothstep(uNear, uFar, vD));
        gl_FragColor = vec4(mix(uColor*uHot, vec3(1.)*uHot, core*.45*step(1.01,uHot) + spark*.6), a);
        #include <colorspace_fragment>
      }`,
  });
}
