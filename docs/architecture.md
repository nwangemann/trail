# Architecture

## Layers

Each layer imports only from the layers above it in this list. The one exception is types: `src/core` may import a type from `src/content` (`import type`), since that adds no code.

- `src/content`: the resume as typed data, and the pinned projects. No logic beyond formatting dates and joining the pinned list with display details.
- `src/core`: pure TypeScript. Links, world layout, camera stations, colours, damping, adaptive resolution. No React, three or DOM, so everything here runs and is unit-tested in Node.
- `src/state`: small external stores read with `useSyncExternalStore`. `route.ts` mirrors the address; `known.ts` lists the stops and projects that exist; `motion.ts` reads the reduced-motion setting; `visibility.ts` says whether the page is hidden and whether the WebGL context is lost.
- `src/scene`: React Three Fiber components, loaded as their own chunk. They read positions from `core/layout.ts` and content from `src/content`; they hold no resume text and no layout numbers of their own. Today: `Scene.tsx` (the canvas), `CameraRig.tsx`, `Greybox.tsx`, which stands a plain box where each object will be (a box that stands for a place opens it when clicked, unless the press moved more than 6 px), `QualityGovernor.tsx`, which lowers the pixel ratio when frames run slow (`?quality=off` pins it), and `PerfProbe.tsx`, which feeds the `?perf` overlay (draw calls, triangles, mean and p95 frame time, pixel ratio, and a frame count in `data-frames`). The frame loop stops while the page is hidden or the context is lost.
- `src/ui`: DOM interface. The plain resume (`Resume.tsx`); over the scene, the dock (`Dock.tsx`, four links to the spaces), the keyboard controls (`useKeys.ts`), wheel, trackpad and swipe stepping (`useGestures.ts`, which only counts input that lands on the 3D view) and a visually hidden status line (`StatusLine.tsx`) that announces each move. Panels and the contact card come later.
- `scripts`: Node scripts run by hand or in CI, such as the pinned-projects refresh.

## When the scene cannot draw

- **No WebGL, or a failure at start-up:** `SceneBoundary` catches it and shows the plain resume instead, with no link back to the 3D view.
- **The context is lost later** (a GPU reset, too many contexts): the scene stays mounted but hidden, its frame loop stops, and the plain resume shows. When the browser restores the context, the scene comes back where it was.
- **The page is hidden** (another tab, a minimised window): the frame loop stops, and nothing is drawn until the page shows again.

## How a move works

1. A control (dock link, key, click in the scene, browser Back) changes the address, for example to `#/career/hovrtek`.
2. The route store parses it with `parseRoute` and notifies its subscribers.
3. The camera rig asks `stationFor(route, …)` for the new station and springs toward it. The panel shows the stop or project the route names. The status line announces it.

Nothing else moves the camera, so a link, a key press and a click always end in the same place.

## Content modules

- `content/types.ts`: the shapes: `Profile`, `CareerStop`, `Milestone`, `SkillGroup`, `PinnedRepo`, `Project`.
- `content/resume.ts`: `PROFILE`, `CAREER` (seven stops, oldest first) and `SKILLS`, plus `formatMonth` and `formatRange`.
- `content/pinned.json`: the pinned repositories, written by `npm run pinned`.
- `content/projects.ts`: `PROJECTS`: the pinned list joined with a display title, tags and which model each wagon carries. An unknown repository gets the generic model.

## Core modules

- `route.ts`: the `Route` type and the link scheme. `parseRoute` and `formatRoute` convert between a route and a `location.hash`; `spaceRoute`, `parentRoute` and `stepRoute` are what the dock, Escape and the arrow keys do.
- `layout.ts` (tested at 16 window sizes, phone to ultrawide, so no camera stands in or looks through a camp prop): where everything stands (`CAMP`, `wagonPlacement`, `stopPlacement`, `walkerPosition`, `TELEGRAPH`) and where the camera rests for each route (`stationFor`). A station frames a subject of a set width and height in the part of the window no panel covers (`panelInset`, `PANEL`), so the same things are in view on any screen shape.
- `look.ts`: look-around. A mouse drag turns where the camera looks by up to 12° sideways and 6° up or down, and a spring returns it on release. `lookTarget` applies the turn to the station's target, keeping its distance. A press that moves more than 6 px is a drag, not a click.
- `rig.ts`: the camera's motion: springs that follow the current station, a cut on the first frame and under reduced motion, and an upward arc over long moves.
- `describe.ts`: `describeRoute`, the sentence the status line announces ("Career: Software Engineer at Extra Space Storage, stop 6 of 7"), and `SPACE_LABELS`, the dock's names for the spaces.
- `gesture.ts`: turns wheel deltas and swipe distances into at most one step per gesture. After a step it stays locked until the input has been quiet for 350 ms, so a trackpad flick's inertia cannot step twice.
- `palette.ts`: every colour, with `contrast` to test text against WCAG AA.
- `pinned.ts`: the GraphQL query for pinned repositories and `parsePinned`, which validates the answer.
- `damp.ts`: frame-rate independent smoothing and a critically damped spring, for the camera and the figure.
- `quality.ts`: the adaptive resolution governor. `frame-stats.ts`: rolling frame-time statistics for the performance overlay.

`damp.ts`, `quality.ts` and `frame-stats.ts` are shared with solar and elemental.

## Testing

- Unit tests (`*.test.ts` next to the code) cover `src/core` and `src/content`. The content tests check the data itself: ids are link-safe and unique, stops are in date order, no stop steps backward.
- `e2e/smoke.spec.ts` builds the app, serves it with `vite preview` and checks in Chromium that the plain resume and its sections load, that the scene starts without errors, and that links are rewritten to their canonical form. `e2e/gestures.spec.ts` checks that a trackpad flick steps once, that the wheel does nothing over the dock or at home, and that a drag starting on a wagon turns the view without opening it. `e2e/tour.spec.ts` opens every route (home, both overviews, all seven stops, all six projects, contact), waits for the status line to name it, and fails on a console error, a failed request or a canvas of one flat colour. `e2e/lifecycle.spec.ts` loses and restores the WebGL context (the plain resume stands in meanwhile) and checks that a hidden page draws no frames. `e2e/keys.spec.ts` drives the keyboard controls and the dock, and follows the links between the scene and the plain resume.
- `scripts/three-catalogue.test.ts` checks that every three.js class the scene uses is in the list the production build keeps (`src/scene/threeCatalogue.ts`).
