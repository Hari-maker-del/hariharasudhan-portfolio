import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ask, done, next, questions, services, words } from '../../src/requests.js';
import { kinds, notices, show, words as told } from '../../src/notices.js';
import { demo, idle, isRisky, steps } from '../../src/runbook.ts';

const html = readFileSync('index.html', 'utf8');
const run = choice => { let s = demo(idle, 'start'); for (let i = 0; i < 20 && s.status !== 'done'; i++) s = demo(s, s.status === 'waiting' ? choice : 'tick'); return s; };

test('only rm old.log is held', () => expect(steps.filter(isRisky)).toEqual(['rm old.log']));
test('the gate cannot be passed without a decision', () => {
  let s = demo(idle, 'start'); for (let i = 0; i < 20; i++) s = demo(s, 'tick');
  expect(s.status).toBe('waiting'); expect(steps[s.at]).toBe('rm old.log');
});
test.each([['approve', 'approved'], ['skip', 'skipped']])('%s finishes the run', (a, r) => { const s = run(a); expect(s.status).toBe('done'); expect(s.results[4]).toBe(r); expect(s.results).toHaveLength(7); });
test('every local file the page names exists', () => {
  const files = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m => m[1]).filter(f => !f.startsWith('/src/')); expect(files.length).toBeGreaterThan(8);
  for (const f of [...files, '/og.jpg', '/relief.webp']) expect(existsSync(`public${f}`), f).toBe(true);
});
test('every in-page link has a target', () => { for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) expect(html, id).toContain(`id="${id}"`); });
test('images have a description and a size', () => { for (const [img] of html.matchAll(/<img[^>]+>/g)) { expect(img).toMatch(/alt="[^"]+"/); expect(img).toMatch(/width="\d+" height="\d+"/); } });
test.each(questions.map((q, i) => [q.text, i]))('request "%s" passes every stage, then stops', (_, i) => {
  let s = ask(i), seen = []; while (!done(s)) { s = next(s); seen.push(words(s)); } expect(seen).toHaveLength(questions[i].stages.length + 1); expect(next(s)).toEqual(s); expect(services[questions[i].service]).toBeTruthy();
});
test('the page lists the same questions as the help desk', () => { for (const q of questions) expect(html).toContain(`>${q.text}</button>`); });
test.each(kinds)('the %s filter shows only its own notices', k => { const l = show(k); expect(l.length).toBeGreaterThan(0); expect(l.every(n => n.kind === k)).toBe(true); for (const n of l) expect(told(k)).toContain(n.title); });
test('the page lists every kind, and every notice has one', () => { for (const k of ['', ...kinds]) expect(html).toContain(`data-kind="${k}"`); expect(notices.every(n => kinds.includes(n.kind))).toBe(true); expect(html).toContain(told('')); });
test('the resume holds no phone number and no empty CGPA, and names its owner', () => {
  const pdf = readFileSync('public/assets/Hariharasudhan_P_Resume.pdf', 'latin1'), text = [...pdf.matchAll(/\((.*?)\) Tj/g)].map(m => m[1]).join(' ');
  expect(text).toContain('pvhari41@gmail.com'); expect(text).toContain('Pashu Parichay'); expect(text).not.toMatch(/(?:\d[ -]?){10}/); expect(text).not.toMatch(/CGPA/i); expect(pdf).toContain('Hariharasudhan P - Resume');
});
test('the page shows no phone number', () => expect(html.replace(/<[^>]+>/g, ' ')).not.toMatch(/(?:\d[ -]?){10}/));
test('the breed project marks what is not built and has no placeholders', () => { expect(html).not.toContain('Screenshot to be added'); expect(html).toContain('Not built yet'); expect(html).not.toContain('source code is not public'); });
test('the site and the resume give the same graduation date', () => { const pdf = readFileSync('public/assets/Hariharasudhan_P_Resume.pdf', 'latin1'); expect(pdf).toContain('Expected Graduation: May 2029'); expect(html).toContain('Expected graduation May 2029'); expect(html + pdf).not.toContain('May 2028'); });
test.each(['Java, Python, C, C++, JavaScript, TypeScript', 'Tamil, English, Telugu, Malayalam, Hindi'])('the site and the resume both list: %s', l => { expect(html).toContain(l); expect(readFileSync('public/assets/Hariharasudhan_P_Resume.pdf', 'latin1')).toContain(l); });
