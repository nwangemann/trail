import { expect, test, type Page } from '@playwright/test';
import { PROJECTS } from '../../src/content/projects.ts';
import { PROFILE } from '../../src/content/resume.ts';

// The build as GitHub Pages serves it, under `/trail/` (ADR 7): every request stays under the
// base and succeeds, the scene loads, deep links open, and a project's screenshots load.

/** Records every request that failed or left the `/trail/` base. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('response', (r) => {
    const url = new URL(r.url());
    if (url.origin !== 'http://localhost:4179') return;
    if (!url.pathname.startsWith('/trail/')) problems.push(`outside the base: ${url.pathname}`);
    else if (r.status() >= 400) problems.push(`${r.status()} ${url.pathname}`);
  });
  page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  return problems;
}

test('the scene loads at home and every space opens from its link', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/trail/');
  await expect(page.locator('.world.ready')).toBeAttached({ timeout: 60_000 });
  await expect(page.locator('p[role="status"]')).toHaveText(/^Home/);
  for (const [hash, status] of [
    ['#/career/hovrtek', /stop \d of \d$/],
    ['#/projects', /^Projects/],
    ['#/contact', /^Contact/],
  ] as const) {
    await page.evaluate((h) => (location.hash = h), hash);
    await expect(page.locator('p[role="status"]')).toHaveText(status);
  }
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
});

test("a project's deep link opens its panel and loads its screenshots", async ({ page }) => {
  const project = PROJECTS.find((p) => p.screenshots.length > 0)!;
  const problems = watch(page);
  const shots = new Set<string>();
  page.on('response', (r) => {
    if (r.url().includes('/screenshots/') && r.ok()) shots.add(new URL(r.url()).pathname);
  });
  await page.goto(`/trail/#/projects/${project.name}`);
  await expect(page.locator('.world.ready')).toBeAttached({ timeout: 60_000 });
  await expect(page.getByRole('img').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(problems).toEqual([]);
  expect(shots).toContain(`/trail/${project.screenshots[0]!.src}`);
});

test('the plain page and its icon come from the base', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/trail/?plain');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(icon).toMatch(/^\/trail\//);
  expect((await page.request.get(icon!)).ok()).toBe(true);
  // The build wrote the JSON-LD Person, naming the Pages address.
  const ld = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '',
  ) as { '@type': string; name: string; url: string };
  expect(ld['@type']).toBe('Person');
  expect(ld.name).toBe(PROFILE.name);
  expect(ld.url).toBe('https://nwangemann.github.io/trail/');
  expect(problems).toEqual([]);
});
