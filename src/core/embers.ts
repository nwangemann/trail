import { seededRandom } from './sky.ts';

/**
 * The embers that rise from the campfire: a fixed set of sparks, each of which leaves the heart
 * of the fire, climbs with a slight drift, fades, and starts again. All state lives in typed
 * arrays made once, and a step writes into them in place, so a frame allocates nothing.
 * Positions are meters from the foot of the fire. Pure numbers.
 */

export interface EmberParams {
  count: number;
  /** An ember starts within this distance of the fire's axis, at this height. */
  spawnRadius: number;
  spawnHeight: number;
  /** Climbing speed, meters per second. */
  minRise: number;
  maxRise: number;
  /** The most it drifts sideways, meters per second, in each of x and z. */
  drift: number;
  /** Seconds from leaving the fire to gone. */
  minLife: number;
  maxLife: number;
}

export const EMBERS: Readonly<EmberParams> = {
  count: 40,
  spawnRadius: 0.25,
  spawnHeight: 0.4,
  minRise: 0.6,
  maxRise: 1.1,
  drift: 0.18,
  minLife: 1.5,
  maxLife: 3,
};

export interface Embers {
  readonly count: number;
  /** xyz per ember. */
  readonly positions: Float32Array;
  /** Brightness per ember, 0 to 1. */
  readonly fade: Float32Array;
  /** Meters per second, xyz per ember. */
  readonly velocities: Float32Array;
  /** Seconds since each ember left the fire, and how long it lasts. */
  readonly ages: Float32Array;
  readonly lives: Float32Array;
  /** The source of every random choice, so the same seed gives the same fire. */
  readonly random: () => number;
}

/**
 * Brightness over an ember's life, for `t` from 0 (leaving the fire) to 1 (gone): it appears
 * quickly, then dims steadily to nothing.
 */
export function emberFade(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  return Math.min(t / 0.08, 1) * (1 - t);
}

/** Sends ember `i` back to the heart of the fire with a new speed and life. */
function spawn(e: Embers, i: number, p: EmberParams): void {
  const r = p.spawnRadius * Math.sqrt(e.random());
  const bearing = 2 * Math.PI * e.random();
  e.positions[i * 3] = r * Math.cos(bearing);
  e.positions[i * 3 + 1] = p.spawnHeight;
  e.positions[i * 3 + 2] = r * Math.sin(bearing);
  e.velocities[i * 3] = p.drift * (2 * e.random() - 1);
  e.velocities[i * 3 + 1] = p.minRise + (p.maxRise - p.minRise) * e.random();
  e.velocities[i * 3 + 2] = p.drift * (2 * e.random() - 1);
  e.lives[i] = p.minLife + (p.maxLife - p.minLife) * e.random();
  e.ages[i] = 0;
  e.fade[i] = 0;
}

/** Moves ember `i` on by `dt` seconds along its straight path. */
function advance(e: Embers, i: number, dt: number): void {
  e.positions[i * 3] = e.positions[i * 3]! + e.velocities[i * 3]! * dt;
  e.positions[i * 3 + 1] = e.positions[i * 3 + 1]! + e.velocities[i * 3 + 1]! * dt;
  e.positions[i * 3 + 2] = e.positions[i * 3 + 2]! + e.velocities[i * 3 + 2]! * dt;
  e.ages[i] = e.ages[i]! + dt;
  e.fade[i] = emberFade(e.ages[i]! / e.lives[i]!);
}

/**
 * A fire already burning: every ember is somewhere along its climb, so they do not all leave
 * at once.
 */
export function createEmbers(p: EmberParams = EMBERS, seed = 1): Embers {
  const e: Embers = {
    count: p.count,
    positions: new Float32Array(p.count * 3),
    fade: new Float32Array(p.count),
    velocities: new Float32Array(p.count * 3),
    ages: new Float32Array(p.count),
    lives: new Float32Array(p.count),
    random: seededRandom(seed),
  };
  for (let i = 0; i < p.count; i++) {
    spawn(e, i, p);
    advance(e, i, e.random() * e.lives[i]!);
  }
  return e;
}

/** Moves every ember on by `dt` seconds; one that has burned out starts again from the fire. */
export function stepEmbers(e: Embers, dt: number, p: EmberParams = EMBERS): void {
  if (!(dt > 0)) return;
  for (let i = 0; i < e.count; i++) {
    if (e.ages[i]! + dt >= e.lives[i]!) spawn(e, i, p);
    else advance(e, i, dt);
  }
}
