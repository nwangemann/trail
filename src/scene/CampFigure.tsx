import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useSyncExternalStore } from 'react';
import type { Group } from 'three';
import { CONFIG } from '../core/config.ts';
import { damp } from '../core/damp.ts';
import { createMotion, updateMotion, type FigureMotion } from '../core/figure.ts';
import { createGait, stepGait } from '../core/gait.ts';
import { CAMP } from '../core/layout.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { FIGURE_FRAME_PRIORITY, Figure } from './Figure.tsx';
import { BodyKit, Boot, Lantern, type FigureLook } from './FigureKit.tsx';
import { setOpacity, useFigureMaterials } from './figureMaterials.ts';

const FADE_RATE = 5;
const MAX_DT = 0.1;
/** As he is today: the kit of the last stage. */
const TODAY: FigureLook = { stage: 6 };
/** He faces the fire, which is at the origin. */
const FACING = Math.atan2(CAMP.fire[0] - CAMP.figure[0], CAMP.fire[2] - CAMP.figure[2]);
/** Hands held out to the fire: how far the arms are raised, and a slow drift in it, radians. */
const WARM = { raise: 1.05, drift: 0.07, period: 5.5 } as const;
/** The lantern stands on the ground beside him (figure units from where he stands). */
const LANTERN_AT = [0.38, 0.062, 0.16] as const;

function stepFade(fade: { value: number }, shown: number, dt: number, cut: boolean): void {
  fade.value = cut ? shown : damp(fade.value, shown, FADE_RATE, dt);
}

/** Lifts both arms toward the fire over the standing pose, one a little behind the other. */
function warmHands(motion: FigureMotion, time: number): void {
  const drift = (2 * Math.PI * time) / WARM.period;
  motion.pose.leftArm = -(WARM.raise + WARM.drift * Math.sin(drift));
  motion.pose.rightArm = -(WARM.raise + WARM.drift * Math.sin(drift + 1.3));
}

/**
 * The figure by the fire: as he is today, in the full kit of the last stage, on foot, warming
 * his hands, with his lantern on the ground beside him. He is there in every space but career,
 * where the figure on the street takes over.
 */
export function CampFigure() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const shown = route.space === 'career' ? 0 : 1;
  const group = useRef<Group>(null);
  const materials = useFigureMaterials();
  const state = useMemo(
    () => ({
      gait: createGait(),
      motion: createMotion(),
      // Where the page opened; afterwards the fade follows the route frame by frame.
      fade: { value: currentRoute().space === 'career' ? 0 : 1 },
    }),
    [],
  );

  useFrame((_, delta) => {
    const { gait, motion, fade } = state;
    const dt = Math.min(delta, MAX_DT);
    const reduced = prefersReducedMotion();
    stepFade(fade, shown, dt, reduced);
    const g = group.current;
    if (!g) return;
    g.visible = fade.value >= 0.01;
    setOpacity(materials, fade.value);
    // Standing: the gait only breathes. Still under reduced motion.
    stepGait(gait, 0, reduced ? 0 : dt, CONFIG.character);
    updateMotion(motion, gait, CONFIG.character, 0);
    warmHands(motion, gait.time);
  }, FIGURE_FRAME_PRIORITY - 0.5);

  return (
    <group
      ref={group}
      position={[...CAMP.figure]}
      rotation={[0, FACING, 0]}
      scale={CONFIG.figure.scale}
    >
      <Figure
        motion={state.motion}
        materials={materials}
        kit={{
          body: <BodyKit look={TODAY} materials={materials} />,
          leftFoot: <Boot look={TODAY} materials={materials} />,
          rightFoot: <Boot look={TODAY} materials={materials} />,
        }}
      />
      <Lantern look={TODAY} materials={materials} position={LANTERN_AT} />
      <BlobShadow width={0.55} />
    </group>
  );
}
