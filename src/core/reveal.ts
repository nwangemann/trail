/**
 * The reveal: what the first seconds at home show, as functions of the time since the scene
 * appeared (docs/world.md, "The reveal"). The camera starts low behind the rim rock looking at
 * the sky and crests the rim; the name's letters light one after another; then the words come
 * in and the three places below glow once each, in the dock's order. Pure timing: every
 * function gives the settled picture for a time past the end, which is also what a visit
 * without the reveal (a link to another place, reduced motion, any input) is given.
 */
export const REVEAL = {
  /**
   * The crest. The camera waits `hold` seconds where it starts, `back` metres behind its
   * station and `down` below it, looking `lookUp` above the station's line of sight (a slope:
   * metres up for each metre away); then springs at rate `omega` (1/s) carry it to the station.
   */
  hold: 0.3,
  back: 7,
  down: 1.1,
  lookUp: 0.7,
  omega: 1.7,
  /** The letters: the first lights at `from` seconds, each `each` after the one before, over `rise`. */
  letters: { from: 1.6, each: 0.06, rise: 0.5 },
  /** How much of its colour a letter has before it lights: a dark shape against the sun. */
  unlit: 0.3,
  /** The words (the lower third and the dock) come in at this many seconds. */
  words: 2.8,
  /** The places: the first glows at `from` seconds, each `each` after the one before, for `length`. */
  places: { from: 2.8, each: 0.28, length: 0.7 },
  /** It is over at this many seconds. */
  end: 4.2,
} as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The time, in seconds, since the letters began to light: the one number the name's shaders
 * need. Zero before; large once the reveal is over or when there is none.
 */
export function lettersClock(seconds: number): number {
  return Math.max(0, Math.min(seconds, 1e3) - REVEAL.letters.from);
}

/** How lit letter `index` is (0 dark, 1 lit) at `seconds`; letters light in reading order. */
export function letterLight(seconds: number, index: number): number {
  const { each, rise } = REVEAL.letters;
  return smooth(clamp01((lettersClock(seconds) - index * each) / rise));
}

/** How far the shafts of light have come up (0 to 1) with `count` letters to light. */
export function shaftLight(seconds: number, count: number): number {
  const { each, rise } = REVEAL.letters;
  return smooth(clamp01(lettersClock(seconds) / (Math.max(count - 1, 0) * each + rise)));
}

/**
 * The glow over place `index` (0, 1, 2 in the dock's order) at `seconds`: it swells once and
 * goes, and is 0 before, after, and without a reveal.
 */
export function placeGlow(seconds: number, index: number): number {
  const { from, each, length } = REVEAL.places;
  const t = (seconds - from - index * each) / length;
  return t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 2 : 0;
}

/** True once the words are due. */
export function wordsDue(seconds: number): boolean {
  return seconds >= REVEAL.words;
}

/** True once nothing of the reveal is left to play. */
export function revealOver(seconds: number): boolean {
  return seconds >= REVEAL.end;
}
