import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useSyncExternalStore } from 'react';
import type { Group } from 'three';
import { CAREER } from '../content/resume.ts';
import { CONFIG } from '../core/config.ts';
import { damp } from '../core/damp.ts';
import { createMotion, updateMotion } from '../core/figure.ts';
import { createGait, stepGait } from '../core/gait.ts';
import { STREET, stopX } from '../core/layout.ts';
import { heightScale } from '../core/stages.ts';
import { createWalk, nearestStop, stepWalk, type WalkState } from '../core/walk.ts';
import { stopIndex } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { FIGURE_FRAME_PRIORITY, Figure } from './Figure.tsx';
import { BodyKit, Boot, Lantern, type FigureLook } from './FigureKit.tsx';
import { setOpacity, useFigureMaterials } from './figureMaterials.ts';

/** How fast the street figure fades in and out with the career space, 1/s. */
const FADE_RATE = 5;
const MAX_DT = 0.1;
const COUNT = CAREER.length;

function stepFade(fade: { value: number }, shown: number, dt: number, cut: boolean): void {
  fade.value = cut ? shown : damp(fade.value, shown, FADE_RATE, dt);
}

/** Where the lantern hangs, from the shoulder: just below the hand. */
const HAND = [0, -0.27, 0.09] as const;

function wear(
  look: FigureLook,
  height: { value: number },
  walk: WalkState,
  dt: number,
  cut: boolean,
): void {
  look.stage = CAREER[nearestStop(walk, COUNT)]!.stage;
  const full = heightScale(look.stage);
  height.value = cut ? full : damp(height.value, full, 6, dt);
}

/**
 * The figure on the street: the journey. He is there only in the career space, standing at
 * the current stop (the latest one at the overview), and walks along the street when the stop
 * changes (`core/walk.ts`).
 */
export function Walker() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const inCareer = route.space === 'career';
  const index = inCareer ? stopIndex(route.stop) : -1;
  const target = index >= 0 ? index : COUNT - 1;

  const group = useRef<Group>(null);
  const materials = useFigureMaterials();
  const state = useMemo(
    () => ({
      walk: createWalk(),
      gait: createGait(),
      motion: createMotion(),
      fade: { value: 0 },
      look: { stage: 0 } as FigureLook,
      height: { value: heightScale(0) },
    }),
    [],
  );

  useFrame((_, delta) => {
    const { walk, gait, motion, fade, look, height } = state;
    const dt = Math.min(delta, MAX_DT);
    const reduced = prefersReducedMotion();
    const shown = inCareer ? 1 : 0;
    stepFade(fade, shown, dt, reduced);
    const hidden = fade.value < 0.01;
    // Out of sight he is simply put at the stop, so he is waiting there when the space opens.
    stepWalk(walk, target, dt, reduced || hidden);

    const g = group.current;
    if (!g) return;
    g.visible = !hidden;
    g.position.set(stopX(walk.t, COUNT), 0, STREET.walkZ);
    g.rotation.y = walk.heading;
    // He wears the kit of the stop he is at or nearest, and grows into its height.
    wear(look, height, walk, dt, reduced || hidden);
    g.scale.setScalar(CONFIG.figure.scale * height.value);
    setOpacity(materials, fade.value);
    // The gait works in the figure's own units.
    const speed = (Math.abs(walk.velocity) * STREET.spacing) / (CONFIG.figure.scale * height.value);
    stepGait(gait, speed, dt, CONFIG.character);
    updateMotion(motion, gait, CONFIG.character, 0);
  }, FIGURE_FRAME_PRIORITY - 0.5);

  return (
    <group ref={group} visible={false} scale={CONFIG.figure.scale}>
      <Figure
        motion={state.motion}
        materials={materials}
        kit={{
          body: <BodyKit look={state.look} materials={materials} />,
          rightArm: <Lantern look={state.look} materials={materials} position={HAND} />,
          leftFoot: <Boot look={state.look} materials={materials} />,
          rightFoot: <Boot look={state.look} materials={materials} />,
        }}
      />
    </group>
  );
}
