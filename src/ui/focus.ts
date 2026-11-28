function focusCurrent(): void {
  document.querySelector<HTMLElement>('.dock a[aria-current="page"]')?.focus();
}

/**
 * Puts focus on the dock's current link on the next frame. For a panel that has just been
 * taken off the page with focus inside it: with `gone`, only if that element has really left
 * (React's strict mode unmounts and remounts once in development).
 */
export function focusDock(gone?: Element): void {
  requestAnimationFrame(() => {
    if (gone?.isConnected) return;
    focusCurrent();
  });
}

/**
 * For a Close link's click: puts focus on the dock's current link once the address has
 * changed and the dock has marked the new section. The click only starts the move; the
 * address changes a moment later, and until then the dock still marks the old section.
 */
export function focusDockAfterMove(): void {
  window.addEventListener('hashchange', () => requestAnimationFrame(focusCurrent), {
    once: true,
  });
}
