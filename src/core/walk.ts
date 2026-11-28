import { damp } from './damp.ts';

/**
 * The street figure's walk. His place on the street is `t`, measured in stops (0 is the first
 * stop; `layout.stopX` turns it into a place on the walk line). Each frame he heads for the current
 * stop at a walking pace, capped so a long trip is brisk and never a blur, turns to face the
 * way he is going, and turns back to the camp when he arrives.
 */
export const WALK = {
  /** How eagerly he closes the remaining distance: speed per stop of distance, 1/s. */
  approach: 2.4,
  /** Top speed, in stops per second (6 m apart: 1.1 is a jog). */
  maxSpeed: 1.1,
  /** How fast his speed follows what he wants, 1/s. */
  accelRate: 6,
  /** How fast he turns, 1/s. */
  turnRate: 7,
  /** Closer than this (stops) and slower than this (stops/s), he has arrived. */
  arriveDistance: 0.004,
  arriveSpeed: 0.02,
} as const;

export interface WalkState {
  /** Place on the street, in stops. */
  t: number;
  /** Stops per second, signed: positive toward later stops (+X). */
  velocity: number;
  /** Rotation about +Y, radians: 0 faces the camp (+Z), +π/2 faces later stops (+X). */
  heading: number;
  /** The way he last walked: 1 toward later stops (+X), −1 toward earlier ones. */
  side: 1 | -1;
  /** False until the first step, which starts him at his target instead of walking there. */
  placed: boolean;
}

export function createWalk(): WalkState {
  return { t: 0, velocity: 0, heading: 0, side: 1, placed: false };
}

/**
 * Advances the walk by `dt` seconds toward stop `target`. With `jump` (reduced motion, or the
 * figure is out of sight) he is simply put there.
 */
export function stepWalk(state: WalkState, target: number, dt: number, jump = false): void {
  if (jump || !state.placed) {
    state.t = target;
    state.velocity = 0;
    state.heading = jump ? 0 : state.heading;
    if (jump) state.side = 1;
    state.placed = true;
    return;
  }
  const gap = target - state.t;
  const wanted = Math.max(-WALK.maxSpeed, Math.min(WALK.maxSpeed, gap * WALK.approach));
  state.velocity = damp(state.velocity, wanted, WALK.accelRate, dt);
  const step = state.velocity * dt;
  if (step * gap <= 0 && gap === 0) {
    // On the mark already: whatever speed is left is dropped, not carried past it.
    state.velocity = 0;
  } else if (step * gap > 0 && Math.abs(step) >= Math.abs(gap)) {
    // Never past the target: he stops on the mark.
    state.t = target;
  } else {
    state.t += step;
  }
  if (
    Math.abs(target - state.t) < WALK.arriveDistance &&
    Math.abs(state.velocity) < WALK.arriveSpeed
  ) {
    state.t = target;
    state.velocity = 0;
  }
  if (isWalking(state)) state.side = state.velocity > 0 ? 1 : -1;
  const facing = isWalking(state) ? (Math.sign(state.velocity) * Math.PI) / 2 : 0;
  state.heading = damp(state.heading, facing, WALK.turnRate, dt);
}

/**
 * Stands him at stop `t`, at rest, facing the way he rides: where the rider handed over to
 * him. The next steps walk him on from there.
 */
export function placeWalk(state: WalkState, t: number): void {
  state.t = t;
  state.velocity = 0;
  state.heading = Math.PI / 2;
  state.side = 1;
  state.placed = true;
}

/** Whether he is on the move (the gait walks) or standing (it breathes). */
export function isWalking(state: WalkState): boolean {
  return Math.abs(state.velocity) > 0.05;
}

/** The stop he is at or nearest to: its stage is the kit he wears on the way. */
export function nearestStop(state: WalkState, count: number): number {
  return Math.min(Math.max(Math.round(state.t), 0), Math.max(count - 1, 0));
}
