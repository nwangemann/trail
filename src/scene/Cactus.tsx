import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { createGuide, guideSway, guideWave, stepGuide } from '../core/guide.ts';
import { CAMP } from '../core/layout.ts';
import { hoveredSpace } from '../state/hover.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute } from '../state/route.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { LIT } from './build.ts';
import { CACTUS_ARM, CACTUS_BODY, WAVE_SHOULDER } from './cactusModel.ts';

/**
 * The cactus guide: it sways a little, waves when the visitor arrives home, and turns to face
 * the place whose name the pointer or the keyboard focus is on in the dock (`core/guide.ts`).
 * It never speaks in text.
 */
export function Cactus() {
  const turn = useRef<Group>(null);
  const lean = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const guide = useMemo(() => createGuide(), []);
  useFrame((_, delta) => {
    stepGuide(
      guide,
      currentRoute().space === 'home',
      hoveredSpace(),
      Math.min(delta, 0.1),
      prefersReducedMotion(),
    );
    if (turn.current) turn.current.rotation.y = guide.yaw;
    if (lean.current) lean.current.rotation.z = guideSway(guide);
    if (arm.current) {
      // Its right arm is at −X: a negative turn about Z lifts it.
      const wave = guideWave(guide);
      arm.current.rotation.z = -wave.lift * 0.45 + wave.swing;
    }
  });
  return (
    <group position={[...CAMP.cactus]}>
      <group ref={turn}>
        <group ref={lean}>
          <mesh geometry={CACTUS_BODY} material={LIT} />
          <group ref={arm} position={[...WAVE_SHOULDER]}>
            <mesh geometry={CACTUS_ARM} material={LIT} />
          </group>
        </group>
      </group>
      <BlobShadow width={1.5} depth={1.1} />
    </group>
  );
}
