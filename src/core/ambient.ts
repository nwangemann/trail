import { seededRandom } from './sky.ts';

/**
 * Small motion that makes the place feel alive: dust motes drifting in the firelight, a thin
 * wisp of smoke over the fire, and now and then a shooting star. Here as data and pure
 * functions of time; the scene draws them, and holds them still under reduced motion.
 */

export const MOTES = {
  count: 70,
  /** They drift within this distance of the fire, and up to this height, in metres. */
  radius: 5.5,
  height: 3.2,
  /** They rise this fast, metres per second, and wander this far sideways. */
  rise: 0.07,
  wander: 0.35,
  /** Size on screen, CSS pixels. */
  minSize: 1,
  maxSize: 2.4,
} as const;

export interface MoteField {
  /** xyz per mote: where it starts, relative to the fire. */
  positions: Float32Array;
  /** Where each is in its wander, radians, and how fast it goes (0.6 to 1.4). */
  phases: Float32Array;
  speeds: Float32Array;
  sizes: Float32Array;
}

/** Motes spread through a low cylinder round the fire. The same seed gives the same field. */
export function createMotes(count: number = MOTES.count, seed = 11): MoteField {
  const rand = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // Even over the disc: the square root keeps the middle from crowding.
    const r = MOTES.radius * Math.sqrt(rand());
    const bearing = 2 * Math.PI * rand();
    positions[i * 3] = r * Math.sin(bearing);
    positions[i * 3 + 1] = MOTES.height * rand();
    positions[i * 3 + 2] = r * Math.cos(bearing);
    phases[i] = 2 * Math.PI * rand();
    speeds[i] = 0.6 + 0.8 * rand();
    sizes[i] = MOTES.minSize + (MOTES.maxSize - MOTES.minSize) * rand() ** 2;
  }
  return { positions, phases, speeds, sizes };
}

/** The smoke: a thin ribbon rising from just above the flames. */
export const SMOKE = {
  /** Where it starts above the ground, how tall it is and how wide at the foot and the top. */
  base: 1.25,
  height: 4.2,
  footWidth: 0.16,
  topWidth: 0.9,
  /** How far its top sways, metres, and how fast the sway travels up it. */
  sway: 0.3,
  swayRate: 0.5,
  /** Its opacity at the foot; it thins to nothing at the top. */
  opacity: 0.16,
} as const;

export const SHOOTING = {
  /** One shooting star in this many seconds, lasting `seconds`. */
  every: 37,
  seconds: 0.9,
  /** The first one comes this long after the scene starts. */
  first: 9,
  /** The tail trails the head by this share of the path. */
  tail: 0.22,
} as const;

/** A path across the sky: bearing (degrees right of the sunset) and elevation, start and end. */
export interface StreakPath {
  from: readonly [bearingDeg: number, elevationDeg: number];
  to: readonly [bearingDeg: number, elevationDeg: number];
}

/** A handful of paths over the town, above the warm band, each falling a little as it goes. */
export const STREAK_PATHS: readonly StreakPath[] = [
  { from: [-34, 20], to: [-12, 14] },
  { from: [26, 19], to: [8, 13] },
  { from: [-8, 21], to: [16, 15] },
  { from: [40, 18], to: [22, 12.5] },
  { from: [-44, 17], to: [-24, 12] },
];

/**
 * Whether a shooting star is crossing at `time` seconds, and if so which path it takes and
 * how far along it is (0 to 1). `null` nearly all the time.
 */
export function shootingStar(time: number): { path: number; progress: number } | null {
  const since = time - SHOOTING.first;
  if (since < 0) return null;
  const into = since % SHOOTING.every;
  if (into >= SHOOTING.seconds) return null;
  const nth = Math.floor(since / SHOOTING.every);
  return { path: nth % STREAK_PATHS.length, progress: into / SHOOTING.seconds };
}

/** How bright the streak is at `progress`: it flares in quickly and fades out. */
export function streakBrightness(progress: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  return Math.min(1, progress / 0.15) * (1 - progress) ** 0.7;
}

/**
 * The direction from the viewer to a point of a path, as a unit vector written into `out`:
 * `along` is 0 at the start of the path and 1 at its end. The sunset is toward −Z.
 */
export function streakDirection(
  path: StreakPath,
  along: number,
  out: [number, number, number],
): [number, number, number] {
  const t = Math.min(1, Math.max(0, along));
  const bearing = ((path.from[0] + (path.to[0] - path.from[0]) * t) * Math.PI) / 180;
  const elevation = ((path.from[1] + (path.to[1] - path.from[1]) * t) * Math.PI) / 180;
  out[0] = Math.cos(elevation) * Math.sin(bearing);
  out[1] = Math.sin(elevation);
  out[2] = -Math.cos(elevation) * Math.cos(bearing);
  return out;
}
