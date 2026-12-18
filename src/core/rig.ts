import { stepSpring, type Spring } from './damp.ts';
import type { Station } from './layout.ts';
import { REVEAL } from './reveal.ts';

/**
 * The camera rig's motion: six critically damped springs, three for where the camera is and
 * three for what it looks at, each following the current station (ADR 3). Springs, not timed
 * tweens, so a new destination mid-move bends the path smoothly. Pure state; the scene copies
 * the values onto the camera each frame.
 */
export interface Rig {
  position: [Spring, Spring, Spring];
  target: [Spring, Spring, Spring];
  /** False until the first station is applied: the first frame cuts, it does not travel. */
  placed: boolean;
  /**
   * Extra height to add to the camera this frame. A long move arcs upward in the middle, like
   * a crane shot, which also carries the camera over the wagons instead of through them.
   */
  lift: number;
  /** The station being travelled to, and how far away it was when the move began. */
  goal: Station | null;
  span: number;
}

/** Natural frequency of the springs, in 1/seconds. A move settles in a little over a second. */
export const RIG_OMEGA = 3.5;

/**
 * A far move, such as the descent from the rim into the camp and the way back up, is slower,
 * so the basin is crossed and not jumped: a move longer than `from` metres over the ground
 * slows evenly to `omega` at `to` metres and beyond, which is about three seconds.
 */
export const RIG_FAR = { from: 25, to: 60, omega: 2.1 } as const;

/** The springs' rate for a move that was `span` metres over the ground when it began. */
export function rigOmega(span: number): number {
  const t = Math.min(1, Math.max(0, (span - RIG_FAR.from) / (RIG_FAR.to - RIG_FAR.from)));
  return RIG_OMEGA + (RIG_FAR.omega - RIG_OMEGA) * t;
}

/**
 * Travelling with the rider (docs/world.md, "The rider's path"). While he rides, the camera
 * looks at him, a little above the saddle, and moves at a pace set by how long his ride takes,
 * so the two arrive together; over the last part of the ride its look goes over to the station.
 */
export const RIG_FOLLOW = {
  /** The spring's rate for a ride of `duration` seconds is this over the duration. */
  settle: 5.2,
  /** Never slower than this, 1/s, however long the ride. */
  slowest: 1.4,
  /** How high above the ground it looks at him. */
  height: 1.5,
  /**
   * The look starts to leave him at `release` of the way through the ride and is all the
   * station's by `released`, which leaves it time to settle there before he stops.
   */
  release: 0.3,
  released: 0.7,
  /** How briskly the look turns, to him and back, 1/s. */
  lookRate: 6,
} as const;

/** What the rig needs to travel with the rider: where he is and how his ride is going. */
export interface Follow {
  x: number;
  z: number;
  /** 0 at the start of the ride, 1 at its end. */
  progress: number;
  /** Seconds the whole ride takes. */
  duration: number;
}
/** Longest step fed to the springs, so a stalled frame does not fling the camera. */
export const RIG_MAX_DT = 0.1;
/** The arc's peak height is this share of the move's length, up to `RIG_MAX_LIFT` metres. */
export const RIG_LIFT_PER_METRE = 0.12;
export const RIG_MAX_LIFT = 3.5;

const spring = (): Spring => ({ value: 0, velocity: 0 });

export function createRig(): Rig {
  return {
    position: [spring(), spring(), spring()],
    target: [spring(), spring(), spring()],
    placed: false,
    lift: 0,
    goal: null,
    span: 0,
  };
}

/** Puts the camera at the station at once, at rest. */
export function snapRig(rig: Rig, station: Station): void {
  for (let i = 0; i < 3; i++) {
    const p = rig.position[i as 0 | 1 | 2];
    const t = rig.target[i as 0 | 1 | 2];
    p.value = station.position[i as 0 | 1 | 2];
    p.velocity = 0;
    t.value = station.target[i as 0 | 1 | 2];
    t.velocity = 0;
  }
  rig.placed = true;
  rig.lift = 0;
  rig.goal = station;
  rig.span = 0;
}

/**
 * Starts the camera for the reveal (`core/reveal.ts`): low and behind the station, looking up
 * past where the station looks, so the next steps bring it up and over to the station. "Behind"
 * is away from what the station looks at, over the ground. No arc is added to this move.
 */
export function crestRig(rig: Rig, station: Station): void {
  snapRig(rig, station);
  const dx = station.position[0] - station.target[0];
  const dz = station.position[2] - station.target[2];
  const length = Math.hypot(dx, dz) || 1;
  rig.position[0].value += (dx / length) * REVEAL.back;
  rig.position[1].value -= REVEAL.down;
  rig.position[2].value += (dz / length) * REVEAL.back;
  rig.target[1].value += REVEAL.lookUp * (length + REVEAL.back);
}

/** Distance over the ground from the camera to the station. */
function groundDistance(rig: Rig, station: Station): number {
  return Math.hypot(
    rig.position[0].value - station.position[0],
    rig.position[2].value - station.position[2],
  );
}

/**
 * Advances the rig toward the station by `dt` seconds. The first call, and every call with
 * `cut` set (reduced motion), goes straight there. With `follow` (the rider is on his way) it
 * keeps pace with him and looks at him. With `pace` the springs run at that rate whatever the
 * move, and 0 holds the camera where it is: the reveal's slow crest. Allocation-free.
 */
export function stepRig(
  rig: Rig,
  station: Station,
  dt: number,
  cut = false,
  follow: Follow | null = null,
  pace: number | null = null,
): void {
  if (!rig.placed || cut) {
    snapRig(rig, station);
    return;
  }
  if (pace === 0) return;
  if (station !== rig.goal) {
    rig.goal = station;
    rig.span = groundDistance(rig, station);
  }
  const step = Math.min(Math.max(dt, 0), RIG_MAX_DT);
  // With the rider: slower, by the length of his ride, and looking at him until he is nearly
  // there. `onHim` is how much of the look is his: all of it early on, none at the end.
  const omega = follow
    ? Math.max(RIG_FOLLOW.slowest, Math.min(RIG_OMEGA, RIG_FOLLOW.settle / follow.duration))
    : (pace ?? rigOmega(rig.span));
  const late = follow
    ? Math.min(
        1,
        Math.max(
          0,
          (follow.progress - RIG_FOLLOW.release) / (RIG_FOLLOW.released - RIG_FOLLOW.release),
        ),
      )
    : 1;
  const onHim = follow ? 1 - late * late * (3 - 2 * late) : 0;
  for (let i = 0; i < 3; i++) {
    const axis = i as 0 | 1 | 2;
    // Looking at him keeps the station's own sideways shift (its target is off its subject by
    // the room a panel takes), so he rides in the part of the window that is free.
    const shift = station.target[axis] - station.focus[axis];
    const his = follow
      ? axis === 0
        ? follow.x + shift
        : axis === 1
          ? RIG_FOLLOW.height
          : follow.z + shift
      : 0;
    const look = station.target[axis] + (his - station.target[axis]) * onHim;
    stepSpring(rig.position[axis], station.position[axis], omega, step);
    // The look turns to him briskly, whatever the pace of the move.
    stepSpring(rig.target[axis], look, follow ? RIG_FOLLOW.lookRate : omega, step);
  }
  // A parabola over the move: zero at both ends, highest halfway.
  const done =
    rig.span > 0.5 ? Math.min(1, Math.max(0, 1 - groundDistance(rig, station) / rig.span)) : 1;
  rig.lift = Math.min(rig.span * RIG_LIFT_PER_METRE, RIG_MAX_LIFT) * 4 * done * (1 - done);
}

/** True once the camera is within `epsilon` metres of the station and nearly still. */
export function rigSettled(rig: Rig, station: Station, epsilon = 0.01): boolean {
  for (let i = 0; i < 3; i++) {
    const axis = i as 0 | 1 | 2;
    const p = rig.position[axis];
    const t = rig.target[axis];
    if (Math.abs(p.value - station.position[axis]) > epsilon) return false;
    if (Math.abs(t.value - station.target[axis]) > epsilon) return false;
    if (Math.abs(p.velocity) > epsilon || Math.abs(t.velocity) > epsilon) return false;
  }
  return true;
}
