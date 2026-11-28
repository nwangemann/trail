import { box, cyl, merge, slopedBox } from '../build.ts';
import {
  boardwalk,
  door,
  nameBoard,
  windowPane,
  type NameBoard,
  type StructureModel,
} from './parts.ts';

const W = 2.6;
const H = 2.0;
const D = 2.2;
const FRONT = D / 2;
/** The front wall stands this much taller than the back: a lean-to. */
const RISE = 0.55;
const SLOPE = Math.atan2(RISE, D);
const BOARD: NameBoard = { width: W, at: [0, 2.2, FRONT + 0.03] };

/** A lean-to shack: one sloping roof, a stovepipe, a barrel by the door. */
export const SHACK: StructureModel = {
  body: merge([
    slopedBox([W, H, D], RISE, [0, 0, 0], 'wood'),
    box([W + 0.4, 0.1, D + 0.5], [0, H + RISE / 2 + 0.06, 0], 'mesaNear', [-SLOPE, 0, 0]),
    boardwalk(W, FRONT),
    door(-0.55, FRONT),
    nameBoard(BOARD),
    cyl(0.08, 0.08, 0.9, [0.8, H + 0.6, -0.4], 'mesaNear'),
    cyl(0.3, 0.26, 0.7, [1.75, 0.35, FRONT + 0.2], 'woodLit'),
  ]),
  glass: merge([windowPane(0.6, 1.25, FRONT)]),
  board: BOARD,
  bounds: [W + 1.4, H + 1.6, D + 1.4],
};
