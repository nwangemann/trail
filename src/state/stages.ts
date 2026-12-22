/**
 * The moments of the scene's start, in order: the page's own script has run, the scene's code
 * has arrived, the renderer exists, the whole scene has mounted, its shaders have compiled, and
 * the reveal at home has begun. Each is marked once (`performance.mark('trail:<stage>')`), for
 * the load measurements; the first frames and the opening have their own marks in `state/visibility.ts`.
 *
 * The loading mark's line counts them: the script in `index.html` sets `data-stage="1"` on the
 * root element (the page is here) and each stage reached before the reveal adds one, so the
 * line is filled only by something that has happened and never goes back (`.loader-line` in
 * `styles/page.css`).
 */
export type Stage = 'shell' | 'scene-chunk' | 'canvas' | 'mounted' | 'compiled' | 'reveal';

const reachedStages = new Set<Stage>();
let last = 0;

/** When the latest stage was reached, in `performance.now()` milliseconds; 0 before the first. */
export function lastStageAt(): number {
  return last;
}

/** Marks a stage the first time it is reached; later calls do nothing. */
export function reached(stage: Stage): void {
  if (reachedStages.has(stage)) return;
  reachedStages.add(stage);
  last = performance.now();
  performance.mark(`trail:${stage}`);
  const root = document.documentElement;
  if (stage !== 'reveal' && root.dataset.stage) root.dataset.stage = String(reachedStages.size + 1);
}
