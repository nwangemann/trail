import { describe, expect, it } from 'vitest';
import {
  BUTTES,
  DETAIL,
  detailShown,
  FOG_AFAR,
  MESA_DEPTH,
  MESA_SIDES,
  RIVER,
  hazeAt,
  NAME,
  OVERLOOK,
  nameFit,
  nameLetters,
  overlookStation,
  CAMP,
  DOCK,
  FOG,
  FOV_DEG,
  HITCH,
  MILEPOST,
  STREET_LANTERNS,
  milepostPosition,
  signpostYaw,
  streetLanternPosition,
  GROUND_SIZE,
  LIGHTS,
  MESA_BANDS,
  NO_INSET,
  PANEL,
  STREET,
  TELEGRAPH,
  WAGON_COUNT,
  WAGON_RING_RADIUS,
  dockInset,
  panelInset,
  stationFor,
  stopPlacement,
  stopX,
  streetCenterX,
  wagonBearing,
  wagonPlacement,
  labelClearOf,
  waypoints,
  type StationContext,
  type Vec3,
} from './layout.ts';
import { createRig, snapRig, stepRig } from './rig.ts';
import type { Route } from './route.ts';

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const ctx = (over: Partial<StationContext> = {}): StationContext => ({
  aspect: 16 / 9,
  stopIndex: -1,
  stopCount: 7,
  projectIndex: -1,
  inset: NO_INSET,
  dock: 0,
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
  it('spaces the stops evenly, oldest on the left, the current role behind the fire', () => {
    // What is shown by default is the most recent experience: the latest stop stands straight
    // behind the fire in the home view, and the earlier ones run off to the left.
    expect(stopX(6, 7)).toBe(STREET.lastX);
    expect(STREET.lastX).toBe(CAMP.fire[0]);
    expect(stopX(0, 7)).toBe(-36);
    for (let i = 1; i < 7; i++) expect(stopX(i, 7) - stopX(i - 1, 7)).toBe(STREET.spacing);
    expect(streetCenterX(7)).toBe(-18);
    expect(stopPlacement(4, 7).position).toEqual([-12, 0, STREET.z]);
    expect(stopX(0, 1)).toBe(STREET.lastX);
  });

  it('walks the figure in front of the buildings', () => {
    expect(STREET.walkZ).toBeGreaterThan(STREET.z);
  });
});

describe('mileposts and street lanterns', () => {
  it('stands mileposts in front of the walk line, in order, clear of the figure', () => {
    for (const count of [1, 2, 3, 4]) {
      const xs = Array.from({ length: count }, (_, i) => milepostPosition(3, 7, i, count));
      for (const [i, p] of xs.entries()) {
        expect(p[2]).toBe(MILEPOST.z);
        expect(p[2]).toBeGreaterThan(STREET.walkZ);
        // Clear of the figure at the stop, and inside the stop's own 6 m of street.
        expect(Math.abs(p[0] - stopX(3, 7))).toBeGreaterThanOrEqual(1.2);
        expect(Math.abs(p[0] - stopX(3, 7))).toBeLessThan(STREET.spacing / 2);
        if (i > 0) expect(p[0] - xs[i - 1]![0]).toBeGreaterThanOrEqual(0.95);
      }
    }
  });

  it('follows its stop along the street', () => {
    expect(milepostPosition(0, 7, 0, 1)[0] - stopX(0, 7)).toBeCloseTo(
      milepostPosition(6, 7, 0, 1)[0] - stopX(6, 7),
    );
  });

  it('shares the width evenly when a stop has more than four milestones', () => {
    const xs = Array.from({ length: 6 }, (_, i) => milepostPosition(2, 7, i, 6)[0]);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeCloseTo(0.92);
    expect(xs[0]).toBe(stopX(2, 7) + MILEPOST.slots[0]);
  });

  it('lines eight lanterns along the street behind the figure at the last stop', () => {
    const all = Array.from({ length: STREET_LANTERNS.count }, (_, i) =>
      streetLanternPosition(i, 7),
    );
    expect(all).toHaveLength(8);
    for (const [i, p] of all.entries()) {
      expect(p[0]).toBeLessThan(stopX(6, 7) - 1);
      expect(p[2]).toBeLessThan(STREET.walkZ);
      expect(p[2]).toBeGreaterThan(STREET.z + 2.5);
      if (i > 0) expect(all[i - 1]![0] - p[0]).toBeCloseTo(STREET_LANTERNS.spacing);
    }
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
    // Higher than a wagon's cover, so traveling between stops never passes through one.
    expect(s.position[1]).toBeGreaterThan(2.8);
  });

  it('shows the whole street on a wide window, and its recent end on a narrow one', () => {
    const half = Math.tan((FOV_DEG * Math.PI) / 360);
    const across = (s: ReturnType<typeof stationFor>, x: number, aspect: number) =>
      onScreen(s.position, s.target, [x, 2, STREET.z])[0] / (half * aspect);
    // Wide: every stop is inside the view, and the view is centered on the street.
    const wide = stationFor({ space: 'career', stop: null }, ctx({ aspect: 16 / 9 }));
    expect(wide.position[0]).toBe(streetCenterX(7));
    for (let i = 0; i < 7; i++) expect(Math.abs(across(wide, stopX(i, 7), 16 / 9))).toBeLessThan(1);
    // A portrait phone cannot hold seven stops: it keeps the current role, well inside the
    // right edge, and lets the oldest stops go.
    const narrow = stationFor({ space: 'career', stop: null }, ctx({ aspect: 375 / 812 }));
    const current = across(narrow, stopX(6, 7), 375 / 812);
    expect(current).toBeGreaterThan(0.2);
    expect(current).toBeLessThan(0.85);
    expect(across(narrow, stopX(0, 7), 375 / 812)).toBeLessThan(-1);
    expect(narrow.position[0]).toBeGreaterThan(streetCenterX(7));
  });

  it('look over the wagons at the whole street', () => {
    const s = stationFor({ space: 'career', stop: null }, ctx());
    // Height of the line of sight where it passes the back of the wagon circle.
    const t = (s.position[2] + WAGON_RING_RADIUS) / (s.position[2] - s.target[2]);
    expect(s.position[1] + (s.target[1] - s.position[1]) * t).toBeGreaterThan(4);
  });

  it('keep the subject clear of a side panel by moving the camera sideways', () => {
    const open = stationFor({ space: 'career', stop: 'x' }, ctx({ stopIndex: 2, inset: side }));
    // Panel on the right: the camera and its aim move right, so the stop sits left of center.
    expect(open.position[0]).toBeGreaterThan(open.focus[0]);
    expect(open.target[0]).toBeCloseTo(open.position[0]);
  });

  it('keep the subject clear of a bottom sheet by aiming lower', () => {
    const open = stationFor(
      { space: 'career', stop: 'x' },
      ctx({ stopIndex: 2, aspect: 0.46, inset: sheet }),
    );
    const shut = stationFor(
      { space: 'career', stop: 'x' },
      ctx({ stopIndex: 2, aspect: 0.46, inset: NO_INSET }),
    );
    expect(open.target[1]).toBeLessThan(shut.target[1]);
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

  it('are about the telegraph office for contact, and the view from the rim for home', () => {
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
    expect(home).toEqual(overlookStation(16 / 9));
    // On the rim, south of the camp and above it, looking over it to the name.
    expect(home.position[2]).toBeGreaterThan(OVERLOOK.edgeZ - 6);
    expect(home.position[1]).toBeGreaterThan(OVERLOOK.height);
    expect(home.focus).toEqual([NAME.x, NAME.baseY, NAME.z]);
  });
});

/**
 * Keeping the camp props out of the cameras' way. Every station is checked at real window
 * sizes, phone to ultrawide, each with the panel inset that size gets, because a panel shifts
 * the camera sideways off the line from the fire to the wagon.
 */
/** Distance over the ground from a station's camera to a place. */
const away = (station: { position: readonly number[] }, at: readonly number[]) =>
  Math.hypot(station.position[0]! - at[0]!, station.position[2]! - at[2]!);

describe('camp props and the cameras', () => {
  const SIZES = [
    [360, 640],
    [375, 812],
    [390, 844],
    [412, 915],
    [600, 800],
    [768, 1024],
    [1024, 768],
    [800, 600],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
    [812, 375],
    [844, 390],
    [915, 412],
  ] as const;
  /** Footprint radius (with the signpost's arms and the cactus's arms) and height, from the specs. */
  const PROPS = [
    { name: 'signpost', at: CAMP.signpost, radius: 0.9, height: 2.6, wideOnly: true },
    { name: 'cactus', at: CAMP.cactus, radius: 0.95, height: 2.2, wideOnly: true },
    { name: 'figure', at: CAMP.figure, radius: 0.35, height: 1.8, wideOnly: false },
  ] as const;
  /** How close a camera may come to the edge of a prop's footprint. */
  const ROOM = 0.6;
  const WAGON_CENTER_Y = 1.45;

  const routes: Route[] = [
    { space: 'home' },
    { space: 'career', stop: null },
    ...Array.from({ length: 7 }, (_, i): Route => ({ space: 'career', stop: `s${i}` })),
    { space: 'projects', project: null },
    ...wagons.map((i): Route => ({ space: 'projects', project: `p${i}` })),
    { space: 'contact' },
  ];
  const stations = SIZES.flatMap(([w, h]) =>
    routes.map((route) => {
      const stopIndex = route.space === 'career' && route.stop ? Number(route.stop.slice(1)) : -1;
      const projectIndex =
        route.space === 'projects' && route.project ? Number(route.project.slice(1)) : -1;
      const inset = stopIndex >= 0 || projectIndex >= 0 || route.space === 'contact';
      const station = stationFor(
        route,
        ctx({
          aspect: w / h,
          dock: dockInset(h),
          inset: inset ? panelInset(w, h) : NO_INSET,
          stopIndex,
          projectIndex,
        }),
      );
      return {
        label: `${route.space} ${stopIndex}/${projectIndex} at ${w}×${h}`,
        station,
        projectIndex,
        stopIndex,
        space: route.space,
      };
    }),
  );

  it('draws small detail for every camera that shows it, and none of it from the rim', () => {
    const office = TELEGRAPH.position;
    const town = Array.from({ length: 7 }, (_, i) => stopPlacement(i, 7).position);
    const camp = wagons.map((i) => wagonPlacement(i).position);
    for (const { label, station, space, stopIndex, projectIndex } of stations) {
      if (space === 'home') {
        // Out on the rim nothing small is drawn, with room to spare.
        for (const at of [...town, ...camp, office, CAMP.signpost])
          expect(away(station, at), label).toBeGreaterThan(DETAIL.within + 4);
      } else if (stopIndex >= 0) {
        expect(detailShown(away(station, town[stopIndex]!), true), label).toBe(true);
      } else if (projectIndex >= 0) {
        expect(detailShown(away(station, camp[projectIndex]!), true), label).toBe(true);
      } else if (space === 'contact') {
        expect(detailShown(away(station, office)), label).toBe(true);
      } else if (space === 'projects') {
        // The overview shows every wagon's model and name.
        for (const at of camp) expect(detailShown(away(station, at), true), label).toBe(true);
      } else {
        // The career overview shows every building's name and posts.
        for (const at of town) expect(detailShown(away(station, at)), label).toBe(true);
      }
    }
  });

  it('never stands a camera inside or against a prop', () => {
    for (const { label, station } of stations) {
      for (const prop of PROPS) {
        const [x, y, z] = station.position;
        if (y > prop.height + 0.3) continue;
        const gap = Math.hypot(x - prop.at[0], z - prop.at[2]) - prop.radius;
        expect(gap, `${label}: ${prop.name}`).toBeGreaterThanOrEqual(ROOM);
      }
    }
  });

  it('never stands a prop between a project camera and its wagon', () => {
    for (const { label, station, projectIndex } of stations) {
      if (projectIndex < 0) continue;
      const from = station.position;
      const to = wagonPlacement(projectIndex).position;
      const dx = to[0] - from[0];
      const dz = to[2] - from[2];
      for (const prop of PROPS) {
        const t = clamp01(
          ((prop.at[0] - from[0]) * dx + (prop.at[2] - from[2]) * dz) / (dx * dx + dz * dz),
        );
        // The sightline's height where it passes the prop: over the top is fine.
        if (from[1] + (WAGON_CENTER_Y - from[1]) * t > prop.height + 0.2) continue;
        const miss = Math.hypot(from[0] + t * dx - prop.at[0], from[2] + t * dz - prop.at[2]);
        expect(miss, `${label}: ${prop.name}`).toBeGreaterThanOrEqual(prop.radius + 0.1);
      }
    }
  });

  it('shows the whole figure in the home view on every screen, and the cactus and signpost on a wide one', () => {
    for (const [w, h] of SIZES) {
      const aspect = w / h;
      const home = stationFor({ space: 'home' }, ctx({ aspect, dock: dockInset(h) }));
      for (const prop of PROPS) {
        if (prop.wideOnly && aspect < 1.2) continue;
        const half = Math.tan((FOV_DEG * Math.PI) / 360);
        // Base and top within the middle 92% of the view, so the prop is not cut by an edge.
        for (const y of [0, prop.height]) {
          const [sx, sy] = onScreen(home.position, home.target, [prop.at[0], y, prop.at[2]]);
          const where = `${prop.name} ${y ? 'top' : 'base'} at ${w}×${h}`;
          expect(Math.abs(sx), where).toBeLessThan(half * aspect * 0.92);
          expect(Math.abs(sy), where).toBeLessThan(half * 0.92);
        }
      }
    }
  });

  it('keeps the campfire and the foot of the figure clear of the dock in the home view', () => {
    const half = Math.tan((FOV_DEG * Math.PI) / 360);
    // The stone ring (0.75 m, with the stones' own size) and where the figure stands.
    const onTheGround: Vec3[] = [
      [0, 0, 0.95],
      [-0.95, 0, 0],
      [0.95, 0, 0],
      [CAMP.figure[0], 0, CAMP.figure[2]],
    ];
    for (const [w, h] of SIZES) {
      const dock = dockInset(h);
      const home = stationFor({ space: 'home' }, ctx({ aspect: w / h, dock }));
      // The top of the dock, as a tangent: −half is the bottom edge of the window.
      const dockTop = -half * (1 - 2 * dock);
      for (const p of onTheGround) {
        const [, sy] = onScreen(home.position, home.target, p);
        // At least a twentieth of the window's height above the dock.
        expect(sy, `${p} at ${w}×${h}`).toBeGreaterThan(dockTop + half * 0.1);
      }
      // The flames and the first embers stay in view above it.
      const [, top] = onScreen(home.position, home.target, [0, 2.2, 0]);
      expect(top, `above the fire at ${w}×${h}`).toBeLessThan(half * 0.92);
    }
  });

  it('shows a stop from the ground in front of it to its roof, clear of the dock and the panel', () => {
    const half = Math.tan((FOV_DEG * Math.PI) / 360);
    for (const [w, h] of SIZES) {
      const inset = panelInset(w, h);
      const dock = dockInset(h);
      const freeBottom = 1 - Math.max(inset.bottom, dock);
      for (const stopIndex of [0, 3, 6]) {
        const s = stationFor(
          { space: 'career', stop: 'x' },
          ctx({ aspect: w / h, stopIndex, inset, dock }),
        );
        const x = stopX(stopIndex, 7);
        /** Where a point lands down the window: 0 is the top edge, 1 the bottom. */
        const down = (p: Vec3) => (1 - onScreen(s.position, s.target, p)[1] / half) / 2;
        const where = `stop ${stopIndex} at ${w}×${h}`;
        // The figure's feet on the walk line, and the foot of a milepost in front of it.
        expect(down([x, 0, STREET.walkZ]), where).toBeLessThan(freeBottom);
        expect(down([x, 0, STREET.walkZ + 1.2]), where).toBeLessThan(freeBottom);
        // The top windows of the three-story building (7 m) on any screen; its cornice and
        // flag (9.3 m) wherever a side panel leaves the full height free.
        expect(down([x, 7, STREET.z + 1.6]), where).toBeGreaterThan(0);
        if (inset.bottom === 0) expect(down([x, 9.3, STREET.z]), where).toBeGreaterThan(0);
      }
    }
  });

  it('carries the camera clear of the rim rock on the way down to every station and back up', () => {
    for (const { label, station } of stations) {
      const [w, h] = label.split(' at ')[1]!.split('×').map(Number) as [number, number];
      const home = stationFor({ space: 'home' }, ctx({ aspect: w / h, dock: dockInset(h) }));
      if (station === home || label.startsWith('home')) continue;
      for (const [from, to] of [
        [home, station],
        [station, home],
      ] as const) {
        const rig = createRig();
        snapRig(rig, from);
        for (let i = 0; i < 60 * 6; i++) {
          stepRig(rig, to, 1 / 60);
          const [x, y, z] = rig.position.map((s) => s.value) as [number, number, number];
          if (overRock(x, z))
            expect(y + rig.lift, `${label}, frame ${i}`).toBeGreaterThan(OVERLOOK.height + 0.6);
        }
      }
    }
  });

  it('keeps the telegraph office and the horse behind every career camera', () => {
    // The office is 2.8 m deep with a porch, its poles lead east: nothing of it may stand
    // between a stop's camera and the street, at any window size.
    // (The overview is not a stop: it stands high above the camp and looks over everything.)
    const stops = stations.filter((s) => /^career [0-6]\//.test(s.label));
    expect(stops).toHaveLength(7 * SIZES.length);
    for (const { label, station } of stops) {
      expect(station.position[2], label).toBeLessThan(TELEGRAPH.position[2] - 4);
      expect(station.position[2], label).toBeLessThan(CAMP.horse[2] - 4);
    }
  });

  it('keeps the props apart, inside the circle and clear of the fire and the wagons', () => {
    for (const [i, a] of PROPS.entries()) {
      const fromFire = Math.hypot(a.at[0], a.at[2]);
      expect(fromFire, a.name).toBeGreaterThan(1.5);
      expect(fromFire, a.name).toBeLessThan(WAGON_RING_RADIUS - 3);
      for (const w of wagons) {
        const [x, , z] = wagonPlacement(w).position;
        expect(Math.hypot(x - a.at[0], z - a.at[2]), a.name).toBeGreaterThan(3 + a.radius);
      }
      for (const b of PROPS.slice(i + 1)) {
        const apart = Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]);
        expect(apart, `${a.name}–${b.name}`).toBeGreaterThan(a.radius + b.radius + 0.5);
      }
    }
  });

  it('holds the rider, the campfire, the street and the whole name in the overlook on every screen', () => {
    const half = Math.tan((FOV_DEG * Math.PI) / 360);
    const words = ['NATHAN', 'WANGEMANN'];
    for (const [w, h] of SIZES) {
      const aspect = w / h;
      const s = stationFor({ space: 'home' }, ctx({ aspect, dock: dockInset(h) }));
      const fit = nameFit(words, aspect);
      const top =
        NAME.baseY + fit.height * (fit.lines.length + (fit.lines.length - 1) * NAME.lineGap);
      const [rx, ry, rz] = OVERLOOK.rider;
      const seen: [string, Vec3, number][] = [
        ['rider, saddle', [rx, ry + 1.6, rz], 0.9],
        ['rider, hat', [rx, ry + 2.6, rz], 0.95],
        ['campfire', CAMP.fire, 0.9],
        ['current role', [STREET.lastX, 0, STREET.z], 0.9],
        ['name, left foot', [NAME.x - fit.width / 2, NAME.baseY, NAME.z], 0.96],
        ['name, right top', [NAME.x + fit.width / 2, top, NAME.z], 0.96],
      ];
      for (const [what, p, within] of seen) {
        const [sx, sy] = onScreen(s.position, s.target, p);
        const where = `${what} at ${w}×${h}`;
        expect(Math.abs(sx), where).toBeLessThan(half * aspect * within);
        expect(Math.abs(sy), where).toBeLessThan(half * within);
      }
      // The fire stays above the dock, and the name is in the sky: above the far ground.
      const [, fireY] = onScreen(s.position, s.target, CAMP.fire);
      expect(fireY, `fire and dock at ${w}×${h}`).toBeGreaterThan(-half * (1 - 2 * dockInset(h)));
      expect(top, `name against the sky at ${w}×${h}`).toBeGreaterThan(s.position[1] + 4);
    }
  });

  it('sets the name on one line on a wide window and one word to a line on a narrow one', () => {
    const words = ['NATHAN', 'WANGEMANN'];
    expect(nameFit(words, 16 / 9).lines).toEqual([words]);
    expect(nameFit(words, 375 / 812).lines).toEqual([['NATHAN'], ['WANGEMANN']]);
    for (const aspect of [0.4, 0.46, 0.75, 1, 1.33, 16 / 9, 2.37, 3.5]) {
      const fit = nameFit(words, aspect);
      expect(fit.height).toBeGreaterThan(5);
      expect(fit.height).toBeLessThanOrEqual(NAME.maxHeight);
    }
  });

  it('centers every line of the name and keeps its letters inside the fitted width', () => {
    const words = ['NATHAN', 'WANGEMANN'];
    for (const aspect of [16 / 9, 375 / 812]) {
      const fit = nameFit(words, aspect);
      const letters = nameLetters(fit);
      expect(letters.map((l) => l.character).join('')).toBe('NATHANWANGEMANN');
      fit.lines.forEach((_, line) => {
        const on = letters.filter((l) => l.line === line);
        const left = on[0]!.x;
        const right = on.at(-1)!.x + on.at(-1)!.glyph.width * fit.height;
        expect(left + right).toBeCloseTo(0);
        expect(right - left).toBeLessThanOrEqual(fit.width + 1e-9);
      });
      // The last line stands on the mesa; a line above it is higher.
      expect(letters.at(-1)!.y).toBe(0);
      expect(letters[0]!.y).toBe(fit.lines.length > 1 ? fit.height * (1 + NAME.lineGap) : 0);
    }
  });

  it('stands the overlook camera behind the rider, above the rim and clear of him', () => {
    for (const aspect of [0.4, 0.46, 1, 16 / 9, 3.5]) {
      const s = stationFor({ space: 'home' }, ctx({ aspect }));
      expect(s.position[1]).toBeGreaterThan(OVERLOOK.height + 1.5);
      expect(s.position[2]).toBeGreaterThan(OVERLOOK.rider[2] + 5);
      expect(s.position[0]).toBeGreaterThan(OVERLOOK.rider[0] + 0.8);
    }
  });
});

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

/** Where `p` lands in a camera at `from` looking at `to`, as tangents: x right, y up. */
function onScreen(from: Vec3, to: Vec3, p: Vec3): [number, number] {
  const f = norm([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const r = norm([-f[2], 0, f[0]]);
  const u: Vec3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d: Vec3 = [p[0] - from[0], p[1] - from[1], p[2] - from[2]];
  const depth = dot(d, f);
  return [dot(d, r) / depth, dot(d, u) / depth];
}

function norm(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

describe('the signpost', () => {
  it('points each arm at its place', () => {
    const places = {
      career: [0, 0, STREET.z],
      projects: CAMP.fire,
      contact: TELEGRAPH.position,
    } as const;
    for (const arm of ['career', 'projects', 'contact'] as const) {
      const yaw = signpostYaw(arm);
      const dx = places[arm][0] - CAMP.signpost[0];
      const dz = places[arm][2] - CAMP.signpost[2];
      const length = Math.hypot(dx, dz);
      // The arm's direction, +X turned by the yaw, is the direction to the place.
      expect(Math.cos(yaw)).toBeCloseTo(dx / length);
      expect(-Math.sin(yaw)).toBeCloseTo(dz / length);
    }
  });

  it('points three different ways', () => {
    const yaws = (['career', 'projects', 'contact'] as const).map(signpostYaw);
    expect(Math.abs(yaws[0]! - yaws[1]!)).toBeGreaterThan(0.5);
    expect(Math.abs(yaws[1]! - yaws[2]!)).toBeGreaterThan(0.5);
    expect(Math.abs(yaws[0]! - yaws[2]!)).toBeGreaterThan(0.5);
  });
});

describe('the hitching post', () => {
  it('stands the horse side-on to the contact camera, head away from the office', () => {
    const facing: Vec3 = [Math.sin(HITCH.rotationY), 0, Math.cos(HITCH.rotationY)];
    const view: Vec3 = [Math.sin(TELEGRAPH.rotationY), 0, Math.cos(TELEGRAPH.rotationY)];
    expect(facing[0] * view[0] + facing[2] * view[2]).toBeCloseTo(0);
    const toOffice = [
      TELEGRAPH.position[0] - HITCH.position[0],
      TELEGRAPH.position[2] - HITCH.position[2],
    ] as const;
    expect(facing[0] * toOffice[0] + facing[2] * toOffice[1]).toBeLessThan(0);
    expect(HITCH.position).toBe(CAMP.horse);
  });
});

describe('far scenery', () => {
  it('stands the mesa bands behind the town, each further and taller than the last', () => {
    expect(MESA_BANDS.length).toBe(3);
    let z: number = STREET.z;
    let height = 0;
    for (const band of MESA_BANDS) {
      expect(band.z).toBeLessThan(z - 20);
      expect(band.maxHeight).toBeGreaterThan(height);
      z = band.z;
      height = band.maxHeight;
    }
  });

  it('keeps every band on the ground plane and inside the sky sphere (300 m)', () => {
    for (const band of MESA_BANDS) {
      expect(Math.abs(band.z)).toBeLessThan(GROUND_SIZE / 2);
      expect(Math.hypot(band.width / 2, band.z)).toBeLessThan(300 - 60);
    }
  });

  it('closes the basin east and west, and opens the haze for a camera far from the camp', () => {
    for (const side of ['east', 'west'] as const) {
      const bands = MESA_SIDES.filter((b) => b.side === side);
      expect(bands.length).toBe(2);
      expect(bands[1]!.z).toBeGreaterThan(bands[0]!.z + MESA_DEPTH);
      expect(bands[1]!.maxHeight).toBeGreaterThan(bands[0]!.maxHeight);
    }
    const haze = { near: 0, far: 0 };
    hazeAt(12, haze);
    expect(haze).toEqual({ near: FOG.near, far: FOG.far });
    hazeAt(90, haze);
    expect(haze).toEqual({ near: FOG_AFAR.near, far: FOG_AFAR.far });
    // The name's mesa is still seen through it from the rim, and the land's edge is not.
    const rim = stationFor({ space: 'home' }, ctx());
    expect(dist(rim.position, [NAME.x, NAME.baseY, NAME.z])).toBeLessThan(FOG_AFAR.far - 60);
    expect(FOG_AFAR.far).toBeLessThan(GROUND_SIZE / 2);
  });

  it('keeps the buttes and the river off the camp, the street and the trail between them', () => {
    for (const b of BUTTES) {
      expect(Math.hypot(b.x, b.z)).toBeGreaterThan(40 + b.radius * 1.6);
      // Clear of the street, which runs from x = stopX(0, 7) to STREET.lastX.
      const nearestX = Math.min(Math.max(b.x, stopX(0, 7)), STREET.lastX);
      expect(Math.hypot(b.x - nearestX, b.z - STREET.z)).toBeGreaterThan(20 + b.radius * 1.6);
    }
    for (const [x, z] of RIVER.course) {
      expect(Math.hypot(x, z)).toBeGreaterThan(40);
      if (x > stopX(0, 7) - 6 && x < STREET.lastX + 12) expect(z).toBeLessThan(STREET.z - 12);
    }
  });

  it('gives each band its own outline', () => {
    expect(new Set(MESA_BANDS.map((b) => b.seed)).size).toBe(MESA_BANDS.length);
  });

  it('hides the edge of the ground in the haze, and keeps the camp and the street clear', () => {
    expect(FOG.far).toBeLessThanOrEqual(GROUND_SIZE / 2);
    expect(FOG.near).toBeGreaterThan(WAGON_RING_RADIUS * 2);
    const camp = stationFor({ space: 'projects', project: null }, ctx({ aspect: 16 / 9 }));
    expect(dist(camp.position, [0, 0, STREET.z])).toBeLessThan(FOG.near + 8);
  });
});

describe('lights', () => {
  it('lets the fire light the whole camp, and leaves the street to the dusk', () => {
    expect(LIGHTS.fireReach).toBeGreaterThan(WAGON_RING_RADIUS + 3);
    expect(LIGHTS.fireReach).toBeLessThan(Math.abs(STREET.z));
    expect(LIGHTS.fireHeight).toBeGreaterThan(0);
    expect(LIGHTS.fireHeight).toBeLessThan(2);
  });

  it('keeps the afterglow low in the sky and near the sunset', () => {
    expect(LIGHTS.glowElevationDeg).toBeGreaterThan(0);
    expect(LIGHTS.glowElevationDeg).toBeLessThan(30);
    // Near enough to where the sun set to belong to it, far enough to light a side wall.
    expect(Math.abs(LIGHTS.glowBearingDeg)).toBeGreaterThanOrEqual(15);
    expect(Math.abs(LIGHTS.glowBearingDeg)).toBeLessThanOrEqual(45);
  });
});

describe('dockInset', () => {
  it("is the dock's height as a share of the window, within a limit", () => {
    expect(dockInset(720)).toBeCloseTo(DOCK.clearPx / 720, 10);
    expect(dockInset(1080)).toBeLessThan(dockInset(720));
    expect(dockInset(100)).toBe(DOCK.maxFraction);
    expect(dockInset(0)).toBe(DOCK.maxFraction);
  });
});

/** Whether a point on the ground is under the rim: the plateau or its spur. */
function overRock(x: number, z: number) {
  if (z >= OVERLOOK.edgeZ) return true;
  let inside = false;
  const spur = OVERLOOK.spur;
  for (let i = 0, j = spur.length - 1; i < spur.length; j = i++) {
    const [xi, zi] = spur[i]!;
    const [xj, zj] = spur[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

describe('the valley as the menu', () => {
  const places = waypoints(7);

  it("has the three sections in the dock's order", () => {
    expect(places.map((p) => p.space)).toEqual(['career', 'projects', 'contact']);
  });

  it('gives each place a target that holds it and stands on the ground', () => {
    const [street, camp, office] = places;
    for (const p of places) expect(p.center[1] - p.size[1] / 2).toBeCloseTo(0, 10);
    // Every stop on the street, every wagon, and the office.
    for (let i = 0; i < 7; i++) {
      expect(Math.abs(stopX(i, 7) - street!.center[0])).toBeLessThan(street!.size[0] / 2);
    }
    expect(WAGON_RING_RADIUS).toBeLessThan(camp!.size[0] / 2);
    expect(office!.center[0]).toBe(TELEGRAPH.position[0]);
    expect(office!.center[2]).toBe(TELEGRAPH.position[2]);
  });

  it('keeps the targets apart on the ground', () => {
    const apart = (a: (typeof places)[number], b: (typeof places)[number]) =>
      Math.abs(a.center[0] - b.center[0]) >= (a.size[0] + b.size[0]) / 2 ||
      Math.abs(a.center[2] - b.center[2]) >= (a.size[2] + b.size[2]) / 2;
    expect(apart(places[0]!, places[1]!)).toBe(true);
    expect(apart(places[1]!, places[2]!)).toBe(true);
    expect(apart(places[0]!, places[2]!)).toBe(true);
  });

  it('pins each label where the home camera sees it, clear of the dock', () => {
    const half = Math.tan((FOV_DEG * Math.PI) / 360);
    const sizes = [
      [360, 640],
      [375, 812],
      [768, 1024],
      [1024, 768],
      [1280, 720],
      [1920, 1080],
      [2560, 1080],
      [812, 375],
      [667, 375],
    ] as const;
    for (const [width, height] of sizes) {
      const aspect = width / height;
      const dock = dockInset(height);
      const home = stationFor({ space: 'home' }, ctx({ aspect, dock }));
      for (const p of places) {
        const [sx, sy] = onScreen(home.position, home.target, p.label);
        const across = (sx / (half * aspect) + 1) / 2;
        const down = (1 - sy / half) / 2;
        const where = `${p.space} at ${width}x${height}`;
        // On an upright phone the office stands past the window's right edge, and its label is
        // not shown; the dock still leads there.
        if (p.space !== 'contact' || aspect > 1) {
          expect(across, where).toBeGreaterThan(0.05);
          expect(across, where).toBeLessThan(0.95);
        }
        expect(down, where).toBeGreaterThan(0.1);
        expect(down, where).toBeLessThan(1 - dock);
      }
    }
  });
});

describe("a place's name beside home's title and facts", () => {
  const label = { left: -35, top: 4, right: 35, bottom: 26 };
  const block = { left: 16, top: 471, right: 336, bottom: 555 };

  it('stays at its place while it is apart from them', () => {
    expect(labelClearOf(260, 400, label, block)).toBe(400);
    expect(labelClearOf(260, 560, label, block)).toBe(560);
    expect(labelClearOf(400, 480, label, block)).toBe(480);
  });

  it('rises to stand just above them where it would lie on them', () => {
    for (const y of [445, 465, 500, 540]) {
      const bottom = labelClearOf(260, y, label, block) + label.bottom;
      expect(bottom, `pinned at ${y}`).toBe(465);
    }
  });
});
