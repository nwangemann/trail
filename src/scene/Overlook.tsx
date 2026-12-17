import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry, DoubleSide, MeshLambertMaterial } from 'three';
import { CONFIG } from '../core/config.ts';
import { createMotion } from '../core/figure.ts';
import { OVERLOOK } from '../core/layout.ts';
import { slabTriangles } from '../core/mesa.ts';
import { PALETTE } from '../core/palette.ts';
import { Figure } from './Figure.tsx';
import { BodyKit, Boot, Lantern, type FigureLook } from './FigureKit.tsx';
import { useFigureMaterials } from './figureMaterials.ts';
import { Horse, SEAT_HEIGHT, type HorseMotion } from './Horse.tsx';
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
/** As he is today: the kit of the last stage. */
const TODAY: FigureLook = { stage: 6 };

/**
 * The overlook: the rim and its spur, the rider sitting his horse at its point, and the name on
 * the horizon. The rim is a plain slab and the rider does not move.
 */
export function Overlook() {
  return (
    <>
      <mesh geometry={RIM} material={ROCK} />
      <RimRider />
      <NameMonument />
    </>
  );
}

/** The rider on the rim, in the saddle, looking out over the basin. */
function RimRider() {
  const materials = useFigureMaterials();
  const horseMaterials = useFigureMaterials();
  const motion = useMemo(() => createMotion(), []);
  const horse = useMemo<HorseMotion>(() => ({ time: 0, phase: 0, blend: 0, led: false }), []);
  return (
    <group position={OVERLOOK.rider} rotation={[0, OVERLOOK.riderFacing, 0]}>
      <Horse motion={horse} materials={horseMaterials} />
      <group position={[0, SEAT_HEIGHT, 0]} scale={CONFIG.figure.scale}>
        <Figure
          motion={motion}
          materials={materials}
          kit={{
            body: <BodyKit look={TODAY} materials={materials} />,
            rightArm: <Lantern look={TODAY} materials={materials} />,
            leftFoot: <Boot look={TODAY} materials={materials} />,
            rightFoot: <Boot look={TODAY} materials={materials} />,
          }}
        />
      </group>
    </group>
  );
}
