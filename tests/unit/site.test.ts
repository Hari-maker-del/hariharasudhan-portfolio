import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { demo, idle, isRisky, steps, type Demo } from '../../src/runbook';
import { person, projects, scenes } from '../../src/content';
import { kolam } from '../../src/kolam';
import { cowDots, sdf } from '../../src/cow';

const toGate = () => { let s: Demo = demo(idle, 'start'); for (let i = 0; i < 4; i++) s = demo(s, 'tick'); return s; };

describe('runbook demo', () => {
  it('stops at rm old.log and ignores time passing', () => {
    const s = toGate();
    expect(steps[s.at]).toBe('rm old.log'); expect(s.status).toBe('waiting'); expect(demo(s, 'tick')).toBe(s);
  });
  it.each(['approve', 'skip'] as const)('%s records the choice and finishes', a => {
    let s = demo(toGate(), a);
    expect(s.results[4]).toBe(a === 'approve' ? 'approved' : 'skipped');
    s = demo(demo(s, 'tick'), 'tick'); expect(s.status).toBe('done'); expect(s.results).toHaveLength(7);
  });
  it('cannot be approved before the gate', () => { const s = demo(idle, 'start'); expect(demo(s, 'approve')).toBe(s); });
  it('flags whole words only', () => { expect(isRisky('sudo ls')).toBe(true); expect(isRisky('cat term.txt')).toBe(false); });
});

describe('content', () => {
  it('has a scene for every project, in order', () => { expect(scenes.slice(1, 6).map(s => s.id)).toEqual(projects.map(p => p.id)); });
  it('ships every file it points to', () => {
    expect(existsSync(`public${person.resume}`)).toBe(true); expect(readFileSync(`public${person.resume}`).subarray(0, 4).toString()).toBe('%PDF');
    for (const p of projects) if (p.shot) for (const w of [480, 960]) expect(existsSync(`public/shots/${p.shot.src}-${w}.webp`), p.shot.src).toBe(true);
  });
  it('uses https links only', () => { for (const p of projects) for (const l of [p.live, p.code]) if (l) expect(l).toMatch(/^https:\/\//); });
  it('keeps text readable on every world (WCAG AA)', () => {
    const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    for (const s of scenes) for (const [a, b] of [[s.fg, s.bg], [s.soft, s.bg], [s.onAccent, s.accent]]) expect(ratio(a, b), s.id).toBeGreaterThanOrEqual(4.5);
  });
});

describe('geometry', () => {
  it('is one closed line', () => { const [a, b] = [kolam(0), kolam(1)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-9); });
  it('puts every cow dot on the cow', () => { const { pos } = cowDots(300); for (let i = 0; i < 900; i += 3) expect(Math.abs(sdf([pos[i], pos[i + 1], pos[i + 2]]))).toBeLessThan(0.05); });
});
