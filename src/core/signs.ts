/**
 * Fitting a label onto a board: how to break it into lines and how large the lettering can be.
 * Pure arithmetic on an estimate of text width, so it can be tested; the scene draws the
 * result to a canvas (`scene/signTexture.ts`).
 */

/** The width of a piece of text in ems (multiples of the font size). */
export type Measure = (text: string) => number;

const NARROW = new Set("iIl.,:;'!|ftjr ".split(''));
const WIDE = new Set('mwMW@'.split(''));

/** A rough width for bold sans-serif text: close enough to choose line breaks and a size. */
export const estimateEm: Measure = (text) => {
  let em = 0;
  for (const ch of text) {
    if (NARROW.has(ch)) em += 0.34;
    else if (WIDE.has(ch)) em += 0.9;
    else if (ch >= 'A' && ch <= 'Z') em += 0.7;
    else em += 0.58;
  }
  return em;
};

export const SIGN = {
  /** Clear margin at each side and at top and bottom, as a share of the board's height. */
  pad: 0.14,
  /** Line pitch in ems. */
  lineHeight: 1.12,
  /** Lettering is never taller than this share of the board, however short the text. */
  maxSize: 0.62,
  maxLines: 2,
} as const;

export interface LabelFit {
  /** The text, broken at spaces into one line or more. */
  lines: readonly string[];
  /** Font size as a share of the board's height. */
  size: number;
}

/** The largest font size (share of board height) at which `lines` fit a board of `aspect`. */
function sizeFor(lines: readonly string[], aspect: number, measure: Measure): number {
  const widest = Math.max(...lines.map(measure), 0.01);
  const byWidth = (aspect - 2 * SIGN.pad) / widest;
  const byHeight = (1 - 2 * SIGN.pad) / (lines.length * SIGN.lineHeight);
  return Math.max(0, Math.min(byWidth, byHeight, SIGN.maxSize));
}

/**
 * Fits `text` on a board `aspect` times as wide as it is tall. Tries one line, then every way
 * to break it in two at a space, and keeps the layout with the largest lettering; a tie goes
 * to fewer lines.
 */
export function fitLabel(text: string, aspect: number, measure: Measure = estimateEm): LabelFit {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const whole = words.join(' ');
  let best: LabelFit = { lines: [whole], size: sizeFor([whole], aspect, measure) };
  if (SIGN.maxLines >= 2) {
    for (let i = 1; i < words.length; i++) {
      const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const size = sizeFor(lines, aspect, measure);
      if (size > best.size + 1e-9) best = { lines, size };
    }
  }
  return best;
}
