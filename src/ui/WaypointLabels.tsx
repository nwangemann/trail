import { useSyncExternalStore } from 'react';
import { SPACE_LABELS } from '../core/describe.ts';
import { waypoints } from '../core/layout.ts';
import { KNOWN } from '../state/known.ts';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { setWaypointLabel } from '../state/waypoints.ts';

const PLACES = waypoints(KNOWN.stops.length);
/** Off screen until the scene has said where a label belongs. */
const AWAY = { translate: '-999px -999px' } as const;

/**
 * The names pinned to the three places in the valley at home: Career by the street, Projects
 * by the camp, Contact by the telegraph office. The scene moves them (`scene/Waypoints.tsx`)
 * and a press goes through them to the place itself. They repeat the dock's links, so they are
 * hidden from assistive technology and take no focus.
 */
export function WaypointLabels() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const shown = useSyncExternalStore(subscribeReveal, revealWords);
  if (route.space !== 'home') return null;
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
          <span>{SPACE_LABELS[place.space]}</span>
        </span>
      ))}
    </div>
  );
}
