import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { CapsuleGeometry, SphereGeometry, type Group } from 'three';
import { CONFIG } from '../core/config.ts';
import { figureLayout, type FigureMotion } from '../core/figure.ts';
import type { FigureMaterials } from './figureMaterials.ts';

/** What the figure wears or carries, by the part of him it moves with (`FigureKit.tsx`). */
export interface KitSlots {
  body?: ReactNode;
  leftArm?: ReactNode;
  rightArm?: ReactNode;
  leftFoot?: ReactNode;
  rightFoot?: ReactNode;
}

/** Runs after the character's motion step (−1) and before the default (0), so a frame's pose is drawn that frame. */
export const FIGURE_FRAME_PRIORITY = -0.5;

/**
 * elemental's figure, copied from solar and drawn from `core/figure.ts`: body, eyes and arms
 * bob and squash with the gait's pose, the feet step, and the whole figure leans into turns.
 * It stands at its parent's origin facing +z, in its own units (0.7 from sole to crown);
 * whatever places it moves, turns and scales the parent group. Changed here: the materials
 * are the scene's Lambert ones and come from the parent, so the figure and what it wears can
 * fade together; and `kit` hangs accessories on the body, the arms and the feet.
 */
export function Figure({
  motion,
  materials,
  kit,
}: {
  motion: FigureMotion;
  materials: FigureMaterials;
  kit?: KitSlots;
}) {
  const c = CONFIG.character;
  const f = useMemo(() => figureLayout(c.radius, c.height), [c.radius, c.height]);
  const tilt = useRef<Group>(null);
  const body = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const leftFoot = useRef<Group>(null);
  const rightFoot = useRef<Group>(null);
  const { skin, ink } = materials;
  const footGeometry = useMemo(
    () => new SphereGeometry(f.foot.radius, f.foot.widthSegments, f.foot.heightSegments),
    [f],
  );
  const armGeometry = useMemo(
    () =>
      new CapsuleGeometry(
        f.arm.radius,
        f.arm.length - f.arm.radius * 2,
        f.arm.capSegments,
        f.arm.radialSegments,
      ),
    [f],
  );

  useEffect(
    () => () => {
      for (const d of [armGeometry, footGeometry]) d.dispose();
    },
    [armGeometry, footGeometry],
  );

  useFrame(() => {
    const { pose, lean, squash } = motion;
    // Landing squash on top of the gait's own, keeping volume.
    const squashY = pose.scaleY * (1 - squash);
    const squashXZ = 1 / Math.sqrt(squashY);
    // Positive lean (turning toward +heading, the figure's left) tips the top toward +x.
    if (tilt.current) tilt.current.rotation.z = -lean;
    const b = body.current;
    if (b) {
      b.position.y = f.bodyY + pose.bob;
      b.scale.set(squashXZ, squashY, squashXZ);
    }
    // Euler XYZ turns the hanging arm outward (z) before raising it (x); +z is outward on the
    // left arm, at +x, and inward on the right.
    leftArm.current?.rotation.set(pose.leftArm, 0, pose.leftArmOut);
    rightArm.current?.rotation.set(pose.rightArm, 0, -pose.rightArmOut);
    leftArm.current?.position.setY(f.arm.shoulderY + pose.shoulderLift);
    rightArm.current?.position.setY(f.arm.shoulderY + pose.shoulderLift);
    leftFoot.current?.position.set(f.foot.x, f.foot.y + pose.leftFootLift, pose.leftFootForward);
    rightFoot.current?.position.set(
      -f.foot.x,
      f.foot.y + pose.rightFootLift,
      pose.rightFootForward,
    );
  }, FIGURE_FRAME_PRIORITY);

  return (
    <group ref={tilt}>
      <group ref={body} position-y={f.bodyY}>
        <mesh material={skin}>
          <capsuleGeometry
            args={[f.body.radius, f.body.length, f.body.capSegments, f.body.radialSegments]}
          />
        </mesh>
        {[f.eye.x, -f.eye.x].map((x) => (
          <mesh key={x} material={ink} position={[x, f.eye.y, f.eye.z]} scale={[...f.eye.scale]}>
            <sphereGeometry args={[f.eye.radius, f.eye.widthSegments, f.eye.heightSegments]} />
          </mesh>
        ))}
        <group ref={leftArm} position={[f.arm.shoulderX, f.arm.shoulderY, 0]}>
          <mesh material={skin} position-y={-f.arm.length / 2} geometry={armGeometry} />
          {kit?.leftArm}
        </group>
        <group ref={rightArm} position={[-f.arm.shoulderX, f.arm.shoulderY, 0]}>
          <mesh material={skin} position-y={-f.arm.length / 2} geometry={armGeometry} />
          {kit?.rightArm}
        </group>
        {kit?.body}
      </group>
      <group ref={leftFoot} position={[f.foot.x, f.foot.y, 0]}>
        <mesh material={skin} geometry={footGeometry} scale={[...f.foot.scale]} />
        {kit?.leftFoot}
      </group>
      <group ref={rightFoot} position={[-f.foot.x, f.foot.y, 0]}>
        <mesh material={skin} geometry={footGeometry} scale={[...f.foot.scale]} />
        {kit?.rightFoot}
      </group>
    </group>
  );
}
