import { expect, test } from '@playwright/test';

test('the plain resume loads with every section', async ({ page }) => {
  await page.goto('/?plain');
  await expect(page.getByRole('heading', { level: 1, name: 'Nathan Wangemann' })).toBeVisible();
  for (const name of ['Career', 'Projects', 'Skills', 'Contact']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'github.com/nwangemann' })).toBeVisible();
});

test('the scene starts without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  // Once the hand-over is done: while the resume fades out under the scene it is inert, but
  // still in the page (for 0.4 s; WebKit takes longer to get there).
  await expect(page.locator('.resume-layer')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Nathan Wangemann/);
  expect(errors).toEqual([]);
});

test('a link in another spelling is rewritten to the canonical one', async ({ page }) => {
  await page.goto('/#/Career/HOVRTEK/');
  await expect(page).toHaveURL(/#\/career\/hovrtek$/);
  await page.goto('/#/projects/solar');
  await page.goBack();
  await expect(page).toHaveURL(/#\/career\/hovrtek$/);
});
