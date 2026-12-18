import { describe, expect, it } from 'vitest';
import {
  BIRDS,
  FAR_SMOKE,
  MOTES,
  RIM_DUST,
  SMOKE,
  SHOOTING,
  STREAK_PATHS,
  createFlock,
  createMotes,
  createRimDust,
  flockProgress,
  flockShown,
  shootingStar,
  streakBrightness,
  streakDirection,
} from './ambient.ts';
import { STARS } from './sky.ts';

describe('dust motes', () => {
  it('fills the firelight round the fire, the same way every time', () => {
    const a = createMotes();
    const b = createMotes();
    expect(a.positions).toEqual(b.positions);
    expect(a.sizes).toHaveLength(MOTES.count);
    for (let i = 0; i < MOTES.count; i++) {
      const [x, y, z] = [a.positions[i * 3]!, a.positions[i * 3 + 1]!, a.positions[i * 3 + 2]!];
      expect(Math.hypot(x, z)).toBeLessThanOrEqual(MOTES.radius);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(MOTES.height);
      expect(a.sizes[i]).toBeGreaterThanOrEqual(MOTES.minSize);
      expect(a.sizes[i]).toBeLessThanOrEqual(MOTES.maxSize);
      expect(a.speeds[i]).toBeGreaterThanOrEqual(0.6);
      expect(a.speeds[i]).toBeLessThanOrEqual(1.4);
    }
  });

  it('gives a different field for a different seed', () => {
    expect(createMotes(10, 1).positions).not.toEqual(createMotes(10, 2).positions);
  });
});

describe('shooting stars', () => {
  it('are rare: one short streak per interval', () => {
    let showing = 0;
    const span = SHOOTING.first + SHOOTING.every * 5;
    for (let t = 0; t < span; t += 0.05) if (shootingStar(t)) showing += 1;
    expect((showing * 0.05) / span).toBeLessThan(0.03);
    expect(shootingStar(0)).toBeNull();
    expect(shootingStar(SHOOTING.first + 0.01)).not.toBeNull();
    expect(shootingStar(SHOOTING.first + SHOOTING.seconds + 0.01)).toBeNull();
  });

  it('cross from start to end, and take a different path each time', () => {
    const first = shootingStar(SHOOTING.first + SHOOTING.seconds / 2)!;
    expect(first.progress).toBeCloseTo(0.5);
    const second = shootingStar(SHOOTING.first + SHOOTING.every + 0.1)!;
    expect(second.path).not.toBe(first.path);
    for (let n = 0; n < 12; n++) {
      const star = shootingStar(SHOOTING.first + SHOOTING.every * n + 0.2)!;
      expect(STREAK_PATHS[star.path]).toBeDefined();
    }
  });

  it('flare in and fade out', () => {
    expect(streakBrightness(0)).toBe(0);
    expect(streakBrightness(1)).toBe(0);
    expect(streakBrightness(0.15)).toBeGreaterThan(0.8);
    expect(streakBrightness(0.9)).toBeLessThan(streakBrightness(0.4));
  });

  it('cross the sky over the town, among the stars and above the warm band', () => {
    const out: [number, number, number] = [0, 0, 0];
    for (const path of STREAK_PATHS) {
      for (const along of [0, 0.5, 1]) {
        const d = streakDirection(path, along, out);
        expect(Math.hypot(...d)).toBeCloseTo(1);
        // Toward the sunset (−Z), within the home view, and where stars show.
        expect(d[2]).toBeLessThan(-0.6);
        const elevation = (Math.asin(d[1]) * 180) / Math.PI;
        expect(elevation).toBeGreaterThan(STARS.minElevationDeg);
        expect(elevation).toBeLessThan(22);
      }
      // Falling as it goes.
      expect(path.to[1]).toBeLessThan(path.from[1]);
    }
  });

  it('writes the direction into the array it is given', () => {
    const out: [number, number, number] = [0, 0, 0];
    expect(streakDirection(STREAK_PATHS[0]!, 0.3, out)).toBe(out);
  });
});

describe('the flock', () => {
  it('is a loose V behind its leader, the same every time', () => {
    const a = createFlock();
    expect(createFlock().offsets).toEqual(a.offsets);
    expect(a.phases).toHaveLength(BIRDS.count);
    expect(Math.hypot(a.offsets[0]!, a.offsets[1]!, a.offsets[2]!)).toBe(0);
    for (let i = 1; i < BIRDS.count; i++) {
      // Every other bird is behind the leader, and none is on top of another.
      expect(a.offsets[i * 3]).toBeLessThan(0);
      for (let j = 0; j < i; j++) {
        const apart = Math.hypot(
          a.offsets[i * 3]! - a.offsets[j * 3]!,
          a.offsets[i * 3 + 1]! - a.offsets[j * 3 + 1]!,
        );
        expect(apart).toBeGreaterThan(BIRDS.span * 0.6);
      }
      expect(a.speeds[i]).toBeGreaterThanOrEqual(0.85);
      expect(a.speeds[i]).toBeLessThanOrEqual(1.15);
    }
  });

  it('is part-way across at time 0, so a still picture has it', () => {
    const still = flockProgress(0);
    expect(still).toBeCloseTo(BIRDS.lead, 10);
    expect(flockShown(still!)).toBe(1);
  });

  it('crosses, is gone for a while, and comes again', () => {
    const start = BIRDS.every - BIRDS.lead * BIRDS.crossing;
    expect(flockProgress(start)).toBeCloseTo(0, 6);
    expect(flockProgress(start + BIRDS.crossing / 2)).toBeCloseTo(0.5, 6);
    expect(flockProgress(start - 1)).toBeNull();
    expect(flockProgress(start + BIRDS.every)).toBeCloseTo(0, 6);
    let last = -1;
    for (let t = start; t < start + BIRDS.crossing; t += 1) {
      const p = flockProgress(t)!;
      expect(p).toBeGreaterThan(last);
      last = p;
    }
  });

  it('comes out of the haze and goes back into it', () => {
    expect(flockShown(0)).toBe(0);
    expect(flockShown(1)).toBe(0);
    expect(flockShown(0.06)).toBeCloseTo(0.5, 6);
    expect(flockShown(0.5)).toBe(1);
    expect(flockShown(0.94)).toBeCloseTo(0.5, 6);
  });

  it('flies above the sun and the name, left to right, rising a little', () => {
    const from: [number, number, number] = [0, 0, 0];
    const to: [number, number, number] = [0, 0, 0];
    streakDirection(BIRDS.path, 0, from);
    streakDirection(BIRDS.path, 1, to);
    expect(from[0]).toBeLessThan(0);
    expect(to[0]).toBeGreaterThan(0);
    expect(to[1]).toBeGreaterThan(from[1]);
    // Toward the sunset, and above the top of the name (under 4° from the rim).
    expect(from[2]).toBeLessThan(0);
    expect(BIRDS.path.from[1]).toBeGreaterThan(4.5);
    expect(BIRDS.path.to[1]).toBeLessThan(12);
  });
});

describe('dust off the rim', () => {
  it('fills its box, the same way every time', () => {
    const a = createRimDust();
    expect(createRimDust().positions).toEqual(a.positions);
    expect(a.sizes).toHaveLength(RIM_DUST.count);
    for (let i = 0; i < RIM_DUST.count; i++) {
      expect(a.positions[i * 3]).toBeGreaterThanOrEqual(0);
      expect(a.positions[i * 3]).toBeLessThan(RIM_DUST.span);
      expect(a.positions[i * 3 + 1]).toBeGreaterThanOrEqual(0);
      expect(a.positions[i * 3 + 1]).toBeLessThanOrEqual(RIM_DUST.height);
      expect(Math.abs(a.positions[i * 3 + 2]!)).toBeLessThanOrEqual(RIM_DUST.depth / 2);
      expect(a.sizes[i]).toBeGreaterThanOrEqual(RIM_DUST.minSize);
      expect(a.sizes[i]).toBeLessThanOrEqual(RIM_DUST.maxSize);
    }
  });
});

describe('the smoke seen from afar', () => {
  it('starts in the wisp over the fire and stands far taller', () => {
    expect(FAR_SMOKE.base).toBeGreaterThan(SMOKE.base);
    expect(FAR_SMOKE.base).toBeLessThan(SMOKE.base + SMOKE.height);
    expect(FAR_SMOKE.height).toBeGreaterThan(SMOKE.height * 5);
    expect(FAR_SMOKE.lean).toBeLessThan(FAR_SMOKE.height / 2);
  });
});
