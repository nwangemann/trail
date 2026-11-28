# Architecture

## Layers

Each layer imports only from the layers above it in this list. The one exception is types: `src/core` may import a type from `src/content` (`import type`), since that adds no code.

- `src/content`: the resume as typed data, and the pinned projects. No logic beyond formatting dates and joining the pinned list with display details.
- `src/core`: pure TypeScript. Links, world layout, camera stations, colours, damping, adaptive resolution. No React, three or DOM, so everything here runs and is unit-tested in Node.
- `src/state` (with the scene): small external stores read with `useSyncExternalStore`. The current route, read from and written to the address.
- `src/scene` (with the scene): React Three Fiber components. They read positions from `core/layout.ts` and content from `src/content`; they hold no resume text and no layout numbers of their own.
- `src/ui`: DOM interface. The plain resume now; the dock, panels and contact card with the scene.
- `scripts`: Node scripts run by hand or in CI, such as the pinned-projects refresh.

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
- `layout.ts`: where everything stands (`CAMP`, `wagonPlacement`, `stopPlacement`, `walkerPosition`, `TELEGRAPH`) and where the camera rests for each route (`stationFor`), with `fitDistance` to frame the same width on any screen shape.
- `palette.ts`: every colour, with `contrast` to test text against WCAG AA.
- `pinned.ts`: the GraphQL query for pinned repositories and `parsePinned`, which validates the answer.
- `damp.ts`: frame-rate independent smoothing and a critically damped spring, for the camera and the figure.
- `quality.ts`: the adaptive resolution governor. `frame-stats.ts`: rolling frame-time statistics for the performance overlay.

`damp.ts`, `quality.ts` and `frame-stats.ts` are shared with solar and elemental.

## Testing

- Unit tests (`*.test.ts` next to the code) cover `src/core` and `src/content`. The content tests check the data itself: ids are link-safe and unique, stops are in date order, no stop steps backward.
- `e2e/smoke.spec.ts` builds the app, serves it with `vite preview` and checks in Chromium that the resume and its sections load.
