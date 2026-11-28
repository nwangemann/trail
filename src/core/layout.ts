import type { Route } from './route.ts';

/**
 * Where everything stands, and where the camera stands to look at it. One unit is one metre,
 * +Y is up, and the sun sets toward −Z: the home view looks from +Z across the campfire to the
 * town on the horizon. Pure numbers; the scene reads them, and docs/world.md has the map.
 */
export type Vec3 = readonly [x: number, y: number, z: number];

/** Vertical field of view of the camera, in degrees. */
export const FOV_DEG = 45;

/** The camp at the centre of the world. */
export const CAMP = {
  fire: [0, 0, 0],
  /** The signpost whose arms point to the three spaces. */
  signpost: [3.2, 0, 3.4],
  /** The cactus guide, by the visitor's left hand in the home view. */
  cactus: [-4.2, 0, 3],
  /**
   * Where the figure stands by the fire, as he is today, in every space but career. In the
   * career space a second figure walks the street (docs/world.md, "The figure").
   */
  figure: [-1.7, 0, 0.9],
  /** The horse, hitched outside the telegraph office. */
  horse: [10, 0, -4],
} as const satisfies Record<string, Vec3>;

// ── Projects: six wagons in a circle round the fire ─────────────────────────

export const WAGON_COUNT = 6;
/** Distance from the fire to the centre of each wagon. */
export const WAGON_RING_RADIUS = 6.5;

/**
 * The bearing of wagon `index`, in radians from +Z toward +X. The wagons sit at 30°, 90°, …,
 * 330°, which leaves a gap at 0° (where the home camera looks in) and at 180° (the trail to
 * town).
 */
export function wagonBearing(index: number): number {
  return ((30 + 60 * index) * Math.PI) / 180;
}

export interface Placement {
  position: Vec3;
  /** Rotation about +Y, in radians, that turns a model built facing +Z to face the fire. */
  rotationY: number;
}

/** Wagon `index` (0–5): its centre on the ground, turned so its open side faces the fire. */
export function wagonPlacement(index: number): Placement {
  const bearing = wagonBearing(index);
  return {
    position: [WAGON_RING_RADIUS * Math.sin(bearing), 0, WAGON_RING_RADIUS * Math.cos(bearing)],
    rotationY: bearing + Math.PI,
  };
}

// ── Career: main street, across the horizon ─────────────────────────────────

export const STREET = {
  /** The line the buildings stand on. */
  z: -24,
  /** The line the figure walks, in front of the buildings. */
  walkZ: -21,
  /** Distance between neighbouring stops. */
  spacing: 6,
} as const;

/** X of stop `index` out of `count`: evenly spaced, centred on x = 0, oldest on the left. */
export function stopX(index: number, count: number): number {
  return (index - (count - 1) / 2) * STREET.spacing;
}

/** Where the building of stop `index` stands. Buildings face +Z, toward the camp. */
export function stopPlacement(index: number, count: number): Placement {
  return { position: [stopX(index, count), 0, STREET.z], rotationY: 0 };
}

/**
 * Where the figure stands for a walk position `t` measured in stops: 0 is the first stop,
 * 2.5 is halfway between the third and fourth. Clamped to the street.
 */
export function walkerPosition(t: number, count: number): Vec3 {
  const clamped = Math.min(Math.max(t, 0), Math.max(count - 1, 0));
  return [stopX(clamped, count), 0, STREET.walkZ];
}

// ── Contact: the telegraph office ───────────────────────────────────────────

/** Unit vector from the office toward the camera that looks at it. */
const OFFICE_VIEW: Vec3 = [-0.6, 0, 0.8];

export const TELEGRAPH: Placement = {
  position: [13, 0, -7],
  rotationY: Math.atan2(OFFICE_VIEW[0], OFFICE_VIEW[2]),
};

// ── Camera stations ─────────────────────────────────────────────────────────

export interface Station {
  position: Vec3;
  target: Vec3;
}

/**
 * How far back a camera must stand for `width` metres to span the view, for a vertical field
 * of view and a viewport aspect ratio (width ÷ height). A narrow phone needs to stand further.
 */
export function fitDistance(width: number, fovDeg: number, aspect: number): number {
  const halfHeight = Math.tan((fovDeg * Math.PI) / 360);
  return width / (2 * halfHeight * Math.max(aspect, 0.1));
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface StationContext {
  /** Viewport width ÷ height. */
  aspect: number;
  /** Index of the route's career stop, or −1 for none. */
  stopIndex: number;
  stopCount: number;
  /** Index of the route's project (0–5), or −1 for none. */
  projectIndex: number;
}

/**
 * Where the camera rests for a route. Every station frames a fixed width of the world, so a
 * portrait phone stands further back and sees the same things as a wide monitor. The camera
 * rig eases between stations (ADR 3); this function is the only place they are defined.
 */
export function stationFor(route: Route, ctx: StationContext): Station {
  const fit = (width: number) => fitDistance(width, FOV_DEG, ctx.aspect);

  if (route.space === 'career') {
    if (ctx.stopIndex < 0) {
      // The whole street. A narrow screen cannot hold it, so the distance is capped and the
      // overview shows the middle of the street; the stops are still one step away.
      const width = Math.max(ctx.stopCount - 1, 0) * STREET.spacing + 8;
      const d = clamp(fit(width), 14, 60);
      return { position: [0, 5, STREET.z + d], target: [0, 3, STREET.z] };
    }
    // One stop, with its neighbours at the edges on a wide screen.
    const x = stopX(ctx.stopIndex, ctx.stopCount);
    const d = clamp(fit(7), 8, 17);
    return { position: [x, 2.6, STREET.z + d], target: [x, 2.4, STREET.z] };
  }

  if (route.space === 'projects') {
    if (ctx.projectIndex < 0) {
      // Above and in front of the circle, so all six wagons are in view at once.
      const d = clamp(fit(16), 15, 34);
      return { position: [0, 0.8 + 0.64 * d, 0.77 * d], target: [0, 0.8, 0] };
    }
    // On the line from the fire to the wagon, the same distance from every wagon.
    const bearing = wagonBearing(ctx.projectIndex);
    const d = clamp(fit(4), 4, 9.5);
    const radius = WAGON_RING_RADIUS - d;
    const [wx, , wz] = wagonPlacement(ctx.projectIndex).position;
    return {
      position: [radius * Math.sin(bearing), 1.7, radius * Math.cos(bearing)],
      target: [wx, 1.5, wz],
    };
  }

  if (route.space === 'contact') {
    const [ox, , oz] = TELEGRAPH.position;
    const d = clamp(fit(6), 6, 14);
    return {
      position: [ox + OFFICE_VIEW[0] * d, 2, oz + OFFICE_VIEW[2] * d],
      target: [ox, 2, oz],
    };
  }

  // Home: across the fire to the town and the sunset.
  const d = clamp(fit(14), 11, 26);
  return { position: [0, 2.4, d], target: [0, 1.6, -6] };
}
