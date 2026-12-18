import { describe, expect, it } from 'vitest';
import {
  REVEAL,
  letterLight,
  lettersClock,
  placeGlow,
  revealOver,
  shaftLight,
  wordsDue,
} from './reveal.ts';

const LETTERS = 15;
const peak = (i: number) => REVEAL.places.from + i * REVEAL.places.each + REVEAL.places.length / 2;

describe('the reveal', () => {
  it('runs in order: the crest, the letters, then the words and the places', () => {
    expect(REVEAL.hold).toBeLessThan(REVEAL.letters.from);
    const lettersEnd =
      REVEAL.letters.from + (LETTERS - 1) * REVEAL.letters.each + REVEAL.letters.rise;
    expect(lettersEnd).toBeLessThanOrEqual(REVEAL.words + 0.25);
    const placesEnd = REVEAL.places.from + 2 * REVEAL.places.each + REVEAL.places.length;
    expect(placesEnd).toBeLessThanOrEqual(REVEAL.end);
    expect(REVEAL.end).toBeLessThanOrEqual(4.5);
  });

  it('lights the letters one after another, in reading order', () => {
    expect(letterLight(0, 0)).toBe(0);
    expect(letterLight(REVEAL.letters.from, 0)).toBe(0);
    const t = REVEAL.letters.from + 0.3;
    for (let i = 1; i < LETTERS; i++) {
      expect(letterLight(t, i)).toBeLessThanOrEqual(letterLight(t, i - 1));
    }
    expect(letterLight(t, 0)).toBeGreaterThan(letterLight(t, 4));
    expect(letterLight(t, LETTERS - 1)).toBe(0);
    // Each letter only brightens.
    for (let i = 0; i < LETTERS; i += 7) {
      let before = 0;
      for (let s = 0; s < 5; s += 0.05) {
        const now = letterLight(s, i);
        expect(now).toBeGreaterThanOrEqual(before);
        before = now;
      }
      expect(before).toBe(1);
    }
  });

  it('brings the shafts up with the letters', () => {
    expect(shaftLight(REVEAL.letters.from, LETTERS)).toBe(0);
    expect(shaftLight(REVEAL.letters.from + 0.7, LETTERS)).toBeGreaterThan(0.2);
    expect(shaftLight(REVEAL.words + 0.25, LETTERS)).toBe(1);
  });

  it('glows each place once, in the order of the dock', () => {
    for (let i = 0; i < 3; i++) {
      expect(placeGlow(peak(i), i)).toBeCloseTo(1, 6);
      expect(placeGlow(REVEAL.places.from + i * REVEAL.places.each, i)).toBeCloseTo(0, 9);
      expect(placeGlow(REVEAL.end, i)).toBe(0);
      expect(placeGlow(0, i)).toBe(0);
    }
    expect(peak(0)).toBeLessThan(peak(1));
    expect(peak(1)).toBeLessThan(peak(2));
  });

  it('is the settled picture when there is no reveal', () => {
    for (const seconds of [REVEAL.end, 60, Infinity]) {
      expect(revealOver(seconds)).toBe(true);
      expect(wordsDue(seconds)).toBe(true);
      expect(shaftLight(seconds, LETTERS)).toBe(1);
      for (let i = 0; i < LETTERS; i++) expect(letterLight(seconds, i)).toBe(1);
      for (let i = 0; i < 3; i++) expect(placeGlow(seconds, i)).toBe(0);
    }
    expect(Number.isFinite(lettersClock(Infinity))).toBe(true);
    expect(wordsDue(REVEAL.words - 0.01)).toBe(false);
    expect(revealOver(REVEAL.end - 0.01)).toBe(false);
  });
});
