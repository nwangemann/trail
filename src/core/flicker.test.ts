import { describe, expect, it } from 'vitest';
import { FLICKER, flicker, flickerRange } from './flicker.ts';

/** Samples at 120 a second for `seconds`. */
const samples = (seconds: number, phase = 0) =>
  Array.from({ length: seconds * 120 }, (_, i) => flicker(i / 120, phase));

describe('flicker', () => {
  it('stays within 0.85 and 1.15', () => {
    const [min, max] = flickerRange();
    expect(min).toBeCloseTo(0.85, 10);
    expect(max).toBeCloseTo(1.15, 10);
    for (const phase of [0, 1, 2.5, 4]) {
      for (const v of samples(60, phase)) {
        expect(v).toBeGreaterThanOrEqual(min);
        expect(v).toBeLessThanOrEqual(max);
      }
    }
  });

  it('wanders either side of 1, and uses most of its range', () => {
    const values = samples(120);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(mean).toBeCloseTo(1, 2);
    expect(Math.min(...values)).toBeLessThan(0.9);
    expect(Math.max(...values)).toBeGreaterThan(1.1);
  });

  it('moves smoothly: no jump between frames', () => {
    const values = samples(30);
    for (let i = 1; i < values.length; i++) {
      expect(Math.abs(values[i]! - values[i - 1]!)).toBeLessThan(0.03);
    }
  });

  it('is the same every time for the same moment', () => {
    expect(flicker(12.345, 0.7)).toBe(flicker(12.345, 0.7));
  });

  it('does not repeat from one second to the next', () => {
    const a = samples(1);
    const b = Array.from({ length: 120 }, (_, i) => flicker(1 + i / 120));
    const apart = a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
    expect(apart).toBeGreaterThan(0.01);
  });

  it('gives each phase its own rhythm', () => {
    const a = samples(10, 0);
    const b = samples(10, 2);
    const apart = a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
    expect(apart).toBeGreaterThan(0.02);
  });

  it('holds still with no depth', () => {
    const still = { ...FLICKER, slowDepth: 0, fastDepth: 0, noiseDepth: 0 };
    expect(flicker(3.3, 1, still)).toBe(1);
    expect(flickerRange(still)).toEqual([1, 1]);
  });
});
