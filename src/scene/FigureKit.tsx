import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { BufferGeometry, Group, Material, Mesh } from 'three';
import type { FigureStage } from '../content/types.ts';
import { STAGES, kitFor } from '../core/stages.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { box, cone, cyl, merge, prism, ring, shell, type Part } from './build.ts';
import { FIGURE_FRAME_PRIORITY } from './Figure.tsx';
import type { FigureMaterials } from './figureMaterials.ts';
import { Halo } from './Halo.tsx';

/** Which stage a figure is drawn at this frame; its owner writes it, the kit reads it. */
export interface FigureLook {
  stage: FigureStage;
  /**
   * How much of the neckerchief of the last stage is shown, 0 to 1 (`Neckerchief`). Worn only
   * on the rim, where he is seen from behind: from the front its band sits across his eyes.
   */
  kerchief?: number;
}

// Sizes are in the figure's own units (0.7 from sole to crown, body radius 0.2), measured from
// the middle of the body, the hand or the foot. The figure faces +Z; his left is +X.

function bodyParts(stage: FigureStage): Part[] {
  const kit = kitFor(stage);
  const parts: Part[] = [];
  if (kit.book) parts.push(box([0.04, 0.17, 0.13], [0.235, -0.07, 0.03], 'canvas', [0, 0, -0.12]));
  if (kit.hat) {
    const brim = kit.wideHat ? 0.34 : 0.26;
    parts.push(
      cyl(brim, brim, 0.02, [0, 0.245, 0], 'woodLit', undefined, 14),
      cyl(0.125, 0.15, 0.14, [0, 0.325, 0], 'woodLit', undefined, 12),
      cyl(0.152, 0.152, 0.03, [0, 0.27, 0], 'wood', undefined, 12),
    );
  }
  if (kit.satchel) {
    parts.push(
      box([0.06, 0.13, 0.16], [-0.235, -0.15, 0.02], 'wood'),
      // The strap: a band round the body from the right hip to the left shoulder.
      ring(0.207, 0.012, [0, -0.02, 0], 'wood', [0, 0, -0.75]),
    );
  }
  if (kit.vest) parts.push(shell(0.209, 0.25, 1.1, [0, -0.03, 0], 'mesaNear'));
  if (kit.rope) parts.push(ring(0.065, 0.016, [0.228, -0.17, 0.02], 'canvas', [0, 0, Math.PI / 2]));
  return parts;
}

const BODY_KIT = STAGES.map((stage) => merge(bodyParts(stage)));
const BOOT = merge([
  cyl(0.07, 0.078, 0.1, [0, 0.03, -0.02], 'wood', undefined, 10),
  box([0.15, 0.03, 0.22], [0, -0.03, 0.005], 'wood'),
]);
const BOOTS = STAGES.map((stage) => (kitFor(stage).boots ? BOOT : null));
const LANTERN_FRAME = merge([
  box([0.1, 0.012, 0.1], [0, 0.05, 0], 'wood'),
  box([0.1, 0.012, 0.1], [0, -0.05, 0], 'wood'),
  cone(0.1, 0.035, [0, 0.056, 0], 'wood'),
  ring(0.03, 0.006, [0, 0.1, 0], 'wood', [Math.PI / 2, 0, 0]),
]);
const LANTERN_GLASS = merge([box([0.075, 0.09, 0.075], [0, 0, 0], 'window')]);

/** One mesh whose shape follows the figure's look: `shapeFor(look)`, or nothing for `null`. */
function StageMesh({
  look,
  shapeFor,
  material,
}: {
  look: FigureLook;
  shapeFor: (look: FigureLook) => BufferGeometry | null;
  material: Material;
}) {
  const mesh = useRef<Mesh>(null);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const shape = shapeFor(look);
    m.visible = shape !== null;
    if (shape && m.geometry !== shape) m.geometry = shape;
  }, FIGURE_FRAME_PRIORITY);
  return <mesh ref={mesh} material={material} visible={false} />;
}

const bodyKitFor = (look: FigureLook) => BODY_KIT[look.stage] ?? null;
const bootFor = (look: FigureLook) => BOOTS[look.stage] ?? null;

/** What he wears on his body at his stage: book, hat, satchel and strap, vest, rope. */
export function BodyKit({ look, materials }: { look: FigureLook; materials: FigureMaterials }) {
  return <StageMesh look={look} shapeFor={bodyKitFor} material={materials.kit} />;
}

/** A boot over one foot, from the stage that brings boots. */
export function Boot({ look, materials }: { look: FigureLook; materials: FigureMaterials }) {
  return <StageMesh look={look} shapeFor={bootFor} material={materials.kit} />;
}

/** The neckerchief's band round the neck. */
const BAND = merge([ring(0.196, 0.022, [0, 0.135, 0], 'skyLow')]);
const KERCHIEF = merge([
  box([0.07, 0.05, 0.04], [0, -0.01, -0.01], 'skyLow'),
  // A point of cloth, its tip down.
  prism(0.15, 0.17, 0.012, [0, -0.03, -0.02], 'skyLow', [Math.PI, 0, 0]),
]);
/** Where the knot sits: at the back of the neck, under the hat's brim. */
const KNOT_AT = [0, 0.135, -0.205] as const;
/** The tail lifts and falls in the air: this far out at rest, this much each way, this often. */
const FLUTTER = { rest: -0.35, sway: 0.22, period: 2.3 } as const;

/**
 * The neckerchief of the last stage: a band round his neck, and a knot and a point of cloth at
 * the back of it, stirring in the air. Drawn in its own material (`materials.cloth`), whose
 * opacity the owner sets from `look.kerchief` so it fades in and out. Still under reduced motion.
 */
export function Neckerchief({ look, materials }: { look: FigureLook; materials: FigureMaterials }) {
  const mesh = useRef<Mesh>(null);
  const band = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m || !band.current) return;
    m.visible = band.current.visible = kitFor(look.stage).lantern && (look.kerchief ?? 0) > 0.01;
    const t = prefersReducedMotion() ? 0 : clock.elapsedTime;
    const wave = Math.sin((2 * Math.PI * t) / FLUTTER.period);
    m.rotation.x = FLUTTER.rest + FLUTTER.sway * wave * Math.abs(wave);
    m.rotation.z = 0.12 * Math.sin((2 * Math.PI * t) / (FLUTTER.period * 1.7));
  }, FIGURE_FRAME_PRIORITY);
  return (
    <>
      <mesh ref={band} geometry={BAND} material={materials.cloth} />
      <mesh ref={mesh} geometry={KERCHIEF} material={materials.cloth} position={KNOT_AT} />
    </>
  );
}

/** Where the lantern hangs from the shoulder: just below the hand (figure units). */
const IN_HAND = [0, -0.27, 0.09] as const;

/**
 * The lit lantern of the last stage, with its glow. In the hand it hangs from the end of the
 * arm (the parent is the shoulder), which is where it goes without a `position`; it can also
 * stand elsewhere.
 */
export function Lantern({
  look,
  materials,
  position = IN_HAND,
}: {
  look: FigureLook;
  materials: FigureMaterials;
  position?: readonly [number, number, number];
}) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.visible = kitFor(look.stage).lantern;
  }, FIGURE_FRAME_PRIORITY);
  return (
    <group ref={group} position={[position[0], position[1], position[2]]} visible={false}>
      <mesh geometry={LANTERN_FRAME} material={materials.kit} />
      <mesh geometry={LANTERN_GLASS} material={materials.glow} />
      <Halo size={0.5} opacity={0.45} />
    </group>
  );
}
