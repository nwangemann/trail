import { labelClearOf, type ScreenBox } from '../core/layout.ts';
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
  /** The name's box measured from its pin. */
  box: ScreenBox;
}

const NO_BOX: ScreenBox = { left: 0, top: 0, right: 0, bottom: 0 };
const slots: Slot[] = [];
let hovered: Space | null = null;
let titleEl: HTMLElement | null = null;
let titleBox: ScreenBox | null = null;

const slot = (index: number) =>
  (slots[index] ??= { el: null, x: NaN, y: NaN, lit: false, box: NO_BOX });

/**
 * Reads the sizes the names are kept apart by. Only when something changes size, never per
 * frame. The offsets leave out transforms, so a block that is still sliding in is read at rest.
 */
function measure(): void {
  titleBox = titleEl && {
    left: titleEl.offsetLeft,
    top: titleEl.offsetTop,
    right: titleEl.offsetLeft + titleEl.offsetWidth,
    bottom: titleEl.offsetTop + titleEl.offsetHeight,
  };
  for (const s of slots) {
    const name = s?.el?.firstElementChild;
    if (!(name instanceof HTMLElement)) continue;
    const half = name.offsetWidth / 2;
    const top = name.offsetTop;
    s.box = { left: -half, top, right: half, bottom: top + name.offsetHeight };
  }
}

/** Registers home's title and facts, which the names stay clear of. For a `ref`. */
export function keepClearOf(el: HTMLElement): () => void {
  titleEl = el;
  const sizes = new ResizeObserver(measure);
  sizes.observe(el);
  window.addEventListener('resize', measure);
  return () => {
    sizes.disconnect();
    window.removeEventListener('resize', measure);
    titleEl = null;
    titleBox = null;
  };
}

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
  measure();
}

/**
 * Moves label `index` to (`x`, `y`) in CSS pixels from the window's corner, or as far above it
 * as keeps the name off the title and facts, lit or not.
 */
export function placeWaypointLabel(index: number, x: number, y: number, lit: boolean): void {
  const s = slot(index);
  if (!s.el) return;
  const px = Math.round(x);
  const py = Math.round(titleBox ? labelClearOf(x, y, s.box, titleBox) : y);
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
