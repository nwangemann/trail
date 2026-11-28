/**
 * Whether the visitor's last action was a key press or a pointer. A panel that opens from the
 * keyboard takes focus, so a keyboard or screen-reader user lands in it; one opened by a click
 * leaves focus where it was.
 */
let keyboard = false;

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => (keyboard = true), true);
  window.addEventListener('pointerdown', () => (keyboard = false), true);
}

export function lastInputWasKeyboard(): boolean {
  return keyboard;
}
