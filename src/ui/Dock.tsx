import { useSyncExternalStore } from 'react';
import { SPACE_LABELS } from '../core/describe.ts';
import { SPACES, formatRoute } from '../core/route.ts';
import { setHoveredSpace } from '../state/hover.ts';
import { entryRoute } from '../state/known.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

/**
 * The four sections, always on screen at the bottom. Career opens at the current role
 * (`entryRoute`). Plain links to each section's address, so
 * they work before the scene loads and with any input; the route store follows the address.
 */
export function Dock() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  return (
    <nav className="dock" aria-label="Sections">
      {SPACES.map((space) => (
        <a
          key={space}
          href={formatRoute(entryRoute(space))}
          aria-current={route.space === space ? 'page' : undefined}
          onPointerEnter={() => setHoveredSpace(space)}
          onPointerLeave={() => setHoveredSpace(null)}
          onFocus={() => setHoveredSpace(space)}
          onBlur={() => setHoveredSpace(null)}
        >
          {SPACE_LABELS[space]}
        </a>
      ))}
    </nav>
  );
}
