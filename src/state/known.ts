import { PROJECTS } from '../content/projects.ts';
import { CAREER } from '../content/resume.ts';
import { spaceRoute, type Known, type Route, type Space } from '../core/route.ts';

/**
 * The career stops in the order a visitor steps through them: the current role first, then
 * back in time. The content (`CAREER`) and the street keep the stops oldest first, left to
 * right; only the order of the visit is turned round.
 */
export const VISIT_ORDER = CAREER.toReversed();

/** The career stops and projects that exist, for reading links and stepping between items. */
export const KNOWN: Known = {
  stops: VISIT_ORDER.map((s) => s.id),
  projects: PROJECTS.map((p) => p.name),
};

const STREET_ORDER = CAREER.map((s) => s.id);

/** Position of a stop on the street, oldest first, as the layout counts them; −1 for none. */
export function stopIndex(id: string | null): number {
  return id ? STREET_ORDER.indexOf(id) : -1;
}

/** Where a stop comes in the visit, from 1 for the current role; 0 for none. */
export function visitNumber(id: string | null): number {
  return id ? KNOWN.stops.indexOf(id) + 1 : 0;
}

/** Which wagon a project is on (0–5); −1 for none. */
export function projectIndex(name: string | null): number {
  return name ? KNOWN.projects.indexOf(name) : -1;
}

/**
 * Where a section opens: what the dock, the number keys and the signpost lead to. Career opens
 * at the current role, not at its overview, so the most recent position is seen first; the
 * overview is one level up from there (Close, or Escape).
 */
export function entryRoute(space: Space): Route {
  const current = KNOWN.stops[0];
  if (space === 'career' && current) return { space, stop: current };
  return spaceRoute(space);
}
