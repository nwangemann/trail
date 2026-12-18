import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { detailShown } from '../core/layout.ts';

/**
 * Small detail that is drawn only while the camera is near it (`DETAIL` in `core/layout.ts`):
 * lettering, the models on the wagons, the mileposts. From the rim each would be a few pixels
 * and a draw call. The distance is over the ground, from the camera to where this group
 * stands, so place it at the thing it holds, or pass `at` for children placed in the world.
 */
export function Near({
  at,
  fine = false,
  children,
}: {
  at?: readonly [number, number, number];
  /** The finest detail, drawn only from close by (`DETAIL.fine`). */
  fine?: boolean;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    const m = g.matrixWorld.elements;
    const x = at ? at[0] : m[12]!;
    const z = at ? at[2] : m[14]!;
    g.visible = detailShown(Math.hypot(camera.position.x - x, camera.position.z - z), fine);
  });
  return <group ref={group}>{children}</group>;
}
