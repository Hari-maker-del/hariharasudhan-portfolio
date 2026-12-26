import { expect, test } from '@playwright/test';
import Axe from '@axe-core/playwright';

test.beforeEach(({ page }) => { page.on('pageerror', e => { throw e; }); });
const wide = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('still page: all content, accessible, nothing broken', async ({ page }) => {
  const bad = []; page.on('response', r => r.status() >= 400 && bad.push(r.url()));
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/on3d/); await expect(page.locator('canvas')).toHaveCount(0);
  for (const n of ['Hariharasudhan P', 'Puthumai Ulavan', 'A farm on one table', 'Runbook Following Agent', 'CampusOS', 'VSB Noticeboard', 'Cattle & Buffalo Breed Analyzer', 'About', 'Let’s talk']) await expect(page.getByRole('heading', { name: n, exact: true })).toBeVisible();
  for (const i of await page.locator('main img').all()) { await i.scrollIntoViewIfNeeded(); await expect.poll(() => i.evaluate(e => e.naturalWidth)).toBeGreaterThan(0); }
  expect(await wide(page)).toBeLessThanOrEqual(0); expect(bad).toEqual([]);
  expect((await new Axe({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});
for (const [button, word] of [['Approve', 'approved'], ['Skip', 'skipped']]) test(`runbook waits, then ${button} works`, async ({ page }) => {
  await page.goto('/?view=2d'); await page.locator('#demo').scrollIntoViewIfNeeded(); const demo = page.locator('#demo');
  await expect(demo).toHaveAttribute('data-status', 'waiting', { timeout: 15000 }); await page.waitForTimeout(2000); await expect(demo).toHaveAttribute('data-status', 'waiting');
  await demo.getByRole('button', { name: button }).click(); await expect(demo.getByRole('status')).toHaveText(`Finished. You ${word} rm old.log.`, { timeout: 10000 });
});
test('links and touch targets', async ({ page }) => {
  await page.goto('/?view=2d');
  for (const h of ['mailto:pvhari41@gmail.com', 'https://github.com/Hari-maker-del', 'https://www.linkedin.com/in/hariharasudhan-p-b788b5372/', 'https://puthumai-ulavan.vercel.app']) await expect(page.locator(`a[href="${h}"]`).first()).toBeVisible();
  const cv = await page.request.get('/assets/Hariharasudhan_P_Resume.pdf'); expect(cv.status()).toBe(200); expect((await cv.body()).subarray(0, 4).toString()).toBe('%PDF');
  await page.locator('summary').click();
  const small = await page.locator('a:not(.skip),button,summary').evaluateAll(a => a.filter(e => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML)); expect(small).toEqual([]);
  await page.keyboard.press('Escape'); await expect(page.locator('details')).not.toHaveAttribute('open');
});
test('falls back when the graphics context is lost', async ({ page }) => {
  await page.goto('/?view=3d'); await expect(page.locator('canvas')).toHaveCount(1, { timeout: 20000 });
  await page.locator('canvas').evaluate(c => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await expect(page.locator('html')).not.toHaveClass(/on3d/); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await expect(page.locator('.shot').first()).toBeVisible();
});
test('no graphics chip: still page', async ({ page }) => { await page.goto('/'); await expect(page.locator('html')).not.toHaveClass(/on3d/); await expect(page.locator('#runbook .shot')).toBeVisible(); });
test('3D: menu opens each room and the runbook starts', async ({ page }) => {
  test.setTimeout(100_000); // drawn without a graphics chip, at about one frame a second
  await page.goto('/?view=3d'); await expect(page.locator('canvas')).toHaveCount(1, { timeout: 20000 });
  await page.locator('summary').click(); await page.locator('header').getByRole('link', { name: 'Runbook Following Agent' }).click();
  await expect(page.locator('#runbook h2')).toBeInViewport({ timeout: 15000 }); await expect(page.locator('#demo')).not.toHaveAttribute('data-status', 'idle', { timeout: 60000 });
  await page.locator('header').getByRole('link', { name: 'Contact' }).click(); await expect(page.locator('#contact h2')).toBeInViewport({ timeout: 15000 }); expect(await wide(page)).toBeLessThanOrEqual(0);
});
test('3D: a link straight to a section lands there', async ({ page }) => { await page.goto('/?view=3d#breed'); await expect(page.locator('#breed h2')).toBeInViewport({ timeout: 20000 }); await page.waitForTimeout(1500); expect(Math.abs(await page.locator('#breed').evaluate(e => e.getBoundingClientRect().top))).toBeLessThan(4); });
test('3D: a link straight to a room lands at its viewing point', async ({ page }) => { await page.goto('/?view=3d#noticeboard'); await expect(page.locator('#noticeboard h2')).toBeInViewport({ timeout: 20000 }); await page.waitForTimeout(1500); expect(Math.abs(await page.evaluate(() => document.getElementById('noticeboard').getBoundingClientRect().top + innerHeight * 1.45))).toBeLessThan(60); });
test('still page: every menu link lands on its section', async ({ page }) => {
  await page.goto('/?view=2d');
  for (const id of ['puthumai', 'runbook', 'campusos', 'noticeboard', 'breed', 'about', 'contact']) {
    if (!['about', 'contact'].includes(id)) await page.locator('summary').click();
    await page.locator(`header a[href="#${id}"]`).click(); await expect(page.locator(`#${id} h2`)).toBeInViewport({ timeout: 8000 }); await expect(page.locator(`#${id} h2`)).toBeFocused();
  }
});
test('still page: farm buttons change the picture', async ({ page }) => {
  await page.goto('/?view=2d');
  for (const [n, name] of [[1, 'Expenses'], [2, 'Weather'], [0, 'Crops']]) {
    await page.locator('#farm').getByRole('button', { name }).click(); const i = page.locator('#farm .shot');
    await expect(i).toHaveAttribute('src', `/shots/farm-${n}.webp`); await expect.poll(() => i.evaluate(e => e.complete && e.naturalWidth)).toBe(1040);
  }
});
test('3D: farm buttons move through the views', async ({ page }) => {
  await page.goto('/?view=3d#farm'); await expect(page.locator('#farm h2')).toBeInViewport({ timeout: 20000 });
  await page.locator('#farm').getByRole('button', { name: 'Weather' }).click(); await expect(page.locator('#farm li').nth(2)).toHaveClass('on', { timeout: 20000 });
});
test('3D: a tap before the 3D has loaded still lands', async ({ page }) => {
  await page.route(/scene-.*\.js/, async r => { await new Promise(f => setTimeout(f, 4000)); await r.continue(); });
  await page.goto('/?view=3d#farm'); await page.locator('#farm').getByRole('button', { name: 'Weather' }).dispatchEvent('click');
  await expect(page.locator('canvas')).toHaveCount(1, { timeout: 20000 }); await expect(page.locator('#farm li').nth(2)).toHaveClass('on', { timeout: 15000 });
});
test('help desk: each question reaches its service and completes', async ({ page }) => {
  await page.goto('/?view=2d'); const d = page.locator('#desk');
  for (const [q, end] of [['IT department appointment venum', 'Book Appointment: completed.'], ['எனக்கு உதவி வேண்டும்', 'Support Ticket: resolved.']]) {
    await d.getByRole('button', { name: q }).click(); await expect(d.getByRole('button', { name: q })).toHaveAttribute('aria-pressed', 'true'); await expect(d.getByRole('status')).toHaveText(end, { timeout: 15000 });
  }
});
test('3D: the help desk opens from the menu, and walking on skips the risky command', async ({ page }) => {
  test.setTimeout(100_000);
  await page.goto('/?view=3d#runbook'); await expect(page.locator('#demo')).toHaveAttribute('data-status', 'waiting', { timeout: 40000 });
  await page.locator('summary').click(); await page.locator('header').getByRole('link', { name: 'CampusOS' }).click();
  await expect(page.locator('#campusos h2')).toBeInViewport({ timeout: 15000 }); await expect(page.locator('#desk [aria-pressed=true]')).toHaveCount(1, { timeout: 30000 });
  await expect(page.locator('#demo > p')).toContainText('skipped', { timeout: 20000 });
});
test('still page: the notice filter works', async ({ page }) => {
  await page.goto('/?view=2d#noticeboard'); const b = page.locator('#board'); await b.getByRole('button', { name: 'Placement' }).click();
  await expect(b.getByRole('status')).toContainText('1 of 7 notices: Placement Cell Registration'); await expect(b.locator('[aria-pressed=true]')).toHaveText('Placement');
  await b.getByRole('button', { name: 'All' }).click(); await expect(b.getByRole('status')).toContainText('All 7');
});
test('3D: the gallery opens from the menu and brings notices forward', async ({ page }) => {
  test.setTimeout(100_000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?view=3d'); await expect(page.locator('canvas')).toBeVisible({ timeout: 20000 });
  await page.locator('summary').click(); await page.locator('header').getByRole('link', { name: 'VSB Noticeboard' }).click();
  await expect(page.locator('#noticeboard h2')).toBeInViewport({ timeout: 15000 }); await expect(page.locator('#board [aria-pressed=true]')).toHaveText('Examination', { timeout: 60000 });
  await page.locator('#board').getByRole('button', { name: 'General' }).click(); await expect(page.locator('#board [role=status]')).toContainText('Orientation'); expect(errors).toEqual([]);
});
test('still page: contact has its picture and every link', async ({ page }) => {
  await page.goto('/?view=2d#contact'); const c = page.locator('#contact'); await expect(c.locator('h2')).toBeInViewport();
  for (const n of ['pvhari41@gmail.com', 'LinkedIn', 'GitHub', 'Resume']) await expect(c.getByRole('link', { name: n })).toBeVisible();
  expect(await c.evaluate(e => getComputedStyle(e).backgroundImage)).toContain('roof.webp'); expect((await page.request.get('/roof.webp')).ok()).toBe(true);
});
test('3D: contact opens on the rooftop and its links can be used', async ({ page }) => {
  test.setTimeout(100_000); const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/?view=3d'); await expect(page.locator('canvas')).toBeVisible({ timeout: 20000 }); await page.locator('header').getByRole('link', { name: 'Contact' }).click();
  await expect(page.locator('#contact h2')).toBeInViewport({ timeout: 15000 }); await expect(page.locator('#contact .copy')).toHaveCSS('opacity', '1', { timeout: 15000 });
  for (const n of ['pvhari41@gmail.com', 'LinkedIn', 'GitHub', 'Resume']) { const l = page.locator('#contact').getByRole('link', { name: n }); await expect(l).toBeInViewport({ ratio: 1 }); await l.click({ trial: true }); }
  await page.locator('header').getByRole('link', { name: 'About' }).click(); await expect(page.locator('#about h2')).toBeInViewport({ timeout: 15000 }); expect(errors).toEqual([]);
});
test('resume opens on the page, zooms, downloads and closes', async ({ page }) => {
  await page.goto('/?view=2d'); const open = page.locator('header').getByRole('link', { name: 'Resume' }), box = page.getByRole('dialog', { name: 'Resume' });
  await open.click(); await expect(box.getByRole('img')).toBeVisible(); expect(await box.getByRole('img').evaluate(i => i.naturalWidth)).toBe(1406);
  const width = () => box.getByRole('img').evaluate(i => i.clientWidth), before = await width(); await box.getByRole('button', { name: 'Zoom in' }).click(); expect(await width()).toBeGreaterThan(before * 1.5);
  const [file] = await Promise.all([page.waitForEvent('download'), box.getByRole('link', { name: 'Download PDF' }).click()]); expect(file.suggestedFilename()).toBe('Hariharasudhan_P_Resume.pdf');
  const small = await box.locator('a,button').evaluateAll(a => a.filter(e => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML)); expect(small).toEqual([]);
  expect((await new Axe({ page }).include('#resume').analyze()).violations.map(v => v.id)).toEqual([]); expect(await wide(page)).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape'); await expect(box).toBeHidden(); await expect(open).toBeFocused();
});
test('resume preview that cannot load says so, and works on the next try', async ({ page }) => {
  await page.route('**/resume.webp', r => r.abort()); await page.goto('/?view=2d'); const open = page.locator('header').getByRole('link', { name: 'Resume' }), box = page.getByRole('dialog', { name: 'Resume' });
  await open.click(); await expect(box.getByRole('status')).toContainText('could not load'); await expect(box.getByRole('link', { name: 'Download PDF' })).toBeVisible(); await box.getByRole('button', { name: 'Close' }).click();
  await page.unroute('**/resume.webp'); await open.click(); await expect(box.getByRole('img')).toBeVisible();
});
test('3D: resume opens over the walk, and About links lead back into rooms', async ({ page }) => {
  test.setTimeout(100_000); const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.goto('/?view=3d'); await expect(page.locator('canvas')).toBeVisible({ timeout: 20000 });
  await page.locator('header').getByRole('link', { name: 'Resume' }).click(); const box = page.getByRole('dialog', { name: 'Resume' }); await expect(box.getByRole('img')).toBeVisible({ timeout: 15000 }); await box.getByRole('button', { name: 'Close' }).click(); await expect(box).toBeHidden();
  await page.locator('header').getByRole('link', { name: 'About' }).click(); await expect(page.locator('#about h2')).toBeInViewport({ timeout: 15000 });
  await page.getByRole('link', { name: 'Ask the help desk' }).click(); await expect(page.locator('#campusos h2')).toBeInViewport({ timeout: 20000 }); expect(errors).toEqual([]);
});
