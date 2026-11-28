import type { BufferGeometry } from 'three';
import { box, type Part, type V3 } from '../build.ts';

// The parts every building on the street shares (sizes in metres; a building faces +Z).

export const BOARDWALK = { height: 0.15, depth: 1.0 } as const;
export const NAME_BOARD = { height: 0.4, depth: 0.05 } as const;

/** A window pane on a wall whose face is at `z`. Goes in a building's `glass` list. */
export function windowPane(
  x: number,
  y: number,
  z: number,
  size: readonly [number, number] = [0.5, 0.7],
): Part {
  return box([size[0], size[1], 0.03], [x, y, z + 0.015], 'window');
}

/** A door standing on the boardwalk, on a wall whose face is at `z`. */
export function door(x: number, z: number, size: readonly [number, number] = [0.7, 1.5]): Part {
  return box([size[0], size[1], 0.04], [x, BOARDWALK.height + size[1] / 2, z + 0.02], 'mesaNear');
}

/** The plank walk in front of a building `width` wide whose front wall is at `z`. */
export function boardwalk(width: number, z: number): Part {
  return box(
    [width, BOARDWALK.height, BOARDWALK.depth],
    [0, BOARDWALK.height / 2, z + BOARDWALK.depth / 2],
    'wood',
  );
}

export interface NameBoard {
  width: number;
  /** Centre of the board. */
  at: V3;
}

/** The board itself; its lettering is drawn by `Structure`. */
export function nameBoard(board: NameBoard): Part {
  return box([board.width, NAME_BOARD.height, NAME_BOARD.depth], board.at, 'wood');
}

export interface StructureModel {
  /** Everything solid, baked into one geometry. */
  body: BufferGeometry;
  /** Windows and lantern glass, baked into one geometry: lit or dark together. */
  glass: BufferGeometry;
  board: NameBoard;
  /** Width, height and depth of the box a click must land in. */
  bounds: V3;
}
