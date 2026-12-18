import { useEffect, useSyncExternalStore, type MouseEvent, type PointerEvent } from 'react';
import { SPACE_LABELS } from '../core/describe.ts';
import { waypoints } from '../core/layout.ts';
import { LOOK } from '../core/look.ts';
import type { Space } from '../core/route.ts';
import { KNOWN, entryRoute } from '../state/known.ts';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { currentRoute, go, subscribeRoute } from '../state/route.ts';
import { hoveredWaypoint, setHoveredWaypoint, setWaypointLabel } from '../state/waypoints.ts';

const PLACES = waypoints(KNOWN.stops.length);
/** Off screen until the scene has said where a label belongs. */
const AWAY = { translate: '-999px -999px' } as const;
/** Where the last press on a name began, so a press that turns into a drag opens nothing. */
let pressedAt: { x: number; y: number } | null = null;

function enter(space: Space) {
  setHoveredWaypoint(space);
}

function leave(space: Space) {
  if (hoveredWaypoint() === space) setHoveredWaypoint(null);
}

function press(e: PointerEvent) {
  pressedAt = { x: e.clientX, y: e.clientY };
}

function open(e: MouseEvent, space: Space) {
  const from = pressedAt;
  pressedAt = null;
  if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > LOOK.clickSlopPx) return;
  go(entryRoute(space));
}

/**
 * The names pinned to the three places in the valley at home: Career by the street, Projects
 * by the camp, Contact by the telegraph office. The scene moves them (`scene/Waypoints.tsx`)
 * and each name is a target of its own: the pointer on it lights it and its place, and a press
 * opens the place, as a press on the place does. They repeat the dock's links, so they are
 * hidden from assistive technology and take no focus.
 */
export function WaypointLabels() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const shown = useSyncExternalStore(subscribeReveal, revealWords);
  const home = route.space === 'home';
  // Leaving home removes a name under the pointer without a pointer-leave.
  useEffect(() => {
    if (home) return () => setHoveredWaypoint(null);
  }, [home]);
  if (!home) return null;
  return (
    <div className={shown ? 'waypoints' : 'waypoints before-reveal'} aria-hidden="true">
      {PLACES.map((place, i) => (
        <span
          key={place.space}
          ref={(el) => {
            setWaypointLabel(i, el);
          }}
          className={place.below ? 'waypoint below' : 'waypoint'}
          data-space={place.space}
          style={AWAY}
        >
          <span
            onPointerEnter={() => enter(place.space)}
            onPointerLeave={() => leave(place.space)}
            onPointerDown={press}
            onClick={(e) => open(e, place.space)}
          >
            {SPACE_LABELS[place.space]}
          </span>
        </span>
      ))}
    </div>
  );
}
