import { PALETTE } from '../core/palette.ts';
import { useSignTexture } from './signTexture.ts';

/**
 * Lettering on a board: a flat panel `width` × `height` metres facing +Z, showing `text` fitted
 * to it. It is unlit, so a sign reads at dusk away from the fire. Place it a hair in front of
 * the board it belongs to.
 */
export function SignText({
  text,
  width,
  height,
  position,
  rotation,
  color = PALETTE.canvas,
  opacity = 1,
}: {
  text: string;
  width: number;
  height: number;
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  color?: string;
  /** Below 1 for a board that is not the current one. */
  opacity?: number;
}) {
  const map = useSignTexture(text, width / height, color);
  return (
    <mesh
      {...(position ? { position: [position[0], position[1], position[2]] } : {})}
      {...(rotation ? { rotation: [rotation[0], rotation[1], rotation[2]] } : {})}
    >
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={map}
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
