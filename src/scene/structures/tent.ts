import { box, merge, prism } from '../build.ts';
import { nameBoard, type NameBoard, type StructureModel } from './parts.ts';

const W = 2.6;
const H = 2.0;
const D = 3.0;
const FRONT = D / 2;
// A tent has no wall for a name board: it stands on two stakes beside the way in.
const BOARD: NameBoard = { width: 1.9, at: [-2.25, 1.0, FRONT + 0.3] };

/** A canvas A-frame tent with a dark way in, ridge poles, a lantern on a stake and a sign. */
export const TENT: StructureModel = {
  body: merge([
    prism(W, H, D, [0, 0, 0], 'canvas'),
    prism(0.9, 1.4, 0.04, [0, 0, FRONT + 0.01], 'mesaNear'),
    box([0.06, H + 0.25, 0.06], [0, (H + 0.25) / 2, FRONT - 0.03], 'wood'),
    box([0.06, H + 0.25, 0.06], [0, (H + 0.25) / 2, -FRONT + 0.03], 'wood'),
    box([0.05, 1.2, 0.05], [1.8, 0.6, FRONT + 0.2], 'wood'),
    nameBoard(BOARD),
    box([0.06, 1.2, 0.06], [BOARD.at[0] - 0.8, 0.6, BOARD.at[2] - 0.05], 'wood'),
    box([0.06, 1.2, 0.06], [BOARD.at[0] + 0.8, 0.6, BOARD.at[2] - 0.05], 'wood'),
  ]),
  glass: merge([box([0.14, 0.2, 0.14], [1.8, 1.3, FRONT + 0.2], 'window')]),
  board: BOARD,
  bounds: [W + 3.2, H + 0.8, D + 1],
};
