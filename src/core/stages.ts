import type { FigureStage } from '../content/types.ts';

/**
 * What the figure has gained by each stage of the career (docs/world.md, "The figure"). A
 * stage keeps everything from the stages before it: the kit only grows.
 */
export interface Kit {
  /** Stage 0: a book under one arm. */
  book: boolean;
  /** Stage 1: a plain hat. */
  hat: boolean;
  /** Stage 2: a satchel of tools. */
  satchel: boolean;
  /** Stage 3: a vest and a coiled rope. */
  vest: boolean;
  rope: boolean;
  /** Stage 4: a wider hat and boots. */
  wideHat: boolean;
  boots: boolean;
  /** Stage 5: the horse is with him, led by the reins. */
  horse: boolean;
  /** Stage 6: he rides it, and carries a lit lantern. */
  rides: boolean;
  lantern: boolean;
}

export const STAGES: readonly FigureStage[] = [0, 1, 2, 3, 4, 5, 6];

/** His height at each stage, as a share of full height: he stands taller as he goes. */
const HEIGHT = [0.85, 0.88, 0.91, 0.94, 0.97, 1, 1] as const;

export function kitFor(stage: FigureStage): Kit {
  return {
    book: stage >= 0,
    hat: stage >= 1,
    satchel: stage >= 2,
    vest: stage >= 3,
    rope: stage >= 3,
    wideHat: stage >= 4,
    boots: stage >= 4,
    horse: stage >= 5,
    rides: stage >= 6,
    lantern: stage >= 6,
  };
}

export function heightScale(stage: FigureStage): number {
  return HEIGHT[stage];
}
