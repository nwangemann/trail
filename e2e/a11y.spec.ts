/// <reference lib="dom" />
// `focused` reads the page's active element, so this file needs the DOM types.
import { expect, test, type Page } from '@playwright/test';
import { PROJECTS } from '../src/content/projects.ts';
import { CAREER } from '../src/content/resume.ts';
import { contrastFailures } from './contrast.ts';
import { tab } from './keyboard.ts';

// Accessibility: every route by keyboard alone with a visible focus ring, reduced motion,
// and text over the scene held to WCAG AA contrast.

async function ready(page: Page, path: string) {
  await page.goto(path);
  // A freshly started browser on a machine without a GPU can take several seconds to draw its
  // first scene, as in the loading tests.
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('status')).not.toHaveText('');
}

/** What has focus, in words, and whether a focus ring shows on it. */
function focused(page: Page) {
  return page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a || a === document.body) return { name: 'body', ring: true };
    const s = getComputedStyle(a);
    const ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
    // Without what is hidden from assistive technology, such as a control's key cap.
    const copy = a.cloneNode(true) as HTMLElement;
    for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
    return {
      name: (a.getAttribute('aria-label') ?? copy.textContent ?? '').trim().slice(0, 40),
      ring,
    };
  });
}

test('every route is reachable with the keys alone', async ({ page }) => {
  await ready(page, '/');
  const status = page.getByRole('status');
  const press = async (key: string, address: RegExp) => {
    await page.keyboard.press(key);
    await expect(page).toHaveURL(address);
  };

  // Career opens at the current role, the last stop, and each step back is the role before.
  const count = CAREER.length;
  await press('2', new RegExp(`#/career/${CAREER.at(-1)!.id}$`));
  await expect(status).toHaveText(new RegExp(`stop ${count} of ${count}$`));
  for (let i = count - 2; i >= 0; i--) {
    await press('ArrowLeft', new RegExp(`#/career/${CAREER[i]!.id}$`));
    await expect(status).toHaveText(new RegExp(`stop ${i + 1} of ${count}$`));
  }
  // The career starts at the first stop: another step back stays there.
  await press('ArrowLeft', new RegExp(`#/career/${CAREER[0]!.id}$`));
  await press('ArrowRight', new RegExp(`#/career/${CAREER[1]!.id}$`));
  await press('Escape', /#\/career$/);
  // From the overview, back opens the current role again.
  await press('ArrowLeft', new RegExp(`#/career/${CAREER.at(-1)!.id}$`));
  await press('Escape', /#\/career$/);

  await press('3', /#\/projects$/);
  for (const project of PROJECTS) {
    await press('d', new RegExp(`#/projects/${project.name}$`));
    await expect(page.getByRole('complementary', { name: 'Project' })).toContainText(project.title);
  }
  // The circle closes: one more step is the first wagon again.
  await press('d', new RegExp(`#/projects/${PROJECTS[0]!.name}$`));
  await press('a', new RegExp(`#/projects/${PROJECTS.at(-1)!.name}$`));
  await press('Escape', /#\/projects$/);

  await press('4', /#\/contact$/);
  await expect(page.getByRole('complementary', { name: 'Contact' })).toBeVisible();
  await press('h', /#\/$/);
  await press('1', /#\/$/);
});

test(
  'Tab reaches every control, in a sensible order, and each shows its focus',
  { tag: '@desktop' },
  async ({ page }) => {
    for (const [path, expected] of [
      ['/', ['Keys', 'About', 'Plain resume', 'Home', 'Career', 'Projects', 'Contact']],
      [
        '/#/career/hovrtek',
        [
          'Keys',
          'About',
          'Plain resume',
          'Home',
          'Career',
          'Projects',
          'Contact',
          'Previous',
          'Next',
          'Close',
        ],
      ],
      [
        '/#/projects',
        [
          'Keys',
          'About',
          'Plain resume',
          'Home',
          'Career',
          'Projects',
          'Contact',
          PROJECTS[0]!.title,
        ],
      ],
    ] as const) {
      // A fresh page each time: a change of address alone would keep the last focus.
      await page.goto('about:blank');
      await ready(page, path);
      const stops: { name: string; ring: boolean }[] = [];
      for (let i = 0; i < expected.length; i++) {
        await tab(page);
        stops.push(await focused(page));
      }
      expect(
        stops.map((s) => s.name),
        path,
      ).toEqual([...expected]);
      expect(
        stops.filter((s) => !s.ring).map((s) => s.name),
        path,
      ).toEqual([]);
    }
  },
);

test('Enter on a focused link moves the scene: the whole tour needs no pointer', async ({
  page,
}) => {
  await ready(page, '/');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await dock.getByRole('link', { name: 'Career' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`#/career/${CAREER.at(-1)!.id}$`));
  // Up one level to the whole street, then into a stop from its legend.
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/career$/);
  await page.getByRole('navigation', { name: 'Career stops' }).getByRole('link').nth(3).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`#/career/${CAREER[3]!.id}$`));
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel.getByRole('heading', { level: 2 })).toBeFocused();
  await panel.getByRole('link', { name: 'Close' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/career$/);
});

test('a late hand-off to the dock never takes focus from a panel opened since', async ({
  page,
}) => {
  // Frames about a second apart, as on a slow software renderer: the dock's hand-off after a
  // panel closes is still waiting for its frame when the next panel has opened.
  await page.addInitScript(`{
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => setTimeout(() => raf(cb), 900);
  }`);
  await ready(page, '/');
  await page.keyboard.press('2');
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel.getByRole('heading', { level: 2 })).toBeFocused();
  // Closing with focus inside hands focus to the dock on a later frame; before that frame,
  // a stop is opened from the legend with the keyboard.
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/career$/);
  await page.getByRole('navigation', { name: 'Career stops' }).getByRole('link').nth(3).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`#/career/${CAREER[3]!.id}$`));
  // Long after the late frame, focus is still where the new panel put it.
  await page.waitForTimeout(2500);
  await expect(panel.getByRole('heading', { level: 2 })).toBeFocused();
});

test('under reduced motion the camera cuts and the scene holds still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The resolution is pinned: on a slow test machine the governor would lower it mid-test.
  await ready(page, '/?quality=off');
  const canvas = page.locator('canvas');
  await page.keyboard.press('2');
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/#\/career\/extra-space-engineer$/);
  // A travelling camera would still be on its way at the first of these.
  await page.waitForTimeout(250);
  const early = await canvas.screenshot();
  await page.waitForTimeout(1500);
  const late = await canvas.screenshot();
  expect(early.equals(late)).toBe(true);
});

test('without reduced motion the camera travels', async ({ page }) => {
  await ready(page, '/');
  const canvas = page.locator('canvas');
  await page.waitForTimeout(2500);
  await page.keyboard.press('2');
  await page.waitForTimeout(250);
  const early = await canvas.screenshot();
  await page.waitForTimeout(2500);
  const late = await canvas.screenshot();
  expect(early.equals(late)).toBe(false);
});

test('text over the scene meets AA contrast in every kind of view', async ({ page }) => {
  for (const path of [
    '/',
    '/#/career',
    `/#/career/${CAREER.at(-1)!.id}`,
    '/#/projects',
    `/#/projects/${PROJECTS[0]!.name}`,
    '/#/contact',
  ]) {
    await ready(page, path);
    // Let the reveal and the cross-fade finish: a half-faded layer is not what is read.
    await page.waitForTimeout(path === '/' ? 5000 : 2500);
    expect(await contrastFailures(page), path).toEqual([]);
  }
});

test("home's words, which have no box, meet AA contrast over the overlook at three sizes", async ({
  page,
}) => {
  for (const size of [
    { width: 1280, height: 720 },
    { width: 375, height: 812 },
    { width: 812, height: 375 },
  ]) {
    await page.setViewportSize(size);
    // Reduced motion: no reveal, and a scene that holds still while it is measured.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ready(page, '/?quality=off');
    const words = page.locator('.lower-third');
    await expect(words).toBeVisible();
    await expect(words.locator('.title')).toHaveCSS('opacity', '1');
    // The cross-fade from the resume has finished: a half-faded layer is not what is read.
    await expect(page.locator('.resume-layer')).toHaveCount(0);
    expect(await contrastFailures(page), `${size.width} × ${size.height}`).toEqual([]);
    // A window with room has no backdrop behind the words; only a short one keeps it.
    const clear = 'rgba(0, 0, 0, 0)';
    if (size.height < 480) await expect(words).not.toHaveCSS('background-color', clear);
    else await expect(words).toHaveCSS('background-color', clear);
  }
});

test('the About dialog meets AA contrast and holds focus', async ({ page }) => {
  await ready(page, '/');
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'About' }).click();
  const dialog = page.getByRole('dialog', { name: 'About this site' });
  await expect(dialog).toBeVisible();
  expect(await contrastFailures(page)).toEqual([]);
  // Tab never reaches the page behind the dialog.
  for (let i = 0; i < 4; i++) {
    await tab(page);
    const where = await dialog.evaluate((d) =>
      d.contains(document.activeElement) || document.activeElement === document.body
        ? 'dialog'
        : (document.activeElement?.textContent ?? 'elsewhere'),
    );
    expect(where).toBe('dialog');
  }
});

test('the page has one main heading, named landmarks and a labelled scene', async ({ page }) => {
  await ready(page, '/#/career/hovrtek');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Career stop' })).toBeVisible();
  await expect(page.getByRole('img', { name: /3D view of a desert camp/ })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(/^Career: /);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
