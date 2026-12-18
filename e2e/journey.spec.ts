import { expect, test, type Page } from '@playwright/test';
import { PROFILE } from '../src/content/resume.ts';

// The rider's path: he rides between the fire, the street and the telegraph office, and
// nothing waits for him. What the page offers changes at once; the picture catches up.

async function ready(page: Page, path: string) {
  await page.goto(path);
  // A freshly started browser on a machine without a GPU can take several seconds to draw its
  // first scene, as in the loading tests.
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  // (With `?perf` the overlay is an <output>, a status too: this is the route's own line.)
  await expect(page.locator('p[role="status"]')).not.toHaveText('');
}

/**
 * The draw calls of the view at rest, from the `?perf` overlay: the least of several readings
 * over two seconds, so that a shooting star crossing (one more call, for under a second) is
 * not counted.
 */
async function drawCalls(page: Page): Promise<number> {
  let least = Infinity;
  for (let i = 0; i < 5; i++) {
    least = Math.min(least, Number(await page.locator('output.perf').getAttribute('data-calls')));
    await page.waitForTimeout(450);
  }
  return least;
}

/**
 * The draw calls once the view has come to rest: readings are taken until three in a row agree
 * to within one call. A ride and the camera's move are stepped by the frame, so on a machine
 * that draws a few frames a second (a test runner without a GPU) they take several times
 * longer than a fixed wait allows, and a count read part-way up to the rim still has the
 * camp's small detail in it.
 */
async function drawCallsAtRest(page: Page): Promise<number> {
  let readings = [await drawCalls(page)];
  for (let i = 0; i < 30 && readings.length < 3; i++) {
    await page.waitForTimeout(1000);
    const now = await drawCalls(page);
    readings = Math.abs(now - readings.at(-1)!) <= 1 ? [...readings, now] : [now];
  }
  return Math.min(...readings);
}

/** How long a ride and the camera's move may take on a machine that draws a few frames a second. */
const RIDE = { timeout: 90_000, intervals: [1000] };

test('the address, the panel and the status change at once, before he arrives', async ({
  page,
}) => {
  await ready(page, '/');
  await page.waitForTimeout(2500);
  const started = Date.now();
  await page.keyboard.press('2');
  await expect(page).toHaveURL(/#\/career\/extra-space-lead$/);
  await expect(
    page.getByRole('complementary', { name: 'Career stop' }).getByRole('heading', { level: 2 }),
  ).toContainText('Development Lead');
  await expect(page.getByRole('status')).toHaveText(/stop 7 of 7$/);
  // His ride from the fire to the street takes well over two seconds; none of this waited.
  expect(Date.now() - started).toBeLessThan(1500);

  const again = Date.now();
  await page.keyboard.press('4');
  const card = page.getByRole('complementary', { name: 'Contact' });
  await expect(card.getByRole('link', { name: PROFILE.links[0]!.text })).toBeVisible();
  expect(Date.now() - again).toBeLessThan(1500);
});

test('quick choices one after another end at the last, with nothing left over', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page, '/');
  await page.waitForTimeout(1500);
  for (const key of ['2', '4', '3', '2', 'ArrowRight', '1', '4', '2']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(180);
  }
  await expect(page).toHaveURL(/#\/career\/extra-space-lead$/);
  await expect(page.getByRole('status')).toHaveText(/stop 7 of 7$/);
  // Long enough for any ride to finish; then stepping along the street still works.
  await page.waitForTimeout(4500);
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/#\/career\/extra-space-engineer$/);
  await page.keyboard.press('1');
  await expect(page.getByRole('status')).toHaveText(/^Home/);
  expect(errors).toEqual([]);
});

test('only one figure is ever drawn: the rider gives way to the street figure and back', async ({
  page,
}) => {
  // Several rides, each given time to finish.
  test.setTimeout(360_000);
  // Draw calls stand in for what is on screen: a second figure and horse would add about twenty.
  await ready(page, '/?perf&quality=off#/career/extra-space-lead');
  await page.waitForTimeout(3000);
  const onStreet = await drawCallsAtRest(page);
  // He rides away to the rim and back to the street: the same count as before, once he is there.
  await page.keyboard.press('1');
  await page.waitForTimeout(5000);
  await drawCallsAtRest(page);
  await page.keyboard.press('2');
  await expect.poll(() => drawCalls(page), RIDE).toBe(onStreet);
  // A link from outside to an early stop, and out again from it.
  await page.keyboard.press('1');
  await page.waitForTimeout(5000);
  const atHome = await drawCallsAtRest(page);
  await page.evaluate("location.hash = '#/career/hovrtek'");
  await page.waitForTimeout(5000);
  await drawCallsAtRest(page);
  await page.keyboard.press('1');
  // At home the flock of birds comes and goes, which is one draw call either way.
  await expect
    .poll(async () => Math.abs((await drawCalls(page)) - atHome), RIDE)
    .toBeLessThanOrEqual(1);
});

test('no horse is drawn in Projects', async ({ page }) => {
  test.setTimeout(240_000);
  // The view opened cold has no horse to fade.
  await ready(page, '/?perf&quality=off#/projects/fore');
  await page.waitForTimeout(4000);
  const without = await drawCallsAtRest(page);
  // From home he rides in from the rim and gets down before the horse goes: once that is over,
  // the count is the cold one. A horse left standing would keep it above.
  await ready(page, '/?perf&quality=off#/');
  await page.waitForTimeout(4000);
  await page.evaluate("location.hash = '#/projects/fore'");
  await expect.poll(() => drawCalls(page), RIDE).toBe(without);
});

test('under reduced motion there is no ride: the picture is still at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page, '/?quality=off');
  const canvas = page.locator('canvas');
  for (const key of ['4', '2', '1']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(300);
    const early = await canvas.screenshot();
    await page.waitForTimeout(1500);
    expect(early.equals(await canvas.screenshot()), `after ${key}`).toBe(true);
  }
});

test('a ride is seen: the picture is still changing a second after a move, and settles', async ({
  page,
}) => {
  await ready(page, '/?quality=off');
  await page.waitForTimeout(2500);
  await page.keyboard.press('4');
  const canvas = page.locator('canvas');
  await page.waitForTimeout(1000);
  const during = await canvas.screenshot();
  await page.waitForTimeout(400);
  expect(during.equals(await canvas.screenshot())).toBe(false);
});
