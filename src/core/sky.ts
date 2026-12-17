import type { Vec3 } from './layout.ts';
import type { PaletteKey } from './palette.ts';

/**
 * The dusk sky as data: the gradient from the horizon up, the glow where the sun has just set,
 * and a seeded field of stars. The sky is drawn on a sphere that moves with the camera, so it
 * shows no parallax; the scene reads everything about it from here.
 */

/** Radius of the sky sphere, metres: beyond the furthest scenery, inside the camera's far plane. */
export const SKY_RADIUS = 300;

export interface SkyStop {
  /** Height of the view direction: 0 at the horizon, 1 straight up (the sine of the elevation). */
  h: number;
  colour: PaletteKey;
}

/**
 * The gradient, from the horizon up. Below the first stop and above the last the colour holds;
 * between two stops it eases from one to the next.
 */
export const SKY_STOPS: readonly SkyStop[] = [
  { h: 0, colour: 'skyHorizon' },
  { h: 0.06, colour: 'skyLow' },
  { h: 0.2, colour: 'skyMid' },
  { h: 0.45, colour: 'skyHigh' },
];

/** The glow of the sun, just below the horizon toward −Z. */
export const SUN = {
  colour: 'sun',
  /** Degrees above the horizon; negative, because the sun has set. */
  elevationDeg: -1,
  /** Angle across the glow, in degrees, to where it has all but faded. */
  widthDeg: 25,
  /** How far the glow spreads sideways for each degree it rises: it lies along the horizon. */
  spread: 2.4,
  /** Share of the sun's colour at the centre of the glow, 0 to 1. */
  strength: 0.85,
} as const satisfies Record<string, number | PaletteKey>;

/**
 * Golden hour, a little before the dusk above: the sun stands on the horizon as a disc, the
 * warm band reaches higher, long clouds are lit from beneath and the stars are fewer. The sky
 * is mixed between the two by one number (`skyAt`).
 */
export const GOLDEN = {
  /** Heights of the four gradient stops, in the order of `SKY_STOPS`. */
  stops: [0, 0.1, 0.3, 0.66],
  /** The sun's centre, degrees above the horizon, and the disc's radius in degrees. */
  elevationDeg: 0.9,
  discDeg: 3.1,
  /** The glow round it: wider and fuller than at dusk. */
  widthDeg: 38,
  strength: 1,
  /** Share of the stars' brightness that is left. */
  stars: 0.35,
  /** Clouds: the band of sky they lie in (as heights, 0 to 1) and how much of it they fill. */
  cloudFloor: 0.035,
  cloudCeiling: 0.5,
  cloudCover: 0.46,
} as const;

export interface SkyState {
  /** Heights of the gradient stops. */
  stops: number[];
  sunElevationDeg: number;
  sunWidthDeg: number;
  sunStrength: number;
  /** How much of the disc and the clouds shows, 0 to 1. */
  golden: number;
  stars: number;
}

export function createSkyState(): SkyState {
  return {
    stops: SKY_STOPS.map((s) => s.h),
    sunElevationDeg: SUN.elevationDeg,
    sunWidthDeg: SUN.widthDeg,
    sunStrength: SUN.strength,
    golden: 0,
    stars: 1,
  };
}

/** The sky `golden` of the way from dusk (0) to golden hour (1), written to `out`. */
export function skyAt(golden: number, out: SkyState): SkyState {
  const g = Math.min(1, Math.max(0, golden));
  const mix = (a: number, b: number) => a + (b - a) * g;
  for (let i = 0; i < SKY_STOPS.length; i++) out.stops[i] = mix(SKY_STOPS[i]!.h, GOLDEN.stops[i]!);
  out.sunElevationDeg = mix(SUN.elevationDeg, GOLDEN.elevationDeg);
  out.sunWidthDeg = mix(SUN.widthDeg, GOLDEN.widthDeg);
  out.sunStrength = mix(SUN.strength, GOLDEN.strength);
  out.golden = g;
  out.stars = mix(1, GOLDEN.stars);
  return out;
}

const RAD = Math.PI / 180;

/** Unit vector from the camera toward the sun. */
export function sunDirection(elevationDeg: number = SUN.elevationDeg): Vec3 {
  const e = elevationDeg * RAD;
  return [0, Math.sin(e), -Math.cos(e)];
}

/** The stars: where they may appear, how large they are drawn and how they twinkle. */
export const STARS = {
  colour: 'star',
  count: 300,
  /** No star below this elevation, degrees: the low sky is too bright for them. */
  minElevationDeg: 8,
  /** Stars reach full brightness at this elevation, degrees, rising from none at the minimum. */
  fullElevationDeg: 28,
  /** Drawn size, CSS pixels. */
  minSize: 1,
  maxSize: 2,
  /** Seconds for one slow twinkle, and how much brightness it takes away at most (0 to 1). */
  twinklePeriod: 5,
  twinkleDepth: 0.35,
} as const satisfies Record<string, number | PaletteKey>;

export interface Starfield {
  /** xyz per star, on the unit sphere. */
  positions: Float32Array;
  /** Drawn size per star, CSS pixels. */
  sizes: Float32Array;
  /** Where each star is in its twinkle, radians. */
  phases: Float32Array;
}

/** Small, fast, seedable PRNG (mulberry32): same seed, same sky. Returns values in [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `count` stars spread evenly over the part of the sky above `STARS.minElevationDeg`. Most are
 * small and a few are large. The same seed always gives the same sky.
 */
export function createStarfield(count: number = STARS.count, seed = 1): Starfield {
  const rand = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const floor = Math.sin(STARS.minElevationDeg * RAD);
  for (let i = 0; i < count; i++) {
    // Even over the cap: uniform in height and in bearing.
    const y = floor + (1 - floor) * rand();
    const bearing = 2 * Math.PI * rand();
    const r = Math.sqrt(1 - y * y);
    positions[i * 3] = r * Math.cos(bearing);
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = r * Math.sin(bearing);
    sizes[i] = STARS.minSize + (STARS.maxSize - STARS.minSize) * rand() ** 3;
    phases[i] = 2 * Math.PI * rand();
  }
  return { positions, sizes, phases };
}
