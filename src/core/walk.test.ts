import { describe, expect, it } from 'vitest';
import { WALK, createWalk, isWalking, nearestStop, placeWalk, stepWalk } from './walk.ts';

const run = (state: ReturnType<typeof createWalk>, target: number, seconds: number) => {
  let top = 0;
  for (let i = 0; i < seconds * 60; i++) {
    stepWalk(state, target, 1 / 60);
    top = Math.max(top, Math.abs(state.velocity));
  }
  return top;
};

describe('the street walk', () => {
  it('starts at the target instead of walking in from the first stop', () => {
    const w = createWalk();
    stepWalk(w, 4, 1 / 60);
    expect(w.t).toBe(4);
    expect(isWalking(w)).toBe(false);
  });

  it('walks to the next stop, arrives exactly and stands still', () => {
    const w = createWalk();
    stepWalk(w, 2, 1 / 60);
    run(w, 3, 0.5);
    expect(w.t).toBeGreaterThan(2);
    expect(w.t).toBeLessThan(3);
    expect(isWalking(w)).toBe(true);
    run(w, 3, 4);
    expect(w.t).toBe(3);
    expect(w.velocity).toBe(0);
    expect(isWalking(w)).toBe(false);
  });

  it('never goes faster than its top speed, however far the trip', () => {
    const w = createWalk();
    stepWalk(w, 0, 1 / 60);
    const top = run(w, 6, 3);
    expect(top).toBeLessThanOrEqual(WALK.maxSpeed + 1e-9);
    expect(top).toBeGreaterThan(WALK.maxSpeed * 0.9);
    run(w, 6, 6);
    expect(w.t).toBe(6);
  });

  it('never overshoots, even on a long frame', () => {
    const w = createWalk();
    stepWalk(w, 0, 1 / 60);
    for (let i = 0; i < 40; i++) {
      stepWalk(w, 1, 0.1);
      expect(w.t).toBeLessThanOrEqual(1);
    }
    expect(w.t).toBe(1);
  });

  it('faces the way it walks, then turns back to the camp', () => {
    const w = createWalk();
    stepWalk(w, 3, 1 / 60);
    run(w, 5, 0.6);
    expect(w.heading).toBeGreaterThan(1.2);
    run(w, 5, 6);
    expect(w.heading).toBeCloseTo(0, 2);
    expect(w.side).toBe(1);
    run(w, 1, 0.6);
    expect(w.heading).toBeLessThan(-1.2);
    expect(w.side).toBe(-1);
    run(w, 1, 8);
    // Standing again, he remembers which way he came.
    expect(w.side).toBe(-1);
  });

  it('jumps when told to: reduced motion, or while out of sight', () => {
    const w = createWalk();
    stepWalk(w, 0, 1 / 60);
    run(w, 6, 0.3);
    stepWalk(w, 6, 1 / 60, true);
    expect(w).toMatchObject({ t: 6, velocity: 0, heading: 0, side: 1 });
  });

  it('names the nearest stop, for the kit worn on the way', () => {
    const w = createWalk();
    w.t = 2.4;
    expect(nearestStop(w, 7)).toBe(2);
    w.t = 2.6;
    expect(nearestStop(w, 7)).toBe(3);
    w.t = 9;
    expect(nearestStop(w, 7)).toBe(6);
  });

  it('can be stood at a stop, to walk on from where the rider handed over', () => {
    const w = createWalk();
    placeWalk(w, 6);
    expect(w).toMatchObject({ t: 6, velocity: 0, side: 1, placed: true });
    // The next step walks, it does not jump to the target.
    stepWalk(w, 3, 1 / 60);
    expect(w.t).toBeGreaterThan(5.9);
    run(w, 3, 8);
    expect(w.t).toBe(3);
  });
});
