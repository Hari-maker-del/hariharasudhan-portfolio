import { BoxGeometry, BufferAttribute, BufferGeometry } from 'three';

/** Unit box standing on the ground, softened edges are faked by the light */
export const post = () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export const card = () => new BoxGeometry(1, 1, 1);

/** A tuft of curved blades. uv.y runs from root to tip, uv.x is 1 on the grain ears. */
export function tuft(blades: number, seg: number) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + b * 0.7, ear = b % 2 === 0 ? 1 : 0, lean = ear ? 0.3 : 0.62, tall = ear ? 1 : 0.72, base = pos.length / 3;
    const dx = Math.cos(a), dz = Math.sin(a);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, out = lean * t * t, y = tall * (t - 0.28 * t * t * t * (ear ? 1 : 1.5));
      const w = (ear && t > 0.62 ? 0.085 : 0.075 * (1 - t * 0.75)) * (i === seg ? 0.15 : 1);
      for (const s of [-1, 1]) { pos.push(dx * out - dz * w * s, y, dz * out + dx * w * s); nor.push(dx * 0.35, 1, dz * 0.35); uv.push(ear, t); }
      if (i < seg) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
  return g;
}
