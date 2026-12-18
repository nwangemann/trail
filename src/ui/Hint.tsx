import { useState, useSyncExternalStore } from 'react';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

/**
 * One line for a first visit, above the dock at home: the valley below is the menu, and
 * scrolling down opens the career. It goes as soon as the visitor moves anywhere, and does not
 * come back. On a touch screen it speaks of tapping and swiping.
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
      <span className="hint-keys">Click a place in the valley, or scroll down to begin</span>
      <span className="hint-touch">Tap a place in the valley, or swipe up to begin</span>
    </p>
  );
}
