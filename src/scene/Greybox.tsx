import type { ThreeEvent } from '@react-three/fiber';
import { PROJECTS } from '../content/projects.ts';
import { CAREER } from '../content/resume.ts';
import {
  CAMP,
  TELEGRAPH,
  WAGON_COUNT,
  stopPlacement,
  wagonPlacement,
  type Vec3,
} from '../core/layout.ts';
import { LOOK } from '../core/look.ts';
import { PALETTE } from '../core/palette.ts';
import { HOME, type Route } from '../core/route.ts';
import { go } from '../state/route.ts';

/** A pointer over a box that opens a place. */
const onOver = (e: ThreeEvent<PointerEvent>) => {
  e.stopPropagation();
  document.body.style.cursor = 'pointer';
};
const onOut = () => {
  document.body.style.cursor = '';
};

/** A box standing on the ground at `at`, `size` = width × height × depth. */
function Block({
  at,
  size,
  color,
  rotationY = 0,
  to,
}: {
  at: Vec3;
  size: Vec3;
  color: string;
  rotationY?: number;
  /** Where a click on the box goes; none for a box that opens nothing. */
  to?: Route | undefined;
}) {
  const clickable = to
    ? {
        onClick: (e: ThreeEvent<MouseEvent>) => {
          // Only the nearest box under the pointer answers.
          e.stopPropagation();
          // React Three Fiber still sends a click after a drag; `delta` is how far it moved.
          if (e.delta > LOOK.clickSlopPx) return;
          go(to);
        },
        onPointerOver: onOver,
        onPointerOut: onOut,
      }
    : {};
  return (
    <mesh
      position={[at[0], at[1] + size[1] / 2, at[2]]}
      rotation={[0, rotationY, 0]}
      {...clickable}
    >
      <boxGeometry args={[size[0], size[1], size[2]]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

const WAGONS = Array.from({ length: WAGON_COUNT }, (_, i) => wagonPlacement(i));

/**
 * Stand-ins for everything in the world: one box per object, placed only by `core/layout.ts`.
 * They exist to prove the layout and the camera stations before the real objects are built,
 * and each is removed when its object arrives. A box that stands for a place opens it when
 * clicked: a wagon its project, a building its stop, the telegraph office contact, the fire home.
 */
export function Greybox() {
  return (
    <group>
      <Block at={CAMP.fire} size={[0.9, 0.9, 0.9]} color={PALETTE.fire} to={HOME} />
      <Block at={CAMP.figure} size={[0.5, 1.7, 0.4]} color={PALETTE.canvas} />
      <Block at={CAMP.signpost} size={[0.3, 2.6, 0.3]} color={PALETTE.woodLit} />
      <Block at={CAMP.cactus} size={[0.6, 2.2, 0.6]} color={PALETTE.cactus} />
      <Block at={CAMP.horse} size={[0.6, 1.7, 1.9]} color={PALETTE.wood} />
      {WAGONS.map((w, i) => {
        const project = PROJECTS[i];
        return (
          <Block
            key={project?.name ?? i}
            at={w.position}
            size={[3, 2.5, 1.5]}
            color={project ? PALETTE.canvas : PALETTE.wood}
            rotationY={w.rotationY}
            to={project ? { space: 'projects', project: project.name } : undefined}
          />
        );
      })}
      {CAREER.map((stop, i) => {
        const p = stopPlacement(i, CAREER.length);
        return (
          <Block
            key={stop.id}
            at={p.position}
            size={[4, 2.6 * stop.floors, 3]}
            color={PALETTE.woodLit}
            rotationY={p.rotationY}
            to={{ space: 'career', stop: stop.id }}
          />
        );
      })}
      <Block
        at={TELEGRAPH.position}
        size={[3.4, 2.6, 2.8]}
        color={PALETTE.skyLow}
        rotationY={TELEGRAPH.rotationY}
        to={{ space: 'contact' }}
      />
    </group>
  );
}
