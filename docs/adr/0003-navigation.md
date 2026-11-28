# 3. Navigation: a guided camera that follows the address

- Status: accepted
- Date: 2026-11-27

## Context

A visitor may have a minute. They must reach any section at once, always know how to get back, and never get lost or stuck. The sibling projects let a figure walk freely, which suits exploring but not finding one fact quickly.

## Options

- **Free movement** (walk or fly). Engaging, but slow to reach a section, hard on touch screens, and possible to get lost in.
- **Scroll-driven path.** Familiar, but a single line cannot offer three equal sections, and it fights the browser's own scrolling.
- **Guided camera with fixed stations.** The camera rests at a defined view for each place and travels between them. Any place is one action away.

## Decision

- The camera is guided. Each route has one station, defined in `core/layout.ts` (`stationFor`).
- The address is the single source of truth. Every control changes `location.hash`; the camera, panels and status line follow it. Links are `#/`, `#/career`, `#/career/<stop>`, `#/projects`, `#/projects/<repository>` and `#/contact` (`core/route.ts`).
- Hash links, so the site works on static hosting with no server rules.
- Travel uses critically damped springs, not fixed-duration tweens, so changing destination mid-move is smooth.
- A dock with the four spaces is always on screen. Escape goes up one level and ends at home.
- Dragging only looks around a little and never changes the route.
- With `prefers-reduced-motion`, the camera cuts instead of travelling.

## Consequences

- Every place can be shared, bookmarked and reached with the browser's Back button.
- Keyboard, pointer, touch and screen-reader users all use the same routes, so they cannot diverge.
- Stations frame a fixed width of the world, so the same things are in view on a phone and a wide monitor.
- There is no free roaming. The feeling of being in a place comes from the camera travel, the look-around and the idle life of the scene.
