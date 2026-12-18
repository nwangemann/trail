import { PROJECTS } from '../content/projects.ts';
import { WAGON_COUNT, wagonPlacement } from '../core/layout.ts';
import { Diorama } from './dioramas/Diorama.tsx';
import { Near } from './Near.tsx';
import { SHADOW_MATERIAL, shadowsGeometry } from './shadows.ts';
import { Wagon } from './Wagon.tsx';

const PLACES = Array.from({ length: WAGON_COUNT }, (_, i) => wagonPlacement(i));
/** The shadows under all six wagons, as one mesh. */
const SHADOWS = shadowsGeometry(
  PLACES.map((p) => ({
    x: p.position[0],
    z: p.position[2],
    width: 3.6,
    depth: 2.1,
    rotationY: p.rotationY,
  })),
);

/**
 * The six wagons round the fire, one per pinned project in the order of `PROJECTS`. With
 * fewer than six projects the remaining wagons stay, dark and not clickable.
 */
export function WagonCircle() {
  return (
    <group>
      <mesh geometry={SHADOWS} material={SHADOW_MATERIAL} />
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
              {project && (
                <Near fine>
                  <Diorama kind={project.diorama} title={project.title} />
                </Near>
              )}
            </Wagon>
          </group>
        );
      })}
    </group>
  );
}
