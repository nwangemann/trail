import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useSyncExternalStore } from 'react';
import type { Group } from 'three';
import { CAREER } from '../content/resume.ts';
import { CONFIG } from '../core/config.ts';
import { dampValue } from '../core/damp.ts';
import { createMotion, updateMotion, type FigureMotion } from '../core/figure.ts';
import { createGait, stepGait, type GaitState } from '../core/gait.ts';
import {
  createJourney,
  horseDrawn,
  isRiding,
  rideProgress,
  stepJourney,
  type JourneyState,
} from '../core/journey.ts';
import {
  MARKS,
  ON_FOOT,
  horseShown,
  markFor,
  onRimLeg,
  sampleTrail,
  type TrailPoint,
} from '../core/trail.ts';
import { stopIndex } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { TRAVELLER, leaveStreet, reachStreet, setRide } from '../state/traveller.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { FIGURE_FRAME_PRIORITY, Figure } from './Figure.tsx';
import { BodyKit, Boot, Lantern, Neckerchief, type FigureLook } from './FigureKit.tsx';
import { setMaterialOpacity, setOpacity, useFigureMaterials } from './figureMaterials.ts';
import { Horse, SEAT_HEIGHT, type HorseMotion } from './Horse.tsx';

const MAX_DT = 0.1;
const COUNT = CAREER.length;
/**
 * As he is today: the kit of the last stage. The neckerchief is worn only on the rim, where the
 * camera sees him from behind; elsewhere he faces the visitor and it would cover his eyes.
 */
const TODAY: FigureLook = { stage: 6, kerchief: 1 };
/** How fast the neckerchief fades in or out, 1/s: about half a second either way. */
const KERCHIEF_RATE = 6;
/** Hands held out to the fire: how far the arms are raised, and a slow drift in it, radians. */
const WARM = { raise: 1.05, drift: 0.07, period: 5.5 } as const;
/** Where the lantern stands by the fire, on the ground beside him (figure units). */
const ON_GROUND = [0.38, 0.062, 0.16] as const;
/** The horse's legs go round once for this many metres at a canter. */
const HORSE_STRIDE = 3.2;
/** A link from outside the street to a stop this many back from the current role is a jump. */
const FAR_STOPS = 2;

interface RiderState {
  journey: JourneyState;
  gait: GaitState;
  motion: FigureMotion;
  horseGait: GaitState;
  horse: HorseMotion;
  /** How much of him and of the horse is drawn, 0 to 1. */
  shown: { value: number };
  horseShown: { value: number };
  /** How much of the neckerchief is shown, 0 to 1. */
  kerchief: { value: number };
  point: TrailPoint;
}

/** Lifts both arms toward the fire over the standing pose, one a little behind the other. */
function warmHands(motion: FigureMotion, time: number, amount: number): void {
  const drift = (2 * Math.PI * time) / WARM.period;
  motion.pose.leftArm -= amount * (WARM.raise + WARM.drift * Math.sin(drift));
  motion.pose.rightArm -= amount * (WARM.raise + WARM.drift * Math.sin(drift + 1.3));
}

function carry(horse: HorseMotion, gait: GaitState, dt: number, ridden: boolean): void {
  horse.ridden = ridden;
  horse.time += dt;
  horse.phase = gait.phase;
  horse.blend = gait.blend;
}

/** The shorter way round from one heading to another, taken `t` of the way. */
function turnToward(from: number, to: number, t: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
}

/**
 * Today's rider: the one figure off the street. At home he sits his horse on the rim. He rides
 * the trail between the fire, the street and the telegraph office (`core/trail.ts`,
 * `core/journey.ts`), gets down at the fire to warm his hands and at the office, and is by the
 * fire in Projects, where the horse is not drawn. On the street the street figure takes over from him
 * (`Walker.tsx`); the two are never drawn together.
 */
export function Rider() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const man = useRef<Group>(null);
  const mount = useRef<Group>(null);
  const shadow = useRef<Group>(null);
  const inHand = useRef<Group>(null);
  const onGround = useRef<Group>(null);
  const materials = useFigureMaterials();
  const horseMaterials = useFigureMaterials();
  const state = useMemo<RiderState>(
    () => ({
      journey: createJourney(),
      gait: createGait(),
      motion: createMotion(),
      horseGait: createGait(),
      horse: { time: 0, phase: 0, blend: 0, led: false },
      shown: { value: 1 },
      horseShown: { value: 1 },
      kerchief: { value: 1 },
      point: { x: 0, y: 0, z: 0, heading: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    const { journey, gait, motion, horseGait, horse, shown, point } = state;
    const dt = Math.min(delta, MAX_DT);
    const reduced = prefersReducedMotion();
    const first = !journey.placed;
    const mark = markFor(route);

    if (route.space === 'career') {
      const back = COUNT - 1 - stopIndex(route.stop);
      const far = route.stop !== null && back >= FAR_STOPS;
      if (!TRAVELLER.onStreet) {
        if (first || reduced) {
          // A page opened on the street, or no motion: he is simply there.
          stepJourney(journey, mark, dt, true);
          reachStreet('cut');
        } else if (far && !isRiding(journey)) {
          // A jump to an early stop: he fades where he is and the street figure fades in there.
          dampValue(shown, 0, 9, dt, false);
          if (shown.value < 0.03) {
            stepJourney(journey, mark, dt, true);
            reachStreet('cut');
          }
        } else {
          stepJourney(journey, mark, dt);
          if (!isRiding(journey) && journey.at === MARKS.street.at) reachStreet('rode');
        }
      }
    } else {
      if (TRAVELLER.onStreet) {
        // Leaving the street: he starts from the junction. If the street figure was there in
        // the saddle he simply carries on; if not, he comes in as the younger figure fades.
        leaveStreet();
        stepJourney(journey, 'street', dt, true);
        dampValue(shown, TRAVELLER.walkerAtJunction ? 1 : 0, 1, dt, true);
      }
      stepJourney(journey, mark, dt, first || reduced);
      dampValue(shown, 1, 5, dt, reduced);
    }
    // No horse in Projects, once he has got down from it: it goes when he is on his feet,
    // and it is back, quickly, before he is in the saddle again.
    const withHorse = horseDrawn(journey, horseShown(route));
    dampValue(state.horseShown, withHorse ? 1 : 0, withHorse ? 14 : 7, dt, first || reduced);
    // The neckerchief comes off as he sets off from the rim, seen from behind, and goes back on
    // only once he is past the jump and arriving there: it never changes while he faces us.
    const kerchiefOn = journey.mark === 'overlook' && (!isRiding(journey) || journey.jumped);
    dampValue(state.kerchief, kerchiefOn ? 1 : 0, KERCHIEF_RATE, dt, first || reduced);
    TODAY.kerchief = state.kerchief.value;

    const hidden = TRAVELLER.onStreet || shown.value * journey.fade < 0.01;
    const m = man.current;
    const h = mount.current;
    if (!m || !h) return;
    m.visible = !hidden;
    h.visible = !hidden && state.horseShown.value > 0.01;
    sampleTrail(journey.at, point);
    // The camera travels with a ride it can see whole; to and from the rim it makes its own way.
    const apart = onRimLeg(journey.from) || onRimLeg(journey.to);
    setRide(
      !hidden && !apart && isRiding(journey),
      point.x,
      point.z,
      rideProgress(journey),
      journey.duration,
    );
    if (hidden) return;
    setOpacity(materials, shown.value * journey.fade);
    setMaterialOpacity(materials.cloth, shown.value * journey.fade * state.kerchief.value);
    setOpacity(horseMaterials, shown.value * journey.fade * state.horseShown.value);

    // The horse is on the trail; he is in the saddle, on his feet at this mark's spot, or
    // stepping between the two.
    h.position.set(point.x, point.y, point.z);
    h.rotation.y = journey.heading;
    const foot = ON_FOOT[journey.mark];
    const up = journey.mount;
    const fx = foot ? foot.position[0] : point.x;
    const fz = foot ? foot.position[2] : point.z;
    m.position.set(
      fx + (point.x - fx) * up,
      (point.y + SEAT_HEIGHT) * up,
      fz + (point.z - fz) * up,
    );
    m.rotation.y = foot ? turnToward(foot.facing, journey.heading, up) : journey.heading;
    if (shadow.current) shadow.current.visible = up < 0.5;
    if (inHand.current) inHand.current.visible = up >= 0.5;
    if (onGround.current) onGround.current.visible = up < 0.5 && journey.mark === 'fire';

    // His own legs move only while he steps to or from the horse; the horse's with the ride.
    const stepping = up > 0.03 && up < 0.97 ? 1.4 : 0;
    stepGait(gait, stepping, reduced ? 0 : dt, CONFIG.character);
    updateMotion(motion, gait, CONFIG.character, 0);
    if (journey.mark === 'fire') warmHands(motion, gait.time, 1 - Math.min(1, up * 3));
    stepGait(
      horseGait,
      (journey.speed / HORSE_STRIDE) * CONFIG.character.strideLength,
      dt,
      CONFIG.character,
    );
    carry(horse, horseGait, reduced ? 0 : dt, up >= 0.5);
  }, FIGURE_FRAME_PRIORITY - 0.5);

  return (
    <>
      <group ref={mount} visible={false}>
        <Horse motion={state.horse} materials={horseMaterials} />
      </group>
      <group ref={man} visible={false} scale={CONFIG.figure.scale}>
        <Figure
          motion={state.motion}
          materials={materials}
          kit={{
            body: (
              <>
                <BodyKit look={TODAY} materials={materials} />
                <Neckerchief look={TODAY} materials={materials} />
              </>
            ),
            rightArm: (
              <group ref={inHand}>
                <Lantern look={TODAY} materials={materials} />
              </group>
            ),
            leftFoot: <Boot look={TODAY} materials={materials} />,
            rightFoot: <Boot look={TODAY} materials={materials} />,
          }}
        />
        <group ref={onGround}>
          <Lantern look={TODAY} materials={materials} position={ON_GROUND} />
        </group>
        <group ref={shadow}>
          <BlobShadow width={0.55} />
        </group>
      </group>
    </>
  );
}
