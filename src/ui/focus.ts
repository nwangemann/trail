/**
 * Whether focus has been lost: it is on nothing, on the page's body, or on an element that has
 * left the page. A hand-off to the dock waits a frame or more, and only then may it move focus;
 * if anything else has taken focus meanwhile (a panel that has opened since, a link the visitor
 * moved to), that wins. On a slow renderer frames come seconds apart, and an unguarded hand-off
 * would pull focus away from a panel that opened after it was asked for.
 */
function focusLost(): boolean {
  const active = document.activeElement;
  return !active || active === document.body || !active.isConnected;
}

function focusCurrent(): void {
  if (!focusLost()) return;
  document.querySelector<HTMLElement>('.dock a[aria-current="page"]')?.focus();
}

/**
 * Puts focus on the dock's current link on the next frame, unless something else has taken it
 * by then. For a panel that has just been taken off the page with focus inside it: with `gone`,
 * only if that element has really left (React's strict mode unmounts and remounts once in
 * development).
 */
export function focusDock(gone?: Element): void {
  requestAnimationFrame(() => {
    if (gone?.isConnected) return;
    focusCurrent();
  });
}

/**
 * For a Close link's click: puts focus on the dock's current link once the address has
 * changed and the dock has marked the new section, unless something else has taken it by
 * then. The click only starts the move; the address changes a moment later, and until then the
 * dock still marks the old section.
 */
export function focusDockAfterMove(): void {
  window.addEventListener('hashchange', () => requestAnimationFrame(focusCurrent), {
    once: true,
  });
}
