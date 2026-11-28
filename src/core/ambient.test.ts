import { describe, expect, it } from 'vitest';
import {
  MOTES,
  SHOOTING,
  STREAK_PATHS,
  createMotes,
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
