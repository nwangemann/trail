---
name: trail-dev
description: Run, check and preview the trail 3D resume. Use before running any npm or npx command in this repo, before scene work, and when the preview misbehaves.
---

# Working on trail

## Environment

Node 24+ must be on PATH. If `node` is not found, add your Node install's `bin` folder to PATH first. On this machine that is `~/.local/node/bin` (agent shells don't load it): prefix commands with `export PATH=~/.local/node/bin:$PATH &&`. `git commit` runs the checks in a hook, so it needs the same prefix.

## Commands

- `npm run dev`: dev server at http://localhost:5173.
- `npm run check`: types, lint, formatting, unit tests and docs. Required before finishing.
- `npm run test:e2e`: builds, serves on port 4177 and runs the Playwright smoke test.
- `npx prettier --write <files>`: fixes formatting failures.
- `GITHUB_TOKEN=$(gh auth token) npm run pinned`: refreshes `src/content/pinned.json`. Only when asked.

## Preview pane

The workspace `.claude/launch.json` defines `trail-web` on port 5177. Start it with the preview tool, never with Bash. Open a place directly by its link, for example `http://localhost:5177/#/projects/solar`.

## Where things are

- `docs/world.md`: the design. The map, every object, the controls, the look.
- `src/content/`: resume text and pinned projects.
- `src/core/layout.ts`: every position and camera station. `src/core/route.ts`: links.
- Sibling projects to copy from: `../solar` (most recent) and `../elemental`.

## Gotchas

- Imports use explicit `.ts` / `.tsx` extensions, because scripts run with Node 24's built-in TypeScript support.
- oxlint prefers `toSorted()` / `toReversed()` over `sort()` / `reverse()`, and wants helper functions that capture nothing moved to module scope.
- oxlint's React `immutability` rule rejects assigning a field of a `useMemo` object inside `useFrame`. Mutate through a function call instead (`vec.set(…)`, `update(state, …)`).
- solar registers only the three.js classes it uses with React Three Fiber (`src/scene/threeCatalogue.ts` and `scripts/three-catalogue.test.ts`), which keeps three.js tree-shaken. Step 1.1 copies that; after it, a new lowercase JSX element (`<ringGeometry>`) needs its class added there or the production build breaks.
- The embedded preview pane renders at about 30 Hz, and a hidden pane at a few frames a second with blank screenshots. The adaptive resolution governor cannot tell that from a slow GPU: add `?quality=off` when judging sharpness or timing.
- Camera framing lives in `stationFor` (`src/core/layout.ts`). To judge a station, look at it at three sizes: desktop, the `mobile` preset, and 812 × 375. Wait about three seconds after changing the address for the camera to settle before a screenshot.
- A station changes by reference: `CameraRig` memoises it per route and window size. Returning a new station object every frame would restart the move's arc each frame.
- After deleting or renaming a scene module, Vite's hot reload can keep a stale page: reload in full.
- The Playwright preview server uses port 4177 (elemental 4173, soundscape 4175, solar 4176 and 4178). `npm run test:e2e` refuses to start while another `vite preview` of this folder is running.
- Prettier realigns markdown tables. Find a table row by its first cell when editing it with a script, then run Prettier. `docs:check` fails when a package is installed but not in `docs/dependencies.md`, or the reverse.
- Before editing, check that no other session is working in this checkout (`git status` showing files you didn't touch is the sign).
- React Three Fiber sends `onClick` even after the pointer was dragged; it only reports the distance as `event.delta`. A clickable object must ignore clicks with `delta` above `LOOK.clickSlopPx` (`core/look.ts`), or a drag opens what it started on.
- `e2e/` is type-checked without the DOM library, so `document` inside `page.evaluate` fails the build (and with it `npm run test:e2e`, as "webServer was not able to start"). Use locators and their assertions instead (`toHaveCSS`, `getAttribute`).
- The preview tool looks for `.claude/launch.json` in this repo, not the workspace's, so `preview_start` by name fails. If `trail-web` is already running on 5177, open it by URL (`preview_start` with `url`).
- Playwright's `mouse.wheel` waits for a frame, so on a loaded machine its events arrive far apart. A test that depends on event timing (the trackpad flick) dispatches its events inside the page with a busy wait instead. Under parallel workers the software renderer can drop to about 5 frames a second.
