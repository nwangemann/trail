import { describe, expect, it } from 'vitest';
import {
  JOURNEY,
  createJourney,
  horseDrawn,
  isRiding,
  needsJump,
  rideProgress,
  rideTime,
  stepJourney,
  type JourneyLimits,
  type JourneyState,
} from './journey.ts';
import {
  MARKS,
  RIM_LEG_END,
  RIM_LEG_FROM,
  TRAIL_LENGTH,
  sampleTrail,
  type Mark,
  type TrailPoint,
} from './trail.ts';

const DT = 1 / 60;
/** Steps for `seconds`, returning what was seen on the way. */
function run(state: JourneyState, mark: Mark, seconds: number, limits: JourneyLimits = JOURNEY) {
  let top = 0;
  let lowestFade = 1;
  let biggestStep = 0;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    const before = state.at;
    stepJourney(state, mark, DT, false, limits);
    top = Math.max(top, state.speed);
    lowestFade = Math.min(lowestFade, state.fade);
    biggestStep = Math.max(biggestStep, Math.abs(state.at - before));
  }
  return { top, lowestFade, biggestStep };
}
const at = (mark: Mark) => {
  const j = createJourney();
  stepJourney(j, mark, DT);
  return j;
};

describe('how long a ride takes', () => {
  it('grows with the distance, between 1.2 and 3.4 seconds', () => {
    expect(rideTime(0)).toBe(0);
    expect(rideTime(1)).toBe(JOURNEY.shortest);
    expect(rideTime(25)).toBeCloseTo(0.9 + 25 / 14);
    expect(rideTime(500)).toBe(JOURNEY.longest);
    expect(rideTime(30)).toBeGreaterThan(rideTime(20));
  });

  it('shows every trip between two marks whole, the longest in the full 3.4 seconds', () => {
    const marks = [MARKS.street, MARKS.fire, MARKS.office].map((m) => m.at);
    for (const a of marks) for (const b of marks) expect(needsJump(Math.abs(a - b))).toBe(false);
    expect(rideTime(TRAIL_LENGTH)).toBe(JOURNEY.longest);
    expect(needsJump(200)).toBe(true);
  });
});

describe('a journey', () => {
  it('starts at the mark, with no ride: on foot by the fire, in the saddle on the street', () => {
    const fire = at('fire');
    expect(fire.at).toBe(MARKS.fire.at);
    expect(isRiding(fire)).toBe(false);
    expect(fire.mount).toBe(0);
    expect(fire.heading).toBe(MARKS.fire.facing);
    expect(at('street').mount).toBe(1);
    expect(at('office').mount).toBe(0);
  });

  it('rides to a new mark in the time the distance calls for, and stops exactly there', () => {
    const j = at('fire');
    const distance = MARKS.fire.at - MARKS.street.at;
    const time = rideTime(distance);
    run(j, 'street', time - 0.2);
    expect(isRiding(j)).toBe(true);
    expect(j.at).toBeGreaterThan(MARKS.street.at);
    run(j, 'street', 0.3);
    expect(isRiding(j)).toBe(false);
    expect(j.at).toBe(MARKS.street.at);
    expect(j.speed).toBe(0);
    expect(rideProgress(j)).toBe(1);
  });

  it('eases away and eases in, and is never faster than a gallop', () => {
    const j = at('street');
    const { top, biggestStep } = run(j, 'office', 4);
    expect(j.at).toBe(MARKS.office.at);
    // Smoothly eased, the peak is one and a half times the average.
    expect(top).toBeLessThanOrEqual(JOURNEY.topSpeed * 1.5 + 0.1);
    expect(biggestStep).toBeLessThan(0.5);
    const slow = at('fire');
    stepJourney(slow, 'office', DT);
    stepJourney(slow, 'office', DT);
    // Two frames in he is barely moving: a small share of the ride's average speed.
    const average = (MARKS.office.at - MARKS.fire.at) / rideTime(MARKS.office.at - MARKS.fire.at);
    expect(slow.speed).toBeLessThan(average * 0.1);
  });

  it('is in the saddle for the ride and gets down where the mark has him on foot', () => {
    const j = at('fire');
    run(j, 'office', 0.6);
    expect(j.mount).toBeGreaterThan(0.9);
    run(j, 'office', 1.5);
    expect(j.mount).toBe(1);
    run(j, 'office', 3);
    expect(j.at).toBe(MARKS.office.at);
    expect(j.mount).toBe(0);
    // On the street he stays up.
    run(j, 'street', 5);
    expect(j.mount).toBe(1);
  });

  it('faces the way he rides, and turns the horse to stand as the place has it', () => {
    const j = at('fire');
    run(j, 'street', 1.2);
    // Toward the town: mostly −Z.
    expect(Math.cos(j.heading)).toBeLessThan(-0.6);
    run(j, 'street', 4);
    expect(Math.sin(j.heading - MARKS.street.facing)).toBeCloseTo(0, 2);
    expect(Math.cos(j.heading - MARKS.street.facing)).toBeCloseTo(1, 2);
  });

  it('obeys a new choice part-way, from where he has got to, without a jump in place', () => {
    const j = at('street');
    run(j, 'office', 1.4);
    const there = j.at;
    expect(there).toBeGreaterThan(5);
    expect(there).toBeLessThan(MARKS.office.at - 5);
    const { biggestStep } = run(j, 'street', 0.1);
    expect(biggestStep).toBeLessThan(0.3);
    expect(j.from).toBeCloseTo(there);
    expect(j.to).toBe(MARKS.street.at);
    run(j, 'street', 4);
    expect(j.at).toBe(MARKS.street.at);
    // Three quick choices end at the last one.
    run(j, 'fire', 0.3);
    run(j, 'office', 0.3);
    run(j, 'fire', 5);
    expect(j.at).toBe(MARKS.fire.at);
    expect(j.mount).toBe(0);
  });

  it('is put at the mark at once when cut: reduced motion, or a page just opened', () => {
    const j = at('street');
    run(j, 'office', 0.5);
    stepJourney(j, 'fire', DT, true);
    expect(j.at).toBe(MARKS.fire.at);
    expect(isRiding(j)).toBe(false);
    expect(j.mount).toBe(0);
    expect(j.fade).toBe(1);
  });

  it('leaves out the middle of a trip too long to show: off, a fade, and in on the last meters', () => {
    // No real trip is that long, so the limit is lowered to make one.
    const limits = { ...JOURNEY, topSpeed: 5 };
    const j = at('street');
    const { lowestFade, top } = run(j, 'office', 0.5, limits);
    expect(top).toBeGreaterThan(0);
    expect(lowestFade).toBe(1);
    expect(j.at).toBeLessThan(JOURNEY.leaveOver + 0.01);
    const middle = run(j, 'office', 0.45, limits);
    expect(middle.lowestFade).toBeLessThan(0.1);
    const end = run(j, 'office', 2, limits);
    expect(j.at).toBe(MARKS.office.at);
    expect(j.fade).toBeGreaterThan(0.99);
    // The jump itself is never counted as speed.
    expect(Math.max(middle.top, end.top)).toBeLessThan(20);
    expect(isRiding(j)).toBe(false);
  });

  it('keeps a steady state at rest: same place, no speed, fully drawn', () => {
    const j = at('fire');
    run(j, 'fire', 2);
    expect(j).toMatchObject({ at: MARKS.fire.at, speed: 0, fade: 1, mount: 0 });
  });

  it('goes between the rim and the camp out of sight: back from the edge, a fade, in at the mark', () => {
    const p: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
    const j = at('overlook');
    expect(j.at).toBe(RIM_LEG_END);
    expect(j.mount).toBe(1);
    // Down to the fire: he turns back along the spur, never out over the edge.
    const off = run(j, 'fire', 0.5);
    expect(off.lowestFade).toBe(1);
    expect(j.at).toBeLessThan(RIM_LEG_END - 1);
    expect(j.at).toBeGreaterThan(RIM_LEG_END - JOURNEY.leaveOver - 0.01);
    expect(sampleTrail(j.at, p).y).toBe(22);
    expect(run(j, 'fire', 0.45).lowestFade).toBeLessThan(0.1);
    // He comes in from the south gap, on the ground, and stops at the fire's own position.
    run(j, 'fire', 0.3);
    expect(j.at).toBeGreaterThan(RIM_LEG_FROM);
    expect(j.at).toBeLessThan(RIM_LEG_FROM + JOURNEY.arriveOver + 0.01);
    expect(sampleTrail(j.at, p).y).toBe(0);
    run(j, 'fire', 2);
    expect(isRiding(j)).toBe(false);
    expect(j.at).toBe(MARKS.fire.at);
    expect(j.fade).toBeGreaterThan(0.99);
    expect(j.mount).toBe(0);

    // And back up: out through the south gap, and onto the spur's point from behind.
    run(j, 'overlook', 0.5);
    expect(j.at).toBeGreaterThan(RIM_LEG_FROM + 1);
    expect(j.at).toBeLessThan(RIM_LEG_FROM + JOURNEY.leaveOver + 0.01);
    run(j, 'overlook', 3);
    expect(j.at).toBe(RIM_LEG_END);
    expect(j.mount).toBe(1);
    expect(j.heading).toBeCloseTo(MARKS.overlook.facing, 1);

    // From the office he leaves toward the fire, not on past the hitching post.
    const k = at('office');
    run(k, 'overlook', 0.5);
    expect(k.at).toBeLessThan(MARKS.office.at - 1);
    run(k, 'overlook', 3);
    expect(k.at).toBe(RIM_LEG_END);
  });

  it('keeps the horse under him wherever he is in the saddle, even where the place has none', () => {
    // Into Projects (no horse wanted) from the office and from the rim: frame by frame, he is
    // never off the ground without the horse drawn.
    for (const from of ['office', 'overlook', 'street'] as const) {
      const j = at(from);
      let rode = false;
      for (let i = 0; i < 6 * 60; i++) {
        stepJourney(j, 'fire', DT);
        if (j.mount > 0.02) expect(horseDrawn(j, false), `${from}, frame ${i}`).toBe(true);
        rode ||= isRiding(j);
      }
      expect(rode).toBe(true);
      // On his feet by the fire, the horse goes.
      expect(j.mount).toBe(0);
      expect(horseDrawn(j, false)).toBe(false);
      // Leaving again, it is drawn from the first frame of the ride.
      stepJourney(j, 'office', DT);
      expect(horseDrawn(j, true)).toBe(true);
    }
    // A page opened in Projects has no horse at all.
    expect(horseDrawn(at('fire'), false)).toBe(false);
  });
});
