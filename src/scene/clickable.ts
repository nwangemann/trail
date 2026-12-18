import type { ThreeEvent } from '@react-three/fiber';
import { LOOK } from '../core/look.ts';
import type { Route } from '../core/route.ts';
import { go } from '../state/route.ts';

const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
  e.stopPropagation();
  document.body.style.cursor = 'pointer';
};
const onPointerOut = () => {
  document.body.style.cursor = '';
};

/**
 * The props that make an object in the scene open a place: a click goes to `to`, and the
 * pointer shows a hand over it. Spread them on a mesh or a group. With no `to` the object
 * does nothing. `hover` is told when the pointer comes onto the object and when it leaves.
 */
export function opens(to: Route | undefined, hover?: (over: boolean) => void) {
  if (!to) return {};
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      // Only the nearest object under the pointer answers.
      e.stopPropagation();
      // React Three Fiber still sends a click after a drag; `delta` is how far it moved.
      if (e.delta > LOOK.clickSlopPx) return;
      go(to);
    },
    onPointerOver: hover
      ? (e: ThreeEvent<PointerEvent>) => {
          onPointerOver(e);
          hover(true);
        }
      : onPointerOver,
    onPointerOut: hover
      ? () => {
          onPointerOut();
          hover(false);
        }
      : onPointerOut,
  };
}
