import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useSyncExternalStore } from 'react';
import type { Group } from 'three';
import { CAREER } from '../content/resume.ts';
import { CONFIG } from '../core/config.ts';
import { damp } from '../core/damp.ts';
import { createMotion, updateMotion } from '../core/figure.ts';
import { createGait, stepGait, type GaitState } from '../core/gait.ts';
import { STREET, stopX } from '../core/layout.ts';
import { heightScale, kitFor } from '../core/stages.ts';
import { createWalk, nearestStop, placeWalk, stepWalk, type WalkState } from '../core/walk.ts';
import { stopIndex } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { TRAVELLER, setWalkerAtJunction } from '../state/traveller.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { FIGURE_FRAME_PRIORITY, Figure } from './Figure.tsx';
import { BodyKit, Boot, Lantern, type FigureLook } from './FigureKit.tsx';
import { setOpacity, useFigureMaterials } from './figureMaterials.ts';
import { Horse, LEAD_DISTANCE, SADDLE_HEIGHT, type HorseMotion } from './Horse.tsx';

/** How fast the street figure fades in and out with the career space, 1/s. */
const FADE_RATE = 5;
const MAX_DT = 0.1;
const COUNT = CAREER.length;

function stepFade(fade: { value: number }, shown: number, dt: number, cut: boolean): void {
  fade.value = cut ? shown : damp(fade.value, shown, FADE_RATE, dt);
}

/** Where the lantern hangs, from the shoulder: just below the hand. */
const HAND = [0, -0.27, 0.09] as const;

/** Where his feet are when he rides: a little into the saddle, so he sits and does not stand. */
const SEAT = SADDLE_HEIGHT - 0.2;

function ease(v: { value: number }, to: number, rate: number, dt: number, cut: boolean): void {
  v.value = cut ? to : damp(v.value, to, rate, dt);
}

/** Writes the horse's motion for this frame from its gait. */
function carry(horse: HorseMotion, gait: GaitState, dt: number, led: boolean): void {
  horse.time += dt;
  horse.phase = gait.phase;
  horse.blend = gait.blend;
  horse.led = led;
}

/** Makes him the rider who has just ridden in: at the junction, in the saddle, as he is today. */
function takeOver(
  walk: WalkState,
  look: FigureLook,
  height: { value: number },
  mount: { value: number },
  side: { value: number },
  fade: { value: number },
): void {
  placeWalk(walk, COUNT - 1);
  look.stage = CAREER[COUNT - 1]!.stage;
  height.value = heightScale(look.stage);
  mount.value = kitFor(look.stage).rides ? 1 : 0;
  side.value = 1;
  fade.value = 1;
}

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
 * changes (`core/walk.ts`). He and the rider (`Rider.tsx`) are one man and are never drawn
 * together: the rider rides in to the junction in front of the current role and this figure
 * carries on from there; leaving the street from the junction, the rider carries on from him;
 * leaving from an earlier stop, this younger figure fades and the rider comes in.
 */
export function Walker() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const inCareer = route.space === 'career';
  const index = inCareer ? stopIndex(route.stop) : -1;
  const target = index >= 0 ? index : COUNT - 1;

  const group = useRef<Group>(null);
  const rider = useRef<Group>(null);
  const mountGroup = useRef<Group>(null);
  const shadow = useRef<Group>(null);
  const materials = useFigureMaterials();
  const state = useMemo(
    () => ({
      walk: createWalk(),
      gait: createGait(),
      motion: createMotion(),
      fade: { value: 0 },
      look: { stage: 0 } as FigureLook,
      height: { value: heightScale(0) },
      horseGait: createGait(),
      horse: { time: 0, phase: 0, blend: 0, led: false } as HorseMotion,
      // 0 on foot, 1 in the saddle; and the way the horse faces, eased between −1 and 1.
      mount: { value: 0 },
      side: { value: 1 },
      // Whether he was on show last frame, to see the moment he takes over or hands back.
      was: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    const { walk, gait, motion, fade, look, height, horseGait, horse, mount, side, was } = state;
    const dt = Math.min(delta, MAX_DT);
    const reduced = prefersReducedMotion();
    // He is on show once the rider has reached the street (`state/traveller.ts`).
    const shown = inCareer && TRAVELLER.onStreet ? 1 : 0;
    if (shown && !was.value && TRAVELLER.arrival === 'rode') {
      // The rider rode in: he is that rider, at the junction, in the saddle, with no fade.
      takeOver(walk, look, height, mount, side, fade);
    } else if (!shown && was.value && TRAVELLER.walkerAtJunction) {
      // Handing back at the junction: the rider is drawn in his place from this frame.
      ease(fade, 0, 1, dt, true);
    }
    ease(was, shown, 1, dt, true);
    stepFade(fade, shown, dt, reduced);
    const hidden = fade.value < 0.01;
    const cut = reduced || hidden;
    // Out of sight he is simply put at the stop, so he is waiting there when the space opens.
    stepWalk(walk, target, dt, cut);
    // He wears the kit of the stop he is at or nearest, and grows into its height.
    wear(look, height, walk, dt, cut);
    const kit = kitFor(look.stage);
    ease(mount, kit.rides ? 1 : 0, 4, dt, cut);
    ease(side, walk.side, 6, dt, cut);

    setWalkerAtJunction(shown === 1 && Math.abs(walk.t - (COUNT - 1)) < 0.02 && mount.value > 0.95);

    const g = group.current;
    const r = rider.current;
    const h = mountGroup.current;
    if (!g || !r || !h) return;
    g.visible = !hidden;
    g.position.set(stopX(walk.t, COUNT), 0, STREET.walkZ);
    setOpacity(materials, fade.value);

    // On foot he turns to the camp when he stops; in the saddle he faces the way the horse does.
    const along = (side.value * Math.PI) / 2;
    r.rotation.y = walk.heading + (along - walk.heading) * mount.value;
    r.position.y = SEAT * mount.value;
    r.scale.setScalar(CONFIG.figure.scale * height.value);
    // The horse: behind him on the reins, then under him.
    // On foot he has his own shadow; in the saddle the horse's is enough.
    if (shadow.current) shadow.current.visible = mount.value < 0.5;
    h.visible = kit.horse;
    h.rotation.y = along;
    h.position.x = -side.value * LEAD_DISTANCE * (1 - mount.value);

    // The gaits work in the figure's own units. Riding, his own legs are still.
    const speed = (Math.abs(walk.velocity) * STREET.spacing) / (CONFIG.figure.scale * height.value);
    // Under reduced motion he does not breathe either: the scene holds still.
    stepGait(gait, speed * (1 - mount.value), reduced ? 0 : dt, CONFIG.character);
    updateMotion(motion, gait, CONFIG.character, 0);
    stepGait(horseGait, speed, dt, CONFIG.character);
    carry(horse, horseGait, reduced ? 0 : dt, kit.horse && mount.value < 0.5);
  }, FIGURE_FRAME_PRIORITY - 0.5);

  return (
    <group ref={group} visible={false}>
      <group ref={mountGroup} visible={false}>
        <Horse motion={state.horse} materials={materials} />
      </group>
      <group ref={shadow}>
        <BlobShadow width={1} />
      </group>
      <group ref={rider} scale={CONFIG.figure.scale}>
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
    </group>
  );
}
