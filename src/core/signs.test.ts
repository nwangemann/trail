import { describe, expect, it } from 'vitest';
import { PROJECTS } from '../content/projects.ts';
import { CAREER } from '../content/resume.ts';
import { SIGN, estimateEm, fitLabel } from './signs.ts';

describe('estimateEm', () => {
  it('grows with the text and counts narrow letters as narrower', () => {
    expect(estimateEm('')).toBe(0);
    expect(estimateEm('Career')).toBeGreaterThan(estimateEm('Car'));
    expect(estimateEm('illi')).toBeLessThan(estimateEm('mwmw'));
  });
});

describe('fitLabel', () => {
  it('keeps a short label on one line, no taller than the limit', () => {
    const fit = fitLabel('Contact', 5);
    expect(fit.lines).toEqual(['Contact']);
    expect(fit.size).toBeCloseTo(SIGN.maxSize);
  });

  it('breaks a long name in two when that makes the lettering larger', () => {
    const fit = fitLabel('Utah State University and Dev Mountain', 4);
    expect(fit.lines).toHaveLength(2);
    expect(fit.lines.join(' ')).toBe('Utah State University and Dev Mountain');
    expect(fit.size).toBeGreaterThan(fitLabel('UtahStateUniversityandDevMountain', 4).size);
  });

  it('balances the two lines', () => {
    const [a, b] = fitLabel('Promineo Tech Coding Bootcamp', 3).lines;
    expect(Math.abs(estimateEm(a!) - estimateEm(b!))).toBeLessThan(4);
  });

  it('shrinks a single long word to the width', () => {
    const fit = fitLabel('Extraordinarily', 2);
    expect(fit.lines).toEqual(['Extraordinarily']);
    expect(fit.size * estimateEm('Extraordinarily')).toBeLessThanOrEqual(2 - 2 * SIGN.pad + 1e-9);
  });

  it('always fits inside the margins, and collapses stray spaces', () => {
    for (const aspect of [1, 2.5, 4, 8, 10.5]) {
      for (const text of ['A', '  Bubble   Box ', 'Extra Space Storage', 'First full stack app']) {
        const fit = fitLabel(text, aspect);
        expect(fit.size).toBeGreaterThan(0);
        for (const line of fit.lines) {
          expect(line).toBe(line.trim());
          expect(fit.size * estimateEm(line)).toBeLessThanOrEqual(aspect - 2 * SIGN.pad + 1e-9);
        }
        expect(fit.size * SIGN.lineHeight * fit.lines.length).toBeLessThanOrEqual(
          1 - 2 * SIGN.pad + 1e-9,
        );
      }
    }
  });

  it('gives every board in the content lettering large enough to read', () => {
    // Name boards are 0.4 m tall on buildings 2.6 to 4.2 m wide; wagon boards 1.6 × 0.32 m;
    // mileposts 0.9 × 0.3 m (dev specs). A fifth of the board's height is the floor.
    for (const stop of CAREER) {
      expect(fitLabel(stop.organisation, 2.6 / 0.4).size, stop.id).toBeGreaterThan(0.2);
      for (const m of stop.milestones)
        expect(fitLabel(m.label, 3).size, m.label).toBeGreaterThan(0.2);
    }
    for (const p of PROJECTS) expect(fitLabel(p.title, 5).size, p.name).toBeGreaterThan(0.3);
  });
});
