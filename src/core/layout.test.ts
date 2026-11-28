import { describe, expect, it } from 'vitest';
import {
  CAMP,
  FOV_DEG,
  STREET,
  TELEGRAPH,
  WAGON_COUNT,
  WAGON_RING_RADIUS,
  fitDistance,
  stationFor,
  stopPlacement,
  stopX,
  wagonBearing,
  wagonPlacement,
  walkerPosition,
  type StationContext,
  type Vec3,
} from './layout.ts';
import type { Route } from './route.ts';

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const ctx = (over: Partial<StationContext> = {}): StationContext => ({
  aspect: 16 / 9,
  stopIndex: -1,
  stopCount: 7,
  projectIndex: -1,
  ...over,
});
const wagons = Array.from({ length: WAGON_COUNT }, (_, i) => i);

describe('camp', () => {
  it('stands the figure by the fire, inside the wagon circle and clear of the flames', () => {
    const [x, , z] = CAMP.figure;
    const fromFire = Math.hypot(x, z);
    expect(fromFire).toBeGreaterThan(1.5);
    expect(fromFire).toBeLessThan(WAGON_RING_RADIUS - 3);
  });
});

describe('wagon circle', () => {
  it('puts all six the same distance from the fire, 60° apart', () => {
    for (const i of wagons) {
      const [x, y, z] = wagonPlacement(i).position;
      expect(Math.hypot(x, z)).toBeCloseTo(WAGON_RING_RADIUS);
      expect(y).toBe(0);
      expect(wagonBearing(i + 1) - wagonBearing(i)).toBeCloseTo(Math.PI / 3);
    }
  });

  it('leaves the way in (+Z) and the trail to town (−Z) open', () => {
    for (const i of wagons) {
      const [x] = wagonPlacement(i).position;
      expect(Math.abs(x)).toBeGreaterThan(3);
    }
  });

  it('is symmetric left to right', () => {
    const xs = wagons.map((i) => wagonPlacement(i).position[0]).toSorted((a, b) => a - b);
    xs.forEach((x, i) => expect(x).toBeCloseTo(-xs[xs.length - 1 - i]!));
  });
});

describe('main street', () => {
  it('spaces the stops evenly, centred, oldest on the left', () => {
    const xs = Array.from({ length: 7 }, (_, i) => stopX(i, 7));
    expect(xs[0]).toBe(-18);
    expect(xs[3]).toBe(0);
    expect(xs[6]).toBe(18);
    expect(stopPlacement(2, 7).position).toEqual([-6, 0, STREET.z]);
  });

  it('walks the figure in front of the buildings and keeps it on the street', () => {
    expect(walkerPosition(2.5, 7)).toEqual([-3, 0, STREET.walkZ]);
    expect(walkerPosition(-4, 7)).toEqual([-18, 0, STREET.walkZ]);
    expect(walkerPosition(99, 7)).toEqual([18, 0, STREET.walkZ]);
    expect(STREET.walkZ).toBeGreaterThan(STREET.z);
  });
});

describe('fitDistance', () => {
  it('stands further back on a narrow screen', () => {
    const wide = fitDistance(10, FOV_DEG, 16 / 9);
    const tall = fitDistance(10, FOV_DEG, 9 / 16);
    expect(tall).toBeGreaterThan(wide);
    expect(2 * wide * Math.tan((FOV_DEG * Math.PI) / 360) * (16 / 9)).toBeCloseTo(10);
  });
});

describe('camera stations', () => {
  const routes: [Route, Partial<StationContext>][] = [
    [{ space: 'home' }, {}],
    [{ space: 'career', stop: null }, {}],
    [{ space: 'career', stop: 'x' }, { stopIndex: 0 }],
    [{ space: 'career', stop: 'x' }, { stopIndex: 6 }],
    [{ space: 'projects', project: null }, {}],
    [{ space: 'projects', project: 'x' }, { projectIndex: 4 }],
    [{ space: 'contact' }, {}],
  ];

  it('are finite, above the ground and away from their target, at any screen shape', () => {
    for (const aspect of [0.4, 0.5, 1, 16 / 9, 3.5]) {
      for (const [route, over] of routes) {
        const s = stationFor(route, ctx({ ...over, aspect }));
        for (const v of [...s.position, ...s.target]) expect(Number.isFinite(v)).toBe(true);
        expect(s.position[1]).toBeGreaterThan(1);
        expect(dist(s.position, s.target)).toBeGreaterThan(3);
      }
    }
  });

  it('look at the stop they are for, from the camp side', () => {
    const s = stationFor({ space: 'career', stop: 'x' }, ctx({ stopIndex: 5 }));
    expect(s.target[0]).toBe(stopX(5, 7));
    expect(s.position[0]).toBe(stopX(5, 7));
    expect(s.position[2]).toBeGreaterThan(STREET.walkZ);
  });

  it('stand outside the wagon circle when looking at a stop, even on a phone', () => {
    const s = stationFor({ space: 'career', stop: 'x' }, ctx({ stopIndex: 3, aspect: 0.45 }));
    expect(s.position[2]).toBeLessThan(-WAGON_RING_RADIUS);
  });

  it('give every project the same view: equal distance, facing its wagon', () => {
    for (const aspect of [0.5, 16 / 9]) {
      const distances = wagons.map((i) => {
        const s = stationFor({ space: 'projects', project: 'x' }, ctx({ projectIndex: i, aspect }));
        const [wx, , wz] = wagonPlacement(i).position;
        expect(s.target[0]).toBeCloseTo(wx);
        expect(s.target[2]).toBeCloseTo(wz);
        return dist(s.position, s.target);
      });
      for (const d of distances) expect(d).toBeCloseTo(distances[0]!);
    }
  });

  it('look at the telegraph office for contact, and across the fire for home', () => {
    const contact = stationFor({ space: 'contact' }, ctx());
    expect(contact.target[0]).toBe(TELEGRAPH.position[0]);
    expect(contact.target[2]).toBe(TELEGRAPH.position[2]);
    const home = stationFor({ space: 'home' }, ctx());
    expect(home.position[0]).toBe(0);
    expect(home.position[2]).toBeGreaterThan(WAGON_RING_RADIUS);
    expect(home.target[2]).toBeLessThan(0);
  });
});
