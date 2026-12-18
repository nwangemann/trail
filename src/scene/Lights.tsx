import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { DirectionalLight, HemisphereLight, PointLight } from 'three';
import { flicker } from '../core/flicker.ts';
import { CAMP, LIGHTS, afar } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { prefersReducedMotion } from '../state/motion.ts';

/** Candela. With `FIRE_DECAY` 1 the light halves when the distance doubles. */
const FIRE_INTENSITY = 18;
/**
 * Real light falls off with the square of distance (2). At that rate a fire bright enough to
 * reach the wagons burns the ground beside it white, so the fall-off is gentler.
 */
const FIRE_DECAY = 1;
const GLOW_INTENSITY = 2.5;
const SKY_INTENSITY = 4;
/** At golden hour, seen from the rim, the low sun and the sky are this much stronger. */
const GOLDEN_GAIN = { glow: 2.4, sky: 1.5 } as const;

const RAD = Math.PI / 180;
const GLOW_FLAT = Math.cos(LIGHTS.glowElevationDeg * RAD);
/** A directional light shines from its position toward the origin. */
const GLOW_POSITION: [number, number, number] = [
  -Math.sin(LIGHTS.glowBearingDeg * RAD) * GLOW_FLAT * 100,
  Math.sin(LIGHTS.glowElevationDeg * RAD) * 100,
  -Math.cos(LIGHTS.glowBearingDeg * RAD) * GLOW_FLAT * 100,
];
const FIRE_POSITION: [number, number, number] = [
  CAMP.fire[0],
  CAMP.fire[1] + LIGHTS.fireHeight,
  CAMP.fire[2],
];

/**
 * The three lights of the scene (docs/world.md, "Look"): the fire, warm and flickering, which
 * lights the camp; the afterglow of the sunset, low and from a little left of where the sun set, which warms
 * the tops of things and one side wall; and the dim cool light of the sky from above. Under reduced motion the fire holds
 * steady.
 */
export function Lights() {
  const fire = useRef<PointLight>(null);
  const glow = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  useFrame(({ clock, camera }) => {
    const golden = afar(Math.hypot(camera.position.x, camera.position.z));
    if (glow.current)
      glow.current.intensity = GLOW_INTENSITY * (1 + (GOLDEN_GAIN.glow - 1) * golden);
    if (sky.current) sky.current.intensity = SKY_INTENSITY * (1 + (GOLDEN_GAIN.sky - 1) * golden);
    if (!fire.current) return;
    fire.current.intensity =
      FIRE_INTENSITY * (prefersReducedMotion() ? 1 : flicker(clock.elapsedTime));
  });
  return (
    <>
      <hemisphereLight ref={sky} args={[PALETTE.skyLight, PALETTE.sand, SKY_INTENSITY]} />
      <directionalLight
        ref={glow}
        position={GLOW_POSITION}
        color={PALETTE.skyHorizon}
        intensity={GLOW_INTENSITY}
      />
      <pointLight
        ref={fire}
        position={FIRE_POSITION}
        color={PALETTE.fire}
        intensity={FIRE_INTENSITY}
        distance={LIGHTS.fireReach}
        decay={FIRE_DECAY}
      />
    </>
  );
}
