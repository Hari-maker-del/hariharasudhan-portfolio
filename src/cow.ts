// A zebu cow as a signed distance field, sampled into surface dots.
type V = [number, number, number];
const cap = (p: V, a: V, b: V, ra: number, rb: number) => {
  const ab = b.map((v, i) => v - a[i]), ap = p.map((v, i) => v - a[i]);
  const h = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
  return Math.hypot(ap[0] - ab[0] * h, ap[1] - ab[1] * h, ap[2] - ab[2] * h) - (ra + (rb - ra) * h);
};
const ell = (p: V, c: V, r: V) => { const k = Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]); return (k - 1) * Math.min(...r); };
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

export function sdf(q: V): number {
  const p: V = [q[0], q[1], Math.abs(q[2])];
  let d = cap(p, [-4.3, 5.7, 0], [2.6, 5.7, 0], 1.95, 2.0);
  d = smin(d, ell(p, [-0.8, 4.9, 0], [3.8, 1.9, 1.75]), 0.8);
  d = smin(d, ell(p, [2.5, 7.9, 0], [1.25, 1.15, 0.8]), 0.9);
  d = smin(d, cap(p, [3.2, 6.2, 0], [5.8, 7.8, 0], 1.45, 0.85), 1);
  d = smin(d, ell(p, [4.3, 5, 0], [1.2, 1.7, 0.3]), 0.7);
  d = smin(d, cap(p, [6, 8.1, 0], [8, 6.8, 0], 0.92, 0.55), 0.5);
  d = smin(d, cap(p, [-4.6, 5, 0.95], [-4.9, 2.8, 1.05], 1.05, 0.48), 0.6);
  d = smin(d, cap(p, [-4.9, 2.8, 1.05], [-4.5, 0.3, 1.05], 0.45, 0.36), 0.3);
  d = smin(d, cap(p, [2.9, 4.8, 0.95], [2.9, 2.6, 0.98], 0.8, 0.45), 0.6);
  d = smin(d, cap(p, [2.9, 2.6, 0.98], [2.85, 0.3, 0.98], 0.43, 0.36), 0.3);
  d = smin(d, cap(p, [5.8, 8.2, 0.7], [5.2, 7.5, 2], 0.22, 0.32), 0.25);
  d = Math.min(d, cap(p, [6, 8.8, 0.45], [5.7, 9.9, 1.25], 0.24, 0.18), cap(p, [5.7, 9.9, 1.25], [6.1, 11, 1.1], 0.18, 0.07));
  d = Math.min(d, cap(p, [-6.1, 6.6, 0], [-6.8, 3.2, 0], 0.16, 0.1), ell(p, [-6.85, 2.6, 0], [0.26, 0.8, 0.26]));
  return d;
}

export function cowDots(n: number) {
  let s = 11; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const pos: number[] = [], nor: number[] = [], e = 0.02;
  while (pos.length < n * 3) {
    const p: V = [-7.4 + rnd() * 16.2, rnd() * 11.2, (rnd() - 0.5) * 5];
    let d = sdf(p); if (Math.abs(d) > 0.45) continue;
    let g: V = [0, 1, 0];
    for (let i = 0; i < 4; i++) {
      g = [sdf([p[0] + e, p[1], p[2]]) - d, sdf([p[0], p[1] + e, p[2]]) - d, sdf([p[0], p[1], p[2] + e]) - d];
      const l = Math.hypot(...g) || 1; g = [g[0] / l, g[1] / l, g[2] / l];
      p[0] -= g[0] * d; p[1] -= g[1] * d; p[2] -= g[2] * d; d = sdf(p);
    }
    if (Math.abs(d) < 0.03 && p[1] > 0) { pos.push(...p); nor.push(...g); }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor) };
}
