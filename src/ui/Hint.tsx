import { useState, useSyncExternalStore } from 'react';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

/**
 * One line for a first visit, above the dock at home: how to get about. It goes as soon as the
 * visitor moves anywhere, and does not come back. On a touch screen it speaks of swiping
 * instead of keys.
 */
export function Hint() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const [first] = useState(route);
  const shown = useSyncExternalStore(subscribeReveal, revealWords);
  const [moved, setMoved] = useState(false);
  if (!moved && route !== first) setMoved(true);
  if (first.space !== 'home') return null;
  return (
    <p className={moved || !shown ? 'hint gone' : 'hint'} aria-hidden={moved}>
      <span className="hint-keys">Press 1 to 4 for a section, and ← → to step through it</span>
      <span className="hint-touch">Use the dock, or swipe</span>
    </p>
  );
}
