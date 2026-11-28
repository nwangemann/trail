import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import { FOG, GROUND_SIZE, MESA_BANDS } from '../core/layout.ts';
import { mesaTriangles } from '../core/mesa.ts';
import { PALETTE } from '../core/palette.ts';

function mesaGeometry() {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(mesaTriangles(MESA_BANDS), 3));
  return geometry;
}

/**
 * The land: the ground plane, three bands of mesa silhouettes behind the town, and the haze
 * that fades both into the dusk. The mesas are one unlit mesh in the nearest band's colour;
 * the haze alone makes each band further back paler, so they read as layers. They skip tone
 * mapping, like the sky they stand against.
 */
export function Terrain() {
  const mesas = useMemo(() => mesaGeometry(), []);
  useEffect(() => () => mesas.dispose(), [mesas]);
  return (
    <>
      <fog attach="fog" args={[PALETTE.mesaFar, FOG.near, FOG.far]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
        <meshLambertMaterial color={PALETTE.sand} />
      </mesh>
      <mesh geometry={mesas}>
        <meshBasicMaterial color={PALETTE.mesaNear} toneMapped={false} />
      </mesh>
    </>
  );
}
