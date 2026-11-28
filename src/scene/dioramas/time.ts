import type { RootState } from '@react-three/fiber';
import { prefersReducedMotion } from '../../state/motion.ts';

/** The time a model animates by: the scene's clock, or a fixed moment under reduced motion. */
export function modelTime(state: RootState): number {
  return prefersReducedMotion() ? 0 : state.clock.elapsedTime;
}

/** Every model is built in a 1.2 m cube and shown at this scale, to sit under the wagon's cover. */
export const MODEL_SCALE = 0.8;
