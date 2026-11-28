import { Canvas, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { FOV_DEG } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { sceneVisibility, setContextLost, subscribeVisibility } from '../state/visibility.ts';
import { CameraRig } from './CameraRig.tsx';
import { Greybox } from './Greybox.tsx';
import { PerfProbe, type PerfReport } from './PerfProbe.tsx';
import { QualityGovernor } from './QualityGovernor.tsx';
import { Sky } from './Sky.tsx';

/** `?perf` shows draw calls and frame times over the scene. */
const SHOW_PERF = new URLSearchParams(window.location.search).has('perf');

/**
 * The 3D scene: the camp, main street and the telegraph office, seen from the station of the
 * current route. It is a picture of content that the DOM interface also holds, so it is one
 * image to assistive technology. Loaded as its own chunk (ADR 2).
 *
 * The frame loop stops while the page is hidden or the WebGL context is lost, so a background
 * tab costs nothing.
 */
export default function Scene() {
  const onPerf = usePerfOverlay();
  const { pageHidden, contextLost } = useSyncExternalStore(subscribeVisibility, sceneVisibility);
  return (
    <>
      <Canvas
        className="scene"
        dpr={[1, 2]}
        frameloop={pageHidden || contextLost ? 'never' : 'always'}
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
        {/* After the rig, so the sky is centred on where the camera is this frame. */}
        <Sky />
        <ContextWatch />
        <QualityGovernor />
        {SHOW_PERF && <PerfProbe onReport={onPerf.report} />}
      </Canvas>
      {SHOW_PERF && <output ref={onPerf.output} className="perf" aria-live="off" />}
    </>
  );
}

/**
 * The `?perf` overlay: draw calls, triangles, mean and p95 frame interval and the pixel ratio,
 * written straight into an `<output>` twice a second (no React state), and onto its `data-*`
 * attributes for scripts.
 */
function usePerfOverlay() {
  const output = useRef<HTMLOutputElement>(null);
  const report = useCallback((r: Readonly<PerfReport>) => {
    const el = output.current;
    if (!el) return;
    const mean = r.meanMs.toFixed(1);
    const p95 = r.p95Ms.toFixed(1);
    el.textContent = `${r.calls} draw calls · ${r.triangles} tris · ${mean} ms mean · ${p95} ms p95 · ${r.dpr}× px`;
    el.dataset.frames = String(r.frames);
    el.dataset.calls = String(r.calls);
    el.dataset.mean = mean;
    el.dataset.p95 = p95;
    el.dataset.dpr = String(r.dpr);
  }, []);
  return { output, report };
}

/**
 * Follows the canvas's WebGL context: when the browser takes it away the plain resume stands in
 * (`setContextLost`), and when it gives it back the scene returns. `preventDefault` on loss is
 * what allows the context to be restored. Renders nothing.
 */
function ContextWatch() {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const lost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const restored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    };
  }, [canvas]);
  return null;
}
