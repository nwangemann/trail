import { useSyncExternalStore } from 'react';
import { CAREER } from '../content/resume.ts';
import type { CareerStop } from '../content/types.ts';
import { STREET_LANTERNS, stopPlacement, streetLanternPosition } from '../core/layout.ts';
import { stopIndex } from '../state/known.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
import { DARK, GLOW, LIT, box, merge } from './build.ts';
import { Halo } from './Halo.tsx';
import { Mileposts } from './Mileposts.tsx';
import { HEADQUARTERS } from './structures/headquarters.ts';
import { SCHOOLHOUSE } from './structures/schoolhouse.ts';
import { SHACK } from './structures/shack.ts';
import { STOREFRONT } from './structures/storefront.ts';
import { TENT } from './structures/tent.ts';
import { Structure } from './structures/Structure.tsx';
import type { StructureModel } from './structures/parts.ts';

function modelFor(stop: CareerStop): StructureModel {
  switch (stop.structure) {
    case 'schoolhouse':
      return SCHOOLHOUSE;
    case 'tent':
      return TENT;
    case 'shack':
      return SHACK;
    case 'storefront':
      return STOREFRONT;
    case 'headquarters':
      return HEADQUARTERS[stop.floors];
  }
}

const STOPS = CAREER.map((stop, i) => ({
  stop,
  model: modelFor(stop),
  placement: stopPlacement(i, CAREER.length),
}));

// Eight small lanterns on thin posts behind the figure at the last stop, one for each
// engineer on the team. They are lit once the last stop has been reached.
const LANTERN_AT = Array.from({ length: STREET_LANTERNS.count }, (_, i) =>
  streetLanternPosition(i, CAREER.length),
);
const LANTERN_POSTS = merge(
  LANTERN_AT.map(([x, , z]) =>
    box([0.05, STREET_LANTERNS.height, 0.05], [x, STREET_LANTERNS.height / 2, z], 'wood'),
  ),
);
const LANTERN_GLASS = merge(
  LANTERN_AT.map(([x, , z]) => box([0.12, 0.12, 0.12], [x, STREET_LANTERNS.height, z], 'window')),
);

/**
 * Main street: one building per career stop, oldest on the left. Windows are lit in the
 * buildings the visitor has reached: up to the current stop, and all of them at the overview
 * and from anywhere outside the career space. In front of each stand its mileposts, lit for
 * the current stop.
 */
export function Street() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const current = route.space === 'career' ? stopIndex(route.stop) : -1;
  const teamLit = current < 0 || current === CAREER.length - 1;
  return (
    <group>
      {STOPS.map(({ stop, model, placement }, i) => (
        <group
          key={stop.id}
          position={[...placement.position]}
          rotation={[0, placement.rotationY, 0]}
        >
          <Structure
            model={model}
            name={stop.organisation}
            lit={current < 0 || i <= current}
            to={{ space: 'career', stop: stop.id }}
          />
        </group>
      ))}
      <Mileposts current={current} lettered={route.space === 'career'} />
      <mesh geometry={LANTERN_POSTS} material={LIT} />
      <mesh geometry={LANTERN_GLASS} material={teamLit ? GLOW : DARK} />
      {/* The glow round each lantern is drawn only on the street: eight draw calls. */}
      {teamLit &&
        route.space === 'career' &&
        LANTERN_AT.map(([x, , z]) => (
          <Halo key={x} size={0.7} opacity={0.4} position={[x, STREET_LANTERNS.height, z]} />
        ))}
    </group>
  );
}
