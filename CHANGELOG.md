# Changelog

## Unreleased

- Project scaffold: Vite, React, strict TypeScript, oxlint, Prettier, Vitest, Playwright, commit hooks and docs.
- Resume content as typed data (`src/content`), shown as a plain HTML page.
- Pinned repositories fetched by `npm run pinned` into `src/content/pinned.json`.
- The 3D scene's shell: a grey-box world (one box per object) with a guided camera that follows the address. Stations frame each subject for any screen shape and keep it clear of the panel area; long moves arc over the camp.
- The dock (Home, Career, Projects, Contact), keyboard controls (`1`–`4`, arrows or `A` / `D`, `Esc`, `H`) and a status line for screen readers. The plain resume links back to the 3D view and to its own sections.
- Dragging with the mouse looks around a little and eases back on release.
- Clicking a wagon, building or the telegraph office opens it; the wheel, a trackpad flick or a swipe steps through stops and projects, one step per gesture.
- A browser tour of every route. It found project views where the camera stood inside a camp prop, so the cactus, signpost and figure moved to places no camera reaches, guarded by a unit test across window sizes.
- The scene stops drawing while its tab is hidden. If the browser takes the WebGL context away, the plain resume stands in until the context comes back.
- Adaptive resolution (`?quality=off` pins it) and a `?perf` overlay with draw calls and frame times.
- `?plain` shows the plain resume; a device without WebGL gets it automatically.
- Core modules: links (`route.ts`), world layout and camera stations (`layout.ts`), colours (`palette.ts`), damping, adaptive resolution and frame statistics.
