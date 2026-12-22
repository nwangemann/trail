/// <reference lib="dom" />
// Two checks run in the page (a stubbed canvas, the layout-shift record), so this file needs
// the DOM types.
import { expect, test, type Page } from '@playwright/test';
import { PROFILE } from '../src/content/resume.ts';

// The loading mark: it shows while the scene is really loading, over the resume, which stays
// readable; it is gone once the scene has drawn, and never shows where the scene will not load.

const WORDS = 'Loading the 3D scene';

/** Holds the scene's chunk back, so there is a loading time long enough to look at. */
async function slowScene(page: Page, ms: number) {
  await page.route(/\/assets\/Scene-[^/]+\.js$/, async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });
}

test('the mark shows over the resume while the scene loads, then both give way to it', async ({
  page,
}) => {
  await slowScene(page, 1500);
  await page.addInitScript(() => {
    // The layout shifts of the whole load, for the end of the test.
    const w = window as unknown as { shifted: number };
    w.shifted = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.shifted += (e as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/');

  const mark = page.locator('.loader');
  await expect(mark).toBeVisible();
  await expect(mark).toHaveText(WORDS);
  // It is the page's one status while the scene is not there, and a polite one.
  await expect(page.getByRole('status')).toHaveText(WORDS);
  await expect(page.locator('canvas')).toBeHidden();
  // Behind it is the resume, whole and readable: its first view with the name as the page's
  // one heading, in the scene's letters, and the rest below it.
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveCount(1);
  await expect(heading).toHaveText(PROFILE.name);
  await expect(heading.locator('svg')).toHaveCount(2);
  await expect(heading.locator('svg').first()).toBeVisible();
  await expect(page.locator('.band-sky')).toHaveCSS('background-image', /linear-gradient/);
  await expect(page.locator('.band .title')).toContainText(PROFILE.title);
  await expect(page.getByText(PROFILE.summary, { exact: true })).toBeVisible();
  await expect(page.locator('.resume-layer')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toBeVisible();
  // The mark is clear of the name and inside the window.
  const [m, h] = [(await mark.boundingBox())!, (await heading.boundingBox())!];
  expect(m.y).toBeGreaterThan(h.y + h.height);
  expect(m.x).toBeGreaterThanOrEqual(0);
  expect(m.x + m.width).toBeLessThanOrEqual(1280);
  // It breathes, and its line has begun to fill from the first real step.
  await expect(mark.locator('.loader-ember')).toHaveCSS('animation-name', 'ember-breathe');
  await expect(mark).toHaveCSS('pointer-events', 'none');
  // Readable over whatever part of the page is behind it: muted text on the solid panel
  // color, a pair the palette's unit test holds to AA.
  await expect(mark).toHaveCSS('background-color', 'rgb(27, 21, 38)');
  await expect(mark).toHaveCSS('color', 'rgb(201, 184, 168)');

  // The scene arrives: the mark is gone, and so is the resume.
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('status')).toHaveText(/^Home/);
  await expect(mark).toHaveCount(0);
  await expect(page.locator('.resume-layer')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/scene-loading/);
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toHaveCount(0);
  // Nothing moved on the page because of it.
  expect(
    await page.evaluate(() => (window as unknown as { shifted: number }).shifted),
  ).toBeLessThan(0.01);
});

test('the line fills by real steps, and the mark fades out as the scene fades in', async ({
  page,
}) => {
  await slowScene(page, 1500);
  // Not waiting for the load event: in WebKit it waits for the held-back script too.
  await page.goto('/#/career', { waitUntil: 'commit' });
  const line = page.locator('.loader-line');
  await expect(page.locator('.loader')).toBeVisible();
  // Two stages have happened: the page is here and its own script has run. The scene's code
  // is the one held back.
  await expect(page.locator('html')).toHaveAttribute('data-stage', '2');
  const fill = () =>
    line.evaluate((el) => {
      const style = getComputedStyle(el, '::after');
      return [style.transitionProperty, new DOMMatrix(style.transform).a.toFixed(2)];
    });
  // The line is filled by a transform, which runs off the main thread.
  await expect.poll(fill).toEqual(['transform', '0.28']);
  // The mark itself fades in from 0.4 s, so a scene that is ready sooner shows none.
  await expect(page.locator('.loader')).toHaveCSS('animation-delay', '0.4s');
  await expect(page.locator('.world.ready')).toBeAttached({ timeout: 15_000 });
  // At the hand-off it is fading and out of reach, while the scene's status takes over.
  // Read in one step: on a slow machine the fade can end, and the mark go, between two reads.
  // (Found and read inside the page, in one task: a mark found first and read a moment later
  // may have left the page by then, and a removed element has no computed style.)
  const leaving = await page.evaluate(() =>
    [...document.querySelectorAll('.loader.open')].map((el) => [
      el.getAttribute('aria-hidden'),
      getComputedStyle(el).transitionProperty,
    ]),
  );
  for (const [hidden, transition] of leaving) {
    expect(hidden).toBe('true');
    expect(transition).toBe('opacity');
  }
  await expect(page.locator('.loader')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText(/^Career/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the mark never shows, and the first view has the name in its letters', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // It is in the built page, and not displayed.
    await expect(page.locator('.loader')).toHaveCount(1);
    await expect(page.locator('.loader')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(PROFILE.name);
    await expect(page.locator('.first-name svg')).toHaveCount(2);
    await expect(page.locator('.first-name svg').first()).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
  });
});

test('the mark never shows without WebGL', async ({ page }) => {
  await slowScene(page, 800);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      if (type.startsWith('webgl')) return null;
      return (original as (...a: unknown[]) => RenderingContext | null).call(this, type, ...rest);
    } as typeof original;
    // Any moment it is displayed is recorded, however short.
    const w = window as unknown as { shown: boolean };
    w.shown = false;
    const look = () => {
      for (const el of document.querySelectorAll('.loader')) {
        if (getComputedStyle(el).display !== 'none') w.shown = true;
      }
      if (document.documentElement.classList.contains('scene-loading')) w.shown = true;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => (window as unknown as { shown: boolean }).shown)).toBe(false);
  await expect(page.locator('.loader')).toBeHidden();
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toBeVisible();
});

test('the mark goes if the page’s script does not arrive, and the resume stays', async ({
  page,
}) => {
  await page.route(/\/assets\/index-[^/]+\.js$/, (route) => route.abort());
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(PROFILE.name);
  await expect(page.locator('.loader')).toBeHidden();
});

test('while the scene loads, a print is the resume without the mark or the letters', async ({
  page,
}) => {
  await slowScene(page, 2500);
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('.loader')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.loader')).toBeHidden();
  await expect(page.locator('.first-name svg').first()).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toBeVisible();
});

test('the mark never shows on the plain page', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shown: boolean };
    w.shown = false;
    const look = () => {
      for (const el of document.querySelectorAll('.loader')) {
        if (getComputedStyle(el).display !== 'none') w.shown = true;
      }
      if (document.documentElement.classList.contains('scene-loading')) w.shown = true;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/?plain');
  await expect(page.getByRole('link', { name: '3D view' })).toBeVisible();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { shown: boolean }).shown)).toBe(false);
  await expect(page.locator('.loader')).toHaveCount(0);
});

test('under reduced motion the mark holds still and the hand-off is a short fade', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await slowScene(page, 1200);
  await page.goto('/');
  const mark = page.locator('.loader');
  await expect(mark).toBeVisible();
  await expect(mark).toHaveText(WORDS);
  await expect(mark.locator('.loader-ember')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.world')).toHaveCSS('transition-duration', '0.3s');
  await expect(page.locator('.world')).toHaveCSS('transition-property', 'opacity');
  await expect(mark).toHaveCount(0);
});

test('an untouched page is told the scene is about to open, and then it opens', async ({
  page,
}) => {
  await slowScene(page, 1200);
  await page.addInitScript(() => {
    // Every wording the mark shows, however briefly.
    const w = window as unknown as { said: string[] };
    w.said = [];
    const look = () => {
      const text = document.querySelector('.loader')?.textContent;
      if (text && !w.said.includes(text)) w.said.push(text);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('.world.ready')).toBeAttached({ timeout: 15_000 });
  await expect(page.locator('.world')).toHaveCSS('transition-duration', '0.6s');
  expect(await page.evaluate(() => (window as unknown as { said: string[] }).said)).toEqual([
    WORDS,
    'Opening the 3D view',
  ]);
  await expect(page.locator('.resume-layer')).toHaveCount(0);
});

test('the scene is announced after its first frames, even where frames leave no gap between them', async ({
  page,
}) => {
  await slowScene(page, 900);
  await page.addInitScript(() => {
    // A slow renderer at its worst: once the scene has mounted, frames follow each other with no
    // task between them, until the scene is announced or 5 s have gone.
    const w = window as unknown as { rounds: number };
    w.rounds = 0;
    const frame = window.requestAnimationFrame.bind(window);
    let queue: FrameRequestCallback[] = [];
    let running = false;
    let from = 0;
    const busy = () => {
      const [mounted, drawn] = ['trail:mounted', 'trail:scene-drawn'].map(
        (mark) => performance.getEntriesByName(mark).length > 0,
      );
      if (!mounted || drawn) return false;
      from ||= performance.now();
      w.rounds += 1;
      return performance.now() - from < 5000;
    };
    const pump = async () => {
      do {
        const now = queue;
        queue = [];
        for (const callback of now) callback(performance.now());
        // Lets promises settle, and nothing else.
        for (let i = 0; i < 20; i++) await Promise.resolve();
      } while (busy() && queue.length > 0);
      running = false;
      if (queue.length > 0) start();
    };
    const start = () => {
      if (running) return;
      running = true;
      frame(() => void pump());
    };
    window.requestAnimationFrame = (callback) => {
      queue.push(callback);
      start();
      return 0;
    };
  });
  await page.goto('/#/projects', { waitUntil: 'commit' });
  await expect(page.locator('.world.ready')).toBeAttached({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as unknown as { rounds: number }).rounds)).toBeLessThan(
    6,
  );
});

test('a visitor who has scrolled the resume keeps it until they open the scene', async ({
  page,
}) => {
  await slowScene(page, 1500);
  await page.goto('/?perf', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.loader')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 400));
  const open = page.getByRole('button', { name: 'Open' });
  await expect(open).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.loader')).toHaveText('The 3D view is readyOpen');
  // The button is big enough to press with a thumb.
  const box = (await open.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  // The resume is still the page, where the visitor left it, for as long as they like: longer
  // here than the reveal lasts. The scene behind it draws nothing meanwhile.
  const frames = () => page.locator('output.perf').getAttribute('data-frames');
  await page.waitForTimeout(1500);
  const before = await frames();
  await page.waitForTimeout(3500);
  expect(await frames()).toBe(before);
  await expect(page.locator('.resume-layer')).not.toHaveClass(/leaving/);
  await expect(page.locator('.world')).not.toHaveClass(/ready/);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toBeVisible();
  // Opened from the keyboard: the button is the first thing Tab reaches.
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.world')).toHaveClass(/ready/);
  // The reveal starts now, not when the scene was first drawn: its words are still to come.
  await expect(page.getByRole('navigation', { name: 'Sections' })).toHaveClass(/before-reveal/);
  await expect(page.locator('.resume-layer')).toHaveCount(0);
  await expect(page.locator('.loader')).toHaveCount(0);
  // Focus went on to the scene's controls when the button left the page.
  await expect(page.locator('.dock a[aria-current="page"]')).toBeFocused();
});

test('using the resume on the way to another place holds the scene too, without a reveal', async ({
  page,
}) => {
  await slowScene(page, 1500);
  await page.goto('/#/contact', { waitUntil: 'commit' });
  await expect(page.locator('.loader')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 400));
  const open = page.getByRole('button', { name: 'Open' });
  await expect(open).toBeVisible({ timeout: 15_000 });
  await open.click();
  await expect(page.locator('.world')).toHaveClass(/ready/);
  await expect(page.getByRole('navigation', { name: 'Sections' })).not.toHaveClass(/before-reveal/);
  await expect(page.locator('p[role="status"]')).toHaveText(/^Contact/);
});

test('on a phone the mark and the name are inside the window, one word over the other', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await slowScene(page, 1200);
  await page.goto('/');
  const mark = page.locator('.loader');
  await expect(mark).toBeVisible();
  const m = (await mark.boundingBox())!;
  expect(m.x).toBeGreaterThanOrEqual(0);
  expect(m.x + m.width).toBeLessThanOrEqual(320);
  expect(m.y + m.height).toBeLessThanOrEqual(568);
  const words = page.locator('.first-name svg');
  const [first, second] = [
    (await words.nth(0).boundingBox())!,
    (await words.nth(1).boundingBox())!,
  ];
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
  expect(second.y + second.height).toBeLessThan(m.y);
  for (const word of [first, second]) {
    expect(word.x).toBeGreaterThanOrEqual(0);
    expect(word.x + word.width).toBeLessThanOrEqual(320);
  }
  // The same letter height in both words.
  expect(Math.abs(first.height - second.height)).toBeLessThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("the scene's scripts are asked for once each, from the page itself", async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => {
    const name = /\/assets\/(World|Scene)-[^/]+\.js$/.exec(r.url())?.[1];
    if (name) asked.push(name);
  });
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  // The early request and the app's own import are one download, not two.
  expect(asked.toSorted()).toEqual(['Scene', 'World']);
  // They are named in the page, so the download starts before the first script has run.
  await expect(page.locator('link[rel="modulepreload"][href*="/assets/Scene-"]')).toHaveCount(1);
  await expect(page.locator('link[rel="modulepreload"][href*="/assets/World-"]')).toHaveCount(1);
});

test('the plain page does not ask for the scene at all', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => {
    if (/\/assets\/(World|Scene)-/.test(r.url())) asked.push(r.url());
  });
  await page.goto('/?plain');
  await expect(page.getByRole('link', { name: '3D view' })).toBeVisible();
  await page.waitForTimeout(800);
  expect(asked).toEqual([]);
  await expect(page.locator('link[rel="modulepreload"][href*="Scene-"]')).toHaveCount(0);
});

test('a long wait is given words at 4 s and a way out at 10 s', async ({ page }) => {
  test.slow();
  await slowScene(page, 16_000);
  await page.goto('/', { waitUntil: 'commit' });
  const mark = page.locator('.loader');
  await expect(mark).toContainText('The resume on this page is complete', { timeout: 8000 });
  const keep = page.getByRole('button', { name: 'Keep waiting' });
  await expect(keep).toBeVisible({ timeout: 10_000 });
  await expect(mark).toContainText('Still loading the 3D view');
  await expect(mark.getByRole('link', { name: 'Stay on the plain page' })).toHaveAttribute(
    'href',
    '?plain',
  );
  // The sentences wrap inside a phone's window.
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(mark).toHaveCSS('white-space', 'normal');
  const box = (await mark.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.y + box.height).toBeLessThanOrEqual(568);
  await keep.click();
  await expect(keep).toHaveCount(0);
  await expect(mark).toContainText(WORDS);
});

test('a visitor who saves data is offered the scene, and nothing of it is fetched until asked', async ({
  page,
}) => {
  test.slow();
  await page.addInitScript(
    'Object.defineProperty(navigator, "connection", { get: () => ({ saveData: true }) })',
  );
  const fetched: string[] = [];
  page.on('request', (request) => {
    if (/\/assets\/(Scene|World)-/.test(request.url())) fetched.push(request.url());
  });
  await page.goto('/');
  const load = page.getByRole('button', { name: 'Load the 3D view, about 210 KB' });
  await expect(load).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/scene-loading/);
  await expect(page.locator('link[rel="modulepreload"][href*="/assets/Scene-"]')).toHaveCount(0);
  const box = (await load.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.waitForTimeout(1500);
  expect(fetched).toEqual([]);
  await load.click();
  await expect(page.locator('.loader')).toContainText(WORDS);
  await expect(page.locator('.world')).toHaveClass(/ready/, { timeout: 60_000 });
  expect(fetched.length).toBeGreaterThan(0);
  await expect(page.locator('.resume-layer')).toHaveCount(0);
  await expect(page.locator('p[role="status"]')).toHaveText(/^Home/);
});

test('a scene that fails to load leaves one line saying so', async ({ page }) => {
  await page.route(/\/assets\/Scene-[^/]+\.js$/, (route) => route.abort());
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { level: 2, name: 'Skills' })).toBeVisible();
  const mark = page.locator('.loader');
  await expect(mark).toHaveText('The 3D view did not load. The resume on this page is complete.', {
    timeout: 30_000,
  });
  await expect(mark).toBeVisible();
  await expect(mark.locator('.loader-ember')).toBeHidden();
  // It belongs to the first screen and scrolls away with it.
  await expect(mark).toHaveCSS('position', 'absolute');
  await expect(page.locator('.world')).toHaveCount(0);
});
