/**
 * Where the scene's start has come to: on its way, still on its way at 4 s (`words`) and at
 * 10 s (`choice`), about to open, held for a reader, opened; or offered and not fetched, or
 * failed.
 */
export type LoaderPhase =
  'loading' | 'words' | 'choice' | 'cue' | 'waiting' | 'open' | 'offer' | 'failed';

const TEXT: Record<LoaderPhase, string> = {
  loading: 'Loading the 3D scene',
  words: 'Loading the 3D scene. The resume on this page is complete and ready to read.',
  choice: 'Still loading the 3D view.',
  cue: 'Opening the 3D view',
  waiting: 'The 3D view is ready',
  // Fading out with the resume, and out of reach: the words do not change under the fade.
  open: 'Opening the 3D view',
  // The button says it all.
  offer: '',
  failed: 'The 3D view did not load. The resume on this page is complete.',
};

/** The one thing the mark's button does in a phase that has one. */
const BUTTON: Partial<Record<LoaderPhase, string>> = {
  choice: 'Keep waiting',
  waiting: 'Open',
  offer: 'Load the 3D view, about 210 KB',
};

/**
 * The loading mark, shown while the scene is on its way, where the scene can load: a small
 * ember that breathes, the words "Loading the 3D scene", and a thin line that fills as the
 * stages of the start are reached (`state/stages.ts`; the fill is CSS, from `data-stage` on the
 * root element). It lies at the foot of the window, where the dock will be, over the resume,
 * which stays on the page and readable throughout. A scene that is ready within 0.4 s shows no
 * mark at all.
 *
 * When the scene is ready, a visitor who has not touched the page is told it is about to open
 * (`cue`), and then the resume gives way. A visitor who is using the resume (`waiting`) keeps
 * it: the mark says the 3D view is ready and offers a button that opens it.
 *
 * A long wait is given words: at 4 s the mark says the resume is whole and can be read
 * meanwhile, and at 10 s it offers to keep waiting or to stay on the plain page. A start that
 * fails, or stops for 30 s, leaves one line saying so. For a visitor who has asked the browser
 * to save data, or on a very slow connection, the mark is an offer: nothing of the scene is
 * fetched until its button is pressed.
 *
 * It is part of the page's first render, so it is in the built HTML, but it is not shown there:
 * a short script in `index.html` shows it (the class `scene-loading` or `scene-offer` on the
 * root element) only where the scene can load. So it never appears without JavaScript, without
 * WebGL, or on the plain page. Once the scene is open the mark fades and is out of reach of
 * assistive technology, which by then has the scene's own heading and status line.
 */
export function Loader({ phase = 'loading', onAct }: { phase?: LoaderPhase; onAct?: () => void }) {
  const open = phase === 'open';
  const button = BUTTON[phase];
  return (
    <div className={`loader ${phase}`} role="status" aria-hidden={open || undefined} inert={open}>
      <span className="loader-ember" aria-hidden="true" />
      {TEXT[phase] && <span className="loader-text">{TEXT[phase]}</span>}
      {button && (
        <button type="button" className="loader-open" onClick={onAct}>
          {button}
        </button>
      )}
      {phase === 'choice' && <a href="?plain">Stay on the plain page</a>}
      <span className="loader-line" aria-hidden="true" />
    </div>
  );
}
