import { Canvas, useThree } from '@react-three/fiber';
import { NoToneMapping, SRGBColorSpace } from 'three';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { FOV_DEG } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { reached } from '../state/stages.ts';
import {
  sceneVisibility,
  setContextLost,
  setSceneReady,
  subscribeVisibility,
} from '../state/visibility.ts';
import { Ambient } from './Ambient.tsx';
import { Cactus } from './Cactus.tsx';
import { CameraRig } from './CameraRig.tsx';
import { Campfire } from './Campfire.tsx';
import { Lights } from './Lights.tsx';
import { Overlook } from './Overlook.tsx';
import { PerfProbe, type PerfReport } from './PerfProbe.tsx';
import { QualityGovernor } from './QualityGovernor.tsx';
import { RevealGlow } from './RevealGlow.tsx';
import { Waypoints } from './Waypoints.tsx';
import { Rider } from './Rider.tsx';
import { Signpost } from './Signpost.tsx';
import { Sky } from './Sky.tsx';
import { Street } from './Street.tsx';
import { Telegraph } from './Telegraph.tsx';
import { Terrain } from './Terrain.tsx';
import { WagonCircle } from './WagonCircle.tsx';
import { Walker } from './Walker.tsx';

/**
 * Color (docs/world.md, "Look"). Output is sRGB, with no tone mapping: a surface in plain light
 * shows the color the palette gives it, and the sky and mesas, which are unlit, match the lit
 * things beside them. The lights are kept low enough that only the ground at the foot of the
 * fire reaches full brightness. Every tone curve three.js offers was built for photographic
 * scenes and darkens or shifts the dark colors this dusk scene is made of.
 */
const RENDERER = { toneMapping: NoToneMapping, outputColorSpace: SRGBColorSpace } as const;

/** The renderer exists: a stage of the start. */
function onCanvas() {
  reached('canvas');
}

/** Tells the page the scene has drawn, two frames after the whole of it has mounted. */
function announceFirstFrames() {
  requestAnimationFrame(() => requestAnimationFrame(setSceneReady));
}

// The scene's code has arrived and run: a stage of the start (`state/stages.ts`).
reached('scene-chunk');

/** `?perf` shows draw calls and frame times over the scene. */
const SHOW_PERF = new URLSearchParams(window.location.search).has('perf');

/**
 * The 3D scene: the camp, main street and the telegraph office, seen from the station of the
 * current route. It is a picture of content that the DOM interface also holds, so it is one
 * image to assistive technology. Loaded as its own chunk (ADR 2).
 *
 * The frame loop stops while the page is hidden or the WebGL context is lost, so a background
 * tab costs nothing. It starts when the whole scene has mounted (`Parts`), and stops once the
 * first frames are drawn until the page opens the scene (`openScene`): a scene that waits behind
 * the resume for its reader draws nothing, and nothing in it has moved on when it is opened.
 */
export default function Scene() {
  const onPerf = usePerfOverlay();
  const { pageHidden, contextLost, ready, drawn } = useSyncExternalStore(
    subscribeVisibility,
    sceneVisibility,
  );
  const [mounted, setMounted] = useState(false);
  const onMounted = useCallback(() => setMounted(true), []);
  // In the same commit that starts the frame loop. A plain effect runs in a task of its own, and
  // where each frame takes longer than the display's interval WebKit may run no task between
  // frames: the scene would draw on, unseen, and never be announced.
  useLayoutEffect(() => {
    if (mounted) announceFirstFrames();
  }, [mounted]);
  const paused = pageHidden || contextLost || !mounted || (ready && !drawn);
  return (
    <>
      <Canvas
        className="scene"
        dpr={[1, 2]}
        frameloop={paused ? 'never' : 'always'}
        camera={{ fov: FOV_DEG, near: 0.1, far: 1400 }}
        gl={RENDERER}
        onCreated={onCanvas}
        role="img"
        aria-label="A 3D view of a desert camp at dusk. The sections, panels and links on this page hold everything it shows."
      >
        <color attach="background" args={[PALETTE.skyMid]} />
        <ContextWatch />
        <Parts onMounted={onMounted} onPerf={onPerf.report} />
      </Canvas>
      {SHOW_PERF && <output ref={onPerf.output} className="perf" aria-live="off" />}
    </>
  );
}

/** The step in which the last of the scene's parts mounts. */
const LAST_STEP = 4;

/**
 * Everything in the scene, mounted in steps, each a task of its own, and all before the first
 * frame: built in one go it stops the page for longer than a scroll or a key press should wait
 * on a slow processor. The parts stay in this order, since callbacks of `useFrame` with the same
 * priority run in the order they mounted: the camera's after the parts', the sky's after both.
 * The shaders are compiled in the last step, when the scene is whole.
 */
function Parts({
  onMounted,
  onPerf,
}: {
  onMounted: () => void;
  onPerf: (report: Readonly<PerfReport>) => void;
}) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= LAST_STEP) {
      onMounted();
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), 0);
    return () => clearTimeout(timer);
  }, [step, onMounted]);
  return (
    <>
      <Lights />
      <Terrain />
      {step >= 1 && (
        <>
          <Overlook />
          <Campfire />
        </>
      )}
      {step >= 2 && <Street />}
      {step >= 3 && (
        <>
          <WagonCircle />
          <Telegraph />
          <Signpost />
          <Cactus />
        </>
      )}
      {step >= LAST_STEP && (
        <>
          <Ambient />
          <RevealGlow />
          <Waypoints />
          <Walker />
          <Rider />
          <CameraRig />
          {/* After the rig, so the sky is centered on where the camera is this frame. */}
          <Sky />
          <QualityGovernor />
          <CompileAhead />
          {SHOW_PERF && <PerfProbe onReport={onPerf} />}
        </>
      )}
    </>
  );
}

/**
 * The `?perf` overlay: draw calls, triangles, mean and p95 frame interval and the pixel ratio,
 * written straight into an `<output>` twice a second (no React state), and onto its `data-*`
 * attributes for scripts, which also carry what the scene holds on the GPU (geometries,
 * textures, shader programs).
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
    el.dataset.geometries = String(r.geometries);
    el.dataset.textures = String(r.textures);
    el.dataset.programs = String(r.programs);
  }, []);
  return { output, report };
}

/**
 * Compiles every visible material in the scene once it has mounted, in parallel
 * (`compileAsync`). three otherwise compiles a material the first time it is drawn, so the
 * street, the wagons and the telegraph office would each stall a frame the first time the
 * camera turns to them. Mounted in the last step (`Parts`), so the scene is whole when its
 * effect runs. Renders nothing.
 *
 * Only where the browser compiles in parallel (`KHR_parallel_shader_compile`). Without it,
 * `compileAsync` compiles everything at once before the first frame, which on a software
 * renderer holds the scene back by seconds; there each material compiles when first drawn.
 */
function CompileAhead() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    reached('mounted');
    if (!gl.extensions.has('KHR_parallel_shader_compile')) return;
    // Nothing waits on it: a material it misses (one hidden now) compiles when first drawn.
    gl.compileAsync(scene, camera).then(
      () => reached('compiled'),
      () => undefined,
    );
  }, [gl, scene, camera]);
  return null;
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
