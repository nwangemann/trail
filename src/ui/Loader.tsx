import type { CSSProperties } from 'react';
import { PROFILE } from '../content/resume.ts';
import { linePath } from '../core/glyphs.ts';

/** How far along the scene's loading is, as the share of the line that is filled, by stage. */
const FILLED = ['15%', '40%', '75%', '100%'] as const;
/** Stages: nothing yet, the interface's code has arrived, the scene's code has arrived, drawn. */
export type LoadStage = 0 | 1 | 2 | 3;

/** The name's words in the scene's own slab face (`core/glyphs.ts`), each as a flat path. */
const WORDS = PROFILE.name.split(' ').map((word) => linePath(word));
/** The widest word, which fills the width where the words are stacked. */
const WIDEST = Math.max(...WORDS.map((word) => word.width));

/**
 * What the page shows while the scene is on its way, where the scene can load: a dusk sky in
 * the scene's colours with the name across it, in place of the resume document, so the scene
 * fades up out of a sky like its own and not out of a page of text. On the sky, a link to the
 * plain resume, for a reader who would rather not wait. Over it, at the foot of the window
 * where the dock will be, the loading mark: a small ember that breathes, the words "Loading
 * the 3D scene", and a thin line that fills as the real steps of loading finish.
 *
 * All of it is part of the page's first render, so it is in the built HTML, but it is not shown
 * there: a short script in `index.html` shows it (the class `scene-loading` on the root
 * element, which also takes the resume off the screen) only where the scene can load. So it
 * never appears without JavaScript, without WebGL, or on the plain page. `leaving` starts the
 * mark's fade and takes both out of reach of assistive technology, which by then has the
 * scene's own heading and status line; the sky stays until the scene has faded in over it.
 */
export function Loader({ stage, leaving }: { stage: LoadStage; leaving: boolean }) {
  return (
    <>
      <div className="first-sky" aria-hidden={leaving || undefined} inert={leaving}>
        <h1 className="first-name" style={{ '--widest': WIDEST } as CSSProperties}>
          <span className="visually-hidden">{PROFILE.name}</span>
          {WORDS.map((word) => (
            <svg
              key={word.d}
              viewBox={`0 0 ${word.width} 1`}
              aria-hidden="true"
              focusable="false"
              style={{ '--wide': word.width } as CSSProperties}
            >
              <path d={word.d} />
            </svg>
          ))}
        </h1>
        <p className="first-title">{PROFILE.title}</p>
        <a className="first-plain" href="?plain">
          Plain resume
        </a>
      </div>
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
    </>
  );
}
