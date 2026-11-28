import { CAMP, HITCH, STREET, TELEGRAPH, WAGON_RING_RADIUS, type Vec3 } from './layout.ts';
import type { Route } from './route.ts';

/**
 * The rider's trail: the one fixed way he travels between places. It runs from the street,
 * down through the north gap in the wagon circle to the fire, round behind the fire and out
 * through the gap on the east to the telegraph office. Every journey is a ride along part of it, so a position on it
 * is one number: metres from its start at the street (docs/world.md, "The rider's path").
 */
export type Mark = 'street' | 'fire' | 'office';

/**
 * Where the horse stands while he is at the fire: behind him as the home view sees them, on
 * the side away from the visitor, clear of the cactus.
 */
export const FIRESIDE: Vec3 = [-3.0, 0, -1.6];
/**
 * Beyond the fire as the home view sees it: the way round to the east gap. He rides behind
 * the fire, not between it and the visitor.
 */
const BEHIND_FIRE: Point = [0.8, -3.6];

/** A point of the trail on the ground, as [x, z]. */
type Point = readonly [x: number, z: number];

const JUNCTION: Point = [STREET.lastX, STREET.walkZ];
/** The gap between the wagons at bearings 150° and 210°, toward the town. */
const NORTH_GATE: Point = [0, -WAGON_RING_RADIUS];
/** The gap between the wagons at bearings 30° and 90°, toward the telegraph office. */
const EAST_GATE: Point = [
  WAGON_RING_RADIUS * Math.sin(Math.PI / 3),
  WAGON_RING_RADIUS * Math.cos(Math.PI / 3),
];

/**
 * The trail's corners, from the street to the office. He comes onto the street from the west
 * along the walk line, so he arrives facing the way the street figure faces; and he comes to
 * the hitching post from the far side, past the end of its rail, so he never rides through
 * the rail or across the front of the contact view.
 */
export const TRAIL: readonly Point[] = [
  JUNCTION,
  [JUNCTION[0] - 2.4, JUNCTION[1]],
  NORTH_GATE,
  [FIRESIDE[0], FIRESIDE[2]],
  BEHIND_FIRE,
  EAST_GATE,
  // To the far side of the post from the visitor, past the end of its rail, then down to it:
  // he comes in behind the horse's place, not across the front of the contact view.
  [HITCH.position[0] - 1.5, HITCH.position[2] - 3.0],
  [HITCH.position[0], HITCH.position[2]],
];

/** Metres from the start of the trail to each corner. */
export const TRAIL_AT: readonly number[] = TRAIL.reduce<number[]>((at, p, i) => {
  const before = TRAIL[i - 1];
  at.push(i === 0 || !before ? 0 : at[i - 1]! + Math.hypot(p[0] - before[0], p[1] - before[1]));
  return at;
}, []);

export const TRAIL_LENGTH = TRAIL_AT[TRAIL_AT.length - 1]!;

/** Where each mark is along the trail, and which way the horse stands there (rotation about +Y). */
export const MARKS: Readonly<Record<Mark, { at: number; facing: number }>> = {
  // Along the street, toward later stops: the way the street figure faces in the saddle.
  street: { at: 0, facing: Math.PI / 2 },
  // Side-on to the home view, behind where he stands, head toward the fire.
  fire: { at: TRAIL_AT[3]!, facing: Math.PI / 2 },
  office: { at: TRAIL_LENGTH, facing: HITCH.rotationY },
};

/**
 * Where he stands once he has got down: by the fire, as ever, and at the foot of the office's
 * porch. On the street he stays in the saddle.
 */
export const ON_FOOT: Readonly<Record<Mark, { position: Vec3; facing: number } | null>> = {
  street: null,
  fire: {
    position: CAMP.figure,
    facing: Math.atan2(CAMP.fire[0] - CAMP.figure[0], CAMP.fire[2] - CAMP.figure[2]),
  },
  office: {
    position: [
      TELEGRAPH.position[0] + Math.sin(TELEGRAPH.rotationY) * 2.9 - Math.cos(TELEGRAPH.rotationY),
      0,
      TELEGRAPH.position[2] + Math.cos(TELEGRAPH.rotationY) * 2.9 + Math.sin(TELEGRAPH.rotationY),
    ],
    // Toward the visitor, who stands in front of the office.
    facing: TELEGRAPH.rotationY,
  },
};

/**
 * The mark a route sends him to. Home and Projects share the fire: in Projects only the camera
 * moves, and the horse is not drawn (`horseShown`). Career is the street, where the street
 * figure takes over. Contact is the office.
 */
export function markFor(route: Route): Mark {
  if (route.space === 'career') return 'street';
  if (route.space === 'contact') return 'office';
  return 'fire';
}

/** Whether the horse is drawn in a space: everywhere but Projects, which is kept to the wagons. */
export function horseShown(route: Route): boolean {
  return route.space !== 'projects';
}

/** A place on the trail: the point on the ground and the heading of travel toward the office. */
export interface TrailPoint {
  x: number;
  z: number;
  /** Rotation about +Y facing along the trail toward the office; add π when riding the other way. */
  heading: number;
}

/** Writes the place `at` metres along the trail into `out` and returns it. Allocation-free. */
export function sampleTrail(at: number, out: TrailPoint): TrailPoint {
  const s = Math.min(Math.max(at, 0), TRAIL_LENGTH);
  let i = 1;
  while (i < TRAIL.length - 1 && TRAIL_AT[i]! < s) i += 1;
  const a = TRAIL[i - 1]!;
  const b = TRAIL[i]!;
  const span = TRAIL_AT[i]! - TRAIL_AT[i - 1]!;
  const t = span > 0 ? (s - TRAIL_AT[i - 1]!) / span : 0;
  out.x = a[0] + (b[0] - a[0]) * t;
  out.z = a[1] + (b[1] - a[1]) * t;
  out.heading = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return out;
}
