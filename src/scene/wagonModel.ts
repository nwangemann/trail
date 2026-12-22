import { CylinderGeometry, TorusGeometry } from 'three';
import { box, cyl, merge, part, rod, type V3 } from './build.ts';

// A covered wagon, in meters. Its long side faces +Z (toward the fire) and that side is open:
// no board above the bed, and the cover rolled up, so the model inside can be seen.

export const BED = { length: 3.0, depth: 1.5, bottom: 0.75, height: 0.45 } as const;
/** The floor the project's model stands on. */
export const BED_TOP = BED.bottom + BED.height;
const ALONG_X: V3 = [0, 0, Math.PI / 2];
const ON_SIDE: V3 = [Math.PI / 2, 0, 0];
const COVER = { radius: 0.86, open: 0.4 * Math.PI } as const;

/** One wall of the cover: from the rolled-up edge at the front, over the top, down the back. */
function cover(radius: number, inside: boolean) {
  const geometry = new CylinderGeometry(
    radius,
    radius,
    BED.length,
    10,
    1,
    true,
    COVER.open,
    Math.PI - COVER.open,
  );
  // Mirrored along its own axis, the wall faces inward: the cover is seen from inside too.
  return part(geometry, [0, BED_TOP, 0], 'canvas', ALONG_X, inside ? [1, -1, 1] : [1, 1, 1]);
}

/** A hoop at one end of the bed: the arch that gives a covered wagon its outline. */
function hoop(x: number) {
  const geometry = new TorusGeometry(COVER.radius, 0.035, 5, 14, Math.PI);
  return part(geometry, [x, BED_TOP, 0], 'canvas', [0, Math.PI / 2, 0]);
}

function wheel(x: number, z: number, radius: number) {
  return [
    cyl(radius, radius, 0.1, [x, radius, z], 'wood', ON_SIDE, 12),
    cyl(0.11, 0.11, 0.16, [x, radius, z], 'woodLit', ON_SIDE, 8),
  ];
}

export const NAME_BOARD = {
  width: 1.6,
  height: 0.32,
  at: [0, 0.95, BED.depth / 2 + 0.03],
} as const;
/** The lettering on the board: the part of it that no wheel stands in front of. */
export const NAME_TEXT = {
  width: 1.04,
  at: [0.12, NAME_BOARD.at[1], NAME_BOARD.at[2] + 0.01],
} as const;
export const LANTERN_AT: V3 = [1.3, 1.95, 0.55];

export const WAGON_BODY = merge([
  box([BED.length, BED.height, BED.depth], [0, BED.bottom + BED.height / 2, 0], 'wood'),
  // Boards on the back and the two ends; the side toward the fire is open.
  box([BED.length, 0.35, 0.06], [0, BED_TOP + 0.175, -BED.depth / 2 + 0.03], 'woodLit'),
  box([0.06, 0.35, BED.depth], [BED.length / 2 - 0.03, BED_TOP + 0.175, 0], 'woodLit'),
  box([0.06, 0.35, BED.depth], [-BED.length / 2 + 0.03, BED_TOP + 0.175, 0], 'woodLit'),
  cover(COVER.radius, false),
  cover(COVER.radius - 0.02, true),
  hoop(BED.length / 2 - 0.02),
  hoop(-BED.length / 2 + 0.02),
  // The rolled-up edge of the cover.
  cyl(
    0.07,
    0.07,
    BED.length,
    [0, BED_TOP + COVER.radius * Math.sin(COVER.open), COVER.radius * Math.cos(COVER.open)],
    'canvas',
    ALONG_X,
    6,
  ),
  ...wheel(1.05, 0.82, 0.55),
  ...wheel(1.05, -0.82, 0.55),
  ...wheel(-1.05, 0.82, 0.65),
  ...wheel(-1.05, -0.82, 0.65),
  // The tongue, from the front axle to the ground.
  rod([1.45, 0.6, 0], [3.0, 0.06, 0], 0.07, 'wood'),
  box(
    [NAME_BOARD.width, NAME_BOARD.height, 0.04],
    [NAME_BOARD.at[0], NAME_BOARD.at[1], NAME_BOARD.at[2] - 0.02],
    'wood',
  ),
  // The lantern's hook and cap.
  rod(
    [LANTERN_AT[0], BED_TOP + 0.1, LANTERN_AT[2] - 0.12],
    [LANTERN_AT[0], LANTERN_AT[1] + 0.3, LANTERN_AT[2] - 0.12],
    0.04,
    'wood',
  ),
  rod(
    [LANTERN_AT[0], LANTERN_AT[1] + 0.28, LANTERN_AT[2] - 0.12],
    [LANTERN_AT[0], LANTERN_AT[1] + 0.28, LANTERN_AT[2] + 0.04],
    0.04,
    'wood',
  ),
  box([0.17, 0.03, 0.17], [LANTERN_AT[0], LANTERN_AT[1] + 0.115, LANTERN_AT[2]], 'wood'),
]);

export const WAGON_GLASS = merge([box([0.14, 0.2, 0.14], LANTERN_AT, 'window')]);

/** The box a click must land in: width, height, depth. */
export const WAGON_BOUNDS: V3 = [3.4, 2.3, 2.0];
