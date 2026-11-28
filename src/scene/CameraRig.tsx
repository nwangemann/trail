import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useSyncExternalStore } from 'react';
import { CAREER } from '../content/resume.ts';
import { NO_INSET, panelInset, stationFor } from '../core/layout.ts';
import { createRig, stepRig } from '../core/rig.ts';
import type { Route } from '../core/route.ts';
import { projectIndex, stopIndex } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';

const hasPanel = (route: Route) =>
  route.space === 'contact' ||
  (route.space === 'career' && route.stop !== null) ||
  (route.space === 'projects' && route.project !== null);

/**
 * Moves the camera to the station of the current route (ADR 3). The station is worked out when
 * the route or the window's shape changes; each frame only advances the springs and copies them
 * to the camera. Nothing else in the app moves the camera. Renders nothing.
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
        stopIndex: route.space === 'career' ? stopIndex(route.stop) : -1,
        stopCount: CAREER.length,
        projectIndex: route.space === 'projects' ? projectIndex(route.project) : -1,
      }),
    [route, width, height],
  );
  const rig = useMemo(() => createRig(), []);

  useFrame(({ camera }, delta) => {
    stepRig(rig, station, delta, prefersReducedMotion());
    const [px, py, pz] = rig.position;
    const [tx, ty, tz] = rig.target;
    camera.position.set(px.value, py.value + rig.lift, pz.value);
    camera.lookAt(tx.value, ty.value, tz.value);
  });
  return null;
}
