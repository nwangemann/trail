import { useSyncExternalStore } from 'react';
import { CAREER } from '../content/resume.ts';
import type { CareerStop } from '../content/types.ts';
import { formatRoute } from '../core/route.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

/** The years of a stop: "2021", "2021 – 2023" or "2024 – Present". */
function years(stop: CareerStop): string {
  const from = stop.start.slice(0, 4);
  if (stop.startOnly) return from;
  const to = stop.end ? stop.end.slice(0, 4) : 'Present';
  return from === to ? from : `${from} – ${to}`;
}

/** The stops newest first, as a written resume lists them. */
const NEWEST_FIRST = CAREER.toReversed();

/**
 * The legend of the career overview: the seven stops, the current role first and then back
 * in time (as a written resume lists them, though the stops are counted the other way), each a link with its years, role and organization, so the whole progression can be
 * read at once. Shown only at
 * `#/career`. On a narrow window the strip scrolls sideways.
 */
export function Timeline() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  if (route.space !== 'career' || route.stop) return null;
  return (
    <nav className="timeline" aria-label="Career stops">
      <ol>
        {NEWEST_FIRST.map((stop) => (
          <li key={stop.id}>
            <a href={formatRoute({ space: 'career', stop: stop.id })}>
              <span className="timeline-years">{years(stop)}</span>
              <span className="timeline-role">{stop.role}</span>
              <span className="timeline-org">{stop.organization}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
