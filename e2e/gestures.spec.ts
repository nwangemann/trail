import { expect, test } from '@playwright/test';

test('one trackpad flick over the scene moves exactly one stop', async ({ page }) => {
  await page.goto('/#/career/origins');
  await expect(page.locator('canvas')).toBeVisible();
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  // A flick and its inertia tail: 40 events, 16 ms apart, fading out.
  for (let i = 0; i < 40; i++) {
    await page.mouse.wheel(0, Math.max(2, 90 * 0.9 ** i));
    await page.waitForTimeout(16);
  }
  await expect(page).toHaveURL(/#\/career\/promineo$/);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/#\/career\/promineo$/);

  // After a pause, a flick the other way steps back.
  await page.mouse.wheel(0, -120);
  await expect(page).toHaveURL(/#\/career\/origins$/);
});

test('the wheel does nothing over the dock, or at home', async ({ page }) => {
  await page.goto('/#/career/origins');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await dock.hover();
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(400);
  await expect(page).toHaveURL(/#\/career\/origins$/);

  await page.goto('/#/');
  await expect(page.locator('canvas')).toBeVisible();
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(400);
  await expect(page).toHaveURL(/#\/$/);
});
