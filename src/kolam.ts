// The one line: a closed curve with eight loops, one per scene.
export const LOOPS = 8;
const D = 0.55;
/** Point on the line for u in 0..1. Loop k's tip is at u = k / 8. Outer radius is 1.55. */
export function kolam(u: number): [number, number] {
  const t = u * Math.PI * 2;
  return [Math.cos(t) + D * Math.cos((1 - LOOPS) * t), Math.sin(t) + D * Math.sin((1 - LOOPS) * t)];
}
/** Dots (pulli) the line weaves around: [radius, half-step?, size] rings, plus the centre. */
export const rings: [number, number, number][] = [[0.24, 0, 0.7], [0.72, 0, 0.8], [1.09, 0, 1.3], [1.4, 0, 0.8], [0.72, 1, 0.7], [1.25, 1, 1], [1.6, 1, 0.7]];
export function dots(): [number, number, number][] {
  const out: [number, number, number][] = [[0, 0, 1.2]];
  for (const [r, half, s] of rings) for (let k = 0; k < LOOPS; k++) {
    const a = ((k + half / 2) / LOOPS) * Math.PI * 2;
    out.push([r * Math.cos(a), r * Math.sin(a), s]);
  }
  return out;
}
export const kolamPath = (n = 480, s = 100) =>
  Array.from({ length: n }, (_, i) => kolam(i / n)).map(([x, y], i) => `${i ? 'L' : 'M'}${(x * s).toFixed(1)} ${(y * s).toFixed(1)}`).join('') + 'Z';
