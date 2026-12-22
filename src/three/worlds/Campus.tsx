// A small campus at dusk. Once it stands, the windows light up building by building.
import { useEffect, useMemo } from 'react';
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import Grow, { type Piece } from '../Grow';
import { low } from '../state';
import { post } from '../shapes';

const light = `glow = iMeta.z*smoothstep(iId*.55, iId*.55+.35, uSince)*(.94+.06*sin(uTime*2.+iPos.x*9.)); tint = mix(vec3(.01,.12,.13), iCol, smoothstep(iId*.55, iId*.55+.35, uSince));`;
const shade = 'tint *= mix(.62, 1.12, smoothstep(0., 1., position.y));';

export default function Campus({ scene }: { scene: number }) {
  const shape = useMemo(() => ({ box: post(), roof: new ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), col: new CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0), leaf: new IcosahedronGeometry(0.5, 1).translate(0, 0.4, 0) }), []);
  useEffect(() => () => Object.values(shape).forEach(s => s.dispose()), [shape]);
  const w = useMemo(() => {
    const box: Piece[] = [], win: Piece[] = [], roof: Piece[] = [], col: Piece[] = [], leaf: Piece[] = [];
    let order = 0;
    const block = (x: number, z: number, W: number, H: number, D: number, c: string, cols: number, rows: number, cap = '#0a5c60') => {
      const o = order++, delay = o / 9;
      box.push({ p: [x, 0, z], s: [W, H, D], c, delay }, { p: [x, H, z], s: [W + 0.4, 0.28, D + 0.4], c: cap, delay });
      const cw = W / cols, rh = (H - 0.9) / rows;
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) win.push({ p: [x - W / 2 + cw * (i + 0.5), 0.6 + r * rh, z + D / 2 + 0.03], s: [cw * 0.52, rh * 0.58, 0.08], c: (i * 7 + r * 3 + o) % 5 === 0 ? '#ffd98a' : '#fff0b8', delay: 0.7 + delay * 0.3, glow: 0.75, id: o });
      const side = Math.max(1, Math.round(D / cw)), sw = D / side, s = x > 0 ? -1 : 1;
      if (!low) for (let r = 0; r < rows; r++) for (let i = 0; i < side; i++) win.push({ p: [x + s * (W / 2 + 0.03), 0.6 + r * rh, z - D / 2 + sw * (i + 0.5)], s: [0.08, rh * 0.58, sw * 0.52], c: '#ffe6a0', delay: 0.7 + delay * 0.3, glow: 0.55, id: o });
    };
    // main hall with its clock tower
    block(0, -5.5, 9, 4.2, 3.6, '#12959a', 8, 2);
    block(0, -5.2, 2.6, 9, 2.8, '#19a9ad', 2, 4);
    roof.push({ p: [0, 9.25, -5.2], s: [3.1, 2.3, 3.1], c: '#5ff0dc', delay: 0.5 });
    box.push({ p: [0, 7.15, -3.72], s: [1.3, 1.3, 0.12], c: '#ffffff', delay: 0.9, glow: 0.5 }, { p: [0, 7.8, -3.62], s: [0.1, 0.5, 0.06], c: '#04474a', delay: 1 }, { p: [0.2, 7.76, -3.62], s: [0.42, 0.1, 0.06], c: '#04474a', delay: 1 });
    for (let i = 0; i < 6; i++) col.push({ p: [-2.5 + i, 0.3, -2.9], s: [0.3, 2.6, 0.3], c: '#dffaf6', delay: 0.4 + i * 0.05 });
    box.push({ p: [0, 0, -3], s: [6.4, 0.3, 1.5], c: '#dffaf6', delay: 0.3 }, { p: [0, 2.9, -3], s: [6.4, 0.45, 1.3], c: '#dffaf6', delay: 0.6 });
    block(-7.8, -2.6, 3.8, 5.6, 5, '#0f8387', 3, 3); block(7.8, -2.6, 3.8, 4.4, 5, '#0f8387', 3, 2);
    block(-6.8, 5, 4.6, 2.6, 3, '#17a0a3', 4, 1, '#5ff0dc'); block(6.9, 4.8, 3.4, 6.8, 3, '#128f93', 3, 4);
    block(11.8, 1.4, 2.4, 3.4, 3, '#0d767a', 2, 2);
    // paths and lawn
    box.push({ p: [0, 0, 1.8], s: [1.7, 0.06, 8.4], c: '#bff3ec', delay: 0.2 }, { p: [0, 0, 1.6], s: [12, 0.05, 1.1], c: '#bff3ec', delay: 0.25 });
    for (const [x, z] of [[-2.4, 0], [2.4, 0], [-2.4, 3.4], [2.4, 3.4], [-4.2, 7.6], [4.2, 7.8], [-10.4, 2.2], [9.8, 7], [-3.4, 6], [-10.6, -6.5], [4.4, -1.4], [-4.6, -1.4]]) {
      const h = 1.5 + ((x * x + z * 3) % 1.2);
      col.push({ p: [x, 0, z], s: [0.22, 0.9, 0.22], c: '#063c3e', delay: 0.6 }); leaf.push({ p: [x, 0.7, z], s: [1.5, h, 1.5], c: '#2fd39a', delay: 0.75 });
    }
    return { box, win, roof, col, leaf };
  }, []);
  return <>
    <Grow scene={scene} shape={shape.box} items={w.box} tone={shade} /><Grow scene={scene} shape={shape.box} items={w.win} move={light} />
    <Grow scene={scene} shape={shape.roof} items={w.roof} /><Grow scene={scene} shape={shape.col} items={w.col} /><Grow scene={scene} shape={shape.leaf} items={w.leaf} tone={shade} />
  </>;
}
