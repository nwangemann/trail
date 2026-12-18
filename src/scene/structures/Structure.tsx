import type { Route } from '../../core/route.ts';
import { DARK, GLOW, HIT_BOX, LIT } from '../build.ts';
import { opens } from '../clickable.ts';
import { Near } from '../Near.tsx';
import { SignText } from '../SignText.tsx';
import { NAME_BOARD, type StructureModel } from './parts.ts';

/**
 * One building on the street: its body, its glass (glowing when `lit`), the name on its board,
 * and an unseen box that opens `to` when clicked. Three draw calls; two from afar, where the
 * name is not drawn (`Near`).
 */
export function Structure({
  model,
  name,
  lit,
  to,
}: {
  model: StructureModel;
  name: string;
  lit: boolean;
  to: Route;
}) {
  const { body, glass, board, bounds } = model;
  return (
    <group>
      <mesh geometry={body} material={LIT} />
      <mesh geometry={glass} material={lit ? GLOW : DARK} />
      <Near>
        <SignText
          text={name}
          width={board.width}
          height={NAME_BOARD.height}
          position={[board.at[0], board.at[1], board.at[2] + NAME_BOARD.depth / 2 + 0.01]}
        />
      </Near>
      <mesh
        geometry={HIT_BOX}
        position={[0, bounds[1] / 2, 0.4]}
        scale={[bounds[0], bounds[1], bounds[2]]}
        visible={false}
        {...opens(to)}
      />
    </group>
  );
}
