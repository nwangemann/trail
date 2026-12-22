/**
 * The moments of the scene's start, in order: the page's own script has run, the scene's code
 * has arrived, the renderer exists, the whole scene has mounted, its shaders have compiled, and
 * the reveal at home has begun. Each is marked once (`performance.mark('trail:<stage>')`), for
 * the load measurements; the first frames have their own mark in `state/visibility.ts`.
 */
export type Stage = 'shell' | 'scene-chunk' | 'canvas' | 'mounted' | 'compiled' | 'reveal';

const reachedStages = new Set<Stage>();

/** Marks a stage the first time it is reached; later calls do nothing. */
export function reached(stage: Stage): void {
  if (reachedStages.has(stage)) return;
  reachedStages.add(stage);
  performance.mark(`trail:${stage}`);
}
