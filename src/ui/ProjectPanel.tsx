import { useSyncExternalStore } from 'react';
import { PROJECTS } from '../content/projects.ts';
import { parentRoute, stepRoute } from '../core/route.ts';
import { KNOWN, projectIndex } from '../state/known.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { Panel } from './Panel.tsx';
import { Screenshots } from './Screenshots.tsx';

/**
 * The panel for the current project: title, description, screenshots where its README has
 * them, tags, and links to the repository and, when there is one, the live page. All from `PROJECTS`. Projects are a circle, so
 * Previous and Next always lead somewhere.
 */
export function ProjectPanel() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const index = route.space === 'projects' ? projectIndex(route.project) : -1;
  const project = PROJECTS[index];
  if (!project) return null;
  return (
    <Panel
      label="Project"
      itemKey={project.name}
      count={`Project ${index + 1} of ${PROJECTS.length}`}
      title={project.title}
      previous={stepRoute(route, -1, KNOWN)}
      next={stepRoute(route, 1, KNOWN)}
      close={parentRoute(route)}
    >
      <p>{project.description}</p>
      <Screenshots title={project.title} shots={project.screenshots} />
      <ul className="panel-tags">
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <p className="panel-links">
        <a href={project.url} target="_blank" rel="noopener noreferrer">
          Repository
        </a>
        {project.homepage && (
          <a href={project.homepage} target="_blank" rel="noopener noreferrer">
            Live page
          </a>
        )}
      </p>
    </Panel>
  );
}
