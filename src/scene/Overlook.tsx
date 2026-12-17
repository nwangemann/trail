import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshLambertMaterial } from 'three';
import { OVERLOOK } from '../core/layout.ts';
import { slabTriangles } from '../core/mesa.ts';
import { PALETTE } from '../core/palette.ts';
import { NameMonument } from './NameMonument.tsx';

/** How far the rim's plateau runs to either side and back from its edge, metres. */
const PLATEAU = { half: 260, depth: 120 } as const;

type Outline = readonly (readonly [number, number])[];

/**
 * Steps in the cliff under the spur's left flank, each lower and further out than the last.
 * Every outline here is convex: `slabTriangles` makes a top as a fan from its first corner.
 * They are all left of the rider: the camera looks down into the basin past the spur's right
 * edge, and rock there would hide the camp.
 */
const LEDGES: readonly { outline: Outline; drop: number }[] = [
  {
    drop: 2.2,
    outline: [
      [-25, 84],
      [-13.2, 72.2],
      [-11.5, 73.5],
      [-22, 84],
    ],
  },
  {
    drop: 6.5,
    outline: [
      [-33, 84],
      [-16, 70.5],
      [-13.2, 72.2],
      [-25, 84],
    ],
  },
  {
    drop: 12,
    outline: [
      [-46, 84],
      [-22, 67.5],
      [-16, 70.5],
      [-33, 84],
    ],
  },
];

/** Blocks of rock on the rim's top, behind the rider and to his left, clear of where he rides. */
const BOULDERS: readonly { outline: Outline; rise: number }[] = [
  // Two low shelves across the back of the spur: steps in the top, not blocks.
  {
    rise: 0.28,
    outline: [
      [-21.5, 84],
      [-15.5, 78.0],
      [-12.2, 79.2],
      [-9.8, 81.6],
      [-9.2, 84],
    ],
  },
  {
    rise: 0.6,
    outline: [
      [-20, 84],
      [-16.2, 80.4],
      [-13.0, 81.2],
      [-11.4, 84],
    ],
  },
  {
    rise: 1.15,
    outline: [
      [-16.6, 79.4],
      [-15.2, 78.3],
      [-13.9, 79.0],
      [-14.1, 80.6],
      [-15.8, 81.0],
    ],
  },
  {
    rise: 0.55,
    outline: [
      [-13.6, 77.2],
      [-12.7, 76.6],
      [-12.0, 77.3],
      [-12.6, 78.1],
    ],
  },
  {
    rise: 0.4,
    outline: [
      [-10.6, 73.3],
      [-10.0, 72.9],
      [-9.6, 73.5],
      [-10.2, 73.9],
    ],
  },
  {
    rise: 1.9,
    outline: [
      [-21.5, 85.5],
      [-19.0, 84.6],
      [-17.2, 86.2],
      [-18.4, 88.4],
      [-21.0, 88.0],
    ],
  },
  {
    rise: 0.8,
    outline: [
      [-1.0, 87.5],
      [0.6, 87.0],
      [1.4, 88.3],
      [0.1, 89.4],
      [-1.2, 88.8],
    ],
  },
];

function rimGeometry() {
  const { edgeZ, height, spur } = OVERLOOK;
  const plateau = [
    [-PLATEAU.half, edgeZ],
    [PLATEAU.half, edgeZ],
    [PLATEAU.half, edgeZ + PLATEAU.depth],
    [-PLATEAU.half, edgeZ + PLATEAU.depth],
  ] as const;
  const geometry = new BufferGeometry();
  const xyz = [
    ...slabTriangles(plateau, height),
    ...slabTriangles(spur, height),
    ...LEDGES.flatMap((l) => slabTriangles(l.outline, height - l.drop)),
    ...BOULDERS.flatMap((b) => slabTriangles(b.outline, height + b.rise)),
  ];
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  // A level triangle is a top; everything else is a wall.
  const top = new Color(PALETTE.rimTop);
  const wall = new Color(PALETTE.rimRock);
  const rgb: number[] = [];
  for (let i = 0; i < xyz.length; i += 9) {
    const c = xyz[i + 1] === xyz[i + 4] && xyz[i + 4] === xyz[i + 7] ? top : wall;
    for (let k = 0; k < 3; k++) rgb.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(rgb), 3));
  geometry.computeVertexNormals();
  return geometry;
}

const RIM = rimGeometry();
const ROCK = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });

/**
 * The overlook: the rim and its spur, with ledges stepping down its left flank and blocks of
 * rock on its top, and the name on the horizon. The rider who sits his horse at its point is
 * `Rider.tsx`.
 */
export function Overlook() {
  return (
    <>
      <mesh geometry={RIM} material={ROCK} />
      <NameMonument />
    </>
  );
}
