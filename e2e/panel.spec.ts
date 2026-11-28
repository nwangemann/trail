import { expect, test } from '@playwright/test';

test('a career stop opens its panel, and Next and Previous step along the street', async ({
  page,
}) => {
  await page.goto('/#/career/hovrtek');
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText(
    'React Native Associate Developer',
  );
  await expect(panel).toContainText('Stop 3 of 7');
  await expect(panel).toContainText('Hovrtek');

  await panel.getByRole('link', { name: 'Next' }).click();
  await expect(page).toHaveURL(/#\/career\/busyhuman$/);
  await expect(panel).toContainText('Stop 4 of 7');
  await panel.getByRole('link', { name: 'Previous' }).click();
  await expect(page).toHaveURL(/#\/career\/hovrtek$/);

  await panel.getByRole('link', { name: 'Close' }).click();
  await expect(page).toHaveURL(/#\/career$/);
  await expect(panel).toHaveCount(0);
  // Focus goes to the dock, not into the void.
  await expect(
    page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Career' }),
  ).toBeFocused();
});

test('the street ends: no Previous at the first stop, no Next at the last', async ({ page }) => {
  await page.goto('/#/career/origins');
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel.getByRole('link', { name: 'Previous' })).toHaveCount(0);
  await expect(panel.getByRole('link', { name: 'Next' })).toBeVisible();
  await page.goto('/#/career/extra-space-lead');
  await expect(panel.getByRole('link', { name: 'Next' })).toHaveCount(0);
});

test('opened from the keyboard, the panel takes focus and the arrows still step', async ({
  page,
}) => {
  await page.goto('/#/career');
  // The keys listen once the page has started: the status line shows that it has.
  await expect(page.getByRole('status')).toHaveText(/^Career: all 7 stops/);
  await page.keyboard.press('ArrowRight');
  const heading = page
    .getByRole('complementary', { name: 'Career stop' })
    .getByRole('heading', { level: 2 });
  await expect(heading).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#\/career\/promineo$/);
  await expect(heading).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/career$/);
  await expect(
    page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Career' }),
  ).toBeFocused();
});

test('the panel is a sheet above the dock on a phone and a side panel on a wide window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/career/busyhuman');
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  const dock = page.getByRole('navigation', { name: 'Sections' });
  const sheet = (await panel.boundingBox())!;
  const dockBox = (await dock.boundingBox())!;
  expect(sheet.width).toBe(375);
  expect(sheet.y + sheet.height).toBeLessThanOrEqual(dockBox.y);
  // It starts where the camera expects it: 45% of the window from the bottom.
  expect(sheet.y).toBeCloseTo(812 * 0.55, 0);

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(panel).toHaveCSS('width', '420px');
  const side = (await panel.boundingBox())!;
  expect(side.x + side.width).toBe(1280);

  // Scrolling the panel's text does not step along the street.
  await panel.getByRole('group').hover();
  await page.mouse.wheel(0, 600);
  await expect(page).toHaveURL(/#\/career\/busyhuman$/);
});

test('the career overview lists every stop, and each entry opens its stop', async ({ page }) => {
  await page.goto('/#/career');
  const timeline = page.getByRole('navigation', { name: 'Career stops' });
  await expect(timeline.getByRole('link')).toHaveCount(7);
  await expect(timeline.getByRole('link').first()).toContainText('Student');
  await timeline.getByRole('link', { name: /Web Developer/ }).click();
  await expect(page).toHaveURL(/#\/career\/busyhuman$/);
  // The legend belongs to the overview only.
  await expect(timeline).toHaveCount(0);
});
