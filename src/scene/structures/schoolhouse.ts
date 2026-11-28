import { ball, box, cone, merge, prism } from '../build.ts';
import {
  boardwalk,
  door,
  nameBoard,
  windowPane,
  type NameBoard,
  type StructureModel,
} from './parts.ts';

const W = 3.2;
const H = 2.4;
const D = 3.0;
const FRONT = D / 2;
const RIDGE = H + 1.1;
const BOARD: NameBoard = { width: W, at: [0, 2.05, FRONT + 0.03] };

/** A schoolhouse: gabled roof and an open bell cote on the ridge, with the bell showing. */
export const SCHOOLHOUSE: StructureModel = {
  body: merge([
    box([W, H, D], [0, H / 2, 0], 'woodLit'),
    prism(W + 0.2, 1.1, D + 0.2, [0, H, 0], 'wood'),
    boardwalk(W, FRONT),
    door(0, FRONT),
    nameBoard(BOARD),
    // Bell cote: two posts and a cap, open between so the bell is seen against the sky.
    box([0.07, 0.6, 0.4], [-0.22, RIDGE + 0.2, 1.1], 'wood'),
    box([0.07, 0.6, 0.4], [0.22, RIDGE + 0.2, 1.1], 'wood'),
    cone(0.75, 0.4, [0, RIDGE + 0.5, 1.1], 'wood'),
    ball(0.14, [0, RIDGE + 0.28, 1.1], 'sun'),
  ]),
  glass: merge([windowPane(-1.0, 1.25, FRONT), windowPane(1.0, 1.25, FRONT)]),
  board: BOARD,
  bounds: [W + 0.6, RIDGE + 1, D + 1.4],
};
