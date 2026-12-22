import { useSyncExternalStore } from 'react';
import { PROFILE } from '../content/resume.ts';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { keepClearOf } from '../state/waypoints.ts';

/**
 * The page's heading. At home the scene shows the name itself, on the horizon, so the heading
 * is for screen readers and what is drawn over the scene is a lower third: the title and place
 * on one line and the headline facts on the next, on a soft dark backdrop; on a first visit it
 * fades in when the reveal reaches the words. Elsewhere only the heading remains.
 */
export function TitleBlock() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const shown = useSyncExternalStore(subscribeReveal, revealWords);
  if (route.space !== 'home') {
    return (
      <h1 className="visually-hidden">
        {PROFILE.name}, {PROFILE.title}
      </h1>
    );
  }
  return (
    <header ref={keepClearOf} className={shown ? 'lower-third' : 'lower-third before-reveal'}>
      <h1 className="visually-hidden">{PROFILE.name}</h1>
      <p className="title">
        {PROFILE.title} · {PROFILE.location}
      </p>
      <ul>
        {PROFILE.facts.map((f) => (
          <li key={f.label}>
            <strong>{f.value}</strong> {f.label}
          </li>
        ))}
      </ul>
    </header>
  );
}
