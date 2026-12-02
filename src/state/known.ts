import { PROJECTS } from '../content/projects.ts';
import { CAREER } from '../content/resume.ts';
import { spaceRoute, type Known, type Route, type Space } from '../core/route.ts';

/**
 * The career stops and projects that exist, for reading links and stepping between items.
 * Career stops are in the order they happened, as in the content (`CAREER`) and on the street:
 * stop 1 is the first role and the last stop the current one. The visit starts at the end
 * (`entryRoute`), and Previous goes back in time (ADR 9).
 */
export const KNOWN: Known = {
  stops: CAREER.map((s) => s.id),
  projects: PROJECTS.map((p) => p.name),
};

/**
 * Where a stop comes in time, from 0 for the first role; −1 for none. It is the stop's place on
 * the street (oldest on the left) and its number is this + 1.
 */
export function stopIndex(id: string | null): number {
  return id ? KNOWN.stops.indexOf(id) : -1;
}

/** Which wagon a project is on (0–5); −1 for none. */
export function projectIndex(name: string | null): number {
  return name ? KNOWN.projects.indexOf(name) : -1;
}

/**
 * Where a section opens: what the dock, the number keys and the signpost lead to. Career opens
 * at the current role (the last stop), not at its overview, so the most recent position is seen
 * first; the overview is one level up from there (Close, or Escape).
 */
export function entryRoute(space: Space): Route {
  const current = KNOWN.stops.at(-1);
  if (space === 'career' && current) return { space, stop: current };
  return spaceRoute(space);
}
