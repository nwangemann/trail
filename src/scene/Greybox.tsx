import { CAMP, TELEGRAPH, type Vec3 } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import type { Route } from '../core/route.ts';
import { opens } from './clickable.ts';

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
  return (
    <mesh
      position={[at[0], at[1] + size[1] / 2, at[2]]}
      rotation={[0, rotationY, 0]}
      {...opens(to)}
    >
      <boxGeometry args={[size[0], size[1], size[2]]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

/**
 * Stand-ins for everything in the world: one box per object, placed only by `core/layout.ts`.
 * They exist to prove the layout and the camera stations before the real objects are built,
 * and each is removed when its object arrives. A box that stands for a place opens it when
 * clicked: the telegraph office opens contact.
 */
export function Greybox() {
  return (
    <group>
      <Block at={CAMP.signpost} size={[0.3, 2.6, 0.3]} color={PALETTE.woodLit} />
      <Block at={CAMP.cactus} size={[0.6, 2.2, 0.6]} color={PALETTE.cactus} />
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
