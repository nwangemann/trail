# 10. Home is the overlook

- Status: accepted
- Date: 2026-12-17

## Context

Home was the fireside: a camera at eye level in the wagon circle, with the name, title and summary in a box of text over the sky. It showed one corner of the world and introduced the person in an overlay, not in the scene. The first view should introduce the site and the person at once, and lead into every other section.

## Options

- **Keep the fireside** and enlarge the title block. The introduction stays an overlay.
- **A title screen before the scene.** A grand first view, but a second thing to build and to leave, and not part of the world.
- **The overlook:** a rider on a rim above the basin, the whole camp and town below him, and the name on the horizon in letters of rock against the sun. Tried in three letter styles (rock, letters afloat in the sky, letters of light) and with screen passes (rays and bloom).

## Decision

- Home is the overlook (`overlookStation` in `src/core/layout.ts`). The fireside is no longer a station; the camp is seen close in Projects.
- The name is one style: monument letters of rock on a far mesa, coloured by the sunset (amber at the foot, rose, dusk at the head, a lit edge), hazed with the land. They are part of the world, so every view has them on its horizon. The letters afloat and the letters of light were dropped; the look of the first was worked into the rock.
- No screen passes: rays and bloom were too heavy a look, and ADR 2 stands as it is. The light round the letters is geometry (a rim band and sheets of light through the gaps).
- The hour follows the camera, not the route: far from the fire it is golden hour, and it turns to the camp's dusk on the way in (`afar`). No state is kept for it.
- The rider is the one figure. At home he is at a fourth mark, the overlook, on a second line of the trail (the rim leg). A trip to or from the rim is never shown whole.
- The name on the page is the heading, kept for screen readers; the words drawn over home are a lower third.

## Consequences

- The whole world is in view at home, so home draws more than any other view.
- The fire, the cactus and the signpost are small at home. The dock is the way in; the signpost serves the views inside the camp.
- The letters are drawn for the name's eight letters only (`src/core/glyphs.ts`); another name needs its glyphs added.
- Stations that look toward the town show the name behind it, pale in the haze.
