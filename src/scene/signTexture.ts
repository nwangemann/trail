import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { PALETTE } from '../core/palette.ts';
import { SIGN, fitLabel } from '../core/signs.ts';

/** Canvas pixels per board height, at most. Enough for a board that fills a third of a phone screen. */
const HEIGHT_PX = 128;
const MAX_WIDTH_PX = 1024;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

interface Entry {
  texture: CanvasTexture;
  users: number;
}

const cache = new Map<string, Entry>();

/** Draws `text` in `color` on a transparent canvas shaped like the board. */
function draw(text: string, aspect: number, color: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  // A very long board gets a lower canvas, not a squeezed one: the shape stays the board's.
  const height = Math.round(Math.min(HEIGHT_PX, MAX_WIDTH_PX / aspect));
  canvas.height = height;
  canvas.width = Math.max(16, Math.round(height * aspect));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Measure with the real font, in ems, so the break and the size match what is drawn.
    ctx.font = `700 100px ${FONT}`;
    const fit = fitLabel(text, canvas.width / canvas.height, (t) => ctx.measureText(t).width / 100);
    const px = fit.size * height;
    ctx.font = `700 ${px}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pitch = px * SIGN.lineHeight;
    fit.lines.forEach((line, i) => {
      const y = height / 2 + (i - (fit.lines.length - 1) / 2) * pitch;
      ctx.fillText(line, canvas.width / 2, y);
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * The lettering for a board, as a texture with a transparent ground: `text` fitted to a board
 * `aspect` times as wide as tall (`core/signs.ts`). Boards with the same text, shape and
 * colour share one texture; it is disposed when the last component using it unmounts.
 */
export function useSignTexture(
  text: string,
  aspect: number,
  color: string = PALETTE.canvas,
): CanvasTexture {
  const key = `${text}|${aspect.toFixed(3)}|${color}`;
  const texture = useMemo(() => {
    let entry = cache.get(key);
    if (!entry) {
      entry = { texture: draw(text, aspect, color), users: 0 };
      cache.set(key, entry);
    }
    return entry.texture;
  }, [key, text, aspect, color]);
  useEffect(() => {
    const entry = cache.get(key);
    if (!entry) return;
    entry.users += 1;
    return () => {
      entry.users -= 1;
      // Deferred, so a remount in the same tick (React's strict mode) keeps the texture.
      setTimeout(() => {
        if (entry.users <= 0 && cache.get(key) === entry) {
          cache.delete(key);
          entry.texture.dispose();
        }
      }, 0);
    };
  }, [key]);
  return texture;
}
