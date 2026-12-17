import { BufferAttribute, BufferGeometry, DoubleSide, MeshLambertMaterial } from 'three';
import { OVERLOOK } from '../core/layout.ts';
import { slabTriangles } from '../core/mesa.ts';
import { PALETTE } from '../core/palette.ts';
import { NameMonument } from './NameMonument.tsx';

/** How far the rim's plateau runs to either side and back from its edge, metres. */
const PLATEAU = { half: 260, depth: 120 } as const;

function rimGeometry() {
  const { edgeZ, height, spur } = OVERLOOK;
  const plateau = [
    [-PLATEAU.half, edgeZ],
    [PLATEAU.half, edgeZ],
    [PLATEAU.half, edgeZ + PLATEAU.depth],
    [-PLATEAU.half, edgeZ + PLATEAU.depth],
  ] as const;
  const geometry = new BufferGeometry();
  const xyz = [...slabTriangles(plateau, height), ...slabTriangles(spur, height)];
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  geometry.computeVertexNormals();
  return geometry;
}

const RIM = rimGeometry();
const ROCK = new MeshLambertMaterial({ color: PALETTE.rimRock, side: DoubleSide });

/**
 * The overlook: the rim and its spur, and the name on the horizon. The rim is a plain slab;
 * the rider who sits his horse at its point is `Rider.tsx`.
 */
export function Overlook() {
  return (
    <>
      <mesh geometry={RIM} material={ROCK} />
      <NameMonument />
    </>
  );
}
