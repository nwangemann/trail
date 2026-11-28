import { describe, expect, it } from 'vitest';
import {
  CAMP,
  FOV_DEG,
  NO_INSET,
  PANEL,
  STREET,
  TELEGRAPH,
  WAGON_COUNT,
  WAGON_RING_RADIUS,
  fitDistance,
  panelInset,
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
  inset: NO_INSET,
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

describe('panelInset', () => {
  it('puts the panel at the side of a wide window and at the bottom of a narrow one', () => {
    expect(panelInset(1440, 900)).toEqual({ right: PANEL.sideWidthPx / 1440, bottom: 0 });
    expect(panelInset(800, 600).right).toBeCloseTo(PANEL.sideMaxFraction);
    expect(panelInset(390, 844)).toEqual({ right: 0, bottom: PANEL.sheetFraction });
    expect(panelInset(700, 500)).toEqual({ right: 0, bottom: PANEL.sheetFraction });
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
  const side = { right: 0.3, bottom: 0 };
  const sheet = { right: 0, bottom: PANEL.sheetFraction };

  it('are finite, above the ground and away from their subject, at any screen shape', () => {
    for (const aspect of [0.4, 0.5, 1, 16 / 9, 3.5]) {
      for (const inset of [NO_INSET, side, sheet]) {
        for (const [route, over] of routes) {
          const s = stationFor(route, ctx({ ...over, aspect, inset }));
          for (const v of [...s.position, ...s.target]) expect(Number.isFinite(v)).toBe(true);
          expect(s.position[1]).toBeGreaterThan(1);
          expect(dist(s.position, s.focus)).toBeGreaterThan(4);
        }
      }
    }
  });

  it('are about the stop they are for, seen from the camp side', () => {
    const s = stationFor({ space: 'career', stop: 'x' }, ctx({ stopIndex: 5 }));
    expect(s.focus[0]).toBe(stopX(5, 7));
    expect(s.position[0]).toBe(stopX(5, 7));
    expect(s.position[2]).toBeGreaterThan(STREET.walkZ);
  });

  it('stand past the fire, clear of the wagons, when looking at a stop on a phone', () => {
    const s = stationFor(
      { space: 'career', stop: 'x' },
      ctx({ stopIndex: 3, aspect: 0.45, inset: sheet }),
    );
    expect(s.position[2]).toBeLessThan(-3);
    // Higher than a wagon's cover, so travelling between stops never passes through one.
    expect(s.position[1]).toBeGreaterThan(2.8);
  });

  it('look over the wagons at the whole street', () => {
    const s = stationFor({ space: 'career', stop: null }, ctx());
    // Height of the line of sight where it passes the back of the wagon circle.
    const t = (s.position[2] + WAGON_RING_RADIUS) / (s.position[2] - s.target[2]);
    expect(s.position[1] + (s.target[1] - s.position[1]) * t).toBeGreaterThan(4);
  });

  it('keep the subject clear of a side panel by moving the camera sideways', () => {
    const open = stationFor({ space: 'career', stop: 'x' }, ctx({ stopIndex: 2, inset: side }));
    // Panel on the right: the camera and its aim move right, so the stop sits left of centre.
    expect(open.position[0]).toBeGreaterThan(open.focus[0]);
    expect(open.target[0]).toBeCloseTo(open.position[0]);
    expect(open.target[1]).toBe(open.focus[1]);
  });

  it('keep the subject clear of a bottom sheet by aiming lower', () => {
    const open = stationFor(
      { space: 'career', stop: 'x' },
      ctx({ stopIndex: 2, aspect: 0.46, inset: sheet }),
    );
    expect(open.target[1]).toBeLessThan(open.focus[1]);
    expect(open.position[0]).toBe(open.focus[0]);
  });

  it('give every project the same view: equal distance, about its wagon', () => {
    for (const [aspect, inset] of [
      [0.5, sheet],
      [16 / 9, side],
    ] as const) {
      const views = wagons.map((i) => {
        const s = stationFor(
          { space: 'projects', project: 'x' },
          ctx({ projectIndex: i, aspect, inset }),
        );
        const [wx, , wz] = wagonPlacement(i).position;
        expect(s.focus[0]).toBeCloseTo(wx);
        expect(s.focus[2]).toBeCloseTo(wz);
        return { reach: dist(s.position, s.focus), height: s.position[1] };
      });
      for (const v of views) {
        expect(v.reach).toBeCloseTo(views[0]!.reach);
        expect(v.height).toBeCloseTo(views[0]!.height);
      }
    }
  });

  it('rise to look over the fire when a narrow screen pushes the project camera past it', () => {
    const near = stationFor({ space: 'projects', project: 'x' }, ctx({ projectIndex: 1 }));
    const far = stationFor(
      { space: 'projects', project: 'x' },
      ctx({ projectIndex: 1, aspect: 0.46, inset: sheet }),
    );
    expect(far.position[1]).toBeGreaterThan(near.position[1] + 1);
  });

  it('stay outside the wagon circle for contact, on any screen', () => {
    for (const [aspect, inset] of [
      [0.46, sheet],
      [1, sheet],
      [16 / 9, side],
    ] as const) {
      const s = stationFor({ space: 'contact' }, ctx({ aspect, inset }));
      expect(Math.hypot(s.position[0], s.position[2])).toBeGreaterThan(WAGON_RING_RADIUS + 3);
    }
  });

  it('are about the telegraph office for contact, and the camp for home', () => {
    const contact = stationFor({ space: 'contact' }, ctx());
    expect(
      dist(contact.focus, [TELEGRAPH.position[0], contact.focus[1], TELEGRAPH.position[2]]),
    ).toBeLessThan(2);
    // The horse stands beside the office, not between it and the camera.
    const toCamera = [
      contact.position[0] - contact.focus[0],
      contact.position[2] - contact.focus[2],
    ];
    const toHorse = [CAMP.horse[0] - contact.focus[0], CAMP.horse[2] - contact.focus[2]];
    const along =
      (toCamera[0]! * toHorse[0]! + toCamera[1]! * toHorse[1]!) / Math.hypot(...toCamera);
    expect(Math.abs(along)).toBeLessThan(2.5);
    const home = stationFor({ space: 'home' }, ctx());
    expect(home.position[0]).toBe(0);
    // At the fireside: between the two nearest wagons, with the fire a few metres ahead.
    expect(home.position[2]).toBeGreaterThan(4);
    expect(home.position[2]).toBeLessThan(WAGON_RING_RADIUS + 2);
    expect(home.target[2]).toBeLessThan(0);
  });
});
