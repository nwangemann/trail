import { lineWidth, setLine, type Glyph } from './glyphs.ts';
import type { Route } from './route.ts';

/**
 * Where everything stands, and where the camera stands to look at it. One unit is one meter,
 * +Y is up, and the sun sets toward −Z: the home view looks from +Z across the campfire to the
 * town on the horizon. Pure numbers; the scene reads them, and docs/world.md has the map.
 */
export type Vec3 = readonly [x: number, y: number, z: number];

/** Vertical field of view of the camera, in degrees. */
export const FOV_DEG = 45;
const HALF_FOV_TAN = Math.tan((FOV_DEG * Math.PI) / 360);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The camp at the center of the world. */
export const CAMP = {
  fire: [0, 0, 0],
  /*
   * The props stand where no camera goes: a panel shifts a project camera sideways off the line
   * from the fire to its wagon, so the clear places were found by testing every station at real
   * window sizes (layout.test.ts, "camp props and the cameras").
   */
  /** The signpost whose arms point to the three spaces, right of the fire in the home view. */
  signpost: [4.5, 0, -2.5],
  /** The cactus guide, left of the fire in the home view. */
  cactus: [-4.5, 0, -2.6],
  /**
   * Where the figure stands by the fire, as he is today, in every space but career. In the
   * career space a second figure walks the street (docs/world.md, "The figure").
   */
  figure: [-1.8, 0, 0],
  /** The horse, hitched beside the telegraph office, to the left of it as the camera sees it. */
  horse: [12.7, 0, 6.6],
} as const satisfies Record<string, Vec3>;

// ── Projects: six wagons in a circle round the fire ─────────────────────────

export const WAGON_COUNT = 6;
/**
 * Distance from the fire to the center of each wagon. Wide enough that the camera looking at
 * one wagon stands between it and the fire, with the fire behind it, on a landscape screen.
 */
export const WAGON_RING_RADIUS = 8.5;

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

/** Wagon `index` (0–5): its center on the ground, turned so its open side faces the fire. */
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
  /** Distance between neighboring stops. */
  spacing: 6,
  /**
   * X of the latest stop, the current role. It stands straight behind the fire in the home
   * view, and the earlier stops run off to the left of it: what is shown by default is the
   * most recent experience (docs/world.md, "Most recent first").
   */
  lastX: 0,
} as const;

/** X of stop `index` out of `count`: evenly spaced, oldest on the left, the latest at `lastX`. */
export function stopX(index: number, count: number): number {
  return STREET.lastX - (Math.max(count - 1, 0) - index) * STREET.spacing;
}

/** X of the middle of the street. */
export function streetCenterX(count: number): number {
  return STREET.lastX - (Math.max(count - 1, 0) * STREET.spacing) / 2;
}

/** The career overview: how far back it may stand, and the room it leaves beyond the end stops. */
export const OVERVIEW = { farthest: 60, margin: 4 } as const;

/**
 * The frame of a career stop's view. The camera stands at `eyeY`, far enough back for `height`
 * meters, and tilts so the ground at (`groundY`, `groundZ`), just in front of the mileposts,
 * lies on the lower edge of the free part of the window.
 */
export const STOP_VIEW = { eyeY: 3.2, height: 11.2, groundY: -0.15, groundZ: -19.5 } as const;

/** Where the building of stop `index` stands. Buildings face +Z, toward the camp. */
export function stopPlacement(index: number, count: number): Placement {
  return { position: [stopX(index, count), 0, STREET.z], rotationY: 0 };
}

/**
 * Mileposts stand in front of the walk line, toward the camp, so their boards face the visitor.
 * They keep to four places either side of where the figure stands, so none hides him.
 */
export const MILEPOST = {
  z: STREET.walkZ + 1.2,
  /** Offsets from the stop along X, left to right. */
  slots: [-2.3, -1.3, 1.3, 2.3],
} as const;

/**
 * Where milepost `index` of `count` stands at stop `stop` of `stops`. Mileposts are in the
 * order of their milestones, left to right. One or two take the places nearest the figure;
 * three add the far right, four fill every place; more than four share the stop's width evenly
 * (and may then stand in front of him).
 */
export function milepostPosition(stop: number, stops: number, index: number, count: number): Vec3 {
  const x = stopX(stop, stops);
  const slots = MILEPOST.slots;
  if (count > slots.length) {
    const span = slots[slots.length - 1]! - slots[0]!;
    return [x + slots[0]! + (span * index) / (count - 1), 0, MILEPOST.z];
  }
  // The first place used, so that the posts in use are as near the middle as they can be.
  const first = count === 1 ? 2 : count === 4 ? 0 : 1;
  return [x + slots[Math.min(first + index, slots.length - 1)]!, 0, MILEPOST.z];
}

/** Small lanterns along the street behind the figure at the last stop: one per engineer. */
export const STREET_LANTERNS = { count: 8, spacing: 1.2, height: 1.6 } as const;

/**
 * Lantern `index` (0 is nearest the last stop), on its post just behind the walk line, in front
 * of the boardwalks.
 */
export function streetLanternPosition(index: number, stops: number): Vec3 {
  const last = stopX(stops - 1, stops);
  return [last - 1.5 - index * STREET_LANTERNS.spacing, 0, STREET.walkZ - 0.35];
}

// ── Contact: the telegraph office ───────────────────────────────────────────

/*
 * The office stands east of the camp, outside the wagon circle and behind every camera that
 * looks at a career stop: those stand between the camp and the street, as far back as
 * z = −4 on a phone, and an office in that strip hid the stop behind its roof.
 */
/** Unit vector from the office toward the camera that looks at it. */
// It points away from the camp, so that on any screen the contact camera stands outside the
// wagon circle.
const OFFICE_VIEW: Vec3 = [0.196, 0, 0.981];

export const TELEGRAPH: Placement = {
  position: [15.5, 0, 4.5],
  rotationY: Math.atan2(OFFICE_VIEW[0], OFFICE_VIEW[2]),
};

/**
 * The horse at the hitching post: side-on to the contact camera, its head away from the
 * office, so its outline is clear against the ground and the sky. The rail stands across its
 * chest.
 */
export const HITCH: Placement = {
  position: CAMP.horse,
  rotationY: TELEGRAPH.rotationY - Math.PI / 2,
};

/** The places the signpost's arms point to. */
export type SignpostArm = 'career' | 'projects' | 'contact';

/**
 * The rotation about +Y, in radians, that turns a signpost arm built pointing along +X toward
 * its place: the middle of main street, the fire at the heart of the wagon circle, or the
 * telegraph office. Computed from the positions, so the arms stay true if anything moves.
 */
export function signpostYaw(arm: SignpostArm): number {
  const to: Vec3 =
    arm === 'career' ? [0, 0, STREET.z] : arm === 'projects' ? CAMP.fire : TELEGRAPH.position;
  // A turn of θ about +Y carries +X to (cos θ, 0, −sin θ).
  return Math.atan2(-(to[2] - CAMP.signpost[2]), to[0] - CAMP.signpost[0]);
}

// ── Far scenery: mesas, ground and haze ─────────────────────────────────────

export interface MesaBand {
  /** The line the band stands on; it is a flat silhouette facing the camp. */
  z: number;
  /** Its length along X, centered on x = 0. */
  width: number;
  /** Height of its tallest mesa. */
  maxHeight: number;
  /** Chooses its outline (`core/mesa.ts`): the same seed always gives the same shapes. */
  seed: number;
  /** Which side of the basin it closes; a band toward the sunset (`north`) when left out. */
  side?: 'north' | 'east' | 'west';
  /** Where its middle lies along its own length: x for a north band, z for a side band. */
  along?: number;
}

/** Three bands of mesas behind the town, nearest first; each is taller and further away. */
export const MESA_BANDS: readonly MesaBand[] = [
  { z: -60, width: 300, maxHeight: 9, seed: 7 },
  { z: -90, width: 300, maxHeight: 14, seed: 43 },
  { z: -130, width: 300, maxHeight: 20, seed: 66 },
];

/** How far back from its skyline each band's top runs, meters: seen only from above. */
export const MESA_DEPTH = 34;

/**
 * The ranges that close the basin to the east and the west, two to a side, the outer taller.
 * They run from behind the name's mesa to the rim, so no view sees where the land ends.
 */
export const MESA_SIDES: readonly MesaBand[] = [
  { side: 'east', z: 128, along: -45, width: 260, maxHeight: 15, seed: 21 },
  { side: 'east', z: 168, along: -45, width: 270, maxHeight: 27, seed: 88 },
  { side: 'west', z: 128, along: -45, width: 260, maxHeight: 15, seed: 34 },
  { side: 'west', z: 168, along: -45, width: 270, maxHeight: 27, seed: 55 },
];

/** Lone buttes on the basin floor: they frame the view from the rim. */
export const BUTTES = [
  { x: 84, z: -30, radius: 12, height: 31, seed: 3 },
  { x: -96, z: -58, radius: 15, height: 25, seed: 5 },
  { x: 98, z: 30, radius: 14, height: 22, seed: 9 },
] as const;

/**
 * The river: it comes out of the eastern ranges, runs behind the town, turns round the old end
 * of the street and leaves under the rim in the west. `[x, z]` points of its middle.
 */
export const RIVER = {
  width: 5.5,
  course: [
    [150, -62],
    [96, -50],
    [48, -55],
    [8, -43],
    [-34, -45],
    [-62, -36],
    [-76, -14],
    [-80, 12],
    [-96, 36],
    [-112, 62],
    [-118, 92],
  ],
} as const satisfies { width: number; course: readonly (readonly [number, number])[] };

/** The ground is one square plane this long on each side, centered on the fire. */
export const GROUND_SIZE = 1200;

/** Distance haze: none nearer than `near`, complete from `far`, measured from the camera. */
export const FOG = { near: 40, far: 200 } as const;

/**
 * From far outside the camp the haze stands further off, or the rim would look into a wall of
 * it: between `from` and `to` meters from the fire, over the ground, it opens from `FOG` to
 * this. Complete before the camera's far plane, so the land's edge is never seen.
 */
export const FOG_AFAR = { near: 95, far: 385, from: 50, to: 78 } as const;

/**
 * How far outside the camp a camera is, from 0 (anywhere a section's camera stands) to 1 (out
 * on the rim), by its distance from the fire over the ground. The haze and the hour of the
 * sky both follow it: out on the rim it is golden hour, and the sun goes down on the way in.
 */
export function afar(distance: number): number {
  const t = clamp((distance - FOG_AFAR.from) / (FOG_AFAR.to - FOG_AFAR.from), 0, 1);
  return t * t * (3 - 2 * t);
}

/** The haze for a camera `distance` meters from the fire, over the ground, written to `out`. */
export function hazeAt(distance: number, out: { near: number; far: number }): void {
  const t = afar(distance);
  out.near = FOG.near + (FOG_AFAR.near - FOG.near) * t;
  out.far = FOG.far + (FOG_AFAR.far - FOG.far) * t;
}

/**
 * Small detail (lettering, the models on the wagons, the mileposts) is drawn only for a camera
 * within this many meters of it, over the ground. Every section's camera stands nearer than
 * that to what it shows (the career overview on a portrait phone is the furthest, 66 m from
 * the street); from the rim, 75 m and more from the nearest wagon, where each would be a few
 * pixels, none of it is drawn. The finest detail (the models on the wagons, the lettering and
 * glow of the mileposts) is drawn only within `fine` meters: a stop's or a project's own
 * camera, and the projects overview. So a camera crossing the basin never draws everything
 * at once.
 */
export const DETAIL = { within: 70, fine: 55 } as const;

/** Whether detail `distance` meters from the camera, over the ground, is drawn. */
export function detailShown(distance: number, fine = false): boolean {
  return distance < (fine ? DETAIL.fine : DETAIL.within);
}

// ── The valley as the menu ──────────────────────────────────────────────────

/**
 * A place seen from the rim that opens a section: from home, the street, the camp and the
 * telegraph office are each one large click target with a label pinned beside it.
 */
export interface Waypoint {
  space: 'career' | 'projects' | 'contact';
  /** The click target: a box round the whole place, by its center and its size. */
  center: Vec3;
  size: Vec3;
  /** Where the glow that answers the pointer hangs. */
  glow: Vec3;
  /** The point the label is pinned to, and whether the label hangs below it or sits above. */
  label: Vec3;
  below: boolean;
}

/** How far the street's target reaches past its end buildings, its height and its depth, meters. */
const STREET_TARGET = { past: 4, height: 9, depth: 8 } as const;
/** The camp's target stands this far outside the wagon ring; the office's is this wide and tall. */
const CAMP_TARGET = { outside: 2, height: 5 } as const;
const OFFICE_TARGET = { width: 7, height: 6 } as const;

/**
 * The three places in the dock's order, for a street of `stops` buildings. The targets do not
 * overlap on the ground, and each label is pinned clear of the other two places: the street's
 * above its current role, the camp's in front of the wagons, the office's above its roof.
 */
export function waypoints(stops: number): readonly Waypoint[] {
  const camp = (WAGON_RING_RADIUS + CAMP_TARGET.outside) * 2;
  const [ox, , oz] = TELEGRAPH.position;
  return [
    {
      space: 'career',
      center: [streetCenterX(stops), STREET_TARGET.height / 2, STREET.z],
      size: [
        Math.max(stops - 1, 0) * STREET.spacing + STREET_TARGET.past * 2,
        STREET_TARGET.height,
        STREET_TARGET.depth,
      ],
      glow: [STREET.lastX, 2, STREET.z],
      label: [STREET.lastX, STREET_TARGET.height, STREET.z],
      below: false,
    },
    {
      space: 'projects',
      center: [CAMP.fire[0], CAMP_TARGET.height / 2, CAMP.fire[2]],
      size: [camp, CAMP_TARGET.height, camp],
      glow: [CAMP.fire[0], 2, CAMP.fire[2]],
      label: [CAMP.fire[0], 0, CAMP.fire[2] + camp / 2 + 1],
      below: true,
    },
    {
      space: 'contact',
      center: [ox, OFFICE_TARGET.height / 2, oz],
      size: [OFFICE_TARGET.width, OFFICE_TARGET.height, OFFICE_TARGET.width],
      glow: [ox, 2, oz],
      label: [ox, OFFICE_TARGET.height - 1, oz],
      below: false,
    },
  ];
}

/** A box on the screen, CSS pixels from the window's corner. */
export interface ScreenBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A place's name keeps this far above home's title and facts, CSS pixels. */
const LABEL_GAP_PX = 6;

/**
 * How far down the window a label is pinned so that it does not lie on `block`: `y` itself
 * where they are apart, and otherwise the height that sets the label just above the block.
 * `label` is the label's box measured from its pin.
 */
export function labelClearOf(x: number, y: number, label: ScreenBox, block: ScreenBox): number {
  const beside = x + label.right <= block.left || x + label.left >= block.right;
  const above = y + label.bottom + LABEL_GAP_PX <= block.top;
  const under = y + label.top >= block.bottom;
  return beside || above || under ? y : block.top - LABEL_GAP_PX - label.bottom;
}

/** Where the lights stand (the scene sets their color and strength). */
export const LIGHTS = {
  /** The fire's light is this high above `CAMP.fire`… */
  fireHeight: 0.9,
  /** …and reaches this far: past the wagons, short of the street. */
  fireReach: 22,
  /** The afterglow of the sunset shines from this many degrees above the horizon… */
  glowElevationDeg: 12,
  /**
   * …and from this many degrees left of −Z, where the sun set. Straight from behind it would
   * light only the backs of the buildings; from a little to one side it catches a side wall of
   * each, so they have form.
   */
  glowBearingDeg: 30,
} as const;

// ── The overlook: a rim of rock south of the camp, looking into the sunset ──

/**
 * The rim. South of `edgeZ` the land stands `height` above the basin; a spur of rock runs out
 * from the cliff toward the camp, and the rider sits his horse near its point.
 */
export const OVERLOOK = {
  height: 22,
  edgeZ: 84,
  /**
   * The spur's outline on the ground, as [x, z] corners from its left root round its point to
   * its right root. Its right edge runs almost straight back from the point, so a camera
   * behind the rider sees down into the basin just to his right.
   */
  spur: [
    [-22, 84],
    [-11.5, 73.5],
    [-8.8, 71],
    [-7.3, 71.8],
    [-6.5, 84],
  ],
  /** Where the horse stands, and the way it faces: toward the sunset, a little to the right. */
  rider: [-8.2, 22, 74.6],
  riderFacing: Math.PI - 0.22,
} as const satisfies {
  height: number;
  edgeZ: number;
  spur: readonly (readonly [number, number])[];
  rider: Vec3;
  riderFacing: number;
};

/**
 * The windward corner of the box of dust blown off the rim (`RIM_DUST` in `core/ambient.ts`):
 * on the rock left of the rider, so the dust crosses in front of him and out over the basin.
 */
export const RIM_DUST_FROM: Vec3 = [
  OVERLOOK.rider[0] - 13,
  OVERLOOK.height + 0.1,
  OVERLOOK.rider[2] + 1,
];

/**
 * The name on the horizon: monument letters on a mesa far behind the town. `x` and `z` are the
 * middle of the line of letters and `baseY` the mesa's top, where they stand, about level
 * with the eye of a camera on the rim, so the letters rise into the sky.
 */
export const NAME = {
  x: -3,
  z: -165,
  baseY: 23,
  /** A letter is never taller than this, meters… */
  maxHeight: 16,
  /** …nor a line narrower in letters than this before the name breaks into two lines. */
  minHeight: 9,
  /** Two lines are capped lower, so the stack does not tower. */
  maxStackedHeight: 13,
  /** Gap between two lines, per meter of letter height. */
  lineGap: 0.28,
  /** The share of the window's width one line, and the wider of two lines, may take. */
  fill: 0.6,
  stackedFill: 0.86,
  /**
   * The mesa under the letters, as [x, z] corners: a long table whose front edge bows toward
   * the camp. Its skirt is the same outline pushed `skirt` meters further forward, at
   * `skirtHeight`.
   */
  mesa: [
    [-170, -159],
    [-84, -154],
    [58, -153],
    [164, -158],
    [164, -205],
    [-170, -205],
  ],
  skirt: 11,
  skirtHeight: 9,
} as const;

export interface NameFit {
  /** The words on each line. */
  lines: readonly (readonly string[])[];
  /** Height of a letter, meters. */
  height: number;
  /** Width of the widest line, meters. */
  width: number;
}

/** Width of the words set on one line, for each meter of letter height (`core/glyphs.ts`). */
const lineUnits = (words: readonly string[]) => lineWidth(words.join(' '));

/**
 * How the name is set for a window of this shape: on one line where that leaves the letters
 * tall enough, otherwise one word to a line. The letters are sized so the name takes a fixed
 * share of the window's width as the overlook camera sees it.
 */
export function nameFit(words: readonly string[], aspect: number): NameFit {
  const distance = overlookEye(aspect)[2] - NAME.z;
  const visible = 2 * HALF_FOV_TAN * distance * Math.max(aspect, 0.1);
  const one = lineUnits(words);
  const single = Math.min(NAME.maxHeight, (NAME.fill * visible) / one);
  if (single >= NAME.minHeight || words.length < 2) {
    return { lines: [words], height: single, width: single * one };
  }
  const widest = Math.max(...words.map((w) => lineUnits([w])));
  const height = Math.min(NAME.maxStackedHeight, (NAME.stackedFill * visible) / widest);
  return { lines: words.map((w) => [w]), height, width: height * widest };
}

export interface NameLetter {
  character: string;
  glyph: Glyph;
  /** The letter's lower left corner, as meters right of `NAME.x` and above the line's foot. */
  x: number;
  y: number;
  /** Which line it is on, counted from the top, and which letter of the whole name. */
  line: number;
  index: number;
}

/**
 * Every letter of the name as `fit` sets it: each line centered on `NAME.x`, the last line's
 * foot at 0 and the lines above it `NAME.lineGap` apart. Positions are in meters.
 */
export function nameLetters(fit: NameFit): NameLetter[] {
  const out: NameLetter[] = [];
  fit.lines.forEach((words, line) => {
    const text = words.join(' ');
    const left = (-lineWidth(text) * fit.height) / 2;
    const y = (fit.lines.length - 1 - line) * fit.height * (1 + NAME.lineGap);
    for (const set of setLine(text)) {
      out.push({
        character: set.character,
        glyph: set.glyph,
        x: left + set.x * fit.height,
        y,
        line,
        index: out.length,
      });
    }
  });
  return out;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 on a portrait phone, 1 from a 16:10 window up. */
const wideness = (aspect: number) => clamp((aspect - 0.46) / 1.14, 0, 1);

/**
 * Where the overlook camera stands: behind the rider and to his right, a little above the rim.
 * A wide window stands further to the side and nearer, so he is large at the left of the
 * frame; a narrow one stands almost straight behind him.
 */
function overlookEye(aspect: number): Vec3 {
  const w = wideness(aspect);
  const [rx, ry, rz] = OVERLOOK.rider;
  return [rx + mix(0.95, 4.4, w), ry + mix(3.3, 2.15, w), rz + mix(11.5, 7.6, w)];
}

/**
 * The overlook: the rider on the rim at the left, the basin below, and the name on the horizon
 * with the sun behind it. The horizon lies on the upper third of the window, and on a wide
 * window the camera turns a little left, which puts the sun and the name right of center.
 */
export function overlookStation(aspect: number): Station {
  const w = wideness(aspect);
  const position = overlookEye(aspect);
  const distance = position[2] - NAME.z;
  // The horizon this share of the way down the window, and the sun this share of the half
  // width right of the middle.
  const down = (1 - 2 * mix(0.3, 0.36, w)) * HALF_FOV_TAN;
  const left = 0.2 * w * HALF_FOV_TAN * Math.max(aspect, 0.1);
  return {
    position,
    target: [NAME.x - left * distance, position[1] - down * distance, NAME.z],
    focus: [NAME.x, NAME.baseY, NAME.z],
  };
}

// ── Camera stations ─────────────────────────────────────────────────────────

export interface Station {
  position: Vec3;
  target: Vec3;
  /** What the station is about: the middle of the thing being shown. */
  focus: Vec3;
}

/**
 * The part of the window a panel covers while one stop, one project or the contact card is
 * open, as fractions of the window. The interface lays its panel out from the same numbers
 * (`PANEL`), so the camera can keep its subject in the part that stays free.
 */
export interface Inset {
  /** Covered on the right: a side panel on a wide window. */
  right: number;
  /** Covered at the bottom: a sheet on a narrow window. */
  bottom: number;
}

export const PANEL = {
  /** A side panel is this wide at most, in CSS pixels… */
  sideWidthPx: 420,
  /** …and never more than this share of the window. */
  sideMaxFraction: 0.4,
  /** Windows narrower than this, or taller than wide, get a bottom sheet instead. */
  sideMinWindowPx: 720,
  /** The share of the window's height the bottom sheet may take. */
  sheetFraction: 0.45,
} as const;

export const NO_INSET: Inset = { right: 0, bottom: 0 };

/** Where the panel goes for a window of `width` × `height` CSS pixels. */
export function panelInset(width: number, height: number): Inset {
  if (width >= PANEL.sideMinWindowPx && width >= height) {
    return { right: Math.min(PANEL.sideMaxFraction, PANEL.sideWidthPx / width), bottom: 0 };
  }
  return { right: 0, bottom: PANEL.sheetFraction };
}

/**
 * The dock at the foot of the window (`.dock` in `styles/world.css`): links 44 px tall, in a bar with
 * 4 px of padding and a 1 px border, 12 px above the edge. With a little air above it, the
 * lowest `clearPx` of the window is not free for the scene's subject.
 */
export const DOCK = {
  clearPx: 72,
  /** On a very short window the dock is not given more than this share of the height. */
  maxFraction: 0.3,
} as const;

/** The share of a window `height` CSS pixels tall that the dock covers, from the bottom. */
export function dockInset(height: number): number {
  return Math.min(DOCK.maxFraction, DOCK.clearPx / Math.max(height, 1));
}

export interface StationContext {
  /** Viewport width ÷ height. */
  aspect: number;
  /** Index of the route's career stop, or −1 for none. */
  stopIndex: number;
  stopCount: number;
  /** Index of the route's project (0–5), or −1 for none. */
  projectIndex: number;
  /** What a panel covers when one is open (`panelInset`). Overviews and home ignore it. */
  inset: Inset;
  /** The share of the window's height the dock covers (`dockInset`). */
  dock: number;
}

/** A thing to frame: a box `width` × `height` round `center`, seen from the `toward` side. */
interface Subject {
  center: Vec3;
  width: number;
  height: number;
  /** Horizontal unit vector from the subject toward the camera, as [x, z]. */
  toward: readonly [number, number];
  /** Camera height above the subject's center, per meter of horizontal distance. */
  rise: number;
  /** Limits on the straight-line distance from camera to subject. */
  min: number;
  max: number;
  inset: Inset;
}

/**
 * Stands the camera so the subject fills the free part of the window (the part no panel
 * covers), then shifts the view so the subject sits in the middle of that part: sideways by
 * moving camera and target together, and upward by tilting down.
 */
function frame(s: Subject, aspect: number): Station {
  const a = Math.max(aspect, 0.1);
  const freeW = 1 - s.inset.right;
  const freeH = 1 - s.inset.bottom;
  const forWidth = s.width / (2 * HALF_FOV_TAN * a * freeW);
  const forHeight = s.height / (2 * HALF_FOV_TAN * freeH);
  const d = clamp(Math.max(forWidth, forHeight), s.min, s.max);
  const horizontal = d / Math.hypot(1, s.rise);
  const [tx, tz] = s.toward;

  const visibleW = 2 * HALF_FOV_TAN * d * a;
  const visibleH = 2 * HALF_FOV_TAN * d;
  // The camera's right-hand direction when it looks back along `toward`.
  const side = (s.inset.right / 2) * visibleW;
  const sx = tz * side;
  const sz = -tx * side;
  const drop = (s.inset.bottom / 2) * visibleH;

  return {
    position: [
      s.center[0] + tx * horizontal + sx,
      s.center[1] + s.rise * horizontal,
      s.center[2] + tz * horizontal + sz,
    ],
    target: [s.center[0] + sx, s.center[1] - drop, s.center[2] + sz],
    focus: s.center,
  };
}

/**
 * Where the camera rests for a route. Every station frames a fixed size of the world, so a
 * portrait phone stands further back and sees the same things as a wide monitor. The camera
 * rig eases between stations (ADR 3); this function is the only place they are defined.
 */
export function stationFor(route: Route, ctx: StationContext): Station {
  if (route.space === 'career') {
    if (ctx.stopIndex < 0) {
      // The whole street, from high on the camp side so the wagons do not hide it. A narrow
      // screen cannot hold it all: the distance is capped, and the view then keeps to the
      // recent end of the street, with the current role near its right edge.
      const width = Math.max(ctx.stopCount - 1, 0) * STREET.spacing + OVERVIEW.margin * 2;
      const a = Math.max(ctx.aspect, 0.1);
      const seen = Math.min(width, 2 * HALF_FOV_TAN * OVERVIEW.farthest * a);
      const centerX =
        seen < width ? STREET.lastX + OVERVIEW.margin - seen / 2 : streetCenterX(ctx.stopCount);
      return frame(
        {
          center: [centerX, 3, STREET.z],
          width,
          height: 10,
          toward: [0, 1],
          rise: 0.18,
          min: 16,
          max: OVERVIEW.farthest,
          inset: NO_INSET,
        },
        ctx.aspect,
      );
    }
    // One stop, from the camp side of the street, at eye level above the wagons. The view is
    // anchored at the bottom: the ground in front of the mileposts sits on the lower edge of
    // the free part of the window (above the dock or the sheet), and the building rises from
    // there. Every stop gets the same frame, so the buildings can be compared.
    const bottom = Math.max(ctx.inset.bottom, ctx.dock);
    const s = frame(
      {
        center: [stopX(ctx.stopIndex, ctx.stopCount), STOP_VIEW.eyeY, STREET.z],
        width: 9,
        height: STOP_VIEW.height,
        toward: [0, 1],
        rise: 0,
        min: 11,
        max: 20,
        inset: { right: ctx.inset.right, bottom },
      },
      ctx.aspect,
    );
    const toGround = Math.atan2(
      STOP_VIEW.groundY - s.position[1],
      s.position[2] - STOP_VIEW.groundZ,
    );
    const pitch = toGround + Math.atan(HALF_FOV_TAN * (1 - 2 * bottom));
    const targetY = s.position[1] + Math.tan(pitch) * (s.position[2] - STREET.z);
    return { position: s.position, target: [s.target[0], targetY, s.target[2]], focus: s.focus };
  }

  if (route.space === 'projects') {
    if (ctx.projectIndex < 0) {
      // Above and in front of the circle, so all six wagons are in view at once.
      return frame(
        {
          center: [0, 0.8, 0],
          width: 21,
          height: 13,
          toward: [0, 1],
          rise: 0.83,
          min: 18,
          max: 56,
          inset: NO_INSET,
        },
        ctx.aspect,
      );
    }
    // On the line from the wagon through the fire, the same for every wagon. When a narrow
    // screen pushes the camera back past the fire, it rises to look over the flames.
    const bearing = wagonBearing(ctx.projectIndex);
    const [wx, , wz] = wagonPlacement(ctx.projectIndex).position;
    const subject: Subject = {
      center: [wx, 1.45, wz],
      width: 4.4,
      height: 4.6,
      toward: [-Math.sin(bearing), -Math.cos(bearing)],
      rise: 0.04,
      min: 5.5,
      max: 10.5,
      inset: ctx.inset,
    };
    const flat = frame(subject, ctx.aspect);
    const reach = Math.hypot(flat.position[0] - flat.target[0], flat.position[2] - flat.target[2]);
    const pastFire = clamp((reach - (WAGON_RING_RADIUS - 2)) / 3, 0, 1);
    return pastFire > 0 ? frame({ ...subject, rise: 0.04 + 0.24 * pastFire }, ctx.aspect) : flat;
  }

  if (route.space === 'contact') {
    // The office, with the horse and hitching post to its left on a wide window.
    const [ox, , oz] = TELEGRAPH.position;
    const wide = clamp((ctx.aspect - 0.6) / 0.6, 0, 1);
    // Camera-left of the office is (−view.z, +view.x); a wide view centers 1.7 m that way.
    return frame(
      {
        center: [ox - OFFICE_VIEW[2] * 1.7 * wide, 2.4, oz + OFFICE_VIEW[0] * 1.7 * wide],
        width: 5 + 5.4 * wide,
        height: 6.5,
        toward: [OFFICE_VIEW[0], OFFICE_VIEW[2]],
        rise: 0,
        min: 7,
        max: 16,
        inset: ctx.inset,
      },
      ctx.aspect,
    );
  }

  // Home: the overlook, on the rim south of the camp.
  return overlookStation(ctx.aspect);
}
