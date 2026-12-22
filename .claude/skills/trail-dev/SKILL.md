---
name: trail-dev
description: Run, check and preview the trail 3D resume. Use before running any npm or npx command in this repo, before scene work, and when the preview misbehaves.
---

# Working on trail

## Environment

Node 24+ must be on PATH.

## Shared know-how

Load the `web-stack` skill first (a user-level skill, kept outside this repository). It covers Node on PATH, lint, formatting, commit hooks, Vite, the preview pane and Playwright. Its `three.md` covers three.js and React Three Fiber. This file holds only what is particular to trail.

## Commands

- `npm run dev`: dev server at http://localhost:5173.
- `npm run check`: types, lint, formatting, unit tests, docs and the size check (which builds). Required before finishing.
- `npm run perf`: load, frame-work and draw-call measurements on the GPU (about two minutes). Run it after scene changes; the numbers go in `docs/performance.md` and the About dialog (`src/ui/about.ts`).
- `npm run test:changed`: only the browser specs the uncommitted change can affect, in Chromium (`-- --dry` to see the choice, `-- --project webkit` for another browser). A new spec, or a module a spec depends on, gets a rule in `scripts/e2e-pick.mjs`.
- `npm run test:e2e`: builds, serves on port 4177 and runs the Playwright smoke test.
- `npx prettier --write <files>`: fixes formatting failures.
- `GITHUB_TOKEN=$(gh auth token) npm run projects:refresh`: refreshes the facts (description, links, language, topics) of the repositories listed in `src/content/repositories.json`; which ones, and their order, is edited there by hand (`-- --dry` writes nothing). Only when asked.
- `npm run screenshots`: copies the project screenshots from the sibling repositories into `public/screenshots/` (`sips` on macOS, ImageMagick elsewhere; ADR 6), or from the folder given as an argument. Only when asked. It writes a picture only when its source has changed (`scripts/screenshots.lock.json`) and writes the sizes to `src/content/screenshots.json` itself.

## Preview pane

The repo's `.claude/launch.json` defines `trail-web` on port 5177 and `trail-build` (port 4185) for the production build. Start it with the preview tool, never with Bash. Open a place directly by its link, for example `http://localhost:5177/#/projects/solar`.

## Where things are

- `docs/world.md`: the design. The map, every object, the controls, the look.
- `src/content/`: resume text and the six projects.
- `src/core/layout.ts`: every position and camera station. `src/core/route.ts`: links.
- Sibling projects to copy from: `../solar` (most recent) and `../elemental`.

## Gotchas

- Camera framing lives in `stationFor` (`src/core/layout.ts`). To judge a station, look at it at three sizes: desktop, the `mobile` preset, and 812 × 375. Wait about three seconds after changing the address for the camera to settle before a screenshot.
- A station changes by reference: `CameraRig` memoizes it per route and window size. Returning a new station object every frame would restart the move's arc each frame.
- The Playwright preview server uses port 4177 (elemental 4173, soundscape 4175, solar 4176 and 4178). `npm run test:e2e` refuses to start while another `vite preview` of this folder is running.
- React Three Fiber sends `onClick` even after the pointer was dragged; it only reports the distance as `event.delta`. A clickable object must ignore clicks with `delta` above `LOOK.clickSlopPx` (`core/look.ts`), or a drag opens what it started on.
- If `trail-web` is already running on 5177, open it by URL (`preview_start` with `url`).
- When `preview_start` by name fails and nothing is listening on 5177, start the dev server from Bash in the background (`npx vite --port 5177 --strictPort`) and stop it when done. For screenshots at exact sizes use Playwright's own browser: `ARGS="<out dir> <tag> <routes…>" node --input-type=module < dev/shots.mjs` from the repo root (run from stdin so `@playwright/test` resolves; an empty route is home). It shoots 1280 × 720, 375 × 812 and 812 × 375 at 2×.
- The renderer uses no tone mapping (`docs/world.md`, "Look"). Do not turn one on to fix a blown-out surface: lower the light. three's Neutral curve subtracts from dark colours and its filmic default darkens and reddens the scene.
- A hit box with `visible={false}` still receives clicks and hover: neither three's raycaster nor React Three Fiber skips invisible objects. Use `opens(route)` from `src/scene/clickable.ts` for anything that opens a place.
- Points drawn with size attenuation have no upper size limit, so one near the camera becomes a large square. The embers clamp their size in a small shader (`Campfire.tsx`); copy that for other particles.
- `e2e/lifecycle.spec.ts` (context loss) fails or passes with the machine's timing: it takes the WebGL context as soon as the canvas is visible, sometimes before the renderer exists. A failure there alone is that race, not the scene; confirm by losing the context after `?perf` shows `data-frames`.
- Objects are built with `src/scene/build.ts`: a list of parts (`box`, `cyl`, `cone`, `ball`, `prism`, `ring`, `shell`, `rod`, `part`) baked by `merge` into one geometry with a colour per vertex, drawn with the shared `LIT`, `GLOW` or `DARK` material. Build geometries at module scope with `new`, and pass them as `geometry=`; then the three.js catalogue needs no new entry. Something that changes state (lit or dark, a stage) swaps between prebuilt geometries or materials; it does not rebuild.
- `useFrame` callbacks that feed the figure run at `FIGURE_FRAME_PRIORITY - 0.5`, the figure and its kit at `FIGURE_FRAME_PRIORITY` (both negative, so React Three Fiber still renders by itself).
- For one screenshot, a detail, or a view part-way through a move: `ARGS="<out.png> <W>x<H> <route> [<next route> <ms>]" node --input-type=module < dev/shot1.mjs` (`CLIP=x,y,w,h` and `DSF=3` give a close-up; it prints the `?perf` line). Look at half-size copies to save context: `sips --resampleWidth`.
- In a browser test, wait for the status line (`getByRole('status')`) before pressing a key: a key pressed before the app has mounted is lost. After `setViewportSize`, wait with an assertion (`toHaveCSS`) before reading a bounding box.
- In development React's strict mode unmounts and remounts once: a clean-up that moves focus must check that its element has really gone (`isConnected`), as `Panel.tsx` does.
- The stop camera is anchored at the ground (`STOP_VIEW` in `layout.ts`); the panel is laid out from `panelInset`, and the dock's strip is `--dock-clear` in CSS and `DOCK.clearPx` in the layout. Change them together.
- The page's first render is the plain resume, built into `index.html` (ADR 5). Whatever `App.tsx` and `Resume.tsx` import must not touch `window` or `document` at module scope, or the build's prerender fails.
- The scene and its interface (`.world`) are hidden until the scene has drawn (`.world.ready`). A script that needs the scene waits for `.world.ready` or a visible `canvas`.
- Draw calls: small detail is wrapped in `Near` (`scene/Near.tsx`) and drawn only within `DETAIL.within` meters of the camera (`fine` for the smallest); a layout test holds every section's camera inside those distances and the rim outside. Milepost lettering and lantern halos are drawn only in the career space; things that never move share one shadow mesh (`scene/shadows.ts`). `dev/sheet.mjs` lays several shots on one sheet (use it for shots of the same shape).
- The total-JavaScript ceiling in `scripts/size-check.mjs` sits just above the build. When a feature needs more, raise it in that change, on purpose, and keep it under the budget in `docs/standards.md`.
- **Most recent first.** When something must be shown or focused by default, it is the most recent, most relevant experience: the current role's building behind the fire as the camp looks to the town (`STREET.lastX`), Career opening at the current role, the last stop, "Stop 7 of 7" (`entryRoute`; stops are counted in time, ADR 9), lists and the plain resume newest first, a narrow overview keeping the recent end. The street stays built oldest to newest. Apply the rule to anything new that has to pick a default (`docs/world.md`, "Most recent first").
- Load by stage: serve the build on 4185 (`trail-build`), then `node --input-type=module < dev/load-trace.mjs` (`ONLY=slow,warm`; five profiles, median of three, stage marks from `src/state/stages.ts`, long tasks). `dev/film.mjs` films the wait into strips (`ONLY`, `OUT`, `TAG`, `CROP`, `ZOOM`). For before and after, build the old commit with `npx vite build --outDir <scratch>` and serve each with `npx vite preview --outDir <dir> --port 4185`, in turn, twice.
- The build places `styles/page.css` in the page and takes its file out of every lazy chunk's fetch list (`scripts/prerender.ts`). A stylesheet imported by the entry script is inlined; one imported by a lazy chunk stays a file. It must hold no `url(`.
- While the scene loads, the resume stays on the page and readable, with the loading mark over its foot (`ui/Loader.tsx`). The inline script in `index.html` shows the mark before the first paint (class `scene-loading` on the root element, only where WebGL 2 is there and the address is not `?plain`), and `App.tsx` takes the class off when the scene has faded in, failed or lost its context. The resume's first view is CSS only (`styles/page.css`, inside `@media screen`; the rules outside it are how the resume prints), and the name's letters are SVG symbols the build places ahead of `#root` (`scripts/name-art.ts`): the dev server has none, so there the name is plain text. In a browser test, hold the scene's chunk back with `page.route(/\/assets\/Scene-[^/]+\.js$/, …)` to get a loading time long enough to look at (`e2e/loading.spec.ts`).
- The entry chunk rounds to 72 kB against a ceiling of 74 (`scripts/size-check.mjs`). Whatever `App.tsx`, `Loader.tsx` or `Resume.tsx` import lands in it: keep scene code out of them.
- `e2e/contrast.ts` measures text against a screenshot with the interface hidden; text that lies under another fixed element (the loading mark over the resume) gives a false failure. Check such an element's own colours instead.
- A Close link must not focus the dock at once: the address changes a moment after the click, and until then the dock marks the old section. Use `focusDockAfterMove` (`ui/focus.ts`).
- The rider (`scene/Rider.tsx`) and the street figure (`scene/Walker.tsx`) are one man and must never both be drawn. They change over through `state/traveller.ts`; `e2e/journey.spec.ts` checks it by draw calls. A change to either must keep that test passing.
- Where he travels is `core/trail.ts` (one line with three marks, and the rim leg to the fourth, the overlook: positions above `RIM_LEG_FROM`, always a jump, `rideEnds`); how a ride goes is `core/journey.ts`; how the camera keeps pace is `RIG_FOLLOW` in `core/rig.ts`. No horse is drawn in Projects (`horseShown`). To judge a ride, shoot it part-way: `ARGS="<out> 1280x720 home contact 1000" … dev/shot1.mjs`.
- In a browser test with `?perf`, `getByRole('status')` matches the overlay too (an `<output>`): use `p[role="status"]` for the route's line.

- The built page has a Content Security Policy (ADR 8): a browser test cannot use `page.addStyleTag` or load a `data:` image. Hide elements through `el.style` in `page.evaluate`, and decode a screenshot with `createImageBitmap(new Blob([bytes]))` (see `e2e/contrast.ts`). A test that only takes pictures may use `test.use({ bypassCSP: true })`. The dev server has no policy, so a violation shows only in the build.
- The browser tests run in three projects: `chromium`, `webkit` and `phone` (iPhone 15, WebKit, touch). Run one with `npm run test:e2e -- --project webkit`. In WebKit: Tab skips links, so use `tab(page)` from `e2e/keyboard.ts`; a clicked button does not take focus; Playwright's screenshots add a stylesheet the page's policy refuses, so check console errors before a screenshot; `page.goto` waits for the held-back scene script, so a test that watches the load uses `waitUntil: 'commit'`. A test of desktop input (wheel, drag, Tab order, the Keys button) gets `{ tag: '@desktop' }`, which the phone project leaves out.
- Right after the scene appears, the plain resume is still in the page for its 0.4 s fade (inert, so screen readers skip it), and longer in WebKit. A test that counts headings or measures the page's height waits for `.resume-layer` to be gone first.
- Anything that moves focus later (a timer, a frame, an event) must check that focus is still lost first, as `focus.ts` does: on a slow renderer frames come seconds apart, and a late focus move lands on whatever the visitor did since. A browser test can make frames slow on purpose by wrapping `requestAnimationFrame` in an init script (`e2e/a11y.spec.ts`, "a late hand-off").
- The overlook (home) is the view from the rim south of the camp. Its camera hovers to the right of a pointed spur: rock in front of the camera hides everything below about 13° under the horizon, and the camp lies 16° under it, so the rider sits at the spur's right edge and the basin is seen beside him. Move `OVERLOOK.spur`, `OVERLOOK.rider` and `overlookEye` together, and let the layout test (16 window sizes) say what a change breaks.
- The sky, the haze and the low light follow `afar(distance from the fire)` in `core/layout.ts`: 0 for every section's camera, 1 on the rim. A new station more than 50 m from the fire starts to turn the sky to golden hour.
- Overlook shots at the three sizes on one sheet: `HIDE=1 ARGS="<out dir> <tag> [query]" node --input-type=module < dev/ov.mjs` (GPU; `HIDE=1` hides the interface; `ROUTE=`, `WAIT=`).
- Screen passes were tried for the overlook and taken out (too heavy a look). If one is ever wanted again: draw the scene to the screen and copy the frame (`copyFramebufferToTexture`); a scene drawn into a render target blends in linear light, and every additive thing (embers, halos, shafts) changes brightness.
- The name on the horizon is `scene/NameMonument.tsx`, from the slab glyphs in `core/glyphs.ts` (convex pieces, which may overlap). `OUT=<png> node --input-type=module < dev/glyphs-preview.mjs` draws the face flat, filled and in outline, to judge a letter without the scene. Its slabs are drawn after the shafts on purpose (both in the transparent pass, by `renderOrder`): drawn before, the shafts wash the outer letters out.
- Frame work on the GPU for a list of addresses: `ARGS="1280x720@2 x=1" node --input-type=module < dev/framework.mjs` (dev server on 5177; median, p95 and draw calls, timed with `gl.finish` as `npm run perf` does). `dev/shot1.mjs` launches without the GPU, so its `?perf` times mean nothing; its draw calls are right.
- At home the valley is the menu (`scene/Waypoints.tsx`, mounted only at home): three unseen boxes from `waypoints` in `core/layout.ts` take every click on the street, the camp and the office, in front of the buildings and wagons inside them. Their names are DOM elements the scene moves through `state/waypoints.ts`. Shots with the pointer on each place: `ARGS="<dir> <tag>" node --input-type=module < dev/waypoints.mjs`.
- What is seen only from the rim (the birds, the rim dust, the smoke column in `scene/Ambient.tsx`) is shown by `afar` and hidden in the frame loop, never with `visible={false}` in JSX: mounted visible, its shaders compile ahead with the rest. The flock crosses for 46 s in every 64, so a draw-call count at home differs by one from moment to moment; a test that compares counts at home allows for it (`e2e/journey.spec.ts`).
- The descent from home to the current role is the busiest moment: 147 draw calls of the 150 allowed. Anything new that is drawn while the camera is within 70 m of the camp or the street needs `npm run perf` before it is kept.
- `npm run check` and a commit build into `dist/`, which `npm run perf`, `npm run test:e2e` and any `vite preview` are serving: never run them at the same time.
- Memory figures for `docs/performance.md`: serve the build (`npx vite preview --port 4186 --strictPort`), then `TOURS=8 BASE=http://localhost:4186 node --input-type=module < dev/memory.mjs`.
