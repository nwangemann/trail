import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { GLOW, LIT, box, cyl, merge } from '../build.ts';
import { modelTime } from './time.ts';

const STAGE = { width: 1.16, depth: 0.42, top: 0.1 } as const;
const BAR = { width: 0.05, pitch: 0.082 } as const;
/** The bars' heights from left to right: a phrase that swells, falls and swells again. */
const HEIGHTS = [0.14, 0.3, 0.5, 0.36, 0.68, 0.88, 0.6, 0.76, 0.42, 0.56, 0.3, 0.38, 0.16];
/** The wave's middle line, above the stage by a little more than half the tallest bar. */
const LINE_Y = STAGE.top + 0.5;
const barX = (i: number) => (i - (HEIGHTS.length - 1) / 2) * BAR.pitch;

// A low stage with a step in front, and a post at each end holding the wave's middle line.
const FRAME = merge([
  box([STAGE.width, STAGE.top, STAGE.depth], [0, STAGE.top / 2, 0], 'woodLit'),
  box([STAGE.width * 0.5, 0.05, 0.12], [0, 0.025, STAGE.depth / 2 + 0.06], 'wood'),
  ...[-1, 1].map((side) =>
    cyl(
      0.018,
      0.022,
      LINE_Y - STAGE.top + 0.05,
      [side * 0.55, (LINE_Y + STAGE.top) / 2, 0],
      'wood',
    ),
  ),
  box([1.1, 0.014, 0.014], [0, LINE_Y, 0], 'wood'),
]);
/** The bars swell in two sets, every other bar, each about the middle line. */
const SETS = [0, 1].map((set) =>
  merge(
    HEIGHTS.flatMap((height, i) =>
      i % 2 === set
        ? [box([BAR.width, height, BAR.width], [barX(i), 0, 0], set ? 'skyLow' : 'fireCore')]
        : [],
    ),
  ),
);

/** soundscape: a sound wave as glowing bars of different heights, standing over a small stage. */
export function Soundscape() {
  const sets = useRef<(Group | null)[]>([]);
  useFrame((state) => {
    const t = modelTime(state);
    sets.current.forEach((g, i) => {
      if (g) g.scale.y = 0.88 + 0.12 * Math.sin(t * 1.5 + i * 2);
    });
  });
  return (
    <group>
      <mesh geometry={FRAME} material={LIT} />
      {SETS.map((geometry, i) => (
        <group
          key={i}
          position={[0, LINE_Y, 0]}
          ref={(g) => {
            sets.current[i] = g;
          }}
        >
          <mesh geometry={geometry} material={GLOW} />
        </group>
      ))}
    </group>
  );
}
