import type { MesaBand } from './layout.ts';
import { seededRandom } from './sky.ts';

/**
 * The far mesas: flat-topped hills with stepped sides, drawn as flat silhouettes behind the
 * town. An outline is made from a seed, so the skyline is the same on every visit, and is then
 * cut into triangles for the scene. Pure numbers.
 */

/** The shapes are sized for a band this tall; a taller band scales every length up with it. */
const REFERENCE_HEIGHT = 9;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** The length along X of a side given as [run, rise] steps. */
const run = (steps: [number, number][]) => steps.reduce((sum, [dx]) => sum + dx, 0);

/**
 * The skyline of one band as a flat list `[x0, y0, x1, y1, …]`, left to right from
 * `−width / 2` to `+width / 2`. It starts and ends on the ground, never goes below it or above
 * `maxHeight`, and x never steps back.
 *
 * Each mesa is a flat top between two sides. A side is either one steep cliff, or a gentler
 * skirt of fallen rock, a ledge, and then the cliff. Some tops have a lower shelf at one end,
 * and about one mesa in four is a narrow butte.
 */
export function mesaOutline(width: number, maxHeight: number, seed: number): number[] {
  const rand = seededRandom(seed);
  const scale = maxHeight / REFERENCE_HEIGHT;
  const end = width / 2;
  const out: number[] = [-end, 0];
  let x = -end;

  /** One side of a mesa of height `h`, as [run, rise] pairs from the ground to the top. */
  const side = (h: number): [number, number][] => {
    if (rand() < 0.4) return [[h * lerp(0.1, 0.25, rand()), h]];
    const skirt = h * lerp(0.3, 0.5, rand());
    return [
      [skirt * lerp(0.9, 1.5, rand()), skirt],
      [scale * lerp(1.2, 4, rand()), 0],
      [(h - skirt) * lerp(0.08, 0.2, rand()), h - skirt],
    ];
  };

  for (;;) {
    const gap = scale * lerp(3, 20, rand());
    const butte = rand() < 0.25;
    const top = scale * (butte ? lerp(2.5, 7, rand()) : lerp(10, 44, rand() ** 1.5));
    const h = maxHeight * lerp(butte ? 0.55 : 0.45, 1, rand());
    const left = side(h);
    const right = side(h);
    // A lower shelf at one end of a wide top.
    const shelf =
      !butte && rand() < 0.35 ? { drop: h * lerp(0.12, 0.25, rand()), at: rand() } : null;
    if (x + gap + run(left) + top + run(right) > end - scale * 2) break;

    x += gap;
    let y = 0;
    out.push(x, 0);
    for (const [dx, dy] of left) {
      x += dx;
      y += dy;
      out.push(x, y);
    }
    if (shelf) {
      // The shelf takes the first or last third of the top; a short cliff joins the levels.
      const low = y - shelf.drop;
      const part = top * lerp(0.25, 0.4, shelf.at);
      const step = shelf.drop * 0.15;
      if (shelf.at < 0.5) {
        out[out.length - 1] = low;
        out.push(x + part, low, x + part + step, y, x + top, y);
      } else {
        out.push(x + top - part - step, y, x + top - part, low, x + top, low);
        y = low;
      }
    } else {
      out.push(x + top, y);
    }
    x += top;
    // Down the right side: the left side's steps, walked in reverse, scaled to the height left.
    const fall = y / h;
    for (const [dx, dy] of right.toReversed()) {
      x += dx;
      y -= dy * fall;
      out.push(x, Math.max(y, 0));
    }
    out[out.length - 1] = 0;
  }

  out.push(end, 0);
  return out;
}

/**
 * Cuts the area under an outline into triangles on the plane at `z`, facing +Z: xyz for each
 * corner, three corners a triangle. Stretches of bare ground give no triangles.
 */
export function outlineTriangles(outline: readonly number[], z: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + 3 < outline.length; i += 2) {
    const x0 = outline[i]!;
    const y0 = outline[i + 1]!;
    const x1 = outline[i + 2]!;
    const y1 = outline[i + 3]!;
    if (x1 <= x0 || (y0 <= 0 && y1 <= 0)) continue;
    // Counter-clockwise seen from +Z.
    if (y0 > 0) out.push(x0, 0, z, x1, 0, z, x0, y0, z);
    if (y1 > 0) out.push(x1, 0, z, x1, y1, z, x0, y0, z);
  }
  return out;
}

/**
 * The tops of the mesas under an outline: from each stretch of skyline a strip runs `depth`
 * meters back from the plane at `z`, so a camera above the band sees ground on top of it.
 * Faces up. Steep stretches give the mesa's flanks.
 */
export function outlineTops(outline: readonly number[], z: number, depth: number): number[] {
  const out: number[] = [];
  for (let i = 0; i + 3 < outline.length; i += 2) {
    const x0 = outline[i]!;
    const y0 = outline[i + 1]!;
    const x1 = outline[i + 2]!;
    const y1 = outline[i + 3]!;
    if (x1 <= x0 || (y0 <= 0 && y1 <= 0)) continue;
    const back = z - depth;
    out.push(x0, y0, z, x1, y1, z, x1, y1, back, x0, y0, z, x1, y1, back, x0, y0, back);
  }
  return out;
}

/** Every band's triangles in one list, nearest band first, for a single mesh. */
export function mesaTriangles(bands: readonly MesaBand[], depth = 0): Float32Array {
  return new Float32Array(
    bands.flatMap((b) => {
      const outline = mesaOutline(b.width, b.maxHeight, b.seed);
      const solid = outlineTriangles(outline, 0);
      if (depth > 0) solid.push(...outlineTops(outline, 0, depth));
      return turned(solid, b);
    }),
  );
}

/**
 * Stands a band built along X at z = 0 where it belongs: a band toward the sunset is only
 * moved to its `z`; one on the `east` or `west` of the basin is turned to run along Z, at
 * `z` meters out, facing the camp, with its middle at `along`.
 */
function turned(xyz: number[], band: MesaBand): number[] {
  const side = band.side ?? 'north';
  const along = band.along ?? 0;
  for (let i = 0; i < xyz.length; i += 3) {
    const u = xyz[i]!;
    const w = xyz[i + 2]!;
    if (side === 'north') {
      xyz[i] = u + along;
      xyz[i + 2] = band.z + w;
    } else {
      const out = Math.abs(band.z) - w;
      xyz[i] = side === 'east' ? out : -out;
      xyz[i + 2] = along + (side === 'east' ? -u : u);
    }
  }
  return xyz;
}

/**
 * A butte: a skirt of fallen rock, a shoulder and a tower, each a slab with a seeded, uneven
 * outline of `sides` corners. The same seed always gives the same rock.
 */
export function butteTriangles(
  x: number,
  z: number,
  radius: number,
  height: number,
  seed: number,
  sides = 7,
): number[] {
  const rand = seededRandom(seed);
  const turn = rand() * Math.PI;
  const lumps = Array.from({ length: sides }, () => lerp(0.62, 1.1, rand()));
  const tier = (scale: number) =>
    lumps.map((l, i): [number, number] => {
      const a = turn + (2 * Math.PI * i) / sides;
      return [x + Math.cos(a) * radius * scale * l, z + Math.sin(a) * radius * scale * l];
    });
  return [
    ...slabTriangles(tier(1.45), height * 0.22),
    ...slabTriangles(tier(1), height * 0.72),
    ...slabTriangles(tier(0.62), height),
  ];
}

/**
 * A flat ribbon `width` wide along a smooth curve through `points` ([x, z] pairs), lying at
 * height `y`: a river or a trail. `steps` pieces to each stretch between two points.
 */
export function ribbonTriangles(
  points: readonly (readonly [number, number])[],
  width: number,
  y: number,
  steps = 8,
): number[] {
  const at = (i: number) => points[Math.min(Math.max(i, 0), points.length - 1)]!;
  const line: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      line.push(
        [0, 1].map((k) => spline(at(i - 1)[k]!, at(i)[k]!, at(i + 1)[k]!, at(i + 2)[k]!, t)) as [
          number,
          number,
        ],
      );
    }
  }
  line.push([...at(points.length - 1)] as [number, number]);
  const edge = line.map(([px, pz], i) => {
    const [ax, az] = line[Math.max(i - 1, 0)]!;
    const [bx, bz] = line[Math.min(i + 1, line.length - 1)]!;
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (-(bz - az) / l) * (width / 2);
    const nz = ((bx - ax) / l) * (width / 2);
    return [px - nx, pz - nz, px + nx, pz + nz] as const;
  });
  const out: number[] = [];
  for (let i = 0; i + 1 < edge.length; i++) {
    const [ax, az, bx, bz] = edge[i]!;
    const [cx, cz, dx, dz] = edge[i + 1]!;
    out.push(ax, y, az, bx, y, bz, dx, y, dz, ax, y, az, dx, y, dz, cx, y, cz);
  }
  return out;
}

/** Catmull-Rom: the curve through `b` and `c`, `t` of the way from one to the other. */
function spline(a: number, b: number, c: number, d: number, t: number): number {
  return (
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t)
  );
}

/**
 * A slab of rock `height` tall whose top is the convex outline `corners` ([x, z] pairs, in
 * order): the top as a fan and a wall under every edge, as triangles (xyz per corner). Both
 * faces of a wall are meant to be drawn, so the order of the corners does not matter.
 */
export function slabTriangles(
  corners: readonly (readonly [number, number])[],
  height: number,
): number[] {
  const out: number[] = [];
  const [x0, z0] = corners[0]!;
  for (let i = 0; i < corners.length; i++) {
    const [ax, az] = corners[i]!;
    const [bx, bz] = corners[(i + 1) % corners.length]!;
    if (i > 0 && i < corners.length - 1) out.push(x0, height, z0, ax, height, az, bx, height, bz);
    out.push(ax, 0, az, bx, 0, bz, bx, height, bz, ax, 0, az, bx, height, bz, ax, height, az);
  }
  return out;
}
