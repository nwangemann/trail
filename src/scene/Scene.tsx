import { Canvas } from '@react-three/fiber';
import { FOV_DEG } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { CameraRig } from './CameraRig.tsx';
import { Greybox } from './Greybox.tsx';

/**
 * The 3D scene: the camp, main street and the telegraph office, seen from the station of the
 * current route. It is a picture of content that the DOM interface also holds, so it is one
 * image to assistive technology. Loaded as its own chunk (ADR 2).
 */
export default function Scene() {
  return (
    <Canvas
      className="scene"
      dpr={[1, 2]}
      camera={{ fov: FOV_DEG, near: 0.1, far: 400 }}
      role="img"
      aria-label="A 3D view of a desert camp at dusk. The sections, panels and links on this page hold everything it shows."
    >
      <color attach="background" args={[PALETTE.skyMid]} />
      <hemisphereLight args={[PALETTE.skyHorizon, PALETTE.sand, 1.6]} />
      <directionalLight position={[-4, 6, -20]} color={PALETTE.sun} intensity={1.2} />
      {/* Stands in for the firelight until the campfire is built. */}
      <pointLight position={[0, 1.2, 0]} color={PALETTE.fire} intensity={120} distance={40} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshLambertMaterial color={PALETTE.sand} />
      </mesh>
      <Greybox />
      <CameraRig />
    </Canvas>
  );
}
