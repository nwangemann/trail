import { useSyncExternalStore } from 'react';
import { CAREER } from '../content/resume.ts';
import type { CareerStop } from '../content/types.ts';
import { stopPlacement } from '../core/layout.ts';
import { stopIndex } from '../state/known.ts';
import { currentRoute, subscribeRoute } from '../state/route.ts';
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

/**
 * Main street: one building per career stop, oldest on the left. Windows are lit in the
 * buildings the visitor has reached: up to the current stop, and all of them at the overview
 * and from anywhere outside the career space.
 */
export function Street() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute);
  const current = route.space === 'career' ? stopIndex(route.stop) : -1;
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
    </group>
  );
}
