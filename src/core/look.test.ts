import { describe, expect, it } from 'vitest';
import type { Vec3 } from './layout.ts';
import { LOOK, createLook, lookEnd, lookMove, lookStart, lookTarget, stepLook } from './look.ts';

const DEG = 180 / Math.PI;

/** Runs the springs for `seconds` at 60 fps. */
function run(s: ReturnType<typeof createLook>, seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 60) stepLook(s, 1 / 60);
}

describe('drag', () => {
  it('does not turn for a press that stays within the click slop', () => {
    const s = createLook();
    lookStart(s, 100, 100);
    lookMove(s, 104, 103);
    expect(s.yawGoal).toBe(0);
    expect(lookEnd(s)).toBe(false);
  });

  it('turns once the press becomes a drag, and reports a drag on release', () => {
    const s = createLook();
    lookStart(s, 100, 100);
    lookMove(s, 150, 100);
    expect(s.yawGoal * DEG).toBeCloseTo(50 * LOOK.degPerPx);
    // Back inside the slop it is still a drag.
    lookMove(s, 102, 100);
    expect(lookEnd(s)).toBe(true);
  });

  it('clamps to ±12° of yaw and ±6° of pitch', () => {
    const s = createLook();
    lookStart(s, 0, 0);
    lookMove(s, 5000, -5000);
    expect(s.yawGoal * DEG).toBeCloseTo(LOOK.maxYawDeg);
    expect(s.pitchGoal * DEG).toBeCloseTo(-LOOK.maxPitchDeg);
    lookMove(s, -5000, 5000);
    expect(s.yawGoal * DEG).toBeCloseTo(-LOOK.maxYawDeg);
    expect(s.pitchGoal * DEG).toBeCloseTo(LOOK.maxPitchDeg);
  });

  it('follows the drag, then springs back to zero after release', () => {
    const s = createLook();
    lookStart(s, 0, 0);
    lookMove(s, 100, 40);
    run(s, 1);
    expect(s.yaw.value).toBeCloseTo(s.yawGoal, 3);
    lookEnd(s);
    run(s, 1.5);
    expect(Math.abs(s.yaw.value)).toBeLessThan(1e-3);
    expect(Math.abs(s.pitch.value)).toBeLessThan(1e-3);
  });

  it('ignores moves with no press', () => {
    const s = createLook();
    lookMove(s, 500, 500);
    expect(s.yawGoal).toBe(0);
  });

  it('cuts straight to the goal under reduced motion', () => {
    const s = createLook();
    lookStart(s, 0, 0);
    lookMove(s, 100, 0);
    stepLook(s, 1 / 60, true);
    expect(s.yaw.value).toBe(s.yawGoal);
  });
});

describe('lookTarget', () => {
  const from: Vec3 = [0, 2, 10];
  const target: Vec3 = [0, 1, 0];
  const out: [number, number, number] = [0, 0, 0];
  const distance = (p: readonly number[]) =>
    Math.hypot(p[0]! - from[0], p[1]! - from[1], p[2]! - from[2]);

  it('returns the target itself with no offset', () => {
    const r = lookTarget(from, target, 0, 0, out);
    expect(r[0]).toBeCloseTo(0);
    expect(r[1]).toBeCloseTo(1);
    expect(r[2]).toBeCloseTo(0);
  });

  it('turns left for a positive yaw and keeps the distance', () => {
    const r = lookTarget(from, target, 10 / DEG, 0, out);
    // Looking toward −Z, left is −X.
    expect(r[0]).toBeLessThan(0);
    expect(r[1]).toBeCloseTo(1);
    expect(distance(r)).toBeCloseTo(distance(target));
  });

  it('looks up for a positive pitch and keeps the distance', () => {
    const r = lookTarget(from, target, 0, 5 / DEG, out);
    expect(r[1]).toBeGreaterThan(1);
    expect(r[0]).toBeCloseTo(0);
    expect(distance(r)).toBeCloseTo(distance(target));
  });

  it('writes into the array it is given', () => {
    expect(lookTarget(from, target, 0.1, 0.05, out)).toBe(out);
  });
});
