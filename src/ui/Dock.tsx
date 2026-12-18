import { useSyncExternalStore } from 'react';
import { SPACE_LABELS } from '../core/describe.ts';
import { SPACES, formatRoute } from '../core/route.ts';
import { setHoveredSpace } from '../state/hover.ts';
import { entryRoute } from '../state/known.ts';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { KeyCap } from './KeyCap.tsx';

/**
 * The four sections, always on screen at the bottom. Career opens at the current role
 * (`entryRoute`). Each shows its number key, 1 to 4. Plain links to each section's address, so
 * they work before the scene loads and with any input; the route store follows the address.
 * On a first visit to home it rises into place when the reveal brings the words in.
 */
export function Dock() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const shown = useSyncExternalStore(subscribeReveal, revealWords);
  return (
    <nav className={shown ? 'dock' : 'dock before-reveal'} aria-label="Sections">
      {SPACES.map((space, i) => (
        <a
          key={space}
          href={formatRoute(entryRoute(space))}
          aria-current={route.space === space ? 'page' : undefined}
          aria-keyshortcuts={String(i + 1)}
          onPointerEnter={() => setHoveredSpace(space)}
          onPointerLeave={() => setHoveredSpace(null)}
          onFocus={() => setHoveredSpace(space)}
          onBlur={() => setHoveredSpace(null)}
        >
          {SPACE_LABELS[space]}
          <KeyCap>{String(i + 1)}</KeyCap>
        </a>
      ))}
    </nav>
  );
}
