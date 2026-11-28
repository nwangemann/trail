import type { Space } from '../core/route.ts';

/**
 * Which dock item the pointer or the keyboard focus is on, if any. The cactus guide reads it
 * every frame and turns toward that place; nothing re-renders for it.
 */
let hovered: Space | null = null;

export function setHoveredSpace(space: Space | null): void {
  hovered = space;
}

export function hoveredSpace(): Space | null {
  return hovered;
}
