import { Canvas } from '@react-three/fiber';
import { useCallback, useRef } from 'react';
import { FOV_DEG } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { CameraRig } from './CameraRig.tsx';
import { Greybox } from './Greybox.tsx';
import { PerfProbe, type PerfReport } from './PerfProbe.tsx';
import { QualityGovernor } from './QualityGovernor.tsx';

/** `?perf` shows draw calls and frame times over the scene. */
const SHOW_PERF = new URLSearchParams(window.location.search).has('perf');

/**
 * The 3D scene: the camp, main street and the telegraph office, seen from the station of the
 * current route. It is a picture of content that the DOM interface also holds, so it is one
 * image to assistive technology. Loaded as its own chunk (ADR 2).
 */
export default function Scene() {
  const onPerf = usePerfOverlay();
  return (
    <>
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
    el.dataset.calls = String(r.calls);
    el.dataset.mean = mean;
    el.dataset.p95 = p95;
    el.dataset.dpr = String(r.dpr);
  }, []);
  return { output, report };
}
