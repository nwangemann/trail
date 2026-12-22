/// <reference lib="dom" />
// This spec runs timing code inside the page, so it needs the DOM types the other e2e files avoid.
import { expect, test, type Page } from '@playwright/test';
import { PROJECTS } from '../../src/content/projects.ts';
import { CAREER } from '../../src/content/resume.ts';
import { REVEAL } from '../../src/core/reveal.ts';

// `npm run perf`: load and frame-time numbers for the production build (docs/performance.md).
// Not part of `npm run test:e2e`; run it before and after work that could cost load or frame time.

/** Budgets from docs/standards.md, on the "fast connection" profile. */
const RESUME_PAINT_BUDGET_MS = 1000;
const SCENE_DRAWN_BUDGET_MS = 2000;
/** The same on the slow connection, and the longest stop of the page on a processor slowed 4x. */
const SLOW_SCENE_DRAWN_BUDGET_MS = 2500;
const LONG_TASK_BUDGET_MS = 200;
/** Frame work, GPU included: it must leave most of a 60 Hz frame (16.7 ms) free. */
const FRAME_WORK_BUDGET_MS = 10;
const DRAW_CALL_BUDGET = 150;
/** Cold-cache loads per run; the report gives each and the medians. */
const RUNS = 3;
/** Long enough for the whole reveal at home, and a little more. */
const REVEAL_MS = REVEAL.end * 1000 + 300;
/** Long enough for the descent from the rim, or the way back up, with the ride. */
const FAR_MOVE_MS = 4500;
/** Fast connection: 20 Mbps down, 5 Mbps up, 40 ms round trip. Held to the budget. */
const FAST = { latency: 40, downloadThroughput: (20e6 / 8) | 0, uploadThroughput: (5e6 / 8) | 0 };
/** Slow connection, Lighthouse's mobile profile. */
const SLOW = {
  latency: 150,
  downloadThroughput: (1.6e6 / 8) | 0,
  uploadThroughput: (750e3 / 8) | 0,
};

const ROUTES = [
  '#/',
  '#/career',
  ...CAREER.map((s) => `#/career/${s.id}`),
  '#/projects',
  ...PROJECTS.map((p) => `#/projects/${p.name}`),
  '#/contact',
];

interface LoadNumbers {
  resumePainted: number;
  sceneChunkEnd: number;
  sceneDrawn: number;
  /** When the page gave way to the scene: after its cue, on a page nobody has touched. */
  opened: number;
}

// Wraps requestAnimationFrame so each frame's work can be timed on demand, and counts draw calls
// per timed frame. A frame's work is the time its script takes plus the GPU's own time for what it
// drew, from a timer query (`EXT_disjoint_timer_query_webgl2`). `gl.finish()` is not a way to time
// the GPU: Chromium returns from it at once, before the drawing is done.
const INIT = () => {
  const w = window as unknown as Record<string, unknown>;
  w.perfFrames = null;
  w.perfCalls = null;
  /** The timed frames, once the GPU has answered for each; timing stops. */
  w.perfTake = async () => {
    const taken = w.perfFrames as { script: number; query: WebGLQuery }[];
    const calls = w.perfCalls as number[];
    w.perfFrames = null;
    const gl = hooked!;
    const frames: number[] = [];
    for (const { script, query } of taken) {
      while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE))
        await new Promise((done) => setTimeout(done, 4));
      frames.push(script + (gl.getQueryParameter(query, gl.QUERY_RESULT) as number) / 1e6);
      gl.deleteQuery(query);
    }
    return { frames, calls };
  };
  let hooked: WebGL2RenderingContext | null = null;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const frames = w.perfFrames as { script: number; query: WebGLQuery }[] | null;
      if (!frames) return cb(t);
      const gl = document.querySelector('canvas')?.getContext('webgl2') ?? null;
      if (!gl) return cb(t);
      if (gl !== hooked) {
        hooked = gl;
        for (const name of [
          'drawElements',
          'drawArrays',
          'drawElementsInstanced',
          'drawArraysInstanced',
        ] as const) {
          const original = gl[name].bind(gl) as (...a: unknown[]) => void;
          (gl as unknown as Record<string, unknown>)[name] = (...a: unknown[]) => {
            (w.perfCallCount as number) += 1;
            original(...a);
          };
        }
      }
      const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as {
        TIME_ELAPSED_EXT: number;
      } | null;
      if (!timer) throw new Error('This browser has no GPU timer: frame work cannot be measured.');
      const query = gl.createQuery();
      w.perfCallCount = 0;
      const start = performance.now();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      cb(t);
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      frames.push({ script: performance.now() - start, query });
      (w.perfCalls as number[]).push(w.perfCallCount as number);
    });
};

async function loadNumbers(page: Page): Promise<LoadNumbers> {
  await page.locator('.world.ready').waitFor({ state: 'attached', timeout: 60_000 });
  return page.evaluate(() => {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const scene = entries.find((e) => /\/Scene-[^/]+\.js$/.test(e.name));
    const paint = performance.getEntriesByName('first-contentful-paint')[0];
    const drawn = performance.getEntriesByName('trail:scene-drawn')[0];
    const opened = performance.getEntriesByName('trail:opened')[0];
    return {
      resumePainted: Math.round(paint?.startTime ?? 0),
      sceneChunkEnd: Math.round(scene?.responseEnd ?? 0),
      sceneDrawn: Math.round(drawn?.startTime ?? 0),
      opened: Math.round(opened?.startTime ?? 0),
    };
  });
}

const quantile = (sorted: number[], q: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
const median = (values: number[]) =>
  quantile(
    values.toSorted((a, b) => a - b),
    0.5,
  );

async function measureLoad(page: Page, network: typeof FAST, label: string) {
  // A fresh browser also starts its GPU process on the first WebGL page, which a visitor's
  // running browser has already done. Pay that on a blank page first.
  await page.goto('about:blank');
  await page.evaluate(() => document.createElement('canvas').getContext('webgl2')?.finish());
  const client = await page.context().newCDPSession(page);
  await client.send('Network.enable');
  await client.send('Network.setCacheDisabled', { cacheDisabled: true });
  await client.send('Network.emulateNetworkConditions', { offline: false, ...network });
  const runs: LoadNumbers[] = [];
  for (let i = 0; i < RUNS; i++) {
    await page.goto('/');
    runs.push(await loadNumbers(page));
  }
  const result = {
    medianResumePainted: median(runs.map((r) => r.resumePainted)),
    medianSceneDrawn: median(runs.map((r) => r.sceneDrawn)),
    medianOpened: median(runs.map((r) => r.opened)),
    runs,
  };
  console.log(`${label} ${JSON.stringify(result)}`);
  return result;
}

/** Ends the timing and returns each timed frame's work in milliseconds, and its draw calls. */
const takeFrames = (page: Page) =>
  page.evaluate(() =>
    (
      window as unknown as { perfTake: () => Promise<{ frames: number[]; calls: number[] }> }
    ).perfTake(),
  );

/** Starts timing frames, runs `act`, and returns the frame-work and draw-call numbers. */
async function timeFrames(page: Page, label: string, act: () => Promise<void>) {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    w.perfFrames = [];
    w.perfCalls = [];
  });
  await act();
  const { frames, calls } = await takeFrames(page);
  const sorted = frames.toSorted((a, b) => a - b);
  const result = {
    frames: sorted.length,
    medianMs: +quantile(sorted, 0.5).toFixed(2),
    p95Ms: +quantile(sorted, 0.95).toFixed(2),
    maxMs: +(sorted.at(-1) ?? 0).toFixed(2),
    drawCalls: Math.max(...calls),
  };
  console.log(`${label} ${JSON.stringify(result)}`);
  expect(result.frames).toBeGreaterThan(30);
  // Soft, so that one view over its budget does not keep the others from being measured.
  expect.soft(result.p95Ms, label).toBeLessThan(FRAME_WORK_BUDGET_MS);
  expect.soft(result.drawCalls, label).toBeLessThanOrEqual(DRAW_CALL_BUDGET);
  return result;
}

/** Opens a place with the pixel ratio pinned, and waits for the scene, the camera and the reveal. */
async function open(page: Page, hash: string) {
  await page.addInitScript(INIT);
  await page.goto(`/?quality=off${hash}`);
  await page.locator('.world.ready').waitFor({ state: 'attached', timeout: 60_000 });
  await page.waitForTimeout(REVEAL_MS);
}

const goTo = (page: Page, hash: string) =>
  page.evaluate((h) => {
    window.location.hash = h;
  }, hash);

test('load: resume painted and scene drawn', async ({ page }) => {
  const load = await measureLoad(page, FAST, 'perf:load');
  expect(load.medianResumePainted).toBeLessThan(RESUME_PAINT_BUDGET_MS);
  expect(load.medianSceneDrawn).toBeLessThan(SCENE_DRAWN_BUDGET_MS);
});

test('load on a slow connection', async ({ page }) => {
  test.setTimeout(240_000);
  const load = await measureLoad(page, SLOW, 'perf:load-slow');
  expect(load.medianSceneDrawn).toBeGreaterThan(0);
  expect(load.medianSceneDrawn).toBeLessThan(SLOW_SCENE_DRAWN_BUDGET_MS);
});

test('the longest stop of the page while it loads, on a slow processor', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const runs: number[][] = [];
  // The first load of a fresh browser pays for the GPU process: it is not counted.
  for (let i = 0; i <= RUNS; i++) {
    // A context of its own for each load: a second load in the same one runs code the browser has
    // already compiled, which a first visit does not have.
    const context = await browser.newContext({
      baseURL: baseURL!,
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const stops: number[] = [];
      (window as unknown as Record<string, unknown>).perfStops = stops;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) stops.push(Math.round(e.duration));
      }).observe({ type: 'longtask', buffered: true });
    });
    const client = await context.newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    await client.send('Network.emulateNetworkConditions', { offline: false, ...SLOW });
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto('/');
    await loadNumbers(page);
    await page.waitForTimeout(1000);
    const stops = await page.evaluate(
      () => (window as unknown as { perfStops: number[] }).perfStops,
    );
    if (i > 0) runs.push(stops);
    await context.close();
  }
  const longest = median(runs.map((r) => Math.max(0, ...r)));
  console.log(`perf:long-tasks ${JSON.stringify({ longest, runs })}`);
  expect(longest).toBeLessThan(LONG_TASK_BUDGET_MS);
});

test('frame work and draw calls at every station', async ({ page }) => {
  test.setTimeout(300_000);
  await open(page, '#/');
  for (const hash of ROUTES) {
    await goTo(page, hash);
    await page.waitForTimeout(2500);
    await timeFrames(page, `perf:station ${hash}`, () => page.waitForTimeout(1500));
  }
});

test('frame work during moves', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, '#/');
  const last = CAREER[CAREER.length - 1]!.id;
  // The longest move: down from the rim to the current role, the rider going ahead.
  await timeFrames(page, 'perf:move home to last stop', async () => {
    await goTo(page, `#/career/${last}`);
    await page.waitForTimeout(FAR_MOVE_MS);
  });
  await timeFrames(page, 'perf:move along the street', async () => {
    await goTo(page, `#/career/${CAREER[0]!.id}`);
    await page.waitForTimeout(3500);
  });
  await timeFrames(page, 'perf:move to the projects overview', async () => {
    await goTo(page, '#/projects');
    await page.waitForTimeout(2500);
  });
  await timeFrames(page, 'perf:move across the wagon circle', async () => {
    await goTo(page, `#/projects/${PROJECTS[0]!.name}`);
    await page.waitForTimeout(1500);
    await goTo(page, `#/projects/${PROJECTS[3]!.name}`);
    await page.waitForTimeout(2000);
  });
  // The way back up to the rim, from a project and from the far end of the street.
  await timeFrames(page, 'perf:move home', async () => {
    await goTo(page, '#/');
    await page.waitForTimeout(FAR_MOVE_MS);
  });
  await timeFrames(page, 'perf:move home to a project', async () => {
    await goTo(page, `#/projects/${PROJECTS[0]!.name}`);
    await page.waitForTimeout(FAR_MOVE_MS);
  });
  await goTo(page, `#/career/${last}`);
  await page.waitForTimeout(FAR_MOVE_MS);
  await timeFrames(page, 'perf:move last stop to home', async () => {
    await goTo(page, '#/');
    await page.waitForTimeout(FAR_MOVE_MS);
  });
});

test('frame work during the reveal', async ({ page }) => {
  await page.addInitScript(INIT);
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.perfFrames = [];
    w.perfCalls = [];
  });
  await page.goto('/?quality=off#/');
  await page.locator('.world.ready').waitFor({ state: 'attached', timeout: 60_000 });
  // The whole reveal: the crest, the letters lighting, the words and the three glows.
  await page.waitForTimeout(REVEAL_MS);
  const { frames, calls } = await takeFrames(page);
  // The first frames compile shaders and upload geometry: reported, with only the draw calls
  // and the steady part held to the budget.
  const steady = frames.slice(20).toSorted((a, b) => a - b);
  const result = {
    frames: frames.length,
    firstFrameMs: +(frames[0] ?? 0).toFixed(1),
    slowestMs: +Math.max(...frames).toFixed(1),
    p95AfterWarmUpMs: +quantile(steady, 0.95).toFixed(2),
    drawCalls: Math.max(...calls),
  };
  console.log(`perf:reveal ${JSON.stringify(result)}`);
  expect(result.drawCalls).toBeLessThanOrEqual(DRAW_CALL_BUDGET);
  expect(result.p95AfterWarmUpMs).toBeLessThan(FRAME_WORK_BUDGET_MS);
});

test('the quality governor keeps full resolution where frames are fast', async ({ page }) => {
  await page.goto('/?perf#/');
  await page.locator('.world.ready').waitFor({ state: 'attached', timeout: 60_000 });
  // Past the warm-up, several one-second windows, with a move among them.
  await page.waitForTimeout(3000);
  await goTo(page, '#/projects');
  await page.waitForTimeout(3000);
  const dpr = Number(await page.locator('output.perf').getAttribute('data-dpr'));
  const device = await page.evaluate(() => Math.min(2, window.devicePixelRatio));
  console.log(`perf:governor ${JSON.stringify({ dpr, device })}`);
  expect(dpr).toBe(device);
});
