import { useSyncExternalStore } from 'react';
import { PROJECTS } from '../content/projects.ts';
import { formatRoute } from '../core/route.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

/**
 * The legend of the projects overview: one link per wagon, in the order of the circle. Shown
 * only at `#/projects`.
 */
export function ProjectList() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  if (route.space !== 'projects' || route.project) return null;
  return (
    <nav className="project-list" aria-label="Projects list">
      <ul>
        {PROJECTS.map((project) => (
          <li key={project.name}>
            <a href={formatRoute({ space: 'projects', project: project.name })}>{project.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
