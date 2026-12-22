import { CAMP } from '../core/layout.ts';
import { BlobShadow } from './BlobShadow.tsx';
import { HIT_BOX, LIT } from './build.ts';
import { opens } from './clickable.ts';
import { Near } from './Near.tsx';
import { SignText } from './SignText.tsx';
import { ARM, ARMS, SIGNPOST } from './signpostModel.ts';

/**
 * The signpost by the fire: three arms, "Career", "Projects" and "Contact", each pointing at
 * its place and opening it when clicked. The lettering is on the face of each arm that the
 * home view sees.
 */
export function Signpost() {
  return (
    <group position={[...CAMP.signpost]}>
      <mesh geometry={SIGNPOST} material={LIT} />
      {ARMS.map((arm) => (
        <group key={arm.key} position={[...arm.center]} rotation={[0, arm.yaw, 0]}>
          <Near>
            <SignText
              text={arm.label}
              width={ARM.length}
              height={ARM.height}
              position={[0, 0, arm.face * (ARM.depth / 2 + 0.008)]}
              rotation={[0, arm.face === 1 ? 0 : Math.PI, 0]}
            />
          </Near>
          {/* Larger than the arm, so a thin board is easy to hit. */}
          <mesh
            geometry={HIT_BOX}
            scale={[ARM.length + 0.3, ARM.height + 0.08, 0.3]}
            visible={false}
            {...opens(arm.to)}
          />
        </group>
      ))}
      <BlobShadow width={0.7} />
    </group>
  );
}
