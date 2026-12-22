import { useEffect, useReducer, useRef } from 'react';
import { demo, idle, steps } from './runbook';
import { bus } from './bus';

const words = { passed: 'done', approved: 'approved', skipped: 'skipped' };

export default function RunbookDemo() {
  const [s, act] = useReducer(demo, idle);
  const box = useRef<HTMLDivElement>(null);
  const status = useRef(s.status); status.current = s.status;

  useEffect(() => { bus.runbook = s; }, [s]);
  useEffect(() => {
    if (s.status !== 'running') return;
    const t = setTimeout(() => act('tick'), 950);
    return () => clearTimeout(t);
  }, [s]);
  useEffect(() => { // starts itself the first time it is seen
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && status.current === 'idle') act('start'); }, { threshold: 0.9 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  const last = s.results.at(-1), decided = s.results[4];
  return (
    <div className="demo" ref={box} data-status={s.status}>
      <ol aria-label="Sample runbook">
        {steps.map((c, i) => (
          <li key={c} data-state={s.results[i] ?? (i === s.at && s.status !== 'idle' ? s.status : 'todo')}>
            <span className="sr">Step {i + 1}: {c}, {s.results[i] ? words[s.results[i]] : i === s.at && s.status === 'waiting' ? 'waiting for you' : 'not run yet'}</span>
          </li>
        ))}
      </ol>
      <p role="status">
        {s.status === 'idle' && <>Seven commands, one of them risky.</>}
        {s.status === 'running' && <><code>{steps[s.at]}</code> is safe, so it passes.</>}
        {s.status === 'waiting' && <><code>{steps[s.at]}</code> could delete a file. Let it through?</>}
        {s.status === 'done' && <>Finished. You {decided === 'approved' ? 'approved' : 'skipped'} <code>rm old.log</code>.</>}
      </p>
      <div className="row">
        {s.status === 'waiting'
          ? <><button className="btn" onClick={() => act('approve')}>Approve</button><button className="btn line" onClick={() => act('skip')}>Skip</button></>
          : <button className="btn line" onClick={() => act('start')} disabled={s.status === 'running'}>{last ? 'Run it again' : 'Run the sample'}</button>}
        <small>A demo. No command really runs.</small>
      </div>
    </div>
  );
}
