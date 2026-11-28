import { expect, test } from '@playwright/test';

test('the resume loads with every section', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Nathan Wangemann' })).toBeVisible();
  for (const name of ['Career', 'Projects', 'Skills', 'Contact']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: 'github.com/nwangemann' })).toBeVisible();
});
