import { describe, expect, it } from 'vitest';
import { PALETTE, SCRIM_ALPHA, contrast, over } from './palette.ts';

describe('palette', () => {
  it('holds only #rrggbb colours', () => {
    for (const hex of Object.values(PALETTE)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('keeps interface text readable on panels (WCAG AA, 4.5:1)', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    for (const key of ['text', 'textMuted', 'accent'] as const) {
      expect(contrast(PALETTE[key], PALETTE.panel)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('blends one colour over another', () => {
    expect(over('#000000', 1, '#ffffff')).toBe('#000000');
    expect(over('#000000', 0, '#ffffff')).toBe('#ffffff');
    expect(over('#000000', 0.5, '#ffffff')).toBe('#808080');
  });

  it('keeps text over the scene readable on the scrim, whatever is behind it', () => {
    // The brightest things the scene shows: the heart of the fire, the sun's glow, a star.
    for (const behind of ['fireCore', 'sun', 'star', 'skyHorizon', 'window'] as const) {
      const backdrop = over(PALETTE.panel, SCRIM_ALPHA, PALETTE[behind]);
      for (const key of ['text', 'textMuted', 'accent'] as const) {
        expect(contrast(PALETTE[key], backdrop), `${key} over ${behind}`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    }
  });
});
