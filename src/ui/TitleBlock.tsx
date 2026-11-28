import { useSyncExternalStore } from 'react';
import { PROFILE } from '../content/resume.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

/**
 * The page's heading. At home it is the title block over the scene: name, title, summary and
 * the headline facts, placed where the campfire is not (top left on a wide window; on a
 * portrait phone the heading sits over the sky and the facts over the ground under the fire).
 * Elsewhere only the heading remains, for screen readers.
 */
export function TitleBlock() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  if (route.space !== 'home') {
    return (
      <h1 className="visually-hidden">
        {PROFILE.name}, {PROFILE.title}
      </h1>
    );
  }
  return (
    <header className="title-block">
      <div className="title-head">
        <h1>{PROFILE.name}</h1>
        <p className="title">
          {PROFILE.title} · {PROFILE.location}
        </p>
        <p className="summary">{PROFILE.summary}</p>
      </div>
      <ul className="title-facts">
        {PROFILE.facts.map((f) => (
          <li key={f.label}>
            <strong>{f.value}</strong> {f.label}
          </li>
        ))}
      </ul>
    </header>
  );
}
