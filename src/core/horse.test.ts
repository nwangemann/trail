import { describe, expect, it } from 'vitest';
import { HORSE, headDip, headNod, legSwing, tailSwing, type Leg } from './horse.ts';

describe('the horse at rest', () => {
  it('holds its head up most of the time and dips it once per interval', () => {
    let down = 0;
    let deepest = 0;
    const steps = 800;
    for (let i = 0; i < steps; i++) {
      const dip = headDip((i / steps) * HORSE.dipEvery);
      expect(dip).toBeGreaterThanOrEqual(0);
      if (dip > 0.01) down += 1;
      deepest = Math.max(deepest, dip);
    }
    expect(deepest).toBeCloseTo(HORSE.dipAngle, 2);
    expect(down / steps).toBeLessThan(0.25);
    expect(headDip(3)).toBe(0);
    expect(headDip(HORSE.dipEvery + 0.9)).toBeCloseTo(headDip(0.9));
  });

  it('starts and ends a dip gently', () => {
    expect(headDip(0)).toBe(0);
    expect(headDip(0.02)).toBeLessThan(0.001);
    expect(headDip(HORSE.dipSeconds)).toBeCloseTo(0);
  });

  it('keeps the tail within its sway and flick', () => {
    for (let t = 0; t < 30; t += 0.05) {
      expect(Math.abs(tailSwing(t))).toBeLessThanOrEqual(HORSE.tailSway + HORSE.tailFlick + 1e-9);
    }
    expect(tailSwing(HORSE.flickSeconds / 2)).toBeGreaterThan(HORSE.tailFlick * 0.9);
  });
});

describe('the horse walking', () => {
  const legs: Leg[] = [0, 1, 2, 3];

  it('stands still when not walking', () => {
    for (const leg of legs) expect(legSwing(leg, 0.3, 0)).toBeCloseTo(0);
    expect(headNod(0.3, 0)).toBeCloseTo(0);
  });

  it('moves diagonal pairs together and the other pair against them', () => {
    for (const phase of [0.1, 0.25, 0.6]) {
      expect(legSwing(0, phase, 1)).toBeCloseTo(legSwing(3, phase, 1));
      expect(legSwing(1, phase, 1)).toBeCloseTo(legSwing(2, phase, 1));
      expect(legSwing(0, phase, 1)).toBeCloseTo(-legSwing(1, phase, 1));
    }
  });

  it('swings no further than its limit, and less at a slow walk', () => {
    expect(legSwing(0, 0.25, 1)).toBeCloseTo(HORSE.legSwing);
    expect(Math.abs(legSwing(0, 0.25, 0.5))).toBeCloseTo(HORSE.legSwing / 2);
  });

  it('nods twice per walk cycle', () => {
    expect(headNod(0.125, 1)).toBeCloseTo(HORSE.nod);
    expect(headNod(0.625, 1)).toBeCloseTo(HORSE.nod);
  });
});
