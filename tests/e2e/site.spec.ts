import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const ready = (p: Page) => expect(p.locator('html')).toHaveClass(/on3d/, { timeout: 30_000 });
const top = (p: Page, id: string) => p.locator(`#${id}`).evaluate(e => Math.round(e.getBoundingClientRect().top));
const names = ['Puthumai Ulavan', 'VSB Noticeboard', 'CampusOS', 'Runbook Following Agent', 'Cattle & Buffalo Breed Analyzer'];

test.describe('3D', () => {
  test('starts, draws, and has no page errors or sideways scroll', async ({ page }) => {
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('/?view=3d'); await ready(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hariharasudhan P');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
  test('a deep link opens in 3D', async ({ page }) => { await page.goto('/?view=3d#campusos'); await ready(page); expect(Math.abs(await top(page, 'campusos'))).toBeLessThan(5); });
  test('Work menu jumps straight to a project', async ({ page }) => {
    await page.goto('/?view=3d'); await ready(page);
    await page.getByRole('button', { name: 'Work' }).click();
    for (const n of names) await expect(page.locator('#projects').getByRole('link', { name: n })).toBeVisible();
    await page.locator('#projects').getByRole('link', { name: 'CampusOS' }).click();
    await expect(page.locator('#projects')).toBeHidden();
    await expect.poll(() => top(page, 'campusos')).toBeLessThan(5);
    await expect(page.locator('#campusos .copy')).toHaveCSS('opacity', '1', { timeout: 15_000 });
  });
});

test.describe('page', () => {
  test.use({ reducedMotion: 'reduce' } as never);
  test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });

  test('reduced motion gets the full 2D version, with no 3D download', async ({ page }) => {
    const js: string[] = []; page.on('request', r => js.push(r.url()));
    await page.goto('/'); await page.waitForTimeout(1500);
    await expect(page.locator('canvas')).toHaveCount(0); expect(js.some(u => /Stage/.test(u))).toBe(false);
    for (const n of names) await expect(page.getByRole('heading', { name: n })).toBeVisible();
    for (const id of ['puthumai', 'noticeboard', 'campusos', 'runbook', 'breed', 'contact']) await expect(page.locator(`#${id} .art svg`)).toBeVisible();
  });
  test('work, resume and contact are one tap away on the first screen', async ({ page }) => {
    await page.goto('/'); const s = page.locator('#top');
    for (const n of ['See my work', 'Resume', 'Contact']) await expect(s.getByRole('link', { name: n })).toBeInViewport({ ratio: 1 });
    await s.getByRole('link', { name: 'Contact' }).click(); await expect.poll(() => top(page, 'contact')).toBeLessThan(5);
  });
  test('tap targets are at least 44px', async ({ page }) => {
    await page.goto('/'); await page.getByRole('button', { name: 'Work' }).click();
    const small = await page.locator('a:visible, button:visible').evaluateAll(els => els.filter(e => !e.classList.contains('skip')).map(e => [e.textContent, e.getBoundingClientRect().height, e.getBoundingClientRect().width] as const).filter(([, h, w]) => h < 44 || w < 44));
    expect(small).toEqual([]);
  });
  test('every local link, image and file loads', async ({ page, request }) => {
    await page.goto('/');
    const urls = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map(a => a.getAttribute('href')!).concat([...document.images].map(i => i.getAttribute('src')!)));
    for (const u of new Set(urls)) {
      if (u.startsWith('#')) await expect(page.locator(u)).toHaveCount(1);
      else if (u.startsWith('/')) { const r = await request.get(u); expect(r.status(), u).toBe(200); expect(r.headers()['content-type'], u).not.toContain('text/html'); }
      else expect(u).toMatch(/^(https:|mailto:)/);
    }
  });
  for (const pick of ['Approve', 'Skip']) test(`runbook demo: ${pick}`, async ({ page }) => {
    await page.goto('/'); await page.locator('.demo').scrollIntoViewIfNeeded(); await page.locator('.demo').evaluate(e => e.scrollIntoView({ block: 'center' }));
    await expect(page.locator('.demo')).toHaveAttribute('data-status', 'waiting', { timeout: 12_000 });
    await expect(page.locator('.demo')).toContainText('rm old.log could delete a file');
    await page.getByRole('button', { name: pick, exact: true }).click();
    await expect(page.locator('.demo')).toContainText(`You ${pick === 'Approve' ? 'approved' : 'skipped'} rm old.log`, { timeout: 8000 });
  });
  test('draw a kolam by tap and by keyboard, then undo', async ({ page }) => {
    await page.goto('/'); const b = page.locator('.draw svg'); await b.scrollIntoViewIfNeeded();
    await page.getByLabel('Dot row 1, column 2').click(); await page.getByLabel('Dot row 2, column 3').click();
    await expect(b).toHaveAttribute('data-lines', '1'); await expect(b.locator('path')).toHaveCount(4);
    await page.getByLabel('Dot row 1, column 1').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    const file = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save as image' }).click(); expect((await file).suggestedFilename()).toBe('my-kolam.png');
    await page.getByRole('button', { name: 'Clear' }).click(); await expect(b.locator('path')).toHaveCount(0);
  });
  test('passes automated accessibility checks', async ({ page }) => { await page.goto('/'); const r = await new AxeBuilder({ page: page as never }).analyze(); expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ; ')}`)).toEqual([]); });
});

test('a device without a graphics chip starts in 2D', async ({ page }) => { // this browser draws WebGL on the CPU
  await page.goto('/'); await expect(page.locator('html')).not.toHaveClass(/3d/, { timeout: 10_000 }); await expect(page.locator('#puthumai .art svg')).toBeVisible();
});

test('no WebGL still gets everything', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; });
  await page.goto('/'); await expect(page.locator('html')).not.toHaveClass(/3d/, { timeout: 15_000 });
  await expect(page.locator('#puthumai .art svg')).toBeVisible(); await expect(page.getByRole('heading', { name: 'CampusOS' })).toBeVisible();
});
