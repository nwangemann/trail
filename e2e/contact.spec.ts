/// <reference lib="dom" />
// One check reads scroll sizes in the page, so this file needs the DOM types.
import { expect, test, type Locator } from '@playwright/test';
import { PROFILE } from '../src/content/resume.ts';
import { contrastFailures } from './contrast.ts';
import { tab } from './keyboard.ts';

// The contact card: both links are in view the moment it opens, at every window size, with
// nothing to scroll and nothing to resize.

const SIZES = [
  [1280, 720],
  [375, 812],
  [812, 375],
  [320, 568],
  [800, 937],
  [1920, 1080],
  [360, 640],
] as const;

type Box = { x: number; y: number; width: number; height: number };
async function box(l: Locator): Promise<Box> {
  const b = await l.boundingBox();
  if (!b) throw new Error(`no box for ${String(l)}`);
  return b;
}
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const [width, height] of SIZES) {
  test(`both links are fully in view with nothing to scroll at ${width} × ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#/contact');
    const card = page.getByRole('complementary', { name: 'Contact' });
    await expect(card).toBeVisible();
    await expect(card.getByRole('heading', { level: 2 })).toHaveText(PROFILE.name);
    // Measured once the plain resume has finished fading out under the scene (it is in the
    // page for that moment, and WebKit takes longer to get there).
    await expect(page.locator('.resume-layer')).toHaveCount(0);

    const dock = await box(page.getByRole('navigation', { name: 'Sections' }));
    const corner = await box(page.locator('.corner-links'));
    const cardBox = await box(card);
    expect(cardBox.x).toBeGreaterThanOrEqual(0);
    expect(cardBox.x + cardBox.width).toBeLessThanOrEqual(width);
    expect(cardBox.y).toBeGreaterThanOrEqual(0);
    expect(overlap(cardBox, dock), 'card over the dock').toBe(false);
    expect(overlap(cardBox, corner), 'card over the corner links').toBe(false);

    for (const link of PROFILE.links) {
      const a = card.getByRole('link', { name: link.text });
      // Wholly inside the window, wholly inside the card, and a full-sized target.
      await expect(a).toBeInViewport({ ratio: 1 });
      await expect(a).toContainText(link.label);
      await expect(a).toContainText(link.text);
      const b = await box(a);
      expect(b.y).toBeGreaterThanOrEqual(cardBox.y);
      expect(b.y + b.height).toBeLessThanOrEqual(cardBox.y + cardBox.height);
      expect(b.x).toBeGreaterThanOrEqual(cardBox.x);
      expect(b.x + b.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(overlap(b, dock), `${link.label} under the dock`).toBe(false);
      // Its text is not cut: the address fits the button.
      expect(await a.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
    await expect(card.getByRole('link', { name: 'Close' })).toBeInViewport({ ratio: 1 });

    // Nothing on the card is a scrolling box with more in it than shows, and the page does
    // not scroll either.
    const scrolls = await card.evaluate((el) =>
      [el, ...el.querySelectorAll('*')].some(
        (n) =>
          n.scrollHeight > n.clientHeight + 1 &&
          ['auto', 'scroll'].includes(getComputedStyle(n).overflowY),
      ),
    );
    expect(scrolls).toBe(false);
    expect(await card.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      height,
    );
    // The two buttons do not overlap each other.
    const [first, second] = await Promise.all(
      PROFILE.links.map((l) => box(card.getByRole('link', { name: l.text }))),
    );
    expect(overlap(first!, second!)).toBe(false);
  });
}

test('the links are safe, named, first in the Tab order, and take focus from the keyboard', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText(/^Home/);
  await page.keyboard.press('4');
  const card = page.getByRole('complementary', { name: 'Contact' });
  const links = PROFILE.links.map((l) => card.getByRole('link', { name: l.text }));
  // Opened from the keyboard: the first link has focus, with a visible ring.
  await expect(links[0]!).toBeFocused();
  await expect(links[0]!).toHaveCSS('outline-style', 'solid');
  for (const [i, link] of PROFILE.links.entries()) {
    await expect(links[i]!).toHaveAttribute('href', link.href);
    await expect(links[i]!).toHaveAttribute('target', '_blank');
    await expect(links[i]!).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(links[i]!).toHaveAccessibleName(`${link.label} ${link.text} (opens in a new tab)`);
  }
  await tab(page);
  await expect(links[1]!).toBeFocused();
  await tab(page);
  await expect(card.getByRole('link', { name: 'Close' })).toBeFocused();
  // Only the two profiles and Close (ADR 4).
  await expect(card.getByRole('link')).toHaveCount(PROFILE.links.length + 1);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/$/);
  await expect(
    page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Home' }),
  ).toBeFocused();
});

test('opened with the pointer, the card leaves focus where it was', async ({ page }) => {
  await page.goto('/');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await dock.getByRole('link', { name: 'Contact' }).click();
  const card = page.getByRole('complementary', { name: 'Contact' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('link', { name: PROFILE.links[0]!.text })).not.toBeFocused();
});

test('the card passes contrast over the scene, on a wide window and a phone', async ({ page }) => {
  for (const [width, height] of [
    [1280, 720],
    [375, 812],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/#/contact');
    await expect(page.getByRole('complementary', { name: 'Contact' })).toBeVisible();
    await page.waitForTimeout(2000);
    expect(await contrastFailures(page), `${width} × ${height}`).toEqual([]);
  }
});

test('printing from contact gives the resume, with both addresses', async ({ page }) => {
  await page.goto('/#/contact');
  await expect(page.getByRole('complementary', { name: 'Contact' })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  for (const link of PROFILE.links) {
    await expect(page.locator('.resume .contact')).toContainText(link.text);
  }
  await expect(page.locator('.world')).toBeHidden();
});
