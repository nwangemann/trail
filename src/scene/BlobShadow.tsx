import { CircleGeometry, MeshBasicMaterial } from 'three';

const DISC = new CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
const SHADE = new MeshBasicMaterial({
  color: '#000000',
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
});

/**
 * The shadow under a thing: a soft dark oval on the ground, `width` by `depth` metres. There
 * are no shadow maps (docs/world.md, "Shadows"); at dusk this is enough to stand a thing on
 * the ground.
 */
export function BlobShadow({ width, depth = width }: { width: number; depth?: number }) {
  return (
    <mesh geometry={DISC} material={SHADE} position={[0, 0.012, 0]} scale={[width, 1, depth]} />
  );
}
