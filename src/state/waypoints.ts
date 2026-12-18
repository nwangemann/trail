import type { Space } from '../core/route.ts';

/**
 * The link between the valley's click targets in the scene and their labels in the page
 * (docs/world.md, "The valley is the menu"). The scene says which place the pointer is over
 * and, every frame, where each label belongs on screen; the label elements are moved directly,
 * so nothing re-renders for it.
 */
interface Slot {
  el: HTMLElement | null;
  x: number;
  y: number;
  lit: boolean;
}

const slots: Slot[] = [];
let hovered: Space | null = null;

const slot = (index: number) => (slots[index] ??= { el: null, x: NaN, y: NaN, lit: false });

/** Which place in the valley the pointer is over, if any. */
export function setHoveredWaypoint(space: Space | null): void {
  hovered = space;
}

export function hoveredWaypoint(): Space | null {
  return hovered;
}

/** Registers label `index`'s element (or none, when it leaves the page). */
export function setWaypointLabel(index: number, el: HTMLElement | null): void {
  const s = slot(index);
  s.el = el;
  s.x = NaN;
  s.y = NaN;
  s.lit = false;
}

/** Moves label `index` to (`x`, `y`) in CSS pixels from the window's corner, lit or not. */
export function placeWaypointLabel(index: number, x: number, y: number, lit: boolean): void {
  const s = slot(index);
  if (!s.el) return;
  const px = Math.round(x);
  const py = Math.round(y);
  if (px !== s.x || py !== s.y) {
    s.x = px;
    s.y = py;
    s.el.style.translate = `${px}px ${py}px`;
  }
  if (lit !== s.lit) {
    s.lit = lit;
    s.el.toggleAttribute('data-lit', lit);
  }
}
