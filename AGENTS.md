trail is an interactive 3D resume for the browser: a dusk campfire scene in the desert where the career timeline is a main street, six selected projects are wagons round the fire, and contact details are at the telegraph office. Built with Vite, React 19, TypeScript 7 and three.js through React Three Fiber. `docs/world.md` is the design; read it before any scene work.

## Library APIs

three.js and React Three Fiber change quickly. Do not code from memory: read the installed package's types in `node_modules` first, then the docs for the installed version.

## Rules

- Use npm. Node 24+.
- `src/content` is the only place resume text lives. The scene and the plain resume both read it; never type resume text into a component.
- `src/core` is pure TypeScript: no React, three or DOM imports. Positions, camera stations, links, colors and math go there and are unit-tested. A number that places something in the world belongs in `src/core/layout.ts`, not in a component. The sizes of an object's own parts are in `dev/specs.md`.
- The address is the source of truth for navigation (`src/core/route.ts`). Controls change the route; the camera follows the route. Nothing moves the camera directly.
- Per-frame code lives in `useFrame`, mutates refs and reused objects, and never calls `setState`.
- No new runtime dependency without an ADR. No drei, no post-processing library, no model or texture downloads at start-up (ADR 2).
- Colors come from `src/core/palette.ts`.
- All visible text is plain, professional and neutral. The western theme is in the visuals only: no slang, no jokes, no weapons, no alcohol.
- Anything longer than a short label is DOM text over the canvas, not text drawn in the scene.
- The app makes no runtime API calls. The facts about the projects are fetched by a script and committed.
- Every data source goes in `docs/data-sources.md`, every dependency in `docs/dependencies.md`, every bundled asset in `THIRD_PARTY_NOTICES.md`.
- `README.md` is the front page, for visitors and users only: what the project is, what it does, how to use and run it, data credits, known limits in a user's words, docs links, license. Checks, tests, CI, release steps, upkeep scripts, debug flags, repository layout, and anything about agents, plans or how something was verified go in `docs/development.md`, never in the README. `docs:check` enforces it: fix the README, do not loosen the check.
- `../solar` and `../elemental` (checked out beside this repository) are finished sibling projects on the same stack. To reuse code from solar, copy the file and adapt it; do not rewrite it from memory.

## Browser support

Baseline Widely available features without fallbacks; newer features only with feature detection.
