import type { CSSProperties } from 'react';

/** How far along the scene's loading is, as the share of the line that is filled, by stage. */
const FILLED = ['15%', '40%', '75%', '100%'] as const;
/** Stages: nothing yet, the interface's code has arrived, the scene's code has arrived, drawn. */
export type LoadStage = 0 | 1 | 2 | 3;

/**
 * Where the scene's start has come to: on its way, about to open, held for a reader, opened.
 */
export type LoaderPhase = 'loading' | 'cue' | 'waiting' | 'open';

const TEXT: Record<LoaderPhase, string> = {
  loading: 'Loading the 3D scene',
  cue: 'Opening the 3D view',
  waiting: 'The 3D view is ready',
  // Fading out with the resume, and out of reach: the words do not change under the fade.
  open: 'Opening the 3D view',
};

/**
 * The loading mark, shown while the scene is on its way, where the scene can load: a small
 * ember that breathes, the words "Loading the 3D scene", and a thin line that fills as the real
 * steps of loading finish. It lies at the foot of the window, where the dock will be, over the
 * resume, which stays on the page and readable throughout.
 *
 * When the scene is ready, a visitor who has not touched the page is told it is about to open
 * (`cue`), and then the resume gives way. A visitor who is using the resume (`waiting`) keeps
 * it: the mark says the 3D view is ready and offers a button that opens it.
 *
 * It is part of the page's first render, so it is in the built HTML, but it is not shown there:
 * a short script in `index.html` shows it (the class `scene-loading` on the root element) only
 * where the scene can load. So it never appears without JavaScript, without WebGL, or on the
 * plain page. Once the scene is open the mark fades and is out of reach of assistive
 * technology, which by then has the scene's own heading and status line.
 */
export function Loader({
  stage,
  phase = 'loading',
  onOpen,
}: {
  stage: LoadStage;
  phase?: LoaderPhase;
  onOpen?: () => void;
}) {
  const open = phase === 'open';
  return (
    <div className={`loader ${phase}`} role="status" aria-hidden={open || undefined} inert={open}>
      <span className="loader-ember" aria-hidden="true" />
      <span>{TEXT[phase]}</span>
      {phase === 'waiting' && (
        <button type="button" className="loader-open" onClick={onOpen}>
          Open
        </button>
      )}
      <span
        className="loader-line"
        aria-hidden="true"
        style={{ '--filled': FILLED[stage] } as CSSProperties}
      />
    </div>
  );
}
