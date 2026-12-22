import { describe, expect, it } from 'vitest';
import {
  CAMP,
  HITCH,
  OVERLOOK,
  STREET,
  TELEGRAPH,
  WAGON_COUNT,
  stopX,
  wagonPlacement,
} from './layout.ts';
import {
  FIRESIDE,
  MARKS,
  ON_FOOT,
  RIM_LEG,
  RIM_LEG_END,
  RIM_LEG_FROM,
  TRAIL,
  TRAIL_AT,
  TRAIL_LENGTH,
  horseShown,
  markFor,
  onRimLeg,
  rideEnds,
  sampleTrail,
  type RideEnds,
  type TrailPoint,
} from './trail.ts';

/** Half the width of the horse, with a little room: what must stay clear either side of the trail. */
const HALF_WIDTH = 0.55;

/** Distance from point p to the segment a–b, on the ground. */
function toSegment(
  p: readonly [number, number],
  a: readonly [number, number],
  b: readonly [number, number],
) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.min(
    1,
    Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)),
  );
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz));
}

/** The nearest the trail comes to a point. */
const nearest = (p: readonly [number, number]) =>
  Math.min(...TRAIL.slice(1).map((b, i) => toSegment(p, TRAIL[i]!, b)));

/** The corners of a wagon's footprint with its tongue: 3.4 × 2.0 m, the tongue 1.6 m beyond one end. */
function wagonOutline(i: number): [number, number][] {
  const { position, rotationY } = wagonPlacement(i);
  const along: [number, number] = [Math.cos(rotationY), -Math.sin(rotationY)];
  const across: [number, number] = [Math.sin(rotationY), Math.cos(rotationY)];
  const points: [number, number][] = [];
  for (const u of [-1.7, -0.85, 0, 0.85, 1.7, 2.4, 3.1]) {
    for (const v of u > 1.7 ? [0] : [-1, 0, 1]) {
      points.push([
        position[0] + along[0] * u + across[0] * v,
        position[2] + along[1] * u + across[1] * v,
      ]);
    }
  }
  return points;
}

describe('the trail', () => {
  it('runs from the street past the fire to the telegraph office', () => {
    expect(TRAIL[0]).toEqual([stopX(6, 7), STREET.walkZ]);
    expect(TRAIL.at(-1)).toEqual([HITCH.position[0], HITCH.position[2]]);
    expect(TRAIL_AT[0]).toBe(0);
    for (let i = 1; i < TRAIL_AT.length; i++)
      expect(TRAIL_AT[i]!).toBeGreaterThan(TRAIL_AT[i - 1]!);
    expect(TRAIL_LENGTH).toBeGreaterThan(40);
    expect(TRAIL_LENGTH).toBeLessThan(60);
  });

  it('puts the three marks on it, the fire between the other two', () => {
    expect(MARKS.street.at).toBe(0);
    expect(MARKS.office.at).toBe(TRAIL_LENGTH);
    expect(MARKS.fire.at).toBeGreaterThan(20);
    expect(MARKS.fire.at).toBeLessThan(TRAIL_LENGTH - 15);
    // Behind the fireside figure as the home view (from +Z) sees them, and further from it.
    expect(FIRESIDE[2]).toBeLessThan(CAMP.figure[2] - 1);
    expect(Math.hypot(FIRESIDE[0] - CAMP.figure[0], FIRESIDE[2] - CAMP.figure[2])).toBeGreaterThan(
      1.5,
    );
    const p: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
    sampleTrail(MARKS.fire.at, p);
    expect(p.x).toBeCloseTo(FIRESIDE[0]);
    expect(p.z).toBeCloseTo(FIRESIDE[2]);
  });

  it('sends each route to its mark: home to the rim, Projects to the fire', () => {
    expect(markFor({ space: 'home' })).toBe('overlook');
    expect(markFor({ space: 'projects', project: null })).toBe('fire');
    expect(markFor({ space: 'projects', project: 'solar' })).toBe('fire');
    expect(markFor({ space: 'career', stop: null })).toBe('street');
    expect(markFor({ space: 'career', stop: 'origins' })).toBe('street');
    expect(markFor({ space: 'contact' })).toBe('office');
  });

  it('draws no horse in Projects, and one everywhere else', () => {
    expect(horseShown({ space: 'projects', project: null })).toBe(false);
    expect(horseShown({ space: 'projects', project: 'fore' })).toBe(false);
    expect(horseShown({ space: 'home' })).toBe(true);
    expect(horseShown({ space: 'career', stop: null })).toBe(true);
    expect(horseShown({ space: 'contact' })).toBe(true);
  });

  it('keeps clear of the fire, the wagons, the cactus, the signpost and the office', () => {
    // The stones of the fire are 0.9 m out.
    expect(nearest([CAMP.fire[0], CAMP.fire[2]])).toBeGreaterThan(0.9 + HALF_WIDTH + 0.5);
    expect(nearest([CAMP.cactus[0], CAMP.cactus[2]])).toBeGreaterThan(0.95 + HALF_WIDTH);
    expect(nearest([CAMP.signpost[0], CAMP.signpost[2]])).toBeGreaterThan(0.9 + HALF_WIDTH);
    for (let i = 0; i < WAGON_COUNT; i++) {
      for (const corner of wagonOutline(i)) {
        expect(nearest(corner), `wagon ${i}`).toBeGreaterThan(HALF_WIDTH + 0.3);
      }
    }
    // The office is 3.4 × 2.8 m with a porch 1.2 m deep in front: nothing of the trail within
    // 2.6 m of its middle.
    expect(nearest([TELEGRAPH.position[0], TELEGRAPH.position[2]])).toBeGreaterThan(2.6);
  });

  it('leaves the circle through the two gaps, not between other wagons', () => {
    const p: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
    const crossings: number[] = [];
    let inside = false;
    for (let s = 0; s <= TRAIL_LENGTH; s += 0.05) {
      sampleTrail(s, p);
      const now = Math.hypot(p.x, p.z) < 8.5;
      if (now !== inside && s > 0) crossings.push((Math.atan2(p.x, p.z) * 180) / Math.PI);
      inside = now;
    }
    expect(crossings).toHaveLength(2);
    // Bearing 180° (the way to town) and bearing 60° (the way to the office).
    expect(Math.abs(Math.abs(crossings[0]!) - 180)).toBeLessThan(3);
    expect(Math.abs(crossings[1]! - 60)).toBeLessThan(3);
  });

  it('comes onto the street facing along it, and to the hitching post clear of its rail', () => {
    const p: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
    // Riding toward the street is against the trail's direction: its heading plus half a turn.
    sampleTrail(0.5, p);
    expect(Math.sin(p.heading + Math.PI)).toBeCloseTo(1);
    expect(MARKS.street.facing).toBeCloseTo(Math.PI / 2);
    // The rail stands 1.2 m ahead of the hitched horse (`HITCHING_POST` in the scene).
    const rail: [number, number] = [
      HITCH.position[0] + Math.sin(HITCH.rotationY) * 1.2,
      HITCH.position[2] + Math.cos(HITCH.rotationY) * 1.2,
    ];
    expect(nearest(rail)).toBeGreaterThan(1.0);
    // Its two ends, a meter either side of its middle.
    for (const side of [-1, 1]) {
      const end: [number, number] = [
        rail[0] + Math.cos(HITCH.rotationY) * side,
        rail[1] - Math.sin(HITCH.rotationY) * side,
      ];
      expect(nearest(end)).toBeGreaterThan(HALF_WIDTH + 0.3);
    }
    expect(MARKS.office.facing).toBe(HITCH.rotationY);
  });

  it('stands him by the fire and at the foot of the porch, and nowhere on the street', () => {
    expect(ON_FOOT.street).toBeNull();
    expect(ON_FOOT.fire!.position).toBe(CAMP.figure);
    const foot = ON_FOOT.office!.position;
    const fromOffice = Math.hypot(foot[0] - TELEGRAPH.position[0], foot[2] - TELEGRAPH.position[2]);
    // In front of the porch (the porch ends 2.6 m from the office's middle), within a few steps.
    expect(fromOffice).toBeGreaterThan(2.7);
    expect(fromOffice).toBeLessThan(4);
    expect(Math.hypot(foot[0] - HITCH.position[0], foot[2] - HITCH.position[2])).toBeGreaterThan(
      1.3,
    );
  });

  it('samples smoothly, clamps at both ends and allocates nothing', () => {
    const p: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
    expect(sampleTrail(-5, p)).toBe(p);
    expect([p.x, p.z]).toEqual([TRAIL[0]![0], TRAIL[0]![1]]);
    sampleTrail(TRAIL_LENGTH + 5, p);
    expect(p.x).toBeCloseTo(HITCH.position[0]);
    let last = { x: TRAIL[0]![0], z: TRAIL[0]![1] };
    for (let s = 0; s <= TRAIL_LENGTH; s += 0.1) {
      sampleTrail(s, p);
      expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeLessThan(0.11);
      last = { x: p.x, z: p.z };
    }
  });

  it('has a second line from the fire through the south gap up to the rider on the rim', () => {
    const p: TrailPoint = { x: 0, y: 0, z: 0, heading: 0 };
    expect(onRimLeg(TRAIL_LENGTH + 5)).toBe(false);
    expect(onRimLeg(RIM_LEG_FROM)).toBe(true);
    // It starts where the horse stands by the fire: the same place as the fire's mark.
    sampleTrail(RIM_LEG_FROM, p);
    expect([p.x, p.y, p.z]).toEqual([FIRESIDE[0], 0, FIRESIDE[2]]);
    // It leaves the circle to the south, between the wagons at bearings 330° and 30°.
    for (let s = RIM_LEG_FROM; s < RIM_LEG_FROM + 20; s += 0.05) {
      sampleTrail(s, p);
      if (Math.hypot(p.x, p.z) >= 8.5) break;
    }
    expect(Math.abs((Math.atan2(p.x, p.z) * 180) / Math.PI)).toBeLessThan(3);
    for (let i = 0; i < WAGON_COUNT; i++) {
      for (const corner of wagonOutline(i)) {
        const d = Math.min(toSegment(corner, RIM_LEG[0]!, RIM_LEG[1]!));
        expect(d, `wagon ${i}`).toBeGreaterThan(HALF_WIDTH + 0.3);
      }
    }
    expect(toSegment([0, 0], RIM_LEG[0]!, RIM_LEG[1]!)).toBeGreaterThan(0.9 + HALF_WIDTH + 0.5);
    // It ends at the rider's place, and its last meters are up on the spur, level.
    expect(MARKS.overlook.at).toBe(RIM_LEG_END);
    expect(ON_FOOT.overlook).toBeNull();
    sampleTrail(RIM_LEG_END, p);
    expect([p.x, p.y, p.z]).toEqual([...OVERLOOK.rider]);
    sampleTrail(RIM_LEG_END - 6, p);
    expect(p.y).toBe(OVERLOOK.height);
    expect(p.z).toBeGreaterThan(OVERLOOK.rider[2]);
    expect(p.z).toBeLessThan(OVERLOOK.edgeZ);
  });

  it('rides between the trail and the rim by way of the fire', () => {
    const ends: RideEnds = { from: 0, to: 0, leave: 0, arrive: 0, apart: false };
    // On one line: the plain way along it.
    expect(rideEnds(MARKS.fire.at, 'office', ends)).toEqual({
      from: MARKS.fire.at,
      to: MARKS.office.at,
      leave: 1,
      arrive: 1,
      apart: false,
    });
    expect(rideEnds(MARKS.office.at, 'street', ends).leave).toBe(-1);
    // From the fire to the rim: out along the rim leg from its start.
    expect(rideEnds(MARKS.fire.at, 'overlook', ends)).toEqual({
      from: RIM_LEG_FROM,
      to: RIM_LEG_END,
      leave: 1,
      arrive: 1,
      apart: true,
    });
    // From the street and from the office he sets off toward the fire.
    expect(rideEnds(MARKS.street.at, 'overlook', ends).leave).toBe(1);
    expect(rideEnds(MARKS.office.at, 'overlook', ends).leave).toBe(-1);
    // Down from the rim: back along the spur, and in to each mark from the fire's side.
    expect(rideEnds(RIM_LEG_END, 'fire', ends)).toEqual({
      from: RIM_LEG_END,
      to: RIM_LEG_FROM,
      leave: -1,
      arrive: -1,
      apart: true,
    });
    expect(rideEnds(RIM_LEG_END, 'office', ends)).toMatchObject({ to: MARKS.office.at, arrive: 1 });
    expect(rideEnds(RIM_LEG_END, 'street', ends)).toMatchObject({ to: 0, arrive: -1 });
  });
});
