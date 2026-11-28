/**
 * The flicker of firelight: a brightness that wanders a little either side of 1. Two slow sine
 * waves give it a breathing rhythm and a little smooth noise keeps it from repeating. It is a
 * pure function of time, so the light, the flames and their glow can all read the same value,
 * and a test can check it.
 */

export interface FlickerParams {
  /** The two waves: cycles per second, and how far each moves the value. */
  slowHz: number;
  slowDepth: number;
  fastHz: number;
  fastDepth: number;
  /** The noise: new random levels per second, eased between, and how far it moves the value. */
  noiseHz: number;
  noiseDepth: number;
}

/** The depths add up to 0.15, so the value stays within 0.85 and 1.15. */
export const FLICKER: Readonly<FlickerParams> = {
  slowHz: 1.3,
  slowDepth: 0.06,
  fastHz: 3.7,
  fastDepth: 0.05,
  noiseHz: 9,
  noiseDepth: 0.04,
};

/** The least and most `flicker` can return with these parameters. */
export function flickerRange(p: FlickerParams = FLICKER): readonly [min: number, max: number] {
  const depth = p.slowDepth + p.fastDepth + p.noiseDepth;
  return [1 - depth, 1 + depth];
}

/** A fixed pseudo-random level in [−1, 1] for whole number `n`. */
function level(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

/** Smooth noise in [−1, 1]: random levels at whole numbers, eased from each to the next. */
function noise(x: number): number {
  const n = Math.floor(x);
  const f = x - n;
  const ease = f * f * (3 - 2 * f);
  return level(n) + (level(n + 1) - level(n)) * ease;
}

/**
 * The brightness of the fire at `seconds`, around 1. `phase` (radians) shifts the rhythm, so
 * each flame can move on its own while keeping the same character.
 */
export function flicker(seconds: number, phase = 0, p: FlickerParams = FLICKER): number {
  const turn = 2 * Math.PI * seconds;
  return (
    1 +
    p.slowDepth * Math.sin(turn * p.slowHz + phase) +
    p.fastDepth * Math.sin(turn * p.fastHz + phase * 1.7) +
    p.noiseDepth * noise(seconds * p.noiseHz + phase * 5.3)
  );
}
