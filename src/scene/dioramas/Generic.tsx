import { GLOW, LIT, box, merge } from '../build.ts';
import { Halo } from '../Halo.tsx';
import { SignText } from '../SignText.tsx';

const CRATE = merge([
  box([0.5, 0.5, 0.5], [0, 0.25, 0], 'woodLit'),
  box([0.54, 0.05, 0.54], [0, 0.08, 0], 'wood'),
  box([0.54, 0.05, 0.54], [0, 0.42, 0], 'wood'),
  box([0.16, 0.02, 0.16], [0, 0.72, 0], 'wood'),
]);
const GLASS = merge([box([0.12, 0.18, 0.12], [0, 0.61, 0], 'window')]);

/** Any other repository: a crate with its initial on the front and a lantern on top. */
export function Generic({ title }: { title: string }) {
  return (
    <group>
      <mesh geometry={CRATE} material={LIT} />
      <mesh geometry={GLASS} material={GLOW} />
      <Halo size={0.5} opacity={0.4} position={[0, 0.61, 0]} />
      <SignText
        text={title.trim().charAt(0).toUpperCase() || '?'}
        width={0.3}
        height={0.3}
        position={[0, 0.25, 0.26]}
      />
    </group>
  );
}
