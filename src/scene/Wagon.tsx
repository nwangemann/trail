import type { ReactNode } from 'react';
import type { Route } from '../core/route.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { DARK, GLOW, HIT_BOX, LIT } from './build.ts';
import { opens } from './clickable.ts';
import { Halo } from './Halo.tsx';
import { SignText } from './SignText.tsx';
import {
  BED_TOP,
  LANTERN_AT,
  NAME_BOARD,
  WAGON_BODY,
  WAGON_BOUNDS,
  WAGON_GLASS,
} from './wagonModel.ts';

/**
 * A covered wagon with its open side toward the fire (+Z). With a `title` it carries a
 * project: its lantern is lit, its board names it, the model (`children`) stands on the bed
 * and a click opens `to`. Without one it stands dark and does nothing.
 */
export function Wagon({
  title,
  to,
  children,
}: {
  title?: string | undefined;
  to?: Route | undefined;
  children?: ReactNode;
}) {
  const lit = title !== undefined;
  return (
    <group>
      <mesh geometry={WAGON_BODY} material={LIT} />
      <mesh geometry={WAGON_GLASS} material={lit ? GLOW : DARK} />
      {lit && <Halo size={0.6} opacity={0.5} position={LANTERN_AT} />}
      {lit && (
        <SignText
          text={title}
          width={NAME_BOARD.width}
          height={NAME_BOARD.height}
          position={[NAME_BOARD.at[0], NAME_BOARD.at[1], NAME_BOARD.at[2] + 0.01]}
        />
      )}
      <group position={[0, BED_TOP, 0]}>{children}</group>
      <BlobShadow width={3.6} depth={2.1} />
      <mesh
        geometry={HIT_BOX}
        position={[0, WAGON_BOUNDS[1] / 2, 0]}
        scale={[WAGON_BOUNDS[0], WAGON_BOUNDS[1], WAGON_BOUNDS[2]]}
        visible={false}
        {...opens(to)}
      />
    </group>
  );
}
