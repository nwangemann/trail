import { PROJECTS } from '../content/projects.ts';
import { CAREER } from '../content/resume.ts';
import type { Known } from '../core/route.ts';

/** The career stops and projects that exist, for reading links and stepping between items. */
export const KNOWN: Known = {
  stops: CAREER.map((s) => s.id),
  projects: PROJECTS.map((p) => p.name),
};

/** Position of a stop on the street, oldest first; −1 for none. */
export function stopIndex(id: string | null): number {
  return id ? KNOWN.stops.indexOf(id) : -1;
}

/** Which wagon a project is on (0–5); −1 for none. */
export function projectIndex(name: string | null): number {
  return name ? KNOWN.projects.indexOf(name) : -1;
}
