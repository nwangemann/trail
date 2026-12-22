import { expect, test, type Page } from '@playwright/test';

// The valley is the menu: at home the street, the camp and the telegraph office each open
// their section, with a name pinned beside each.

async function home(page: Page) {
  // Reduced motion: no reveal, and the camera is at its station at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('p[role="status"]')).toHaveText(/./);
}

/** The point on the scene a label is pinned to, moved `down` pixels onto the place itself. */
async function place(page: Page, space: string, down: number) {
  const pin = page.locator(`.waypoint[data-space="${space}"]`);
  // The scene puts the label in the window on its first frames.
  await expect
    .poll(async () => (await pin.boundingBox())?.x ?? -1, { timeout: 15_000 })
    .toBeGreaterThan(0);
  const box = (await pin.boundingBox())!;
  return { x: box.x, y: box.y + down };
}

test('each place is named at home, and the names are not a second set of links', async ({
  page,
  isMobile,
}) => {
  await home(page);
  await place(page, 'career', 0);
  await expect(page.locator('.waypoint[data-space="career"] > span')).toHaveText('Career');
  await expect(page.locator('.waypoint[data-space="projects"] > span')).toHaveText('Projects');
  await expect(page.locator('.waypoint[data-space="career"] > span')).toBeInViewport();
  await expect(page.locator('.waypoint[data-space="projects"] > span')).toBeInViewport();
  // On an upright phone the office is past the window's edge, and has no name.
  const contact = page.locator('.waypoint[data-space="contact"] > span');
  if (isMobile) await expect(contact).not.toBeInViewport();
  else await expect(contact).toBeInViewport();
  // The dock holds the links; the names are for the eye only.
  await expect(page.locator('.waypoints')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.waypoints a, .waypoints button')).toHaveCount(0);
  // Away from home there are none.
  await page
    .getByRole('navigation', { name: 'Sections' })
    .getByRole('link', { name: /Projects/ })
    .click();
  await expect(page.locator('.waypoint')).toHaveCount(0);
});

for (const [width, height] of [
  [393, 659],
  [360, 640],
  [320, 568],
] as const) {
  test(`no name lies on the title and facts at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await home(page);
    await place(page, 'projects', 0);
    const title = (await page.locator('.lower-third').boundingBox())!;
    for (const space of ['career', 'projects']) {
      const name = page.locator(`.waypoint[data-space="${space}"] > span`);
      await expect(name).toBeInViewport();
      await expect
        .poll(async () => {
          const box = (await name.boundingBox())!;
          return box.y + box.height;
        }, space)
        .toBeLessThanOrEqual(title.y);
    }
  });
}

test('a press on the street opens the career at the current role', async ({ page, isMobile }) => {
  await home(page);
  const at = await place(page, 'career', 16);
  if (isMobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
  await expect(page).toHaveURL(/#\/career\/extra-space-lead$/);
});

test('a press on the camp opens the projects', async ({ page, isMobile }) => {
  await home(page);
  const at = await place(page, 'projects', -30);
  if (isMobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
  await expect(page).toHaveURL(/#\/projects$/);
});

test(
  'the pointer on a place lights its name, and so does its item in the dock',
  { tag: '@desktop' },
  async ({ page }) => {
    await home(page);
    const office = await place(page, 'contact', 16);
    await page.mouse.move(office.x, office.y);
    const lit = page.locator('.waypoint[data-lit]');
    await expect(lit).toHaveText('Contact');
    await expect(page.locator('body')).toHaveCSS('cursor', 'pointer');
    // Off the places, nothing is lit.
    await page.mouse.move(office.x, 40);
    await expect(lit).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveCSS('cursor', 'pointer');
    await page
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('link', { name: /Career/ })
      .hover();
    await expect(lit).toHaveText('Career');
    // A press on the office opens the contact card and leaves no hand behind.
    await page.mouse.click(office.x, office.y);
    await expect(page).toHaveURL(/#\/contact$/);
    await expect(page.locator('body')).not.toHaveCSS('cursor', 'pointer');
  },
);

test('a press on a name opens its place', async ({ page, isMobile }) => {
  await home(page);
  await place(page, 'projects', 0);
  const name = page.locator('.waypoint[data-space="projects"] > span');
  if (isMobile) await name.tap();
  else await name.click();
  await expect(page).toHaveURL(/#\/projects$/);
});

test(
  'the pointer on a name lights it and its place, with a hand',
  { tag: '@desktop' },
  async ({ page }) => {
    await home(page);
    await place(page, 'career', 0);
    const name = page.locator('.waypoint[data-space="career"] > span');
    await name.hover();
    await expect(page.locator('.waypoint[data-lit]')).toHaveText('Career');
    await expect(name).toHaveCSS('cursor', 'pointer');
    await name.click();
    await expect(page).toHaveURL(/#\/career\/extra-space-lead$/);
  },
);
