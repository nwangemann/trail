import { PROJECTS } from '../content/projects.ts';
import { WAGON_COUNT, wagonPlacement } from '../core/layout.ts';
import { Diorama } from './dioramas/Diorama.tsx';
import { Wagon } from './Wagon.tsx';

const PLACES = Array.from({ length: WAGON_COUNT }, (_, i) => wagonPlacement(i));

/**
 * The six wagons round the fire, one per pinned project in the order of `PROJECTS`. With
 * fewer than six projects the remaining wagons stay, dark and not clickable.
 */
export function WagonCircle() {
  return (
    <group>
      {PLACES.map((place, i) => {
        const project = PROJECTS[i];
        return (
          <group
            key={project?.name ?? i}
            position={[...place.position]}
            rotation={[0, place.rotationY, 0]}
          >
            <Wagon
              title={project?.title}
              to={project ? { space: 'projects', project: project.name } : undefined}
            >
              {project && <Diorama kind={project.diorama} title={project.title} />}
            </Wagon>
          </group>
        );
      })}
    </group>
  );
}
