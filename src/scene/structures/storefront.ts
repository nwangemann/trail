import { box, merge } from '../build.ts';
import {
  boardwalk,
  door,
  nameBoard,
  windowPane,
  type NameBoard,
  type StructureModel,
} from './parts.ts';

const W = 3.6;
const H = 2.8;
const D = 3.0;
/** The false front: a flat wall taller than the building behind it. */
const FACADE = { width: 3.9, height: 3.9, depth: 0.15 } as const;
const FRONT = D / 2 + FACADE.depth;
const PORCH = { y: 2.3, depth: 1.1 } as const;
const BOARD: NameBoard = { width: 3.5, at: [0, 3.1, FRONT + 0.03] };

/** A storefront with a stepped false front and a porch roof on two posts. */
export const STOREFRONT: StructureModel = {
  body: merge([
    box([W, H, D], [0, H / 2, 0], 'woodLit'),
    box(
      [FACADE.width, FACADE.height, FACADE.depth],
      [0, FACADE.height / 2, D / 2 + FACADE.depth / 2],
      'wood',
    ),
    box([1.6, 0.4, FACADE.depth], [0, FACADE.height + 0.2, D / 2 + FACADE.depth / 2], 'wood'),
    box([FACADE.width, 0.08, PORCH.depth], [0, PORCH.y, FRONT + PORCH.depth / 2], 'mesaNear'),
    box([0.1, PORCH.y, 0.1], [-1.8, PORCH.y / 2, FRONT + PORCH.depth - 0.1], 'wood'),
    box([0.1, PORCH.y, 0.1], [1.8, PORCH.y / 2, FRONT + PORCH.depth - 0.1], 'wood'),
    boardwalk(FACADE.width, FRONT),
    door(0, FRONT),
    nameBoard(BOARD),
  ]),
  glass: merge([
    windowPane(-1.2, 1.25, FRONT, [0.9, 1.0]),
    windowPane(1.2, 1.25, FRONT, [0.9, 1.0]),
  ]),
  board: BOARD,
  bounds: [FACADE.width + 0.4, FACADE.height + 1, D + 2],
};
