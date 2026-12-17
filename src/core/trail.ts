import {
  CAMP,
  HITCH,
  OVERLOOK,
  STREET,
  TELEGRAPH,
  WAGON_RING_RADIUS,
  type Vec3,
} from './layout.ts';
import type { Route } from './route.ts';

/**
 * The rider's trail: the one fixed way he travels between places. It runs from the street,
 * down through the north gap in the wagon circle to the fire, round behind the fire and out
 * through the gap on the east to the telegraph office. Every journey is a ride along part of it, so a position on it
 * is one number: metres from its start at the street (docs/world.md, "The rider's path").
 *
 * The overlook is off that line. A second line, the rim leg, runs from the fire out through
 * the south gap and up to the rim; its positions are numbers above `RIM_LEG_FROM`. The rim is
 * too far to ride to in view, so a trip between the two lines always leaves out its middle
 * (`rideEnds`, `core/journey.ts`).
 */
export type Mark = 'street' | 'fire' | 'office' | 'overlook';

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

function lengths(line: readonly Point[], from: number): number[] {
  return line.reduce<number[]>((at, p, i) => {
    const before = line[i - 1];
    at.push(
      i === 0 || !before ? from : at[i - 1]! + Math.hypot(p[0] - before[0], p[1] - before[1]),
    );
    return at;
  }, []);
}

/** Metres from the start of the trail to each corner. */
export const TRAIL_AT: readonly number[] = lengths(TRAIL, 0);

export const TRAIL_LENGTH = TRAIL_AT[TRAIL_AT.length - 1]!;

/** The gap between the wagons at bearings 330° and 30°, toward the rim. */
const SOUTH_GATE: Point = [0, WAGON_RING_RADIUS];
/** On the spur behind the rider and to his left: the way he comes out to its point. */
const RIM_BACK: Point = [OVERLOOK.rider[0] - 4.8, OVERLOOK.rider[2] + 5.4];

/**
 * The rim leg's corners, from the horse's place by the fire to the rider's place on the rim,
 * and the height of the ground at each. Between the foot of the cliff and the spur it is
 * never drawn.
 */
export const RIM_LEG: readonly Point[] = [
  [FIRESIDE[0], FIRESIDE[2]],
  SOUTH_GATE,
  [RIM_BACK[0], OVERLOOK.edgeZ - 14],
  RIM_BACK,
  [OVERLOOK.rider[0], OVERLOOK.rider[2]],
];
const RIM_LEG_HEIGHT: readonly number[] = [0, 0, 0, OVERLOOK.height, OVERLOOK.height];

/** The rim leg's positions start here: well past the end of the trail, so the two never meet. */
export const RIM_LEG_FROM = TRAIL_LENGTH + 100;
export const RIM_LEG_AT: readonly number[] = lengths(RIM_LEG, RIM_LEG_FROM);
export const RIM_LEG_END = RIM_LEG_AT[RIM_LEG_AT.length - 1]!;

/** Whether a position is on the rim leg, not on the trail. */
export function onRimLeg(at: number): boolean {
  return at > TRAIL_LENGTH + 50;
}

/** Where each mark is along the trail, and which way the horse stands there (rotation about +Y). */
export const MARKS: Readonly<Record<Mark, { at: number; facing: number }>> = {
  // Along the street, toward later stops: the way the street figure faces in the saddle.
  street: { at: 0, facing: Math.PI / 2 },
  // Side-on to the home view, behind where he stands, head toward the fire.
  fire: { at: TRAIL_AT[3]!, facing: Math.PI / 2 },
  office: { at: TRAIL_LENGTH, facing: HITCH.rotationY },
  // On the point of the spur, looking out over the basin to the sunset.
  overlook: { at: RIM_LEG_END, facing: OVERLOOK.riderFacing },
};

/**
 * Where he stands once he has got down: by the fire, as ever, and at the foot of the office's
 * porch. On the street and on the rim he stays in the saddle.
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
  overlook: null,
};

/**
 * The mark a route sends him to. Home is the overlook, where he sits his horse on the rim.
 * Projects is the fire, where the horse is not drawn (`horseShown`). Career is the street,
 * where the street figure takes over. Contact is the office.
 */
export function markFor(route: Route): Mark {
  if (route.space === 'career') return 'street';
  if (route.space === 'contact') return 'office';
  if (route.space === 'projects') return 'fire';
  return 'overlook';
}

/** A ride's two ends, and the way along its line he leaves the first and comes to the second. */
export interface RideEnds {
  from: number;
  to: number;
  /** +1 toward higher positions, −1 toward lower. */
  leave: number;
  arrive: number;
  /** The ends are on different lines: the ride cannot be shown whole. */
  apart: boolean;
}

const way = (a: number, b: number) => (b >= a ? 1 : -1);

/**
 * The ride from the position `at` to `mark`, written to `out`. On one line it is the plain
 * way along it. Between the trail and the rim leg he leaves toward the fire, where the two
 * meet, and arrives from it; the fire itself, which is on both, counts as the rim leg's start.
 */
export function rideEnds(at: number, mark: Mark, out: RideEnds): RideEnds {
  const fire = MARKS.fire.at;
  const to = MARKS[mark].at;
  out.apart = onRimLeg(at) !== onRimLeg(to);
  if (!out.apart) {
    out.from = at;
    out.to = to;
    out.leave = out.arrive = way(at, to);
  } else if (onRimLeg(to)) {
    const atFire = Math.abs(at - fire) < 0.01;
    out.from = atFire ? RIM_LEG_FROM : at;
    out.to = to;
    out.leave = atFire ? 1 : way(at, fire);
    out.arrive = 1;
  } else {
    out.from = at;
    out.to = mark === 'fire' ? RIM_LEG_FROM : to;
    out.leave = -1;
    out.arrive = mark === 'fire' ? -1 : way(fire, to);
  }
  return out;
}

/**
 * Whether a space has the horse in it: everywhere but Projects, which is kept to the wagons.
 * He still rides in on it; it goes once he has got down (`horseDrawn` in `core/journey.ts`).
 */
export function horseShown(route: Route): boolean {
  return route.space !== 'projects';
}

/** A place on the trail: the point on the ground and the heading of travel toward the office. */
export interface TrailPoint {
  x: number;
  /** The height of the ground there: 0 everywhere but up on the rim. */
  y: number;
  z: number;
  /** Rotation about +Y facing along the line toward higher positions; add π for the other way. */
  heading: number;
}

/**
 * Writes the place at the position `at` into `out` and returns it: on the trail, or on the rim
 * leg for a position above `RIM_LEG_FROM`. Allocation-free.
 */
export function sampleTrail(at: number, out: TrailPoint): TrailPoint {
  const rim = onRimLeg(at);
  const line = rim ? RIM_LEG : TRAIL;
  const marks = rim ? RIM_LEG_AT : TRAIL_AT;
  const s = Math.min(Math.max(at, marks[0]!), marks[marks.length - 1]!);
  let i = 1;
  while (i < line.length - 1 && marks[i]! < s) i += 1;
  const a = line[i - 1]!;
  const b = line[i]!;
  const span = marks[i]! - marks[i - 1]!;
  const t = span > 0 ? (s - marks[i - 1]!) / span : 0;
  out.x = a[0] + (b[0] - a[0]) * t;
  out.z = a[1] + (b[1] - a[1]) * t;
  const ya = rim ? RIM_LEG_HEIGHT[i - 1]! : 0;
  const yb = rim ? RIM_LEG_HEIGHT[i]! : 0;
  out.y = ya + (yb - ya) * t;
  out.heading = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return out;
}
