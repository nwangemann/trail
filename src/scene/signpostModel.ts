import { SPACE_LABELS } from '../core/describe.ts';
import { signpostYaw, type SignpostArm } from '../core/layout.ts';
import type { Route } from '../core/route.ts';
import { entryRoute } from '../state/known.ts';
import { box, merge, type Part } from './build.ts';

// The signpost, in metres: a post with three arms, each pointing at its place.

export const ARM = { length: 1.3, height: 0.26, depth: 0.05, reach: 0.55 } as const;
const POST_HEIGHT = 2.6;

export interface Arm {
  key: SignpostArm;
  label: string;
  to: Route;
  y: number;
  yaw: number;
  /** Middle of the arm, out from the post along the way it points. */
  centre: readonly [number, number, number];
  /** 1 when the lettering goes on the arm's +Z face, −1 for the other: the face toward the home view. */
  face: 1 | -1;
}

export const ARMS: readonly Arm[] = (
  [
    ['career', 2.3],
    ['projects', 1.95],
    ['contact', 1.6],
  ] as const
).map(([key, y]) => {
  const yaw = signpostYaw(key);
  return {
    key,
    label: SPACE_LABELS[key],
    to: entryRoute(key),
    y,
    yaw,
    centre: [Math.cos(yaw) * ARM.reach, y, -Math.sin(yaw) * ARM.reach],
    // The +Z face turned by the yaw looks along (sin yaw, cos yaw): toward +Z when cos is positive.
    face: Math.cos(yaw) >= 0 ? 1 : -1,
  };
});

function arm(a: Arm): Part[] {
  const tip = ARM.reach + ARM.length / 2;
  const side = ARM.height / Math.SQRT2;
  return [
    box([ARM.length, ARM.height, ARM.depth], a.centre, 'woodLit', [0, a.yaw, 0]),
    // A square turned on its corner at the far end makes the point.
    box([side, side, ARM.depth], [Math.cos(a.yaw) * tip, a.y, -Math.sin(a.yaw) * tip], 'woodLit', [
      0,
      a.yaw,
      Math.PI / 4,
    ]),
  ];
}

export const SIGNPOST = merge([
  box([0.14, POST_HEIGHT, 0.14], [0, POST_HEIGHT / 2, 0], 'wood'),
  box([0.2, 0.06, 0.2], [0, POST_HEIGHT + 0.03, 0], 'wood'),
  ...ARMS.flatMap(arm),
]);
