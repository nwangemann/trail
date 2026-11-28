import { CircleGeometry, MeshBasicMaterial, type BufferGeometry } from 'three';
import { merge, part } from './build.ts';

/** A flat disc one metre across, lying on the ground. */
export const SHADOW_DISC = new CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
/** How high above the ground a shadow lies, so it does not flicker against it. */
export const SHADOW_Y = 0.012;

export const SHADOW_MATERIAL = new MeshBasicMaterial({
  color: '#000000',
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});

export interface ShadowSpot {
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Turn about +Y, radians. */
  rotationY?: number;
}

/** The shadows of several things that never move, as one geometry: one draw call for all. */
export function shadowsGeometry(spots: readonly ShadowSpot[]): BufferGeometry {
  return merge(
    spots.map((s) =>
      part(
        SHADOW_DISC,
        [s.x, SHADOW_Y, s.z],
        'panel',
        [0, s.rotationY ?? 0, 0],
        [s.width, 1, s.depth],
      ),
    ),
  );
}
