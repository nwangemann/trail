import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, type Fog } from 'three';
import {
  BUTTES,
  FOG,
  GROUND_SIZE,
  MESA_BANDS,
  MESA_DEPTH,
  MESA_SIDES,
  NAME,
  RIVER,
  hazeAt,
} from '../core/layout.ts';
import { butteTriangles, mesaTriangles, ribbonTriangles, slabTriangles } from '../core/mesa.ts';
import { PALETTE } from '../core/palette.ts';

/**
 * A geometry from loose triangles, with a colour per corner: `mesaNear` on a wall and `mesaTop`
 * on ground that faces up, by how level each triangle lies.
 */
function rockGeometry(xyz: Float32Array) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(xyz, 3));
  const side = new Color(PALETTE.mesaNear);
  const top = new Color(PALETTE.mesaTop);
  const mixed = new Color();
  const rgb = new Float32Array(xyz.length);
  for (let i = 0; i < xyz.length; i += 9) {
    const ux = xyz[i + 3]! - xyz[i]!;
    const uy = xyz[i + 4]! - xyz[i + 1]!;
    const uz = xyz[i + 5]! - xyz[i + 2]!;
    const vx = xyz[i + 6]! - xyz[i]!;
    const vy = xyz[i + 7]! - xyz[i + 1]!;
    const vz = xyz[i + 8]! - xyz[i + 2]!;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const level = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
    mixed.copy(side).lerp(top, level ** 3);
    for (let k = 0; k < 9; k += 3) mixed.toArray(rgb, i + k);
  }
  geometry.setAttribute('color', new BufferAttribute(rgb, 3));
  return geometry;
}

function landGeometry() {
  const skirt = NAME.mesa.map(([x, z], i): [number, number] =>
    i < 4 ? [x * 1.04, z + NAME.skirt] : [x * 1.04, z],
  );
  return rockGeometry(
    new Float32Array([
      ...mesaTriangles(MESA_BANDS, MESA_DEPTH),
      ...mesaTriangles(MESA_SIDES, MESA_DEPTH),
      ...BUTTES.flatMap((b) => butteTriangles(b.x, b.z, b.radius, b.height, b.seed)),
      ...slabTriangles(skirt, NAME.skirtHeight),
      ...slabTriangles(NAME.mesa, NAME.baseY),
    ]),
  );
}

function riverGeometry() {
  const geometry = new BufferGeometry();
  const xyz = new Float32Array(ribbonTriangles(RIVER.course, RIVER.width, 0.04));
  geometry.setAttribute('position', new BufferAttribute(xyz, 3));
  return geometry;
}

/**
 * The land: the ground, the mesas toward the sunset, the ranges that close the basin east and
 * west, the lone buttes, the mesa the name stands on and the river, with the haze that fades
 * them into the dusk. The rock is one unlit mesh: dark walls, and tops that hold the last
 * light, which only a camera above them sees. The haze makes what is further paler, so the
 * land reads as layers, and stands further off for a camera far outside the camp (`hazeAt`).
 */
export function Terrain() {
  const land = useMemo(() => landGeometry(), []);
  const river = useMemo(() => riverGeometry(), []);
  useEffect(
    () => () => {
      land.dispose();
      river.dispose();
    },
    [land, river],
  );
  const fog = useRef<Fog>(null);
  const haze = useMemo(() => ({ near: FOG.near, far: FOG.far }), []);
  useFrame(({ camera }) => {
    const f = fog.current;
    if (!f) return;
    hazeAt(Math.hypot(camera.position.x, camera.position.z), haze);
    f.near = haze.near;
    f.far = haze.far;
  });
  return (
    <>
      <fog ref={fog} attach="fog" args={[PALETTE.mesaFar, FOG.near, FOG.far]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
        <meshLambertMaterial color={PALETTE.sand} />
      </mesh>
      <mesh geometry={land}>
        <meshBasicMaterial vertexColors side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh geometry={river}>
        <meshBasicMaterial
          color={PALETTE.river}
          side={DoubleSide}
          toneMapped={false}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
    </>
  );
}
