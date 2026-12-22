import { createElement, useEffect, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './state/motion.ts';
import { sceneVisibility, subscribeVisibility } from './state/visibility.ts';
import { Loader, type LoadStage } from './ui/Loader.tsx';
import { Resume } from './ui/Resume.tsx';
import { SceneBoundary } from './ui/SceneBoundary.tsx';
import { useChunk } from './ui/useChunk.ts';

const IN_BROWSER = typeof window !== 'undefined';
/** `?plain` shows the plain resume in place of the scene. */
const PLAIN = IN_BROWSER && new URLSearchParams(window.location.search).has('plain');

// The scene's interface and the scene itself (three, React Three Fiber) are their own chunks,
// so the resume never waits for them (ADR 2). Both start loading at once.
const loadWorld = () => import('./ui/World.tsx');
/** The two chunks on their way, or `null` where the scene will not load. */
const LOADING =
  IN_BROWSER && !PLAIN ? { world: loadWorld(), scene: import('./scene/Scene.tsx') } : null;

const never = () => () => {};
const NOT_YET = { pageHidden: false, contextLost: false, drawn: false } as const;
/** How long the resume takes to fade out once the scene has drawn, in milliseconds. */
const FADE_MS = 400;

/**
 * False in the prerendered markup and in the first render in the browser, which must match it;
 * true from then on.
 */
function useStarted(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}

/** True once the resume should be gone: a moment after the scene drew, for the cross-fade. */
function useResumeGone(drawn: boolean): boolean {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!drawn) return;
    const timer = setTimeout(() => setGone(true), prefersReducedMotion() ? 0 : FADE_MS);
    return () => clearTimeout(timer);
  }, [drawn]);
  return gone;
}

/**
 * How far the scene's loading has come, for the loading mark: each chunk's arrival is a step,
 * and the first drawn frame is the last. Real steps, not a timer.
 */
function useLoadStage(drawn: boolean): LoadStage {
  const [arrived, setArrived] = useState({ world: false, scene: false });
  useEffect(() => {
    if (!LOADING) return;
    let live = true;
    const mark = (key: 'world' | 'scene') => () => {
      if (live) setArrived((a) => ({ ...a, [key]: true }));
    };
    // A chunk that fails to load is the boundary's business; here it is simply not a step.
    LOADING.world.then(mark('world'), () => {});
    LOADING.scene.then(mark('scene'), () => {});
    return () => {
      live = false;
    };
  }, []);
  if (drawn) return 3;
  return ((arrived.world ? 1 : 0) + (arrived.scene ? 1 : 0)) as LoadStage;
}

/**
 * True while the browser is printing. The resume is put back on the page for it, before the
 * browser takes its picture, so printing from the scene gives the resume too.
 */
function usePrinting(): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    // Rendered at once: the browser lays the page out for print as soon as this returns.
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return printing;
}

/** The scene and its interface, once their chunk has arrived (`useChunk` says why not `lazy`). */
function WorldChunk() {
  const World = useChunk(loadWorld);
  return World && createElement(World);
}

/**
 * While the scene loads, the script in `index.html` keeps the class `scene-loading` on the root
 * element: the loading sky is shown and the resume is off the screen (`styles/page.css`). The
 * class comes off when that is over, so the resume is in sight whenever it is on the page
 * again: once the scene has faded in, and at once if the scene cannot draw.
 */
function useLoadingSkyEnds(over: boolean) {
  useEffect(() => {
    if (over) document.documentElement.classList.remove('scene-loading');
  }, [over]);
}

/**
 * The page. Its first render is the plain resume: that is what is built into `index.html`
 * (ADR 5), so the resume is the page before any script runs and without scripts. Where the
 * scene can load, what is shown meanwhile is a dusk sky with the name and a small mark at the
 * foot of the window (`Loader`), and when the scene has drawn its first frame it fades in over
 * them and they leave the page with the resume. The resume is shown whenever the scene cannot
 * draw: no WebGL, a failed load, or a lost graphics context, and while the page is being
 * printed. With `?plain` the scene never loads.
 */
export function App() {
  const started = useStarted();
  const [failed, setFailed] = useState(false);
  const { contextLost, drawn } = useSyncExternalStore(
    subscribeVisibility,
    sceneVisibility,
    () => NOT_YET,
  );
  const gone = useResumeGone(drawn);
  const printing = usePrinting();
  const stage = useLoadStage(drawn);
  useLoadingSkyEnds(failed || gone || contextLost);
  const scene = started && !PLAIN && !failed;
  const resume = !scene || contextLost || !gone || printing;
  // Fading out under the scene: still drawn for a moment, but no longer there to focus or read.
  const leaving = scene && drawn && !contextLost && !printing;
  return (
    <>
      {resume && (
        <div className={leaving ? 'resume-layer leaving' : 'resume-layer'} inert={leaving}>
          {/* The way back to the scene is offered only where there is a scene to go back to. */}
          <Resume sceneLink={started && PLAIN} printButton={started} />
        </div>
      )}
      {/* In the first render, to match the built page; after that, only while the scene loads. */}
      {(!started || (scene && !gone)) && <Loader stage={stage} leaving={scene && drawn} />}
      {scene && (
        <SceneBoundary onFail={() => setFailed(true)}>
          {/* The same element either way, so hiding never remounts the scene. */}
          <div className={drawn ? 'world ready' : 'world'} hidden={contextLost}>
            <WorldChunk />
          </div>
        </SceneBoundary>
      )}
    </>
  );
}
