import { box, merge, prism, type Part } from '../build.ts';
import {
  boardwalk,
  door,
  nameBoard,
  windowPane,
  type NameBoard,
  type StructureModel,
} from './parts.ts';

const W = 4.2;
const STOREY = 2.6;
const D = 3.2;
const FRONT = D / 2;
const BOARD: NameBoard = { width: W, at: [0, 2.2, FRONT + 0.03] };

function build(floors: 1 | 2 | 3): StructureModel {
  const top = floors * STOREY;
  const body: Part[] = [
    box([W, top, D], [0, top / 2, 0], 'woodLit'),
    box([W + 0.3, 0.25, D + 0.2], [0, top + 0.125, 0], 'wood'),
    boardwalk(W, FRONT),
    door(0, FRONT, [1.2, 1.7]),
    nameBoard(BOARD),
  ];
  const glass: Part[] = [windowPane(-1.4, 1.25, FRONT), windowPane(1.4, 1.25, FRONT)];
  for (let floor = 1; floor < floors; floor++) {
    const y = floor * STOREY;
    body.push(box([W + 0.1, 0.12, D + 0.1], [0, y, 0], 'wood'));
    for (const x of [-1.4, 0, 1.4]) glass.push(windowPane(x, y + 1.35, FRONT));
  }
  if (floors > 1) {
    // A balcony on the first upper storey: floor, rail and five posts.
    const y = STOREY;
    body.push(
      box([W, 0.08, 0.8], [0, y + 0.1, FRONT + 0.4], 'wood'),
      box([W, 0.05, 0.05], [0, y + 0.64, FRONT + 0.78], 'wood'),
    );
    for (let i = 0; i < 5; i++) {
      body.push(
        box(
          [0.05, 0.5, 0.05],
          [-W / 2 + 0.03 + (i * (W - 0.06)) / 4, y + 0.39, FRONT + 0.78],
          'wood',
        ),
      );
    }
  }
  if (floors === 3) {
    body.push(
      box([0.05, 1.2, 0.05], [0, top + 0.25 + 0.6, 0], 'wood'),
      prism(0.3, 0.55, 0.02, [0.03, top + 1.28, 0], 'skyLow', [0, 0, -Math.PI / 2]),
    );
  }
  return {
    body: merge(body),
    glass: merge(glass),
    board: BOARD,
    bounds: [W + 0.4, top + (floors === 3 ? 1.6 : 0.8), D + 2],
  };
}

/**
 * The headquarters, one to three storeys. The three share every shape and colour and gain a
 * storey each time, then a balcony, then a flag, so they read as one company growing.
 */
export const HEADQUARTERS: Readonly<Record<1 | 2 | 3, StructureModel>> = {
  1: build(1),
  2: build(2),
  3: build(3),
};
