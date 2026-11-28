import { describe, expect, it } from 'vitest';
import { CAREER } from '../content/resume.ts';
import { STAGES, heightScale, kitFor, type Kit } from './stages.ts';

describe('figure stages', () => {
  it('starts with only a book', () => {
    const kit = kitFor(0);
    expect(kit.book).toBe(true);
    expect(Object.values(kit).filter(Boolean)).toHaveLength(1);
  });

  it('only ever adds to the kit', () => {
    for (const stage of STAGES.slice(1)) {
      const before = kitFor((stage - 1) as (typeof STAGES)[number]);
      const now = kitFor(stage);
      let gained = 0;
      for (const key of Object.keys(now) as (keyof Kit)[]) {
        if (before[key]) expect(now[key], `${key} kept at stage ${stage}`).toBe(true);
        else if (now[key]) gained += 1;
      }
      expect(gained, `stage ${stage} adds something`).toBeGreaterThan(0);
    }
  });

  it('ends with everything: riding, with the lantern', () => {
    expect(Object.values(kitFor(6)).every(Boolean)).toBe(true);
  });

  it('gains the horse at stage 5 and rides it at stage 6', () => {
    expect(kitFor(4).horse).toBe(false);
    expect(kitFor(5)).toMatchObject({ horse: true, rides: false });
    expect(kitFor(6)).toMatchObject({ horse: true, rides: true });
  });

  it('stands taller at each stage, from 0.85 to full height', () => {
    expect(heightScale(0)).toBe(0.85);
    expect(heightScale(6)).toBe(1);
    for (const stage of STAGES.slice(1)) {
      expect(heightScale(stage)).toBeGreaterThanOrEqual(
        heightScale((stage - 1) as (typeof STAGES)[number]),
      );
    }
  });

  it('gives each career stop its own stage, in order', () => {
    expect(CAREER.map((s) => s.stage)).toEqual([...STAGES]);
  });
});
