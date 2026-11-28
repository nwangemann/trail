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

test('a drag turns the view without opening what it started on; a click opens it', async ({
  page,
}) => {
  await page.goto('/#/projects');
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(500);
  const box = (await page.locator('canvas').boundingBox())!;

  // Find a wagon: a point where the cursor turns to a pointer.
  let spot: { x: number; y: number } | null = null;
  for (let fy = 0.2; fy < 0.8 && !spot; fy += 0.1) {
    for (let fx = 0.1; fx < 0.9 && !spot; fx += 0.05) {
      const x = box.x + box.width * fx;
      const y = box.y + box.height * fy;
      await page.mouse.move(x, y);
      const style = (await page.locator('body').getAttribute('style')) ?? '';
      if (style.includes('cursor: pointer')) spot = { x, y };
    }
  }
  expect(spot).not.toBeNull();
  const { x, y } = spot!;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y + 20, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/#\/projects$/);

  // Let the view ease back, then a still click on the same spot opens the wagon.
  await page.waitForTimeout(1200);
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/#\/projects\/[^/]+$/);
});
