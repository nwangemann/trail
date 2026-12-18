import { expect, test, type Page } from '@playwright/test';

// The reveal: on a first visit to home the camera crests the rim, the name lights and then the
// words come in. It plays only there, never under reduced motion, and any input ends it.

async function drawn(page: Page, path: string) {
  await page.goto(path);
  // A freshly started browser on a machine without a GPU can take several seconds to draw its
  // first scene, as in the loading tests.
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
}

test('home opens with the reveal: the picture moves, then the words come in', async ({ page }) => {
  await drawn(page, '/?quality=off');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  const words = page.locator('.lower-third');
  // The words wait, clear but still there to reach.
  await expect(dock).toHaveClass(/before-reveal/);
  await expect(words).toHaveClass(/before-reveal/);
  await expect(dock).toHaveCSS('opacity', '0');
  await expect(dock.getByRole('link', { name: /Career/ })).toBeVisible();
  // They come in by themselves, and then the picture comes to rest.
  await expect(dock).not.toHaveClass(/before-reveal/, { timeout: 15_000 });
  await expect(words).not.toHaveClass(/before-reveal/);
  await expect(dock).toHaveCSS('opacity', '1');
});

test('any key ends the reveal at once', async ({ page }) => {
  await drawn(page, '/?quality=off');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await expect(dock).toHaveClass(/before-reveal/);
  await page.keyboard.press('Shift');
  await expect(dock).not.toHaveClass(/before-reveal/, { timeout: 500 });
  await expect(page.locator('.lower-third')).not.toHaveClass(/before-reveal/);
  // Nothing was chosen: the visitor is still at home.
  await expect(page).not.toHaveURL(/#\/\w/);
});

test('a press ends the reveal, and choosing a section during it goes there', async ({ page }) => {
  await drawn(page, '/?quality=off');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await expect(dock).toHaveClass(/before-reveal/);
  await dock.getByRole('link', { name: /Contact/ }).click();
  await expect(page).toHaveURL(/#\/contact$/);
  await expect(dock).not.toHaveClass(/before-reveal/);
});

test('a link to another place opens without the reveal, and coming home does not play it', async ({
  page,
}) => {
  await drawn(page, '/?quality=off#/contact');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await expect(dock).not.toHaveClass(/before-reveal/);
  await page.keyboard.press('1');
  await expect(page.locator('.lower-third')).toBeVisible();
  await expect(page.locator('.lower-third')).not.toHaveClass(/before-reveal/);
});

test('under reduced motion there is no reveal: the view is whole from the first frame', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await drawn(page, '/?quality=off');
  await expect(page.getByRole('navigation', { name: 'Sections' })).not.toHaveClass(/before-reveal/);
  await expect(page.locator('.lower-third')).not.toHaveClass(/before-reveal/);
  const canvas = page.locator('canvas');
  // A cresting camera would still be on its way at the first of these. (The fire and the
  // stars hold still under reduced motion, as the accessibility tests check.)
  await page.waitForTimeout(400);
  const early = await canvas.screenshot();
  await page.waitForTimeout(1500);
  const late = await canvas.screenshot();
  expect(early.equals(late)).toBe(true);
});
