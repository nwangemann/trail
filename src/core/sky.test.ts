import { describe, expect, it } from 'vitest';
import { PALETTE } from './palette.ts';
import {
  GOLDEN,
  SKY_RADIUS,
  SKY_STOPS,
  STARS,
  SUN,
  createSkyState,
  createStarfield,
  skyAt,
  sunDirection,
} from './sky.ts';

describe('the sky gradient', () => {
  it('starts at the horizon and rises', () => {
    expect(SKY_STOPS[0]?.h).toBe(0);
    for (let i = 1; i < SKY_STOPS.length; i++) {
      expect(SKY_STOPS[i]!.h).toBeGreaterThan(SKY_STOPS[i - 1]!.h);
    }
    expect(SKY_STOPS.at(-1)!.h).toBeLessThanOrEqual(1);
  });

  it('runs through the four sky colours of the palette, warm at the horizon', () => {
    expect(SKY_STOPS.map((s) => s.colour)).toEqual(['skyHorizon', 'skyLow', 'skyMid', 'skyHigh']);
    for (const stop of SKY_STOPS) expect(PALETTE[stop.colour]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('is a sphere beyond the far mesas (130 m)', () => {
    expect(SKY_RADIUS).toBeGreaterThan(130);
  });
});

describe('the sun', () => {
  it('has set toward −Z, just below the horizon', () => {
    const [x, y, z] = sunDirection();
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 10);
    expect(x).toBe(0);
    expect(z).toBeLessThan(-0.99);
    expect(y).toBeLessThan(0);
    expect(Math.asin(y) * (180 / Math.PI)).toBeCloseTo(SUN.elevationDeg, 10);
  });

  it('rises with its elevation', () => {
    expect(sunDirection(10)[1]).toBeGreaterThan(sunDirection(0)[1]);
    expect(sunDirection(90)[1]).toBeCloseTo(1, 10);
  });
});

describe('the stars', () => {
  const field = createStarfield();

  it('makes the asked number of stars', () => {
    expect(field.positions.length).toBe(STARS.count * 3);
    expect(field.sizes.length).toBe(STARS.count);
    expect(field.phases.length).toBe(STARS.count);
    expect(createStarfield(12).sizes.length).toBe(12);
  });

  it('puts every star on the unit sphere, above the bright low sky', () => {
    const floor = Math.sin((STARS.minElevationDeg * Math.PI) / 180);
    for (let i = 0; i < STARS.count; i++) {
      const x = field.positions[i * 3]!;
      const y = field.positions[i * 3 + 1]!;
      const z = field.positions[i * 3 + 2]!;
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5);
      expect(y).toBeGreaterThanOrEqual(floor - 1e-6);
    }
  });

  it('spreads them all round the sky, not to one side', () => {
    let front = 0;
    let right = 0;
    for (let i = 0; i < STARS.count; i++) {
      if (field.positions[i * 3 + 2]! < 0) front++;
      if (field.positions[i * 3]! > 0) right++;
    }
    expect(front).toBeGreaterThan(STARS.count * 0.4);
    expect(front).toBeLessThan(STARS.count * 0.6);
    expect(right).toBeGreaterThan(STARS.count * 0.4);
    expect(right).toBeLessThan(STARS.count * 0.6);
  });

  it('keeps sizes and phases in range', () => {
    for (let i = 0; i < STARS.count; i++) {
      expect(field.sizes[i]).toBeGreaterThanOrEqual(STARS.minSize);
      expect(field.sizes[i]).toBeLessThanOrEqual(STARS.maxSize);
      expect(field.phases[i]).toBeGreaterThanOrEqual(0);
      expect(field.phases[i]).toBeLessThan(2 * Math.PI + 1e-6);
    }
  });

  it('gives the same sky for the same seed, and another for another', () => {
    expect(createStarfield(50, 7)).toEqual(createStarfield(50, 7));
    expect(createStarfield(50, 7).positions).not.toEqual(createStarfield(50, 8).positions);
  });
});

describe('golden hour', () => {
  it("is today's dusk at 0, exactly", () => {
    const sky = skyAt(0, createSkyState());
    expect(sky.stops).toEqual(SKY_STOPS.map((s) => s.h));
    expect(sky.sunElevationDeg).toBe(SUN.elevationDeg);
    expect(sky.sunWidthDeg).toBe(SUN.widthDeg);
    expect(sky.sunStrength).toBe(SUN.strength);
    expect(sky.golden).toBe(0);
    expect(sky.stars).toBe(1);
  });

  it('lifts the sun onto the horizon and the warm band higher at 1, and moves evenly between', () => {
    const sky = skyAt(1, createSkyState());
    expect(sky.sunElevationDeg).toBeGreaterThan(0);
    expect(sky.sunElevationDeg).toBeLessThan(GOLDEN.discDeg);
    for (let i = 1; i < sky.stops.length; i++) {
      expect(sky.stops[i]!).toBeGreaterThan(sky.stops[i - 1]!);
      expect(sky.stops[i]!).toBeGreaterThan(SKY_STOPS[i]!.h);
    }
    const half = skyAt(0.5, createSkyState());
    expect(half.sunElevationDeg).toBeCloseTo((SUN.elevationDeg + GOLDEN.elevationDeg) / 2, 10);
    expect(skyAt(7, createSkyState()).golden).toBe(1);
  });
});
