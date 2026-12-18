import { describe, expect, it } from 'vitest';
import type { Station } from './layout.ts';
import { REVEAL } from './reveal.ts';
import {
  RIG_FAR,
  RIG_FOLLOW,
  RIG_OMEGA,
  createRig,
  crestRig,
  rigOmega,
  rigSettled,
  snapRig,
  stepRig,
  type Follow,
} from './rig.ts';

const a: Station = { position: [0, 2, 10], target: [0, 1, 0], focus: [0, 1, 0] };
const b: Station = { position: [12, 3, -16], target: [12, 2, -24], focus: [12, 2, -24] };
const at = (rig: ReturnType<typeof createRig>) => rig.position.map((s) => s.value);

describe('camera rig', () => {
  it('cuts to the first station instead of flying in from the origin', () => {
    const rig = createRig();
    stepRig(rig, a, 1 / 60);
    expect(at(rig)).toEqual([0, 2, 10]);
    expect(rigSettled(rig, a)).toBe(true);
  });

  it('travels to a new station and settles there without overshooting', () => {
    const rig = createRig();
    snapRig(rig, a);
    let maxX = 0;
    for (let i = 0; i < 60 * 4; i++) {
      stepRig(rig, b, 1 / 60);
      maxX = Math.max(maxX, rig.position[0].value);
    }
    expect(rigSettled(rig, b)).toBe(true);
    expect(maxX).toBeLessThanOrEqual(12 + 1e-6);
  });

  it('is partway after half a second, so the move is seen', () => {
    const rig = createRig();
    snapRig(rig, a);
    for (let i = 0; i < 30; i++) stepRig(rig, b, 1 / 60);
    const x = rig.position[0].value;
    expect(x).toBeGreaterThan(1);
    expect(x).toBeLessThan(11);
  });

  it('ends in the same place at 30 and 120 frames a second', () => {
    const slow = createRig();
    const fast = createRig();
    snapRig(slow, a);
    snapRig(fast, a);
    for (let i = 0; i < 30; i++) stepRig(slow, b, 1 / 30);
    for (let i = 0; i < 120; i++) stepRig(fast, b, 1 / 120);
    expect(slow.position[2].value).toBeCloseTo(fast.position[2].value, 3);
  });

  it('arcs upward in the middle of a long move and lands level', () => {
    const rig = createRig();
    snapRig(rig, a);
    expect(rig.lift).toBe(0);
    let peak = 0;
    for (let i = 0; i < 60 * 5; i++) {
      stepRig(rig, b, 1 / 60);
      expect(rig.lift).toBeGreaterThanOrEqual(0);
      peak = Math.max(peak, rig.lift);
    }
    expect(peak).toBeGreaterThan(1.5);
    expect(peak).toBeLessThanOrEqual(3.5);
    expect(rig.lift).toBeLessThan(0.01);
  });

  it('does not arc for a small adjustment, such as a resized window', () => {
    const rig = createRig();
    snapRig(rig, a);
    const nudged: Station = { ...a, position: [0.3, 2, 10.2] };
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      stepRig(rig, nudged, 1 / 60);
      peak = Math.max(peak, rig.lift);
    }
    expect(peak).toBe(0);
  });

  it('cuts when asked (reduced motion), and survives a stalled frame', () => {
    const rig = createRig();
    snapRig(rig, a);
    stepRig(rig, b, 1 / 60, true);
    expect(at(rig)).toEqual([12, 3, -16]);
    snapRig(rig, a);
    stepRig(rig, b, 5);
    expect(rig.position[0].value).toBeLessThan(12);
  });

  it('starts the reveal low and behind, looking up, and crests to the station', () => {
    const rig = createRig();
    crestRig(rig, a);
    // Station a looks from z = 10 toward z = 0: behind it is further along +Z.
    expect(at(rig)).toEqual([0, 2 - REVEAL.down, 10 + REVEAL.back]);
    expect(rig.target[1].value).toBeCloseTo(1 + REVEAL.lookUp * (10 + REVEAL.back));
    expect(rig.placed).toBe(true);
    // Held: nothing moves.
    for (let i = 0; i < 30; i++) stepRig(rig, a, 1 / 60, false, null, 0);
    expect(at(rig)).toEqual([0, 2 - REVEAL.down, 10 + REVEAL.back]);
    let highest = 0;
    let look = rig.target[1].value;
    const seconds = REVEAL.end - REVEAL.hold;
    for (let i = 0; i < 60 * seconds; i++) {
      stepRig(rig, a, 1 / 60, false, null, REVEAL.omega);
      highest = Math.max(highest, rig.position[1].value + rig.lift);
      // It only ever comes closer and its look only comes down: no overshoot, no arc.
      expect(rig.position[2].value).toBeGreaterThanOrEqual(10 - 1e-6);
      expect(rig.target[1].value).toBeLessThanOrEqual(look + 1e-9);
      look = rig.target[1].value;
    }
    expect(highest).toBeLessThanOrEqual(2 + 1e-6);
    // When the reveal ends it has all but arrived, and the usual springs finish the move.
    expect(Math.hypot(at(rig)[1]! - 2, at(rig)[2]! - 10)).toBeLessThan(0.25);
    for (let i = 0; i < 60 * 3; i++) stepRig(rig, a, 1 / 60);
    expect(rigSettled(rig, a)).toBe(true);
  });

  it('starts the reveal along the line of sight of a station that looks sideways', () => {
    const rig = createRig();
    const side: Station = { position: [5, 2, 0], target: [0, 2, 0], focus: [0, 2, 0] };
    crestRig(rig, side);
    expect(at(rig)).toEqual([5 + REVEAL.back, 2 - REVEAL.down, 0]);
  });

  it('ends the reveal early without a jump: the usual springs take the move over', () => {
    const rig = createRig();
    crestRig(rig, a);
    for (let i = 0; i < 40; i++) stepRig(rig, a, 1 / 60, false, null, REVEAL.omega);
    const before = at(rig);
    stepRig(rig, a, 1 / 60);
    expect(Math.hypot(...at(rig).map((v, i) => v - before[i]!))).toBeLessThan(0.2);
    for (let i = 0; i < 60 * 3; i++) stepRig(rig, a, 1 / 60);
    expect(rigSettled(rig, a)).toBe(true);
  });

  it('looks at the rider while he rides, and at the station as he arrives', () => {
    const rig = createRig();
    snapRig(rig, a);
    const ride: Follow = { x: -6, z: -4, progress: 0, duration: 3 };
    // Early in the ride: the look goes to him, well away from the station's own target.
    for (let i = 0; i < 45; i++) {
      ride.progress = i / 180;
      stepRig(rig, b, 1 / 60, false, ride);
    }
    expect(rig.target[0].value).toBeLessThan(-3);
    expect(rig.target[1].value).toBeCloseTo(RIG_FOLLOW.height, 0);
    // Through to the end: the look is the station's, and the camera is nearly there.
    for (let i = 45; i <= 180; i++) {
      ride.progress = i / 180;
      stepRig(rig, b, 1 / 60, false, ride);
    }
    expect(rig.target[0].value).toBeGreaterThan(11);
    expect(Math.abs(rig.position[0].value - 12)).toBeLessThan(0.6);
    // With the ride over it settles exactly, as it does without one.
    for (let i = 0; i < 60 * 4; i++) stepRig(rig, b, 1 / 60);
    expect(rigSettled(rig, b)).toBe(true);
  });

  it('keeps pace with a long ride: it is still well short of the station a second in', () => {
    const alone = createRig();
    snapRig(alone, a);
    const paced = createRig();
    snapRig(paced, a);
    const ride: Follow = { x: 0, z: 0, progress: 0, duration: 3.4 };
    for (let i = 0; i < 60; i++) {
      ride.progress = i / 204;
      stepRig(alone, b, 1 / 60);
      stepRig(paced, b, 1 / 60, false, ride);
    }
    expect(Math.abs(alone.position[0].value - 12)).toBeLessThan(2.5);
    expect(Math.abs(paced.position[0].value - 12)).toBeGreaterThan(4);
  });

  it('does not follow under a cut, and a short ride is no slower than a plain move', () => {
    const rig = createRig();
    snapRig(rig, a);
    stepRig(rig, b, 1 / 60, true, { x: -6, z: -4, progress: 0.2, duration: 3 });
    expect(rigSettled(rig, b)).toBe(true);
    expect(RIG_FOLLOW.settle / 1.2).toBeGreaterThan(3.5);
  });

  it('takes a far move slowly: the descent from the rim is still on its way a second in', () => {
    expect(rigOmega(10)).toBe(RIG_OMEGA);
    expect(rigOmega(RIG_FAR.from)).toBe(RIG_OMEGA);
    expect(rigOmega(42.5)).toBeCloseTo((RIG_OMEGA + RIG_FAR.omega) / 2);
    expect(rigOmega(200)).toBe(RIG_FAR.omega);
    const rim: Station = { position: [-5, 25, 84], target: [-3, 20, -165], focus: [-3, 23, -165] };
    const camp: Station = { position: [0, 9, 18], target: [0, 1, 0], focus: [0, 1, 0] };
    for (const [from, to] of [
      [rim, camp],
      [camp, rim],
    ] as const) {
      const rig = createRig();
      snapRig(rig, from);
      const left = () => Math.hypot(at(rig)[0]! - to.position[0], at(rig)[2]! - to.position[2]);
      const whole = left();
      for (let i = 0; i < 60; i++) stepRig(rig, to, 1 / 60);
      // A second in: between a third and two thirds of the way.
      expect(left() / whole).toBeGreaterThan(0.33);
      expect(left() / whole).toBeLessThan(0.67);
      for (let i = 0; i < 60 * 1.6; i++) stepRig(rig, to, 1 / 60);
      // 2.6 s in it has all but arrived, and it settles without passing the station.
      expect(left() / whole).toBeLessThan(0.04);
      for (let i = 0; i < 60 * 4; i++) stepRig(rig, to, 1 / 60);
      expect(rigSettled(rig, to, 0.02)).toBe(true);
    }
  });

  it('can be turned part-way down: a new choice bends the move, with no jump', () => {
    const rim: Station = { position: [-5, 25, 84], target: [-3, 20, -165], focus: [-3, 23, -165] };
    const rig = createRig();
    snapRig(rig, rim);
    for (let i = 0; i < 45; i++) stepRig(rig, a, 1 / 60);
    const before = at(rig);
    stepRig(rig, b, 1 / 60);
    const step = Math.hypot(...at(rig).map((v, i) => v - before[i]!));
    expect(step).toBeLessThan(1.2);
    for (let i = 0; i < 60 * 8; i++) stepRig(rig, b, 1 / 60);
    expect(rigSettled(rig, b, 0.02)).toBe(true);
  });
});
