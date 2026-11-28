import { describe, expect, it } from 'vitest';
import { EMBERS, createEmbers, emberFade, stepEmbers } from './embers.ts';

/** The highest an ember can climb before it is gone. */
const CEILING = EMBERS.spawnHeight + EMBERS.maxRise * EMBERS.maxLife;
const REACH = EMBERS.spawnRadius + EMBERS.drift * Math.SQRT2 * EMBERS.maxLife;

describe('emberFade', () => {
  it('is dark at both ends of a life and brightest just after the start', () => {
    expect(emberFade(0)).toBe(0);
    expect(emberFade(1)).toBe(0);
    expect(emberFade(-1)).toBe(0);
    expect(emberFade(2)).toBe(0);
    expect(emberFade(0.08)).toBeCloseTo(0.92, 10);
  });

  it('dims steadily after it appears, and stays within 0 and 1', () => {
    let last = emberFade(0.08);
    for (let t = 0.1; t < 1; t += 0.02) {
      const v = emberFade(t);
      expect(v).toBeLessThan(last);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      last = v;
    }
  });
});

describe('createEmbers', () => {
  it('makes the asked number, already spread along their climb', () => {
    const e = createEmbers();
    expect(e.count).toBe(40);
    expect(e.positions.length).toBe(120);
    const heights = Array.from({ length: e.count }, (_, i) => e.positions[i * 3 + 1]!);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1);
    expect(e.ages.filter((age) => age > 0.5).length).toBeGreaterThan(e.count / 2);
  });

  it('gives the same fire for the same seed, and another for another', () => {
    expect(createEmbers(EMBERS, 3).positions).toEqual(createEmbers(EMBERS, 3).positions);
    expect(createEmbers(EMBERS, 3).positions).not.toEqual(createEmbers(EMBERS, 4).positions);
  });
});

describe('stepEmbers', () => {
  it('keeps every ember above the fire, near it, and within its life, for a long burn', () => {
    const e = createEmbers();
    for (let frame = 0; frame < 60 * 30; frame++) {
      stepEmbers(e, 1 / 60);
      for (let i = 0; i < e.count; i++) {
        const x = e.positions[i * 3]!;
        const y = e.positions[i * 3 + 1]!;
        const z = e.positions[i * 3 + 2]!;
        expect(y).toBeGreaterThanOrEqual(EMBERS.spawnHeight - 1e-6);
        expect(y).toBeLessThanOrEqual(CEILING);
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(REACH);
        expect(e.ages[i]).toBeLessThan(e.lives[i]!);
        expect(e.lives[i]).toBeGreaterThanOrEqual(EMBERS.minLife);
        expect(e.lives[i]).toBeLessThanOrEqual(EMBERS.maxLife);
        expect(e.fade[i]).toBeGreaterThanOrEqual(0);
        expect(e.fade[i]).toBeLessThanOrEqual(1);
      }
    }
  });

  it('lifts an ember at its own speed until it burns out, then starts it again at the fire', () => {
    const e = createEmbers();
    const y0 = e.positions[1]!;
    const left = e.lives[0]! - e.ages[0]!;
    stepEmbers(e, left / 2);
    expect(e.positions[1]).toBeCloseTo(y0 + (e.velocities[1]! * left) / 2, 5);
    stepEmbers(e, left);
    expect(e.ages[0]).toBe(0);
    expect(e.fade[0]).toBe(0);
    expect(e.positions[1]).toBeCloseTo(EMBERS.spawnHeight, 6);
    expect(Math.hypot(e.positions[0]!, e.positions[2]!)).toBeLessThanOrEqual(EMBERS.spawnRadius);
  });

  it('climbs between the slowest and fastest speeds, with only a slight drift', () => {
    const e = createEmbers();
    for (let i = 0; i < e.count; i++) {
      expect(e.velocities[i * 3 + 1]).toBeGreaterThanOrEqual(EMBERS.minRise);
      expect(e.velocities[i * 3 + 1]).toBeLessThanOrEqual(EMBERS.maxRise);
      expect(Math.abs(e.velocities[i * 3]!)).toBeLessThanOrEqual(EMBERS.drift);
      expect(Math.abs(e.velocities[i * 3 + 2]!)).toBeLessThanOrEqual(EMBERS.drift);
    }
  });

  it('reuses its arrays, and holds still when no time passes', () => {
    const e = createEmbers();
    const { positions, fade } = e;
    const before = positions.slice();
    stepEmbers(e, 0);
    stepEmbers(e, -1);
    stepEmbers(e, Number.NaN);
    expect(e.positions).toEqual(before);
    stepEmbers(e, 0.5);
    expect(e.positions).toBe(positions);
    expect(e.fade).toBe(fade);
    expect(e.positions).not.toEqual(before);
  });

  it('keeps a steady share of embers alight', () => {
    const e = createEmbers();
    for (let frame = 0; frame < 600; frame++) {
      stepEmbers(e, 1 / 60);
      const lit = e.fade.filter((f) => f > 0.1).length;
      expect(lit).toBeGreaterThan(e.count * 0.6);
    }
  });
});
