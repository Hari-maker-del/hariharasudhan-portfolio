// Flat drawings of each world. They are the whole show in the 2D version,
// and stand in while the 3D loads.
import { dots, kolamPath } from './kolam';
import cow from './data/cow2d';
import { person, type SceneId } from './content';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function Field() {
  return (
    <svg viewBox="0 0 600 480">
      <circle cx="300" cy="215" r="150" fill="#ffb454" opacity=".22" /><circle cx="300" cy="215" r="96" fill="#ffb454" />
      <path d="M0 236Q150 190 300 226T600 220V480H0Z" fill="#1c6b3c" />
      {range(13).map(i => <path key={i} d={`M${300 + (i - 6) * 14} 232L${300 + (i - 6) * 104} 480`} stroke="#0f3d24" strokeWidth={9} />)}
      {range(6).flatMap(r => range(9).map(i => {
        const s = 0.35 + r * 0.24, x = 300 + (i - 4) * (24 + r * 15), y = 262 + r * r * 5 + r * 16;
        return <path key={`${r}-${i}`} transform={`translate(${x} ${y}) scale(${s})`} d="M0 0Q-4 -26 -20 -36M0 0Q0 -30 0 -52M0 0Q4 -26 20 -36" fill="none" stroke={r % 2 ? '#7fdc8c' : '#52c56e'} strokeWidth="7" strokeLinecap="round" />;
      }))}
    </svg>
  );
}
function Board() {
  const c = ['#fff', '#6a2cff', '#fff', '#fff', '#fff', '#ff6b4a', '#fff', '#fff', '#6a2cff', '#fff', '#fff', '#fff'];
  return (
    <svg viewBox="0 0 600 480">
      <path d="M150 380V460M450 380V460" stroke="#1a1400" strokeWidth="16" strokeLinecap="round" /><rect x="50" y="50" width="500" height="340" rx="14" fill="#1a1400" />
      {c.map((f, i) => {
        const x = 78 + (i % 4) * 114, y = 76 + Math.floor(i / 4) * 100, ink = f === '#fff' ? '#1a1400' : '#fff';
        return <g key={i}><rect x={x} y={y} width="100" height="86" rx="4" fill={f} /><path d={`M${x + 14} ${y + 34}h72M${x + 14} ${y + 50}h72M${x + 14} ${y + 66}h44`} stroke={ink} strokeWidth="5" opacity=".75" /><circle cx={x + 50} cy={y + 11} r="6" fill="#ffc91f" stroke="#1a1400" strokeWidth="2" /></g>;
      })}
    </svg>
  );
}
function Campus() {
  const b: [number, number, number][] = [[30, 110, 150], [150, 90, 220], [250, 100, 310], [360, 90, 200], [460, 110, 150]];
  return (
    <svg viewBox="0 0 600 480">
      <path d="M0 440H600" stroke="#5ff0dc" strokeWidth="4" />
      {b.map(([x, w, h], n) => <g key={x}><rect x={x} y={440 - h} width={w} height={h} fill={n % 2 ? '#0b6d70' : '#0e8285'} />
        {range(Math.floor(h / 44)).flatMap(j => range(3).map(i => <rect key={`${i}-${j}`} x={x + 14 + i * ((w - 28) / 3)} y={440 - h + 18 + j * 42} width={(w - 28) / 3 - 8} height="22" fill={(i * 3 + j + n) % 5 ? '#ffe9a8' : '#04474a'} />))}</g>)}
      <path d="M250 130L300 82L350 130Z" fill="#5ff0dc" />
    </svg>
  );
}
function Gate() {
  return (
    <svg viewBox="0 0 600 480">
      <path d="M0 290H600" stroke="#6fa8ff" strokeWidth="6" />
      {[40, 115, 190, 265, 520, 575].map(x => <circle key={x} cx={x} cy="290" r="17" fill={x < 380 ? '#6fa8ff' : '#0a1738'} stroke="#6fa8ff" strokeWidth="5" />)}
      <rect x="342" y="170" width="112" height="170" fill="#0a1738" />
      {range(4).map(i => <path key={i} d={`M${360 + i * 25} 170V338`} stroke="#ffb454" strokeWidth="9" />)}
      <path d="M346 215H450M346 290H450" stroke="#ffb454" strokeWidth="9" />
      <path d="M322 100H474V170H322ZM322 170H346V350H322ZM450 170H474V350H450ZM312 350H356V372H312ZM440 350H484V372H440Z" fill="#fff" />
    </svg>
  );
}
const Cow = () => <svg viewBox="-92 -124 194 134"><path d={cow} stroke="#ffd9b0" strokeWidth="1.9" strokeLinecap="round" /><path d="M10 -122V6" stroke="#ff8a4a" strokeWidth="1.2" /></svg>;
export const Kolam = ({ width = 3.4 }: { width?: number }) => (
  <svg viewBox="-172 -172 344 344">
    <path d={kolamPath()} fill="none" stroke="currentColor" strokeWidth={width} strokeLinejoin="round" />
    {dots().map(([x, y, s], i) => <circle key={i} cx={(x * 100).toFixed(1)} cy={(y * 100).toFixed(1)} r={(s * 3).toFixed(1)} fill="currentColor" />)}
  </svg>
);
export const Mark = () => <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" d="M32 24C20 2 44 2 32 24C54 12 54 52 32 40C44 62 20 62 32 40C10 52 10 12 32 24Z" /><circle cx="32" cy="32" r="3.6" fill="currentColor" /></svg>;

const art: Partial<Record<SceneId, () => React.ReactNode>> = {
  top: () => <p className="tamil" lang="ta"><span>{person.tamil.slice(0, 5)}</span><span>{person.tamil.slice(5)}</span></p>,
  puthumai: Field, noticeboard: Board, campusos: Campus, runbook: Gate, breed: Cow, contact: () => <Kolam />,
};
export default function Art({ id }: { id: SceneId }) {
  const A = art[id];
  return A ? <div className={`art art-${id}`} aria-hidden="true"><A /></div> : null;
}
