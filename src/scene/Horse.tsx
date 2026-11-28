import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useSyncExternalStore } from 'react';
import { CylinderGeometry, type Group, type Mesh } from 'three';
import { CAREER } from '../content/resume.ts';
import { headDip, headNod, legSwing, tailSwing, type Leg } from '../core/horse.ts';
import { HITCH } from '../core/layout.ts';
import { kitFor } from '../core/stages.ts';
import { stopIndex } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { ball, box, cone, cyl, merge, part, rod, type V3 } from './build.ts';
import { FIGURE_FRAME_PRIORITY } from './Figure.tsx';
import { useFigureMaterials, type FigureMaterials } from './figureMaterials.ts';

// The horse, in metres, facing +Z, about 1.55 m at the shoulder. Built for its outline: a
// deep chest, a rising neck, a long head held forward, four slim legs and a hanging tail.

const ALONG_Z: V3 = [Math.PI / 2, 0, 0];
const COAT = 'woodLit';
const DARK = 'mesaNear';

const BODY = merge([
  part(new CylinderGeometry(0.34, 0.33, 1.2, 9), [0, 1.25, 0], COAT, ALONG_Z, [0.82, 1, 1]),
  ball(0.37, [0, 1.27, 0.6], COAT, [0.82, 1, 1]),
  ball(0.385, [0, 1.3, -0.6], COAT, [0.84, 1, 1]),
  // Saddle on a blanket that hangs down each side.
  box([0.6, 0.03, 0.62], [0, 1.555, 0.02], 'skyLow'),
  box([0.02, 0.3, 0.56], [0.268, 1.42, 0.02], 'skyLow'),
  box([0.02, 0.3, 0.56], [-0.268, 1.42, 0.02], 'skyLow'),
  box([0.42, 0.09, 0.5], [0, 1.61, 0.02], 'wood'),
  box([0.3, 0.12, 0.08], [0, 1.69, 0.26], 'wood'),
  box([0.36, 0.14, 0.07], [0, 1.7, -0.22], 'wood'),
]);

/** Where the neck joins the body; the neck and head turn about it. */
const NECK_AT: V3 = [0, 1.42, 0.72];
const NECK_RISE = (40 * Math.PI) / 180;
const NECK = merge([
  part(
    new CylinderGeometry(0.13, 0.23, 0.8, 8),
    [0, 0.306, 0.257],
    COAT,
    [NECK_RISE, 0, 0],
    [0.75, 1, 1],
  ),
  part(
    new CylinderGeometry(0.08, 0.135, 0.55, 8),
    [0, 0.5, 0.669],
    COAT,
    [(120 * Math.PI) / 180, 0, 0],
    [0.8, 1, 1],
  ),
  cone(0.07, 0.15, [0.065, 0.66, 0.47], COAT, 5),
  cone(0.07, 0.15, [-0.065, 0.66, 0.47], COAT, 5),
  box([0.06, 0.74, 0.12], [0, 0.4, 0.13], DARK, [NECK_RISE, 0, 0]),
]);

const TAIL_AT: V3 = [0, 1.5, -0.88];
const TAIL = merge([cyl(0.045, 0.08, 0.75, [0, -0.375, 0], DARK, undefined, 7)]);
const TAIL_REST = 0.28;

/** Hips, in the order of `core/horse.ts`: front left, front right, hind left, hind right. */
const HIPS: readonly V3[] = [
  // Each pair is set a little apart along the body, so all four show from the side.
  [0.17, 1.02, 0.56],
  [-0.17, 1.02, 0.44],
  [0.17, 1.02, -0.49],
  [-0.17, 1.02, -0.61],
];
const LEG = merge([
  cyl(0.125, 0.07, 0.56, [0, -0.27, 0], COAT, undefined, 7),
  cyl(0.06, 0.05, 0.4, [0, -0.73, 0], COAT, undefined, 7),
  cyl(0.062, 0.078, 0.1, [0, -0.97, 0], DARK, undefined, 7),
]);
const LEGS: readonly Leg[] = [0, 1, 2, 3];

/** How far ahead of the horse's middle the figure walks when he leads it. */
export const LEAD_DISTANCE = 2.2;
/** The reins while it is led: from the muzzle forward and down to his hand. */
const REINS = merge([rod([0, 1.72, 1.52], [0, 0.78, LEAD_DISTANCE - 0.25], 0.025, DARK)]);

/** How high a rider sits: the top of the saddle. */
export const SADDLE_HEIGHT = 1.655;

/** What a horse is doing this frame; its owner writes it. */
export interface HorseMotion {
  /** Seconds, for the idle head dip and the tail. */
  time: number;
  /** The walk cycle (0 to 1) and how much of it shows (0 standing, 1 walking). */
  phase: number;
  blend: number;
  /** Whether it is being led: the reins run forward to the hand of whoever walks ahead. */
  led: boolean;
}

/**
 * The horse: body, neck and head, tail and four legs (seven draw calls), moved by
 * `core/horse.ts`. It stands at its parent's origin facing +Z.
 */
export function Horse({ motion, materials }: { motion: HorseMotion; materials: FigureMaterials }) {
  const neck = useRef<Group>(null);
  const tail = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]);
  const reins = useRef<Mesh>(null);
  const coat = materials.kit;

  useFrame(() => {
    const { time, phase, blend } = motion;
    if (neck.current) {
      neck.current.rotation.x = headDip(time) * (1 - blend) + headNod(phase, blend);
    }
    if (tail.current) tail.current.rotation.z = tailSwing(time);
    if (reins.current) reins.current.visible = motion.led;
    for (const leg of LEGS) {
      const g = legs.current[leg];
      if (g) g.rotation.x = -legSwing(leg, phase, blend);
    }
  }, FIGURE_FRAME_PRIORITY);

  return (
    <group>
      <mesh geometry={BODY} material={coat} />
      <group ref={neck} position={[...NECK_AT]}>
        <mesh geometry={NECK} material={coat} />
      </group>
      <group ref={tail} position={[...TAIL_AT]}>
        <mesh geometry={TAIL} material={coat} rotation={[TAIL_REST, 0, 0]} />
      </group>
      {LEGS.map((leg) => (
        <group
          key={leg}
          ref={(g) => {
            legs.current[leg] = g;
          }}
          position={[...HIPS[leg]!]}
        >
          <mesh geometry={LEG} material={coat} />
        </group>
      ))}
      <mesh ref={reins} geometry={REINS} material={coat} visible={false} />
      <BlobShadow width={0.9} depth={2.2} />
    </group>
  );
}

function tick(motion: HorseMotion, dt: number): void {
  motion.time += dt;
}

/**
 * The horse at the hitching post beside the telegraph office. In the career space, from the
 * stop where the figure gains it, it is on the street with him instead (`Walker`), so this one
 * is away.
 */
export function HitchedHorse() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  // At the overview the street figure stands at the latest stop.
  const index = route.space === 'career' ? stopIndex(route.stop) : -1;
  const stop =
    route.space === 'career' ? CAREER[index >= 0 ? index : CAREER.length - 1] : undefined;
  const away = stop ? kitFor(stop.stage).horse : false;
  const materials = useFigureMaterials();
  const motion = useMemo<HorseMotion>(() => ({ time: 0, phase: 0, blend: 0, led: false }), []);
  useFrame((_, delta) => {
    if (!prefersReducedMotion()) tick(motion, Math.min(delta, 0.1));
  }, FIGURE_FRAME_PRIORITY - 0.5);
  return (
    <group position={[...HITCH.position]} rotation={[0, HITCH.rotationY, 0]} visible={!away}>
      <Horse motion={motion} materials={materials} />
    </group>
  );
}
