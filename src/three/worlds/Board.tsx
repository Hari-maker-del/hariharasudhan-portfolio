// Notices blow in from everywhere and pin themselves into order.
import { useEffect, useMemo } from 'react';
import Grow, { type Piece } from '../Grow';
import { card, post } from '../shapes';

// Each notice, its lines and its pin share an id, so they fly as one.
const fly = `
  vec3 r = fract(sin(vec3(iId*12.9, iId*78.2, iId*37.7)+1.)*43758.5) - .5;
  float k = 1.-smoothstep(0., 1., clamp(uGrow*1.9 - iMeta.y*.9, 0., 1.));
  s = iScale*smoothstep(0., .1, uGrow - iMeta.y*.25); vec3 c = vec3(floor(iId/3.)*4.1-6.15, 3.55+mod(iId,3.)*3.45, 0.);
  vec3 off = iPos - c; float a = k*(r.x*7.+2.), b = k*r.y*9.;
  off.yz = mat2(cos(b), sin(b), -sin(b), cos(b))*off.yz; off.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*off.xz;
  p = c + off + k*vec3(r.x*34., 6.+r.z*14., 14.+r.y*18.) + vec3(sin(k*7.+iId)*2., 0., 0.)*k; yaw = a; tilt = b;
  p.y = max(p.y, .15); p.z += .05*sin(uTime*1.4+iId*2.)*step(1.2, abs(off.y));`;

export default function Board({ scene }: { scene: number }) {
  const shape = useMemo(() => ({ post: post(), card: card() }), []);
  useEffect(() => () => { shape.post.dispose(); shape.card.dispose(); }, [shape]);
  const { frame, notes } = useMemo(() => {
    const ink = '#1a1400', frame: Piece[] = [
      { p: [-7.4, 0, -0.6], s: [0.6, 13.4, 0.6], c: ink }, { p: [7.4, 0, -0.6], s: [0.6, 13.4, 0.6], c: ink, delay: 0.1 },
      { p: [0, 1.4, -0.45], s: [18, 11.2, 0.5], c: ink, delay: 0.3 },
      { p: [0, 12.6, -0.3], s: [18.7, 0.5, 1], c: '#ffffff', delay: 0.5 }, { p: [0, 1.0, -0.3], s: [18.7, 0.5, 1], c: '#ffffff', delay: 0.4 },
      { p: [-9.1, 1.0, -0.3], s: [0.5, 12, 1], c: '#ffffff', delay: 0.45 }, { p: [9.1, 1.0, -0.3], s: [0.5, 12, 1], c: '#ffffff', delay: 0.45 },
    ];
    const notes: Piece[] = [], tint = ['#ffffff', '#ffffff', '#6a2cff', '#ffc91f', '#ffffff', '#ffffff', '#ffffff', '#ff6b4a', '#ffffff', '#6a2cff', '#ffffff', '#ffc91f'];
    for (let id = 0; id < 12; id++) {
      const x = Math.floor(id / 3) * 4.1 - 6.15, y = 3.55 + (id % 3) * 3.45, c = tint[id], text = c === '#ffffff' || c === '#ffc91f' ? '#1a1400' : '#ffffff', delay = ((id * 5) % 12) / 12, add = (px: number, py: number, pz: number, s: Piece['s'], col: string) => notes.push({ p: [x + px, y + py, pz], s, c: col, id, delay, glow: 0.12 });
      add(0, 0, 0, [3.6, 2.95, 0.07], c);
      add(-0.55, 0.62, 0.07, [1.9, 0.3, 0.05], text);
      for (let l = 0; l < 3; l++) add(l === 2 ? -0.5 : 0, 0.05 - l * 0.42, 0.07, [l === 2 ? 2 : 3, 0.13, 0.05], text);
      add(0, 1.3, 0.18, [0.34, 0.34, 0.34], c === '#ff6b4a' ? '#1a1400' : '#ff6b4a');
    }
    return { frame, notes };
  }, []);
  return <><Grow scene={scene} shape={shape.post} items={frame} /><Grow scene={scene} shape={shape.card} items={notes} move={fly} /></>;
}
