import { ball, box, cyl, merge, prism, rod, type Part, type V3 } from './build.ts';
import {
  boardwalk,
  door,
  nameBoard,
  windowPane,
  type NameBoard,
  type StructureModel,
} from './structures/parts.ts';

// The telegraph office, in metres, facing +Z: a small gabled office with a porch, and a line
// of telegraph poles leading away behind it with the wires sagging between them.

const W = 3.4;
const H = 2.6;
const D = 2.8;
const FRONT = D / 2;
const PORCH = { y: 2.3, depth: 1.2 } as const;
const BOARD: NameBoard = { width: 2.2, at: [0, PORCH.y + 0.3, FRONT + PORCH.depth - 0.05] };

const POLE = { height: 5, arm: 1.2, armY: 4.6 } as const;
/**
 * The poles: the first beside the office, the others leading away to the east, clear of the
 * camp and of the street. (The office is turned 11° from the world's axes; these offsets
 * are in its own frame and come out due east.)
 */
const POLES: readonly V3[] = [
  [W / 2 + 2.5, 0, -0.4],
  [W / 2 + 2.5 + 10, 0, 1.6],
  [W / 2 + 2.5 + 20, 0, 3.6],
];

function pole([x, , z]: V3): Part[] {
  return [
    cyl(0.07, 0.09, POLE.height, [x, POLE.height / 2, z], 'wood', undefined, 7),
    box([POLE.arm, 0.09, 0.09], [x, POLE.armY, z], 'wood'),
    ball(0.06, [x - POLE.arm / 2 + 0.08, POLE.armY + 0.1, z], 'canvas', undefined, 0),
    ball(0.06, [x + POLE.arm / 2 - 0.08, POLE.armY + 0.1, z], 'canvas', undefined, 0),
  ];
}

/** One wire from pole to pole, sagging in the middle, as a chain of thin rods. */
function wire(from: V3, to: V3, side: number): Part[] {
  const steps = 6;
  const at = (i: number): V3 => {
    const t = i / steps;
    return [
      from[0] + (to[0] - from[0]) * t + side,
      POLE.armY + 0.1 - 0.55 * 4 * t * (1 - t),
      from[2] + (to[2] - from[2]) * t,
    ];
  };
  return Array.from({ length: steps }, (_, i) => rod(at(i), at(i + 1), 0.022, 'mesaNear'));
}

const SIDES = [-POLE.arm / 2 + 0.08, POLE.arm / 2 - 0.08];

export const TELEGRAPH_MODEL: StructureModel = {
  body: merge([
    box([W, H, D], [0, H / 2, 0], 'woodLit'),
    prism(W + 0.4, 0.9, D + 0.3, [0, H, 0], 'wood'),
    boardwalk(W + 0.4, FRONT),
    box([W + 0.4, 0.08, PORCH.depth], [0, PORCH.y, FRONT + PORCH.depth / 2], 'wood'),
    box([0.1, PORCH.y, 0.1], [-W / 2, PORCH.y / 2, FRONT + PORCH.depth - 0.1], 'wood'),
    box([0.1, PORCH.y, 0.1], [W / 2, PORCH.y / 2, FRONT + PORCH.depth - 0.1], 'wood'),
    door(-0.7, FRONT),
    nameBoard(BOARD),
    ...POLES.flatMap(pole),
    ...SIDES.flatMap((side) => [
      ...wire(POLES[0]!, POLES[1]!, side),
      ...wire(POLES[1]!, POLES[2]!, side),
    ]),
    // The wire comes down from the first pole to the office wall.
    rod(
      [POLES[0]![0] + SIDES[0]!, POLE.armY + 0.1, POLES[0]![2]],
      [W / 2, H - 0.2, 0],
      0.022,
      'mesaNear',
    ),
  ]),
  glass: merge([windowPane(0.75, 1.3, FRONT, [0.7, 0.8])]),
  board: BOARD,
  bounds: [W + 0.6, H + 1.2, D + 2.6],
};

/**
 * The hitching post, facing +Z like the horse it holds: two posts and a rail across the
 * horse's chest, a little ahead of where it stands.
 */
export const HITCHING_POST = merge([
  box([0.1, 1.0, 0.1], [-0.9, 0.5, 1.2], 'wood'),
  box([0.1, 1.0, 0.1], [0.9, 0.5, 1.2], 'wood'),
  box([2.0, 0.09, 0.09], [0, 0.95, 1.2], 'wood'),
]);
