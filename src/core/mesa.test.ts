import { describe, expect, it } from 'vitest';
import { MESA_BANDS } from './layout.ts';
import { mesaOutline, mesaTriangles, outlineTriangles, slabTriangles } from './mesa.ts';

const points = (outline: readonly number[]) =>
  Array.from({ length: outline.length / 2 }, (_, i) => [outline[i * 2]!, outline[i * 2 + 1]!]);

describe('mesaOutline', () => {
  it('gives the same skyline for the same seed, and another for another', () => {
    expect(mesaOutline(300, 9, 5)).toEqual(mesaOutline(300, 9, 5));
    expect(mesaOutline(300, 9, 5)).not.toEqual(mesaOutline(300, 9, 6));
  });

  it.each(MESA_BANDS)('band at z = $z: runs the whole width, on the ground at both ends', (b) => {
    const pts = points(mesaOutline(b.width, b.maxHeight, b.seed));
    expect(pts[0]).toEqual([-b.width / 2, 0]);
    expect(pts.at(-1)).toEqual([b.width / 2, 0]);
  });

  it.each(MESA_BANDS)('band at z = $z: never steps back, sinks or passes its height', (b) => {
    const pts = points(mesaOutline(b.width, b.maxHeight, b.seed));
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i]!;
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(b.maxHeight + 1e-9);
      if (i > 0) expect(x).toBeGreaterThanOrEqual(pts[i - 1]![0]!);
    }
  });

  it.each(MESA_BANDS)('band at z = $z: has several flat-topped mesas, one of them tall', (b) => {
    const pts = points(mesaOutline(b.width, b.maxHeight, b.seed));
    let tops = 0;
    let highest = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]!;
      const [x1, y1] = pts[i]!;
      highest = Math.max(highest, y1!);
      // A level stretch well above the ground, at least a couple of metres long.
      if (y0 === y1 && y0! > b.maxHeight * 0.4 && x1! - x0! >= 2) tops++;
    }
    expect(tops).toBeGreaterThanOrEqual(3);
    expect(highest).toBeGreaterThan(b.maxHeight * 0.8);
  });

  it.each(MESA_BANDS)('band at z = $z: leaves open sky between its mesas', (b) => {
    const pts = points(mesaOutline(b.width, b.maxHeight, b.seed));
    let ground = 0;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i - 1]![1] === 0 && pts[i]![1] === 0) ground += pts[i]![0]! - pts[i - 1]![0]!;
    }
    expect(ground / b.width).toBeGreaterThan(0.1);
    expect(ground / b.width).toBeLessThan(0.6);
  });

  it('scales its shapes with the height of the band', () => {
    const small = points(mesaOutline(300, 9, 5));
    const large = points(mesaOutline(600, 18, 5));
    expect(large.length).toBe(small.length);
    // Away from the two ends, every point is the same shape at twice the size.
    for (let i = 1; i < small.length - 1; i++) {
      expect(large[i]![0]! + 300).toBeCloseTo((small[i]![0]! + 150) * 2, 6);
      expect(large[i]![1]).toBeCloseTo(small[i]![1]! * 2, 6);
    }
  });
});

describe('outlineTriangles', () => {
  it('fills the area under the outline', () => {
    // A 10 m ramp, a 20 m top at 5 m, and a cliff: area 25 + 100 + 0.
    const tris = outlineTriangles([0, 0, 10, 5, 30, 5, 30, 0, 40, 0], -60);
    let area = 0;
    for (let i = 0; i < tris.length; i += 9) {
      const [ax, ay, , bx, by, , cx, cy] = tris.slice(i, i + 9) as number[];
      const cross = (bx! - ax!) * (cy! - ay!) - (by! - ay!) * (cx! - ax!);
      // Counter-clockwise seen from +Z, so the face looks toward the camp.
      expect(cross).toBeGreaterThan(0);
      area += cross / 2;
    }
    expect(area).toBeCloseTo(125, 9);
    for (let i = 2; i < tris.length; i += 3) expect(tris[i]).toBe(-60);
  });

  it('makes nothing for bare ground', () => {
    expect(outlineTriangles([-5, 0, 5, 0, 9, 0], 0)).toEqual([]);
  });
});

describe('mesaTriangles', () => {
  it('joins every band into one list of whole triangles, each band on its own line', () => {
    const all = mesaTriangles(MESA_BANDS);
    expect(all.length % 9).toBe(0);
    expect(all.length).toBeGreaterThan(0);
    const lines = new Set<number>();
    for (let i = 2; i < all.length; i += 3) lines.add(all[i]!);
    expect([...lines].toSorted((a, b) => b - a)).toEqual(MESA_BANDS.map((b) => b.z));
  });

  it('stays small: a few hundred triangles for the whole skyline', () => {
    expect(mesaTriangles(MESA_BANDS).length / 9).toBeLessThan(400);
  });
});

describe('slabTriangles', () => {
  it('gives a top and a wall under every edge, none above the height or below the ground', () => {
    const square = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ] as const;
    const xyz = slabTriangles(square, 3);
    // Two triangles of top, and two for each of four walls.
    expect(xyz.length).toBe((2 + 8) * 9);
    for (let i = 1; i < xyz.length; i += 3) expect([0, 3]).toContain(xyz[i]);
  });
});
