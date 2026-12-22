import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { CAMP, STREET, TELEGRAPH } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { placeGlow, revealOver } from '../core/reveal.ts';
import { revealSeconds } from '../state/reveal.ts';
import { Halo } from './Halo.tsx';

/** How wide a place's glow is at its fullest, meters, and how high over the ground it hangs. */
const GLOW = { size: 26, lift: 2 } as const;

/** The three places, in the dock's order: the street (Career), the camp (Projects), the office (Contact). */
const PLACES = [
  { at: [STREET.lastX, GLOW.lift, STREET.z], colour: PALETTE.window },
  { at: [CAMP.fire[0], GLOW.lift, CAMP.fire[2]], colour: PALETTE.fire },
  { at: [TELEGRAPH.position[0], GLOW.lift, TELEGRAPH.position[2]], colour: PALETTE.window },
] as const;

/**
 * The last beat of the reveal (`core/reveal.ts`): a glow swells once over the street, the camp
 * and the telegraph office, in the dock's order, so the places below read as the sections.
 * Nothing is drawn before or after, or on a visit without the reveal.
 */
export function RevealGlow() {
  const glows = useRef<(Group | null)[]>([]);
  useFrame(() => {
    const seconds = revealSeconds();
    const over = revealOver(seconds);
    glows.current.forEach((group, i) => {
      if (!group) return;
      const amount = over ? 0 : placeGlow(seconds, i);
      group.visible = amount > 0.01;
      group.scale.setScalar(Math.max(amount, 0.01));
    });
  });
  return (
    <>
      {PLACES.map((place, i) => (
        <group
          key={i}
          ref={(group) => {
            glows.current[i] = group;
          }}
          position={[place.at[0], place.at[1], place.at[2]]}
          visible={false}
        >
          <Halo size={GLOW.size} opacity={0.55} color={place.colour} />
        </group>
      ))}
    </>
  );
}
