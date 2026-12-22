import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { BoxGeometry, Vector3, type Group } from 'three';
import { DOCK, waypoints } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { hoveredSpace } from '../state/hover.ts';
import { KNOWN, entryRoute } from '../state/known.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { hoveredWaypoint, placeWaypointLabel, setHoveredWaypoint } from '../state/waypoints.ts';
import { Halo } from './Halo.tsx';
import { opens } from './clickable.ts';

const PLACES = waypoints(KNOWN.stops.length);
const BOX = new BoxGeometry(1, 1, 1);
/** The glow over a place the pointer is on: meters wide, how strong, and how fast it comes and goes (1/s). */
const LIFT = { size: 20, opacity: 0.4, rate: 9 } as const;
/**
 * A label keeps this far from the window's sides and its top, and this far above the dock's
 * strip, where the first-visit hint is; CSS pixels.
 */
const KEEP = { side: 44, top: 28, overDock: 44 } as const;
const COLOURS = {
  career: PALETTE.window,
  projects: PALETTE.fire,
  contact: PALETTE.window,
} as const;
const point = new Vector3();
const AWAY = -999;

function ease(lit: number[], index: number, target: number, dt: number) {
  const now = lit[index] ?? 0;
  const next = prefersReducedMotion() ? target : now + (target - now) * Math.min(1, dt * LIFT.rate);
  lit[index] = next;
  return next;
}

/**
 * The valley as the menu: at home, the street, the camp and the telegraph office are each one
 * large click target that opens its section, as the dock does. A place glows while the pointer
 * is on it, or on its item in the dock, and its label in the page (`ui/WaypointLabels.tsx`) is
 * kept pinned beside it. Nothing here is mounted in any other view, where each building and
 * wagon answers for itself.
 */
export function Waypoints() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  return route.space === 'home' ? <Targets /> : null;
}

function Targets() {
  const glows = useRef<(Group | null)[]>([]);
  const lit = useRef<number[]>([]);
  // Leaving home unmounts a target under the pointer without a pointer-out.
  useEffect(
    () => () => {
      setHoveredWaypoint(null);
      document.body.style.cursor = '';
    },
    [],
  );
  useFrame(({ camera, size }, dt) => {
    PLACES.forEach((place, i) => {
      const on = hoveredWaypoint() === place.space || hoveredSpace() === place.space;
      const amount = ease(lit.current, i, on ? 1 : 0, dt);
      const glow = glows.current[i];
      if (glow) {
        glow.visible = amount > 0.01;
        glow.scale.setScalar(Math.max(amount, 0.01));
      }
      point.set(place.label[0], place.label[1], place.label[2]).project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      // A place behind the camera, or past the window's side (the office on an upright phone),
      // has no label.
      if (point.z > 1 || x < 0 || x > size.width) return placeWaypointLabel(i, AWAY, AWAY, on);
      const y = ((1 - point.y) / 2) * size.height;
      placeWaypointLabel(
        i,
        Math.min(size.width - KEEP.side, Math.max(KEEP.side, x)),
        Math.max(KEEP.top, Math.min(size.height - DOCK.clearPx - KEEP.overDock, y)),
        on,
      );
    });
  });
  return (
    <>
      {PLACES.map((place, i) => (
        <group key={place.space}>
          <mesh
            geometry={BOX}
            position={[place.centre[0], place.centre[1], place.centre[2]]}
            scale={[place.size[0], place.size[1], place.size[2]]}
            visible={false}
            {...opens(entryRoute(place.space), (over) =>
              setHoveredWaypoint(over ? place.space : null),
            )}
          />
          <group
            ref={(group) => {
              glows.current[i] = group;
            }}
            position={[place.glow[0], place.glow[1], place.glow[2]]}
            visible={false}
          >
            <Halo size={LIFT.size} opacity={LIFT.opacity} color={COLOURS[place.space]} />
          </group>
        </group>
      ))}
    </>
  );
}
