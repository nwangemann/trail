import { describe, expect, it } from 'vitest';
import { PROFILE } from '../content/resume.ts';
import { BLOCK, FACE, GLYPHS, KERNING, glyphFor, grow, lineWidth, setLine } from './glyphs.ts';

const cross = (a: readonly number[], b: readonly number[], c: readonly number[]) =>
  (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!);

describe('the slab face', () => {
  it('draws every letter of the name', () => {
    const letters = [...new Set(PROFILE.name.toUpperCase().replace(/\s/g, ''))];
    expect(letters.filter((l) => !GLYPHS[l])).toEqual([]);
  });

  it('keeps every piece convex, counter-clockwise and inside the letter’s box', () => {
    for (const [letter, glyph] of Object.entries(GLYPHS)) {
      for (const polygon of glyph.polygons) {
        expect(polygon.length, letter).toBeGreaterThanOrEqual(3);
        polygon.forEach((p, i) => {
          const turn = cross(
            p,
            polygon[(i + 1) % polygon.length]!,
            polygon[(i + 2) % polygon.length]!,
          );
          expect(turn, `${letter}: a corner turns the wrong way`).toBeGreaterThanOrEqual(-1e-9);
          expect(p[0], letter).toBeGreaterThanOrEqual(-1e-9);
          expect(p[0], letter).toBeLessThanOrEqual(glyph.width + 1e-9);
          expect(p[1], letter).toBeGreaterThanOrEqual(-1e-9);
          expect(p[1], letter).toBeLessThanOrEqual(1 + 1e-9);
        });
      }
    }
  });

  it('stands every letter on the baseline, as tall as the face and as wide as it says', () => {
    for (const [letter, glyph] of Object.entries(GLYPHS)) {
      const points = glyph.polygons.flat();
      expect(Math.min(...points.map((p) => p[1])), letter).toBeCloseTo(0);
      expect(Math.max(...points.map((p) => p[1])), letter).toBeCloseTo(1);
      expect(Math.min(...points.map((p) => p[0])), letter).toBeCloseTo(0);
      expect(Math.max(...points.map((p) => p[0])), letter).toBeCloseTo(glyph.width);
    }
  });

  it('sets a block for a character it does not draw', () => {
    expect(glyphFor('?')).toBe(BLOCK);
    expect(glyphFor('n')).toBe(GLYPHS.N);
  });
});

describe('setting a line', () => {
  it('spaces letters by their own widths and the tracking', () => {
    const [h, e] = setLine('HE');
    expect(h!.x).toBe(0);
    expect(e!.x).toBeCloseTo(GLYPHS.H!.width + FACE.tracking);
    expect(lineWidth('HE')).toBeCloseTo(GLYPHS.H!.width + FACE.tracking + GLYPHS.E!.width);
    expect(lineWidth('')).toBe(0);
  });

  it('gives a wide letter more room than a narrow one', () => {
    expect(lineWidth('W')).toBeGreaterThan(lineWidth('E'));
  });

  it('closes up the pairs that lean apart', () => {
    expect(lineWidth('AT')).toBeCloseTo(
      lineWidth('A') + lineWidth('T') + FACE.tracking + KERNING.AT!,
    );
    expect(lineWidth('AT')).toBeLessThan(lineWidth('AH') - (GLYPHS.H!.width - GLYPHS.T!.width));
  });

  it('leaves a space between words and sets no letter for it', () => {
    const set = setLine('AN AN');
    expect(set.map((s) => s.character).join('')).toBe('ANAN');
    expect(lineWidth('AN AN')).toBeCloseTo(2 * lineWidth('AN') + FACE.space);
    // No kerning across the space.
    expect(lineWidth('A T')).toBeCloseTo(lineWidth('A') + lineWidth('T') + FACE.space);
  });
});

describe('growing a piece', () => {
  it('moves every side of a square out by the same distance', () => {
    const grown = grow(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      0.1,
    );
    expect(grown[0]![0]).toBeCloseTo(-0.1);
    expect(grown[0]![1]).toBeCloseTo(-0.1);
    expect(grown[2]![0]).toBeCloseTo(1.1);
    expect(grown[2]![1]).toBeCloseTo(1.1);
  });
});
