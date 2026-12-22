import { damp } from './damp.ts';
import {
  MARKS,
  ON_FOOT,
  rideEnds,
  sampleTrail,
  type Mark,
  type RideEnds,
  type TrailPoint,
} from './trail.ts';

/**
 * A journey: today's rider going along the trail from where he is to a mark. Time decides
 * where he is, eased at both ends, so a move takes a known time whatever the frame rate; a new
 * mark part-way simply starts another journey from where he has got to. Pure state, stepped
 * once a frame; the scene draws it and the camera follows it (docs/world.md, "The rider's path").
 */
export const JOURNEY = {
  /** A ride takes `base` seconds plus a second for every `metersPerSecond`, within these limits. */
  base: 0.9,
  metersPerSecond: 14,
  shortest: 1.2,
  longest: 3.4,
  /**
   * He is never drawn riding faster than this on average, m/s. A trip that would need more
   * leaves out the middle: he sets off, fades, and is seen again on the last `arriveOver` meters.
   */
  topSpeed: 15,
  leaveFor: 0.6,
  leaveOver: 4,
  arriveOver: 4,
  arriveFor: 0.8,
  /** How fast he fades for a jump, mounts and gets down, and turns the horse, 1/s. */
  fadeRate: 9,
  mountRate: 6,
  turnRate: 6,
} as const;

/** The same limits with other numbers, for tests. */
export type JourneyLimits = { readonly [K in keyof typeof JOURNEY]: number };

export interface JourneyState {
  /** Meters along the trail. */
  at: number;
  /** The mark he is at or riding to. */
  mark: Mark;
  /** This ride: where it began and ends, how long it takes, and how far into it he is. */
  from: number;
  to: number;
  duration: number;
  elapsed: number;
  /** Whether this ride leaves out its middle, and whether it has made the jump yet. */
  jump: boolean;
  jumped: boolean;
  /** The way along the line he leaves and arrives (+1 or −1), and the way he is going now. */
  leave: number;
  arrive: number;
  way: number;
  /** The horse's heading, rotation about +Y. */
  heading: number;
  /** Meters per second along the trail, for the gait; 0 at rest. */
  speed: number;
  /** 1 in the saddle, 0 standing on his own feet, between while he mounts or gets down. */
  mount: number;
  /** 1 drawn, 0 not: it dips to 0 round a jump. */
  fade: number;
  /** False until the first step, which puts him at his mark without a ride. */
  placed: boolean;
}

export function createJourney(): JourneyState {
  return {
    at: 0,
    mark: 'fire',
    from: 0,
    to: 0,
    duration: 0,
    elapsed: 0,
    jump: false,
    jumped: false,
    leave: 1,
    arrive: 1,
    way: 1,
    heading: 0,
    speed: 0,
    mount: 0,
    fade: 1,
    placed: false,
  };
}

/** How long a ride of `distance` meters takes, in seconds; 0 for no distance. */
export function rideTime(distance: number, limits: JourneyLimits = JOURNEY): number {
  if (distance < 0.01) return 0;
  const time = limits.base + distance / limits.metersPerSecond;
  return Math.min(limits.longest, Math.max(limits.shortest, time));
}

/** Whether a ride of `distance` meters is too long to show whole. */
export function needsJump(distance: number, limits: JourneyLimits = JOURNEY): boolean {
  const time = rideTime(distance, limits);
  return time > 0 && distance / time > limits.topSpeed;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const scratch: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
const ends: RideEnds = { from: 0, to: 0, leave: 1, arrive: 1, apart: false };

/** Whether he is on the way (true) or at his mark (false). */
export function isRiding(state: JourneyState): boolean {
  return state.duration > 0 && state.elapsed < state.duration;
}

/**
 * Whether the horse is drawn. Where the place has no horse (`wanted` false: Projects) it is
 * still there for as long as he is on it: for the ride in and until he has got down. A rider
 * is never drawn in the saddle without it.
 */
export function horseDrawn(state: JourneyState, wanted: boolean): boolean {
  return wanted || isRiding(state) || state.mount > 0.02;
}

/** How far through the ride he is, 0 to 1; 1 at rest. */
export function rideProgress(state: JourneyState): number {
  return isRiding(state) ? state.elapsed / state.duration : 1;
}

function place(state: JourneyState, mark: Mark): void {
  state.at = MARKS[mark].at;
  state.mark = mark;
  state.from = state.at;
  state.to = state.at;
  state.duration = 0;
  state.elapsed = 0;
  state.jump = false;
  state.jumped = false;
  state.heading = MARKS[mark].facing;
  state.speed = 0;
  state.mount = ON_FOOT[mark] ? 0 : 1;
  state.fade = 1;
  state.placed = true;
}

/** Where along the trail a ride with a jump is at `elapsed` seconds, and whether it is past the gap. */
function jumpAt(state: JourneyState, limits: JourneyLimits): number {
  if (state.elapsed < limits.leaveFor + 1 / limits.fadeRate && !state.jumped) {
    state.way = state.leave;
    const gone = limits.leaveOver * smooth(clamp01(state.elapsed / limits.leaveFor));
    return state.from + state.leave * gone;
  }
  state.way = state.arrive;
  const left = clamp01((state.duration - state.elapsed) / limits.arriveFor);
  return state.to - state.arrive * limits.arriveOver * smooth(left);
}

/**
 * Advances the journey by `dt` seconds toward `mark`. The first step, and every step with
 * `cut` (reduced motion, a page just opened), puts him at the mark at once. Allocation-free.
 */
export function stepJourney(
  state: JourneyState,
  mark: Mark,
  dt: number,
  cut = false,
  limits: JourneyLimits = JOURNEY,
): void {
  if (!state.placed || cut) {
    place(state, mark);
    return;
  }
  if (mark !== state.mark) {
    // A new mark: a new ride from wherever he is, at rest or part-way.
    rideEnds(state.at, mark, ends);
    const distance = Math.abs(ends.to - ends.from);
    state.mark = mark;
    state.from = ends.from;
    state.to = ends.to;
    state.leave = ends.leave;
    state.arrive = ends.arrive;
    state.way = ends.leave;
    state.elapsed = 0;
    // To or from the rim is always too far to show whole.
    state.jump = ends.apart || needsJump(distance, limits);
    state.jumped = false;
    state.duration = state.jump
      ? limits.leaveFor + 2 / limits.fadeRate + limits.arriveFor
      : rideTime(distance, limits);
  }

  const before = state.at;
  if (isRiding(state)) {
    state.elapsed = Math.min(state.duration, state.elapsed + dt);
    if (state.jump) {
      // Out of sight between leaving and arriving; the jump happens while he is not drawn.
      const gone =
        state.elapsed > limits.leaveFor && state.elapsed < state.duration - limits.arriveFor;
      state.fade = damp(state.fade, gone ? 0 : 1, limits.fadeRate * 2, dt);
      if (gone && state.fade < 0.05) state.jumped = true;
      if (state.elapsed >= state.duration - limits.arriveFor) state.jumped = true;
      state.at = jumpAt(state, limits);
    } else {
      const t = state.elapsed / state.duration;
      state.at = state.from + (state.to - state.from) * smooth(t);
    }
    // The ride's end is the mark's own place (the fire has a second position, on the rim leg).
    if (!isRiding(state)) state.at = state.to = MARKS[state.mark].at;
  } else {
    state.at = state.to;
    state.fade = damp(state.fade, 1, limits.fadeRate, dt);
  }
  const moved = state.at - before;
  // A jump is not a speed: the gait sees only what is ridden.
  state.speed = dt > 0 && Math.abs(moved) < 3 ? Math.abs(moved) / dt : 0;

  // He faces the way he rides; at his mark the horse turns to stand as that place has it.
  let facing = MARKS[state.mark].facing;
  if (isRiding(state)) {
    sampleTrail(state.at, scratch);
    facing = state.way > 0 ? scratch.heading : scratch.heading + Math.PI;
  }
  const turn = Math.atan2(Math.sin(facing - state.heading), Math.cos(facing - state.heading));
  state.heading = damp(state.heading, state.heading + turn, limits.turnRate, dt);

  // In the saddle for the ride; down again only where that mark has him on foot.
  const mounted = isRiding(state) || !ON_FOOT[state.mark];
  state.mount = damp(state.mount, mounted ? 1 : 0, limits.mountRate, dt);
  if (Math.abs(state.mount - (mounted ? 1 : 0)) < 0.002) state.mount = mounted ? 1 : 0;
}
