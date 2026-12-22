import { stepSpring, type Spring } from './damp.ts';
import type { Vec3 } from './layout.ts';

/**
 * Look-around: a mouse drag turns the view a little, and it eases back to the station on
 * release. Only where the camera looks changes, never where it stands, and never the route.
 * Pure state and math; the camera rig feeds it pointer positions and applies the offset.
 */

export interface LookParams {
  /** Furthest turn left or right, and up or down, in degrees. */
  maxYawDeg: number;
  maxPitchDeg: number;
  /** Degrees of turn per pixel dragged. */
  degPerPx: number;
  /** A press that moves further than this is a drag, not a click. */
  clickSlopPx: number;
  /** Natural frequency of the springs, 1/seconds: quick to follow, an easy return. */
  omega: number;
}

export const LOOK: Readonly<LookParams> = {
  maxYawDeg: 12,
  maxPitchDeg: 6,
  degPerPx: 0.08,
  clickSlopPx: 6,
  omega: 8,
};

export interface LookState {
  /** Current offsets in radians: positive yaw turns left, positive pitch looks up. */
  yaw: Spring;
  pitch: Spring;
  /** Where the offsets are heading: the drag while held, zero after release. */
  yawGoal: number;
  pitchGoal: number;
  /** The press being dragged, or null. */
  from: { x: number; y: number } | null;
  /** Whether the current press has moved far enough to be a drag. */
  dragged: boolean;
}

export function createLook(): LookState {
  return {
    yaw: { value: 0, velocity: 0 },
    pitch: { value: 0, velocity: 0 },
    yawGoal: 0,
    pitchGoal: 0,
    from: null,
    dragged: false,
  };
}

const RAD = Math.PI / 180;
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

export function lookStart(s: LookState, x: number, y: number): void {
  s.from = { x, y };
  s.dragged = false;
}

/**
 * The pointer moved to (`x`, `y`). The scene follows the pointer, as if held: dragging right
 * turns the view left, dragging down looks up. Nothing turns until the press is a drag.
 */
export function lookMove(s: LookState, x: number, y: number, p: LookParams = LOOK): void {
  if (!s.from) return;
  const dx = x - s.from.x;
  const dy = y - s.from.y;
  if (!s.dragged && Math.hypot(dx, dy) <= p.clickSlopPx) return;
  s.dragged = true;
  s.yawGoal = clamp(dx * p.degPerPx, p.maxYawDeg) * RAD;
  s.pitchGoal = clamp(dy * p.degPerPx, p.maxPitchDeg) * RAD;
}

/** The press ended; the view eases back. Returns whether it was a drag (so not a click). */
export function lookEnd(s: LookState): boolean {
  const wasDrag = s.dragged;
  s.from = null;
  s.dragged = false;
  s.yawGoal = 0;
  s.pitchGoal = 0;
  return wasDrag;
}

/** Advances the offsets by `dt` seconds; `cut` (reduced motion) jumps to where they are going. */
export function stepLook(s: LookState, dt: number, cut = false, p: LookParams = LOOK): void {
  if (cut) {
    s.yaw.value = s.yawGoal;
    s.pitch.value = s.pitchGoal;
    s.yaw.velocity = 0;
    s.pitch.velocity = 0;
    return;
  }
  stepSpring(s.yaw, s.yawGoal, p.omega, dt);
  stepSpring(s.pitch, s.pitchGoal, p.omega, dt);
}

/** Keeps a turned view from tipping over the top or bottom. */
const MAX_ELEVATION = 85 * RAD;

/**
 * Where the camera at `from` looks when its view of `target` is turned by `yaw` and `pitch`
 * (radians), written into `out` so the frame loop allocates nothing. The distance to the
 * target is kept.
 */
export function lookTarget(
  from: Vec3,
  target: Vec3,
  yaw: number,
  pitch: number,
  out: [number, number, number],
): [number, number, number] {
  const x = target[0] - from[0];
  const y = target[1] - from[1];
  const z = target[2] - from[2];
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  // Turn about the vertical axis: a positive yaw turns left (counterclockwise from above).
  const rx = x * cos + z * sin;
  const rz = -x * sin + z * cos;
  const flat = Math.hypot(rx, rz);
  const length = Math.hypot(flat, y);
  const elevation = Math.max(-MAX_ELEVATION, Math.min(MAX_ELEVATION, Math.atan2(y, flat) + pitch));
  const scale = flat > 1e-9 ? (Math.cos(elevation) * length) / flat : 0;
  out[0] = from[0] + rx * scale;
  out[1] = from[1] + Math.sin(elevation) * length;
  out[2] = from[2] + rz * scale;
  return out;
}
