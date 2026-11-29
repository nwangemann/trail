import { expect, test } from '@playwright/test';

// Writes the social card (`public/social-card.jpg`, 1280 × 640) that link previews show (ADR 7).
// Not a check: run it with `npm run shots` after a visible change at home and commit the image.
// `scripts/share-meta.test.ts` holds it to its size and weight.

const PUBLIC = new URL('../../public/', import.meta.url).pathname;

/** What the card doesn't need: the buttons, the first-visit hint and the dock. */
const HIDE = '.corner-links, .hint, .dock';

// The card hides the interface with an added stylesheet, which the page's policy would refuse.
test.use({ bypassCSP: true });

test('social card', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.goto('/?quality=off#/');
  await expect(page.locator('.world.ready')).toBeAttached({ timeout: 60_000 });
  await page.addStyleTag({ content: `${HIDE} { display: none !important; }` });
  // The camera settles and the fire is going.
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${PUBLIC}social-card.jpg`, type: 'jpeg', quality: 82 });
});
