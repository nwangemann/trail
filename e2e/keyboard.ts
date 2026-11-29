import type { Page } from '@playwright/test';

/**
 * Moves focus to the next control, as a keyboard user would. In Safari, Tab alone reaches only
 * form controls unless "Press Tab to highlight each item" is on; Option+Tab reaches links too,
 * which is how a keyboard user moves through a page there. Chromium's Tab already does.
 */
export async function tab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit';
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab');
}
