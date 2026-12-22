import type { CSSProperties } from 'react';

/** How far along the scene's loading is, as the share of the line that is filled, by stage. */
const FILLED = ['15%', '40%', '75%', '100%'] as const;
/** Stages: nothing yet, the interface's code has arrived, the scene's code has arrived, drawn. */
export type LoadStage = 0 | 1 | 2 | 3;

/**
 * The loading mark, shown while the scene is on its way, where the scene can load: a small
 * ember that breathes, the words "Loading the 3D scene", and a thin line that fills as the real
 * steps of loading finish. It lies at the foot of the window, where the dock will be, over the
 * resume, which stays on the page and readable throughout.
 *
 * It is part of the page's first render, so it is in the built HTML, but it is not shown there:
 * a short script in `index.html` shows it (the class `scene-loading` on the root element) only
 * where the scene can load. So it never appears without JavaScript, without WebGL, or on the
 * plain page. `leaving` starts its fade and takes it out of reach of assistive technology,
 * which by then has the scene's own heading and status line.
 */
export function Loader({ stage, leaving }: { stage: LoadStage; leaving: boolean }) {
  return (
    <div
      className={leaving ? 'loader leaving' : 'loader'}
      role="status"
      aria-hidden={leaving || undefined}
      inert={leaving}
    >
      <span className="loader-ember" aria-hidden="true" />
      <span>Loading the 3D scene</span>
      <span
        className="loader-line"
        aria-hidden="true"
        style={{ '--filled': FILLED[stage] } as CSSProperties}
      />
    </div>
  );
}
