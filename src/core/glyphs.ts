/**
 * A heavy slab face, drawn for this site as data: no font file. Each letter is a list of convex
 * polygons on a grid one unit tall, with its foot on y = 0 and its left edge on x = 0. The
 * pieces of a letter may overlap; together they are its outline. The scene extrudes them
 * (`scene/NameMonument.tsx`) and the layout measures a line with them (`lineWidth`).
 *
 * Only the letters the name needs are drawn. Any other character is set as a plain block, so a
 * change of name still stands up, and the test names the letters that are missing.
 */

export type Point = readonly [number, number];
export type Polygon = readonly Point[];

export interface Glyph {
  /** Width of the drawn letter, in units of its height. */
  width: number;
  /** Convex polygons, corners in counter-clockwise order. */
  polygons: readonly Polygon[];
}

/** The face's measures, in units of the letter height. */
export const FACE = {
  /** An upright stroke, a level stroke, and a slanted one measured along the baseline. */
  stem: 0.22,
  bar: 0.16,
  slant: 0.25,
  /** How far a slab serif stands out to each side of its stroke. */
  serif: 0.07,
  /** Room between two letters, and the width of a space. */
  tracking: 0.11,
  space: 0.5,
} as const;

const { stem: S, bar: B, slant: D, serif: O } = FACE;

const rect = (x0: number, y0: number, x1: number, y1: number): Polygon => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** A slanted stroke `D` wide, from `foot` on the line `y0` to `head` on the line `y1` (left edges). */
const stroke = (foot: number, y0: number, head: number, y1: number, d: number = D): Polygon => [
  [foot, y0],
  [foot + d, y0],
  [head + d, y1],
  [head, y1],
];

/** An upright stem with its left edge at `x`, and slab serifs at the ends asked for. */
function stem(x: number, foot: boolean, head: boolean): Polygon[] {
  const out = [rect(x, 0, x + S, 1)];
  if (foot) out.push(rect(x - O, 0, x + S + O, B));
  if (head) out.push(rect(x - O, 1 - B, x + S + O, 1));
  return out;
}

function letterA(): Glyph {
  const width = 0.9;
  const apex = width / 2 - D / 2;
  return {
    width,
    polygons: [
      stroke(O, 0, apex, 1),
      stroke(width - O - D, 0, apex, 1),
      rect(0.22, 0.27, width - 0.22, 0.27 + B),
      rect(0, 0, 2 * O + D, B),
      rect(width - 2 * O - D, 0, width, B),
    ],
  };
}

function letterE(): Glyph {
  const width = 0.7;
  return {
    width,
    polygons: [
      rect(O, 0, O + S, 1),
      rect(0, 1 - B, width, 1),
      rect(0, 0, width, B),
      rect(width - 0.12, 0.7, width, 1),
      rect(width - 0.12, 0, width, 0.3),
      rect(O + S, 0.5 - B / 2, 0.5, 0.5 + B / 2),
    ],
  };
}

/** An eight-sided ring, open at the upper right, with a bar across to the middle. */
function letterG(): Glyph {
  const width = 0.82;
  const x0 = 0;
  const x1 = width - 0.05;
  const cut = 0.25;
  const inner = 0.12;
  const outer: Point[] = [
    [x0 + cut, 0],
    [x1 - cut, 0],
    [x1, cut],
    [x1, 1 - cut],
    [x1 - cut, 1],
    [x0 + cut, 1],
    [x0, 1 - cut],
    [x0, cut],
  ];
  const ix0 = x0 + S;
  const ix1 = x1 - S;
  const hole: Point[] = [
    [ix0 + inner, B],
    [ix1 - inner, B],
    [ix1, B + inner],
    [ix1, 1 - B - inner],
    [ix1 - inner, 1 - B],
    [ix0 + inner, 1 - B],
    [ix0, 1 - B - inner],
    [ix0, B + inner],
  ];
  const side = (i: number): Polygon => [
    outer[i]!,
    outer[(i + 1) % 8]!,
    hole[(i + 1) % 8]!,
    hole[i]!,
  ];
  const open = { from: 0.5, to: 0.66 };
  return {
    width,
    polygons: [
      side(0),
      side(1),
      // The right side, below the opening and above it.
      [outer[2]!, [x1, open.from], [ix1, open.from], hole[2]!],
      [[x1, open.to], outer[3]!, hole[3]!, [ix1, open.to]],
      side(3),
      side(4),
      side(5),
      side(6),
      side(7),
      rect(0.43, open.from - B, width, open.from),
    ],
  };
}

function letterH(): Glyph {
  const width = 0.84;
  return {
    width,
    polygons: [
      ...stem(O, true, true),
      ...stem(width - O - S, true, true),
      rect(O + S, 0.5 - B / 2, width - O - S, 0.5 + B / 2),
    ],
  };
}

function letterM(): Glyph {
  const width = 1.06;
  const right = width - O - S;
  const valley = width / 2 - D / 2;
  return {
    width,
    polygons: [
      ...stem(O, true, false),
      ...stem(right, true, false),
      rect(0, 1 - B, O + S, 1),
      rect(right, 1 - B, width, 1),
      stroke(valley, 0.12, O, 1),
      stroke(valley, 0.12, right + S - D, 1),
    ],
  };
}

function letterN(): Glyph {
  const width = 0.88;
  const right = width - O - S;
  return {
    width,
    polygons: [
      ...stem(O, true, false),
      rect(0, 1 - B, O + S, 1),
      ...stem(right, false, true),
      stroke(right + S - D - 0.03, 0, O, 1, D + 0.03),
    ],
  };
}

function letterT(): Glyph {
  const width = 0.8;
  const x = width / 2 - S / 2;
  return {
    width,
    polygons: [
      ...stem(x, true, false),
      rect(0, 1 - B - 0.02, width, 1),
      rect(0, 0.66, 0.12, 1),
      rect(width - 0.12, 0.66, width, 1),
    ],
  };
}

function letterW(): Glyph {
  const width = 1.22;
  const d = 0.22;
  const left = 0.05;
  const valley = 0.31;
  const peak = width / 2 - d / 2;
  return {
    width,
    polygons: [
      stroke(valley - d / 2, 0, left, 1, d),
      stroke(valley - d / 2, 0, peak, 0.92, d),
      stroke(width - valley - d / 2, 0, peak, 0.92, d),
      stroke(width - valley - d / 2, 0, width - left - d, 1, d),
      rect(0, 1 - B, left + d + 0.05, 1),
      rect(width - left - d - 0.05, 1 - B, width, 1),
    ],
  };
}

/** Counter-clockwise, whichever way a letter's piece was written down. */
function wound(polygon: Polygon): Polygon {
  let area = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, ay] = polygon[i]!;
    const [bx, by] = polygon[(i + 1) % polygon.length]!;
    area += ax * by - bx * ay;
  }
  return area >= 0 ? polygon : polygon.toReversed();
}

const drawn = (g: Glyph): Glyph => ({ width: g.width, polygons: g.polygons.map(wound) });

export const GLYPHS: Readonly<Record<string, Glyph>> = {
  A: drawn(letterA()),
  E: drawn(letterE()),
  G: drawn(letterG()),
  H: drawn(letterH()),
  M: drawn(letterM()),
  N: drawn(letterN()),
  T: drawn(letterT()),
  W: drawn(letterW()),
};

/** What stands in for a character the face does not draw. */
export const BLOCK: Glyph = { width: 0.7, polygons: [rect(0, 0, 0.7, 1)] };

export const glyphFor = (character: string): Glyph => GLYPHS[character.toUpperCase()] ?? BLOCK;

/**
 * Pairs set closer than the tracking (a negative number) because their shapes lean apart, in
 * units of the letter height.
 */
export const KERNING: Readonly<Record<string, number>> = {
  AT: -0.1,
  TA: -0.1,
  WA: -0.1,
  AW: -0.1,
};

export interface SetGlyph {
  character: string;
  glyph: Glyph;
  /** Left edge of the letter from the left edge of the line. */
  x: number;
}

/** The letters of `text` set on one line, each with where it starts. Spaces take room only. */
export function setLine(text: string): SetGlyph[] {
  const out: SetGlyph[] = [];
  let x = 0;
  let before = '';
  for (const raw of text) {
    const character = raw.toUpperCase();
    if (character === ' ') {
      x += FACE.space - FACE.tracking;
      before = '';
      continue;
    }
    x += KERNING[before + character] ?? 0;
    const glyph = glyphFor(character);
    out.push({ character, glyph, x });
    x += glyph.width + FACE.tracking;
    before = character;
  }
  return out;
}

/** Width of `text` set on one line, from the first letter's left edge to the last one's right. */
export function lineWidth(text: string): number {
  const last = setLine(text).at(-1);
  return last ? last.x + last.glyph.width : 0;
}

/**
 * A convex polygon grown outward by `by` on every side (corners stay sharp). Counter-clockwise
 * in, counter-clockwise out, corner for corner.
 */
export function grow(polygon: Polygon, by: number): Point[] {
  const n = polygon.length;
  return polygon.map((p, i) => {
    const [ax, ay] = polygon[(i + n - 1) % n]!;
    const [bx, by2] = polygon[(i + 1) % n]!;
    // The unit directions of the edges into and out of this corner.
    const inL = Math.hypot(p[0] - ax, p[1] - ay) || 1;
    const outL = Math.hypot(bx - p[0], by2 - p[1]) || 1;
    const ix = (p[0] - ax) / inL;
    const iy = (p[1] - ay) / inL;
    const ox = (bx - p[0]) / outL;
    const oy = (by2 - p[1]) / outL;
    // Outward normals (to the right of a counter-clockwise edge), and the corner's mitre.
    const nx = iy + oy;
    const ny = -ix - ox;
    const scale = by / Math.max(1 + ix * ox + iy * oy, 0.2);
    return [p[0] + nx * scale, p[1] + ny * scale] as const;
  });
}

/** To a thousandth of the letter height: far finer than a pixel at any size on a page. */
const milli = (n: number) => Math.round(n * 1000) / 1000;

/**
 * `text` set on one line as an SVG path, for drawing the face flat on the page: every piece
 * closed, the line's left edge on x = 0 and the letters' heads on y = 0 (SVG's y runs down).
 * Pieces of a letter overlap, so the path is filled with the non-zero rule.
 */
export function linePath(text: string): { d: string; width: number } {
  const d = setLine(text)
    .flatMap(({ glyph, x }) =>
      glyph.polygons.map(
        (piece) => `M${piece.map(([px, py]) => `${milli(x + px)} ${milli(1 - py)}`).join('L')}Z`,
      ),
    )
    .join('');
  return { d, width: milli(lineWidth(text)) };
}
