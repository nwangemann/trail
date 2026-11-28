import { damp } from './damp.ts';
import { CAMP, STREET, TELEGRAPH, type Vec3 } from './layout.ts';
import type { Space } from './route.ts';

/**
 * The cactus guide's manner: a slow sway, a wave of one arm when the visitor arrives home, and
 * a turn toward the place whose name the pointer is over in the dock. It never speaks.
 */
export const GUIDE = {
  /** Sway about the base: this far each way, radians, once in `swayPeriod` seconds. */
  sway: (1.5 * Math.PI) / 180,
  swayPeriod: 5,
  /** The wave: the arm lifts by `waveLift`, swings `waveSwing` each way `waves` times, in `waveSeconds`. */
  waveSeconds: 2.2,
  waveLift: 0.9,
  waveSwing: 0.35,
  waves: 3,
  /** How fast it turns to face a place, 1/s. */
  turnRate: 3.5,
} as const;

/** Where the home camera stands, near enough: the cactus faces it when nothing else calls. */
const VISITOR: Vec3 = [0, 0, 8];

/** The turn about +Y that faces the cactus (built facing +Z) toward a point on the ground. */
function yawToward(to: Vec3): number {
  return Math.atan2(to[0] - CAMP.cactus[0], to[2] - CAMP.cactus[2]);
}

/** Which way the cactus faces for a hovered dock item; `null` or home is the visitor. */
export function guideYaw(hovered: Space | null): number {
  switch (hovered) {
    case 'career':
      return yawToward([0, 0, STREET.z]);
    case 'projects':
      return yawToward(CAMP.fire);
    case 'contact':
      return yawToward(TELEGRAPH.position);
    default:
      return yawToward(VISITOR);
  }
}

export interface GuideState {
  time: number;
  /** Rotation about +Y, radians. */
  yaw: number;
  /** Seconds into the wave, or a negative number when it is not waving. */
  waving: number;
  /** Whether the visitor was home on the last step: the wave starts on arrival. */
  wasHome: boolean;
  started: boolean;
}

export function createGuide(): GuideState {
  return { time: 0, yaw: guideYaw(null), waving: -1, wasHome: false, started: false };
}

/**
 * Advances the guide by `dt` seconds. Arriving home (and opening the page there) starts a
 * wave. Under `still` (reduced motion) it does not sway or wave, and turns at once.
 */
export function stepGuide(
  state: GuideState,
  atHome: boolean,
  hovered: Space | null,
  dt: number,
  still = false,
): void {
  const target = guideYaw(hovered);
  if (still) {
    state.yaw = target;
    state.waving = -1;
    state.wasHome = atHome;
    state.started = true;
    return;
  }
  state.time += dt;
  // The short way round.
  const gap = Math.atan2(Math.sin(target - state.yaw), Math.cos(target - state.yaw));
  state.yaw = damp(state.yaw, state.yaw + gap, GUIDE.turnRate, dt);
  if (atHome && (!state.wasHome || !state.started)) state.waving = 0;
  else if (state.waving >= 0) state.waving += dt;
  if (state.waving > GUIDE.waveSeconds) state.waving = -1;
  state.wasHome = atHome;
  state.started = true;
}

/** The lean of the whole cactus about its base, radians. */
export function guideSway(state: GuideState): number {
  return GUIDE.sway * Math.sin((2 * Math.PI * state.time) / GUIDE.swayPeriod);
}

/**
 * The waving arm: how far it is lifted from rest and how far it swings sideways, radians.
 * Both are zero when it is not waving, and ease in and out at the ends of a wave.
 */
export function guideWave(state: GuideState): { lift: number; swing: number } {
  if (state.waving < 0) return REST;
  const t = state.waving / GUIDE.waveSeconds;
  const envelope = Math.sin(Math.PI * t) ** 0.6;
  WAVE.lift = GUIDE.waveLift * envelope;
  WAVE.swing = GUIDE.waveSwing * envelope * Math.sin(2 * Math.PI * GUIDE.waves * t);
  return WAVE;
}

const REST = { lift: 0, swing: 0 };
/** Reused, so a frame allocates nothing. */
const WAVE = { lift: 0, swing: 0 };
