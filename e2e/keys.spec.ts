import { expect, test } from '@playwright/test';
import { tab } from './keyboard.ts';

test('the keys move through the sections and back home', async ({ page }) => {
  await page.goto('/');
  const status = page.getByRole('status');
  await expect(status).toHaveText(/^Home/);

  const steps: [string, RegExp, RegExp][] = [
    // Career opens at the current role, the last stop; Previous goes back in time.
    ['2', /#\/career\/extra-space-lead$/, /stop 7 of 7$/],
    ['ArrowLeft', /#\/career\/extra-space-engineer$/, /stop 6 of 7$/],
    ['ArrowRight', /#\/career\/extra-space-lead$/, /stop 7 of 7$/],
    ['Escape', /#\/career$/, /^Career: all 7 stops/],
    ['Escape', /#\/$/, /^Home/],
  ];
  for (const [key, address, said] of steps) {
    await page.keyboard.press(key);
    await expect(page).toHaveURL(address);
    await expect(status).toHaveText(said);
  }
});

test('the dock marks the current section and is reachable with Tab', async ({ page }) => {
  await page.goto('/#/projects/solar');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await expect(dock.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // Tab until a dock link has focus; it must be within the first few stops.
  const focused = dock.locator('a:focus');
  for (let i = 0; i < 6 && (await focused.count()) === 0; i++) {
    await tab(page);
  }
  await expect(focused).toHaveCount(1);
  await expect(focused).toHaveCSS('outline-style', 'solid');

  await dock.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/#\/contact$/);
  await expect(dock.getByRole('link', { name: 'Contact' })).toHaveAttribute('aria-current', 'page');
});

test('the plain resume links back to the 3D view and within itself', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Plain resume' }).click();
  await expect(page).toHaveURL(/\?plain$/);
  const nav = page.getByRole('navigation', { name: 'On this page' });
  for (const name of ['Career', 'Skills', 'Contact']) {
    await expect(nav.getByRole('link', { name })).toHaveAttribute('href', `#${name.toLowerCase()}`);
  }
  await nav.getByRole('link', { name: '3D view' }).click();
  await expect(page.locator('canvas')).toBeVisible();
});

test(
  'the dock and the panel show their keys, and name them for assistive technology',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/#/career/hovrtek');
    const dock = page.getByRole('navigation', { name: 'Sections' });
    for (const [i, name] of ['Home', 'Career', 'Projects', 'Contact'].entries()) {
      const link = dock.getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('aria-keyshortcuts', String(i + 1));
      await expect(link.locator('.key-cap')).toHaveText(String(i + 1));
      await expect(link.locator('.key-cap')).toBeVisible();
    }
    const panel = page.getByRole('complementary', { name: 'Career stop' });
    await expect(panel.getByRole('link', { name: 'Previous', exact: true })).toHaveAttribute(
      'aria-keyshortcuts',
      'ArrowLeft',
    );
    await expect(panel.getByRole('link', { name: 'Next', exact: true })).toHaveAttribute(
      'aria-keyshortcuts',
      'ArrowRight',
    );
    await expect(panel.getByRole('link', { name: 'Close', exact: true })).toHaveAttribute(
      'aria-keyshortcuts',
      'Escape',
    );
    // The key a cap shows is the key that works.
    await page.keyboard.press('4');
    await expect(page).toHaveURL(/#\/contact$/);
  },
);
