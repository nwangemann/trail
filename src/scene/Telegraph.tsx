import { SPACE_LABELS } from '../core/describe.ts';
import { HITCH, TELEGRAPH } from '../core/layout.ts';
import { LIT } from './build.ts';
import { Structure } from './structures/Structure.tsx';
import { HITCHING_POST, TELEGRAPH_MODEL } from './telegraphModel.ts';

const CONTACT = { space: 'contact' } as const;

/**
 * Contact: the telegraph office, with "Contact" on the board over its porch, the poles and
 * wires running off behind it, and the hitching post where the horse stands. Clicking the
 * office opens contact.
 */
export function Telegraph() {
  return (
    <>
      <group position={[...TELEGRAPH.position]} rotation={[0, TELEGRAPH.rotationY, 0]}>
        <Structure model={TELEGRAPH_MODEL} name={SPACE_LABELS.contact} lit to={CONTACT} />
      </group>
      <group position={[...HITCH.position]} rotation={[0, HITCH.rotationY, 0]}>
        <mesh geometry={HITCHING_POST} material={LIT} />
      </group>
    </>
  );
}
