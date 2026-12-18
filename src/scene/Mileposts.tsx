import { CAREER } from '../content/resume.ts';
import type { CareerStop } from '../content/types.ts';
import { milepostPosition } from '../core/layout.ts';
import { GLOW, LIT, box, merge, type Part } from './build.ts';
import { Halo } from './Halo.tsx';
import { Near } from './Near.tsx';
import { SignText } from './SignText.tsx';

// A milepost: a short post with a small board for one milestone (sizes in metres).
const POST = { width: 0.1, height: 0.9 } as const;
const BOARD = { width: 0.9, height: 0.3, depth: 0.04, y: 0.95 } as const;
const LANTERN = { size: 0.1, y: BOARD.y + BOARD.height / 2 + 0.05 } as const;

interface PostSet {
  stop: CareerStop;
  at: readonly (readonly [number, number, number])[];
  /** Posts and boards, with the boards dull and then bright. */
  unlit: ReturnType<typeof merge>;
  lit: ReturnType<typeof merge>;
  lanterns: ReturnType<typeof merge>;
}

function build(stop: CareerStop, index: number): PostSet {
  const count = stop.milestones.length;
  const at = stop.milestones.map((_, i) => milepostPosition(index, CAREER.length, i, count));
  const parts = (bright: boolean): Part[] =>
    at.flatMap(([x, , z]) => [
      box([POST.width, POST.height, POST.width], [x, POST.height / 2, z - 0.03], 'wood'),
      box([BOARD.width, BOARD.height, BOARD.depth], [x, BOARD.y, z], bright ? 'woodLit' : 'wood'),
    ]);
  return {
    stop,
    at,
    unlit: merge(parts(false)),
    lit: merge(parts(true)),
    lanterns: merge(
      at.map(([x, , z]) =>
        box([LANTERN.size, LANTERN.size, LANTERN.size], [x, LANTERN.y, z], 'window'),
      ),
    ),
  };
}

const SETS = CAREER.map(build);
const ORIGIN = [0, 0, 0] as const;

/**
 * The mileposts in front of every stop: one per milestone, with its label on a small board.
 * The posts of the current stop (`current`, −1 for none) light up: brighter boards, full
 * lettering and a small lantern on each. The lettering is drawn only when `lettered` (in the
 * career space): from the camp it is too small to read, and each board is a draw call. A set
 * of posts is drawn only for a camera near it (`Near`).
 */
export function Mileposts({ current, lettered }: { current: number; lettered: boolean }) {
  return (
    <group>
      {SETS.map((set, i) => {
        const lit = i === current;
        return (
          <Near key={set.stop.id} at={set.at[0] ?? ORIGIN}>
            <mesh geometry={lit ? set.lit : set.unlit} material={LIT} />
            {lit && <mesh geometry={set.lanterns} material={GLOW} />}
            {lettered && (
              <Near fine at={set.at[0] ?? ORIGIN}>
                {set.stop.milestones.map((milestone, m) => {
                  const [x, , z] = set.at[m]!;
                  return (
                    <group key={milestone.label}>
                      <SignText
                        text={milestone.label}
                        width={BOARD.width}
                        height={BOARD.height}
                        position={[x, BOARD.y, z + BOARD.depth / 2 + 0.01]}
                        opacity={lit ? 1 : 0.45}
                      />
                      {lit && <Halo size={0.5} opacity={0.4} position={[x, LANTERN.y, z]} />}
                    </group>
                  );
                })}
              </Near>
            )}
          </Near>
        );
      })}
    </group>
  );
}
