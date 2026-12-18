/// <reference lib="dom" />
// One check reads an element's scroll width in the page, so this file needs the DOM types.
import { expect, test, type Locator } from '@playwright/test';
import { PROJECTS } from '../src/content/projects.ts';
import { contrastFailures } from './contrast.ts';

// On a phone (375 × 812, touch): nothing in the interface overlaps, every target is large
// enough for a thumb, panels are sheets above the dock, and a swipe steps along the street.

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

type Box = { x: number; y: number; width: number; height: number };

async function box(l: Locator): Promise<Box> {
  const b = await l.boundingBox();
  if (!b) throw new Error(`no box for ${String(l)}`);
  return b;
}

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function expectApart(named: Record<string, Locator>) {
  const names = Object.keys(named);
  const boxes = await Promise.all(names.map((n) => box(named[n]!)));
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      expect(overlap(boxes[i]!, boxes[j]!), `${names[i]} overlaps ${names[j]}`).toBe(false);
    }
  }
}

async function expectThumbSized(links: Locator) {
  for (const link of await links.all()) {
    const b = await box(link);
    expect(b.height, (await link.textContent()) ?? '').toBeGreaterThanOrEqual(44);
    expect(b.width, (await link.textContent()) ?? '').toBeGreaterThanOrEqual(44);
  }
}

test('home: the title and facts, the corner links and the dock stay apart and inside', async ({
  page,
}) => {
  await page.goto('/');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await expect(dock).toBeVisible();
  await page.waitForTimeout(2500);
  await expectApart({
    corner: page.locator('.corner-links'),
    title: page.locator('.lower-third'),
    dock,
  });
  for (const part of [page.locator('.lower-third'), dock]) {
    const b = await box(part);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(375);
  }
  await expectThumbSized(dock.getByRole('link'));
  await expectThumbSized(page.locator('.corner-links > button:visible, .corner-links > a:visible'));
  expect(await contrastFailures(page)).toEqual([]);
  // The page itself never scrolls sideways.
  expect(await page.evaluate('document.documentElement.scrollWidth')).toBeLessThanOrEqual(375);
});

test('a stop and a project open as sheets above the dock, clear of the corner links', async ({
  page,
}) => {
  for (const [path, name] of [
    ['/#/career/extra-space-lead', 'Career stop'],
    [`/#/projects/${PROJECTS[0]!.name}`, 'Project'],
    ['/#/contact', 'Contact'],
  ] as const) {
    await page.goto(path);
    const panel = page.getByRole('complementary', { name });
    await expect(panel).toBeVisible();
    await page.waitForTimeout(1500);
    await expectApart({
      corner: page.locator('.corner-links'),
      panel,
      dock: page.getByRole('navigation', { name: 'Sections' }),
    });
    const b = await box(panel);
    expect(b.width).toBe(375);
    await expectThumbSized(panel.locator('.panel-nav a'));
    await expectThumbSized(panel.locator('.panel-body a'));
    expect(await contrastFailures(page), path).toEqual([]);
  }
});

test('the legends scroll sideways inside themselves, not the page', async ({ page }) => {
  await page.goto('/#/career');
  const timeline = page.getByRole('navigation', { name: 'Career stops' });
  await expect(timeline).toBeVisible();
  const b = await box(timeline);
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(375);
  expect(await timeline.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await page.evaluate('document.documentElement.scrollWidth')).toBeLessThanOrEqual(375);
  await expectApart({ timeline, dock: page.getByRole('navigation', { name: 'Sections' }) });
});

test('a swipe on the scene steps along the street', async ({ page }) => {
  await page.goto('/#/career/hovrtek');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(page.getByRole('status')).toHaveText(/stop 3 of 7$/);
  // A finger drawn from right to left across the sky above the sheet: the next stop, which
  // is the role after this one.
  const swipe = `(() => {
    const el = document.querySelector('canvas');
    const fire = (type, x) => el.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 180,
    }));
    fire('pointerdown', 300);
    for (let x = 280; x >= 80; x -= 20) fire('pointermove', x);
    fire('pointerup', 80);
  })()`;
  await page.evaluate(swipe);
  await expect(page).toHaveURL(/#\/career\/busyhuman$/);
});

/** A finger drawn up or down the scene, from `from` to `to` pixels down the window. */
const verticalSwipe = (from: number, to: number) => `(() => {
    const el = document.querySelector('canvas');
    const fire = (type, y) => el.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: 190, clientY: y,
    }));
    fire('pointerdown', ${from});
    fire('pointermove', ${(from + to) / 2});
    fire('pointerup', ${to});
  })()`;

test('at home a swipe up rides down to the current role, and a swipe down does not', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('status')).toHaveText(/./);
  await page.evaluate(verticalSwipe(200, 420));
  await page.waitForTimeout(600);
  await expect(page).toHaveURL(/#\/$|\/$/);
  await page.evaluate(verticalSwipe(420, 200));
  await expect(page).toHaveURL(/#\/career\/extra-space-lead$/);
});

test('no key is shown on the dock at phone width, nor anywhere on a touch-only screen', async ({
  page,
}) => {
  await page.goto('/#/career/hovrtek');
  await expect(page.getByRole('complementary', { name: 'Career stop' })).toBeVisible();
  // At this width the dock keeps its labels only.
  for (const cap of await page.locator('.dock .key-cap').all()) await expect(cap).toBeHidden();
  const touchOnly = await page.evaluate(
    "matchMedia('(hover: none) and (pointer: coarse)').matches",
  );
  if (touchOnly) {
    for (const cap of await page.locator('.key-cap').all()) await expect(cap).toBeHidden();
  }
});
