import { useSyncExternalStore } from 'react';
import { CAREER, PROFILE, formatRange } from '../content/resume.ts';
import { parentRoute, sameRoute, stepRoute } from '../core/route.ts';
import { KNOWN, stopIndex } from '../state/known.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { Panel } from './Panel.tsx';

/**
 * The panel for the current career stop: role, organisation, dates, the growth sentence,
 * highlights, milestones and skills, all from `CAREER`. The current role's panel, where Career
 * opens, begins with the profile's summary: it is the introduction a visitor reads first.
 * Nothing is shown at the overview or outside the career space.
 */
export function StopPanel() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const index = route.space === 'career' ? stopIndex(route.stop) : -1;
  const stop = CAREER[index];
  if (!stop) return null;
  // Career is a line counted in time, opened at the current role (the last stop): Previous is
  // the role before this one. At either end the step leads nowhere new and is shown as off.
  const previous = stepRoute(route, -1, KNOWN);
  const next = stepRoute(route, 1, KNOWN);
  return (
    <Panel
      label="Career stop"
      itemKey={stop.id}
      count={`Stop ${index + 1} of ${CAREER.length}`}
      title={stop.role}
      previous={sameRoute(previous, route) ? null : previous}
      next={sameRoute(next, route) ? null : next}
      close={parentRoute(route)}
    >
      {index === CAREER.length - 1 && <p className="panel-summary">{PROFILE.summary}</p>}
      <p className="panel-meta">
        {stop.organisation} · {stop.location}
        <br />
        {formatRange(stop)}
      </p>
      <p>{stop.summary}</p>
      <p className="panel-growth">{stop.growth}</p>
      <h3>Highlights</h3>
      <ul>
        {stop.highlights.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <h3>Milestones</h3>
      <dl className="panel-milestones">
        {stop.milestones.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.detail}</dd>
          </div>
        ))}
      </dl>
      <h3>Skills</h3>
      <ul className="panel-tags">
        {stop.skills.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </Panel>
  );
}
