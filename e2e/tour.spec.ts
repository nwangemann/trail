import { expect, test } from '@playwright/test';
import { PROJECTS } from '../src/content/projects.ts';
import { CAREER } from '../src/content/resume.ts';
import { describeRoute } from '../src/core/describe.ts';
import { formatRoute, type Route } from '../src/core/route.ts';

/** Every place in the world: home, both overviews, each stop, each project, contact. */
const ROUTES: Route[] = [
  { space: 'home' },
  { space: 'career', stop: null },
  ...CAREER.map((s): Route => ({ space: 'career', stop: s.id })),
  { space: 'projects', project: null },
  ...PROJECTS.map((p): Route => ({ space: 'projects', project: p.name })),
  { space: 'contact' },
];

// The status line counts stops in the order of the visit: the current role first.
const NAMES = { stops: CAREER.toReversed(), projects: PROJECTS };

/**
 * Share of the canvas taken by its most common colour, from a screenshot decoded by the browser
 * itself (no image library). A string script: e2e/ is type-checked without the DOM library.
 */
const flatShare = (png: Buffer) => `(async () => {
  // Decoded from bytes, not a data: URL, which the page's Content Security Policy refuses.
  const bytes = Uint8Array.from(atob('${png.toString('base64')}'), (ch) => ch.charCodeAt(0));
  const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const counts = new Map();
  let samples = 0;
  // Every 7th pixel, colours rounded to 16 levels a channel.
  for (let i = 0; i < data.length; i += 28) {
    const key = (data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    samples++;
  }
  return Math.max(...counts.values()) / samples;
})()`;

for (const route of ROUTES) {
  const link = formatRoute(route);
  test(`the tour: ${link}`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(`console: ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.push(`page: ${e.message}`));
    page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
    page.on('response', (r) => {
      if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`);
    });

    // Anything the Content Security Policy refuses (ADR 8), recorded in the page.
    await page.addInitScript(
      "window.violations = []; document.addEventListener('securitypolicyviolation', (e) => window.violations.push(e.violatedDirective + ' ' + e.blockedURI));",
    );
    await page.goto(`/${link}`);
    await expect(page.getByRole('status')).toHaveText(describeRoute(route, NAMES));
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);

    // Judge the scene alone: hide the interface drawn over it, and let the camera settle.
    // (Through each element's style: the page's policy refuses an added <style> element.)
    await page.evaluate(
      "for (const el of document.querySelectorAll('.dock, .plain-link, .perf')) el.style.visibility = 'hidden';",
    );
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(500);
    // Checked before the screenshot: in WebKit, Playwright takes one by adding a stylesheet of
    // its own, which the page's policy rightly refuses.
    expect(problems).toEqual([]);
    expect(await page.evaluate('window.violations')).toEqual([]);

    const share = (await page.evaluate(flatShare(await canvas.screenshot()))) as number;
    expect(share, 'the canvas is one flat colour').toBeLessThan(0.9);
  });
}

test('the plain page and the About dialog break no rule of the policy', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()}`);
  });
  await page.addInitScript(
    "window.violations = []; document.addEventListener('securitypolicyviolation', (e) => window.violations.push(e.violatedDirective + ' ' + e.blockedURI));",
  );
  await page.goto('/?plain');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/#/career/hovrtek');
  await expect(page.locator('p[role="status"]')).toHaveText(/stop \d of \d$/);
  await page.getByRole('button', { name: 'About' }).click();
  await expect(page.getByRole('dialog', { name: 'About this site' })).toBeVisible();
  expect(problems).toEqual([]);
  expect(await page.evaluate('window.violations')).toEqual([]);
});
