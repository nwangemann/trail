import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { Camera } from 'three';
import { CAREER } from '../content/resume.ts';
import { NO_INSET, dockInset, panelInset, stationFor } from '../core/layout.ts';
import {
  createLook,
  lookEnd,
  lookMove,
  lookStart,
  lookTarget,
  stepLook,
  type LookState,
} from '../core/look.ts';
import { REVEAL, revealOver } from '../core/reveal.ts';
import { RIG_MAX_DT, createRig, crestRig, stepRig, type Follow, type Rig } from '../core/rig.ts';
import type { Route } from '../core/route.ts';
import { projectIndex, stopIndex } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { revealSeconds } from '../state/reveal.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { TRAVELLER } from '../state/traveller.ts';

const hasPanel = (route: Route) =>
  route.space === 'contact' ||
  (route.space === 'career' && route.stop !== null) ||
  (route.space === 'projects' && route.project !== null);

type Scratch = {
  from: [number, number, number];
  to: [number, number, number];
  out: [number, number, number];
};

/** The rider's ride for the rig to travel with, or `null` when he is not on his way. */
function riding(follow: Follow): Follow | null {
  if (!TRAVELLER.riding || TRAVELLER.duration <= 0) return null;
  follow.x = TRAVELLER.x;
  follow.z = TRAVELLER.z;
  follow.progress = TRAVELLER.progress;
  follow.duration = TRAVELLER.duration;
  return follow;
}

/** Copies the rig onto the camera, with the look-around offset turning only where it looks. */
function aim(camera: Camera, rig: Rig, look: LookState, v: Scratch) {
  const [px, py, pz] = rig.position;
  const [tx, ty, tz] = rig.target;
  v.from[0] = px.value;
  v.from[1] = py.value + rig.lift;
  v.from[2] = pz.value;
  v.to[0] = tx.value;
  v.to[1] = ty.value;
  v.to[2] = tz.value;
  camera.position.set(v.from[0], v.from[1], v.from[2]);
  const [lx, ly, lz] = lookTarget(v.from, v.to, look.yaw.value, look.pitch.value, v.out);
  camera.lookAt(lx, ly, lz);
}

/**
 * Moves the camera to the station of the current route (ADR 3). While the rider is on his way
 * there it keeps pace with him and looks at him (`core/rig.ts`, `state/traveller.ts`); it
 * still ends at the station. The station is worked out when
 * the route or the window's shape changes; each frame only advances the springs and copies them
 * to the camera. Nothing else in the app moves the camera. A mouse drag on the canvas turns the
 * view a little and it eases back on release (`core/look.ts`); that changes where the camera
 * looks, never where it stands or the route. When the page opens at home, the camera starts
 * low behind the rim, looking at the sky, and crests it slowly (the reveal: `core/reveal.ts`,
 * `state/reveal.ts`); under reduced motion, or on a link to any other place, it starts at its
 * station. Renders nothing.
 */
export function CameraRig() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => Math.max(s.size.height, 1));
  const station = useMemo(
    () =>
      stationFor(route, {
        aspect: width / height,
        // A panel is open for one stop, one project or the contact card.
        inset: hasPanel(route) ? panelInset(width, height) : NO_INSET,
        dock: dockInset(height),
        stopIndex: route.space === 'career' ? stopIndex(route.stop) : -1,
        stopCount: CAREER.length,
        projectIndex: route.space === 'projects' ? projectIndex(route.project) : -1,
      }),
    [route, width, height],
  );
  const rig = useMemo(() => createRig(), []);
  const follow = useMemo<Follow>(() => ({ x: 0, z: 0, progress: 1, duration: 1 }), []);
  const look = useMemo(() => createLook(), []);
  const scratch = useMemo<Scratch>(() => ({ from: [0, 0, 0], to: [0, 0, 0], out: [0, 0, 0] }), []);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => listenForLook(canvas, look), [canvas, look]);

  useFrame(({ camera }, delta) => {
    const reduced = prefersReducedMotion();
    // The reveal: held low behind the rim at first, then a slow crest to the station. Once it
    // is over (or ended by the visitor) the usual springs carry on from wherever it had got to.
    const seconds = revealSeconds();
    const revealing = !reduced && !revealOver(seconds);
    if (!rig.placed && revealing) crestRig(rig, station);
    const pace = revealing ? (seconds < REVEAL.hold ? 0 : REVEAL.omega) : null;
    stepRig(rig, station, delta, reduced, riding(follow), pace);
    stepLook(look, Math.min(delta, RIG_MAX_DT), reduced);
    aim(camera, rig, look, scratch);
  });
  return null;
}

/**
 * Mouse drags on the canvas feed the look-around. Touch is left to swiping between items. The
 * press starts on the canvas; moves and the release are read anywhere, so a drag that leaves
 * the canvas still ends. Returns the clean-up.
 */
function listenForLook(canvas: HTMLCanvasElement, look: LookState): () => void {
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button === 0) lookStart(look, e.clientX, e.clientY);
  };
  const move = (e: PointerEvent) => lookMove(look, e.clientX, e.clientY);
  const up = () => lookEnd(look);
  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('blur', up);
  return () => {
    canvas.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    window.removeEventListener('blur', up);
  };
}
