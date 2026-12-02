---
name: trail-dev
description: Run, check and preview the trail 3D resume. Use before running any npm or npx command in this repo, before scene work, and when the preview misbehaves.
---

# Working on trail

## Environment

Node 24+ must be on PATH. If `node` is not found, add your Node install's `bin` folder to PATH first. On this machine that is `~/.local/node/bin` (agent shells don't load it): prefix commands with `export PATH=~/.local/node/bin:$PATH &&`. `git commit` runs the checks in a hook, so it needs the same prefix.

## Commands

- `npm run dev`: dev server at http://localhost:5173.
- `npm run check`: types, lint, formatting, unit tests, docs and the size check (which builds). Required before finishing.
- `npm run perf`: load, frame-work and draw-call measurements on the GPU (about two minutes). Run it after scene changes; the numbers go in `docs/performance.md` and the About dialog (`src/ui/about.ts`).
- `npm run test:e2e`: builds, serves on port 4177 and runs the Playwright smoke test.
- `npx prettier --write <files>`: fixes formatting failures.
- `GITHUB_TOKEN=$(gh auth token) npm run pinned`: refreshes `src/content/pinned.json`. Only when asked.
- `npm run screenshots`: copies the project screenshots from the sibling repositories into `public/screenshots/` (macOS `sips`; ADR 6). Only when asked; then copy the sizes it prints into `src/content/projects.ts`.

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
- Only the three.js classes the scene uses are registered with React Three Fiber (`src/scene/threeCatalogue.ts`, checked by `scripts/three-catalogue.test.ts`), which keeps three.js tree-shaken. A new lowercase JSX element (`<ringGeometry>`) needs its class added there or the production build breaks.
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
- When `preview_start` by name fails and nothing is listening on 5177, start the dev server from Bash in the background (`npx vite --port 5177 --strictPort`) and stop it when done. For screenshots at exact sizes use Playwright's own browser: `ARGS="<out dir> <tag> <routes…>" node --input-type=module < dev/shots.mjs` from the repo root (run from stdin so `@playwright/test` resolves; an empty route is home). It shoots 1280 × 720, 375 × 812 and 812 × 375 at 2×.
- The renderer uses no tone mapping (`docs/world.md`, "Look"). Do not turn one on to fix a blown-out surface: lower the light. three's Neutral curve subtracts from dark colours and its filmic default darkens and reddens the scene.
- Light arithmetic, for tuning by numbers before looking: a Lambert surface shows albedo × light colour × intensity ÷ π (hemisphere and ambient), and for the point light albedo × colour × intensity ÷ distance^decay ÷ π × the cosine of the angle. All in linear colour, so convert the palette's hex first.
- A custom `shaderMaterial` must end its fragment shader with `#include <colorspace_fragment>`, or its colours come out too dark. Pass its parameters as `args={[params]}` from a `useMemo(() => make(), [])`: oxlint rejects `useMemo(make, [])`.
- A hit box with `visible={false}` still receives clicks and hover: neither three's raycaster nor React Three Fiber skips invisible objects. Use `opens(route)` from `src/scene/clickable.ts` for anything that opens a place.
- Points drawn with size attenuation have no upper size limit, so one near the camera becomes a large square. The embers clamp their size in a small shader (`Campfire.tsx`); copy that for other particles.
- `e2e/lifecycle.spec.ts` (context loss) fails or passes with the machine's timing: it takes the WebGL context as soon as the canvas is visible, sometimes before the renderer exists. A failure there alone is that race, not the scene; confirm by losing the context after `?perf` shows `data-frames`.
- Agent shells here are zsh: `$var` holding several words is one argument. Write `${=var}` to split it.
- Objects are built with `src/scene/build.ts`: a list of parts (`box`, `cyl`, `cone`, `ball`, `prism`, `ring`, `shell`, `rod`, `part`) baked by `merge` into one geometry with a colour per vertex, drawn with the shared `LIT`, `GLOW` or `DARK` material. Build geometries at module scope with `new`, and pass them as `geometry=`; then the three.js catalogue needs no new entry. Something that changes state (lit or dark, a stage) swaps between prebuilt geometries or materials; it does not rebuild.
- oxlint wants a `.tsx` file to export only components. Constants, part lists and hooks go in a `.ts` file beside it (`structures/parts.ts`, `figureMaterials.ts`).
- A value made by `useMemo` cannot be assigned to inside `useFrame`, even one field deep (`state.fade.value = …` fails the lint). Write a small module-level function that takes the object and mutates it (`dampValue` in `core/damp.ts`, `carry` in `Walker.tsx`).
- `useFrame` callbacks that feed the figure run at `FIGURE_FRAME_PRIORITY - 0.5`, the figure and its kit at `FIGURE_FRAME_PRIORITY` (both negative, so React Three Fiber still renders by itself).
- For one screenshot, a detail, or a view part-way through a move: `ARGS="<out.png> <W>x<H> <route> [<next route> <ms>]" node --input-type=module < dev/shot1.mjs` (`CLIP=x,y,w,h` and `DSF=3` give a close-up; it prints the `?perf` line). Look at half-size copies to save context: `sips --resampleWidth`.
- In a browser test, wait for the status line (`getByRole('status')`) before pressing a key: a key pressed before the app has mounted is lost. After `setViewportSize`, wait with an assertion (`toHaveCSS`) before reading a bounding box.
- In development React's strict mode unmounts and remounts once: a clean-up that moves focus must check that its element has really gone (`isConnected`), as `Panel.tsx` does.
- The stop camera is anchored at the ground (`STOP_VIEW` in `layout.ts`); the panel is laid out from `panelInset`, and the dock's strip is `--dock-clear` in CSS and `DOCK.clearPx` in the layout. Change them together.
- After a change to `vite.config.ts` the running dev server can serve "Outdated Optimize Dep" (504) and the scene never appears: restart it with `--force`.
- The page's first render is the plain resume, built into `index.html` (ADR 5). Whatever `App.tsx` and `Resume.tsx` import must not touch `window` or `document` at module scope, or the build's prerender fails.
- The scene and its interface (`.world`) are hidden until the scene has drawn (`.world.ready`). A script that needs the scene waits for `.world.ready` or a visible `canvas`.
- Draw calls: milepost lettering and lantern halos are drawn only in the career space; things that never move share one shadow mesh (`scene/shadows.ts`). `dev/sheet.mjs` lays several shots on one sheet (use it for shots of the same shape).
- A script that edits a markdown table row must find it by its first cell: Prettier pads the cells, so the exact row text changes.
- The commit-message check wants the subject to start in lower case (`docs: rewrite the readme`, not `docs: README …`). The pre-commit hook runs `npm run check` (with a build), not the browser tests: run `npm run test:e2e` yourself before committing a change the browser tests cover.
- The total-JavaScript ceiling in `scripts/size-check.mjs` sits just above the build. When a feature needs more, raise it in that change, on purpose, and keep it under the budget in `docs/standards.md`.
- **Most recent first.** When something must be shown or focused by default, it is the most recent, most relevant experience: the current role's building behind the fire (`STREET.lastX`), Career opening at the current role, the last stop, "Stop 7 of 7" (`entryRoute`; stops are counted in time, ADR 9), lists and the plain resume newest first, a narrow overview keeping the recent end. The street stays built oldest to newest. Apply the rule to anything new that has to pick a default (`docs/world.md`, "Most recent first").
- The loading mark (`ui/Loader.tsx`) is in the built page but shown only by the inline script in `index.html` (class `scene-loading` on the root element), where the scene can load. In a browser test, hold the scene's chunk back with `page.route(/\/assets\/Scene-[^/]+\.js$/, …)` to get a loading time long enough to look at (`e2e/loading.spec.ts`).
- `e2e/contrast.ts` measures text against a screenshot with the interface hidden; text that lies under another fixed element (the loading mark over the resume) gives a false failure. Check such an element's own colours instead.
- A Close link must not focus the dock at once: the address changes a moment after the click, and until then the dock marks the old section. Use `focusDockAfterMove` (`ui/focus.ts`).
- The rider (`scene/Rider.tsx`) and the street figure (`scene/Walker.tsx`) are one man and must never both be drawn. They change over through `state/traveller.ts`; `e2e/journey.spec.ts` checks it by draw calls. A change to either must keep that test passing.
- Where he travels is `core/trail.ts` (one line, three marks); how a ride goes is `core/journey.ts`; how the camera keeps pace is `RIG_FOLLOW` in `core/rig.ts`. No horse is drawn in Projects (`horseShown`). To judge a ride, shoot it part-way: `ARGS="<out> 1280x720 home contact 1000" … dev/shot1.mjs`.
- In a browser test with `?perf`, `getByRole('status')` matches the overlay too (an `<output>`): use `p[role="status"]` for the route's line.

- The built page has a Content Security Policy (ADR 8): a browser test cannot use `page.addStyleTag` or load a `data:` image. Hide elements through `el.style` in `page.evaluate`, and decode a screenshot with `createImageBitmap(new Blob([bytes]))` (see `e2e/contrast.ts`). A test that only takes pictures may use `test.use({ bypassCSP: true })`. The dev server has no policy, so a violation shows only in the build.
- The browser tests run in three projects: `chromium`, `webkit` and `phone` (iPhone 15, WebKit, touch). Run one with `npm run test:e2e -- --project webkit`. In WebKit: Tab skips links, so use `tab(page)` from `e2e/keyboard.ts`; a clicked button does not take focus; Playwright's screenshots add a stylesheet the page's policy refuses, so check console errors before a screenshot; `page.goto` waits for the held-back scene script, so a test that watches the load uses `waitUntil: 'commit'`. A test of desktop input (wheel, drag, Tab order, the Keys button) gets `{ tag: '@desktop' }`, which the phone project leaves out.
- Right after the scene appears, the plain resume is still in the page for its 0.4 s fade (inert, so screen readers skip it), and longer in WebKit. A test that counts headings or measures the page's height waits for `.resume-layer` to be gone first.
- Anything that moves focus later (a timer, a frame, an event) must check that focus is still lost first, as `focus.ts` does: on a slow renderer frames come seconds apart, and a late focus move lands on whatever the visitor did since. A browser test can make frames slow on purpose by wrapping `requestAnimationFrame` in an init script (`e2e/a11y.spec.ts`, "a late hand-off").
