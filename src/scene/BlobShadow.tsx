import { SHADOW_DISC, SHADOW_MATERIAL, SHADOW_Y } from './shadows.ts';

/**
 * The shadow under a thing: a soft dark oval on the ground, `width` by `depth` metres. There
 * are no shadow maps (docs/world.md, "Shadows"); at dusk this is enough to stand a thing on
 * the ground. Things that never move share one geometry instead (`shadows.ts`).
 */
export function BlobShadow({ width, depth = width }: { width: number; depth?: number }) {
  return (
    <mesh
      geometry={SHADOW_DISC}
      material={SHADOW_MATERIAL}
      position={[0, SHADOW_Y, 0]}
      scale={[width, 1, depth]}
    />
  );
}
