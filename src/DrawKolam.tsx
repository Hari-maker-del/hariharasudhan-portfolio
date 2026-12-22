import { useRef, useState } from 'react';

const N = 7, C = (N - 1) / 2; // 7 x 7 dots, drawn four-fold like a real sikku kolam
type P = [number, number];
const same = (a?: P, b?: P) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const turn = ([x, y]: P, q: number): P => { let p: P = [x - C, y - C]; for (let i = 0; i < q; i++) p = [-p[1], p[0]]; return [p[0] + C, p[1] + C]; };

/** A soft line through the chosen dots */
export function smooth(pts: P[]): string {
  if (pts.length < 2) return '';
  const closed = pts.length > 3 && same(pts[0], pts.at(-1)), q = closed ? pts.slice(0, -1) : pts, n = q.length;
  const at = (i: number) => (closed ? q[(i + n) % n] : q[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${q[0][0]} ${q[0][1]}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = 0.2;
    d += `C${[b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k, c[0], c[1]].map(v => +v.toFixed(3)).join(' ')}`;
  }
  return d;
}

export default function DrawKolam() {
  const [lines, setLines] = useState<P[][]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef(false);

  const add = (p: P, fresh = false) => setLines(ls => {
    const cur = ls.at(-1);
    if (fresh || !cur) return [...ls.filter(l => l.length > 1), [p]];
    return same(cur.at(-1), p) ? ls : [...ls.slice(0, -1), [...cur, p]];
  });
  const near = (e: React.PointerEvent, reach: number): P | null => {
    const r = svg.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * N - 0.5, y = ((e.clientY - r.top) / r.height) * N - 0.5;
    const p: P = [Math.round(x), Math.round(y)];
    return p.every(v => v >= 0 && v < N) && Math.hypot(x - p[0], y - p[1]) < reach ? p : null;
  };
  const undo = () => setLines(ls => { const l = ls.at(-1); return !l ? ls : l.length > 2 ? [...ls.slice(0, -1), l.slice(0, -1)] : ls.slice(0, -1); });
  const save = () => {
    const s = svg.current!.cloneNode(true) as SVGSVGElement;
    s.querySelectorAll('[role=button]').forEach(b => b.remove());
    s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', '1080'); s.setAttribute('height', '1080'); s.setAttribute('style', 'background:#6a2cff;color:#fff');
    const url = URL.createObjectURL(new Blob([s.outerHTML], { type: 'image/svg+xml' })), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 1080;
      const g = c.getContext('2d')!; g.fillStyle = '#6a2cff'; g.fillRect(0, 0, 1080, 1080); g.drawImage(img, 0, 0);
      const a = document.createElement('a'); a.download = 'my-kolam.png'; a.href = c.toDataURL('image/png'); a.click(); URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  const some = lines.some(l => l.length > 1), tip = lines.at(-1)?.at(-1);

  return (
    <div className="draw">
      <div>
        <h3>Now draw yours</h3>
        <p>Tap one dot after another, or drag across them. Your line repeats on all four sides.</p>
        <div className="row">
          <button className="btn" onClick={save} disabled={!some}>Save as image</button>
          <button className="btn line" onClick={undo} disabled={!lines.length}>Undo</button>
          <button className="btn line" onClick={() => setLines([])} disabled={!lines.length}>Clear</button>
        </div>
      </div>
      <svg ref={svg} viewBox={`-.5 -.5 ${N} ${N}`} role="group" aria-label="Kolam drawing board" data-lines={lines.filter(l => l.length > 1).length}
        onPointerDown={e => { const p = near(e, 0.5); if (!p) return; drag.current = true; add(p); }}
        onPointerMove={e => { if (!drag.current || !e.buttons) return; const p = near(e, 0.36); if (p) add(p); }}
        onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        {[0, 1, 2, 3].map(q => lines.map((l, i) => <path key={`${q}-${i}`} d={smooth(l.map(p => turn(p, q)))} fill="none" stroke="currentColor" strokeWidth=".085" strokeLinecap="round" strokeLinejoin="round" />))}
        {Array.from({ length: N * N }, (_, i) => { const x = i % N, y = Math.floor(i / N); return <circle key={i} cx={x} cy={y} r={same(tip, [x, y]) ? 0.13 : 0.07} fill="currentColor" />; })}
        {Array.from({ length: N * N }, (_, i) => {
          const p: P = [i % N, Math.floor(i / N)];
          return <circle key={i} cx={p[0]} cy={p[1]} r=".42" fill="transparent" role="button" tabIndex={i ? -1 : 0} aria-label={`Dot row ${p[1] + 1}, column ${p[0] + 1}`}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(p); return; }
              const m = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: N, ArrowUp: -N }[e.key]; if (!m) return;
              e.preventDefault(); const all = e.currentTarget.parentElement!.querySelectorAll<SVGElement>('[role=button]'); all[i + m]?.focus();
            }} />;
        })}
      </svg>
    </div>
  );
}
