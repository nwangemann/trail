import { createElement, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './state/motion.ts';
import { isEngaged, subscribeEngaged, watchEngagement } from './state/engaged.ts';
import { openScene, sceneVisibility, subscribeVisibility } from './state/visibility.ts';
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
const NOT_YET = { pageHidden: false, contextLost: false, ready: false, drawn: false } as const;
const notEngaged = () => false;
/** How long the resume and the scene take to cross-fade, in milliseconds (`page.css`). */
const FADE_MS = 600;
/** The same under reduced motion: a short fade of opacity, which moves nothing. */
const FADE_REDUCED_MS = 300;
/** How long the mark says the scene is about to open before it opens by itself. */
const CUE_MS = 600;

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

/** True once the resume should be gone: a moment after the scene opened, for the cross-fade. */
function useResumeGone(drawn: boolean): boolean {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!drawn) return;
    const timer = setTimeout(
      () => setGone(true),
      prefersReducedMotion() ? FADE_REDUCED_MS : FADE_MS,
    );
    return () => clearTimeout(timer);
  }, [drawn]);
  return gone;
}

/**
 * How far the scene's loading has come, for the loading mark: each chunk's arrival is a step,
 * and the first drawn frame is the last. Real steps, not a timer.
 */
function useLoadStage(ready: boolean): LoadStage {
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
  if (ready) return 3;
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
 * scene can load, a small mark at the foot of the window says so meanwhile (`Loader`), and the
 * resume stays readable under it.
 *
 * When the scene has drawn its first frames it waits, unseen. A visitor who has not touched
 * the page is told it is about to open, and then it opens: the scene fades in as the resume
 * and the mark fade out, and they leave the page. A visitor who is using the resume (has
 * scrolled, selected text, pressed a key or moved focus into it, `state/engaged.ts`) keeps it,
 * with a button on the mark that opens the scene when they choose.
 *
 * The resume is shown whenever the scene cannot draw: no WebGL, a failed load, or a lost
 * graphics context, and while the page is being printed. With `?plain` the scene never loads.
 */
export function App() {
  const started = useStarted();
  const [failed, setFailed] = useState(false);
  const { contextLost, ready, drawn } = useSyncExternalStore(
    subscribeVisibility,
    sceneVisibility,
    () => NOT_YET,
  );
  const gone = useResumeGone(drawn);
  const printing = usePrinting();
  const engaged = useSyncExternalStore(subscribeEngaged, isEngaged, notEngaged);
  const stage = useLoadStage(ready);
  useLoadingSkyEnds(failed || gone || contextLost);
  const scene = started && !PLAIN && !failed;
  // The scene is ready behind the resume. A visitor who has not touched the page is told it is
  // about to open, and then it opens; one who is using the resume keeps it until they ask.
  const cue = scene && ready && !drawn && !engaged;
  const waiting = scene && ready && !drawn && engaged;
  // Asked once, as the scene becomes ready: a cue that has begun is not called off.
  useEffect(() => {
    if (!scene || ready) return;
    return watchEngagement();
  }, [scene, ready]);
  useEffect(() => {
    if (!cue) return;
    const timer = setTimeout(openScene, CUE_MS);
    return () => clearTimeout(timer);
  }, [cue]);
  // Opened with the mark's button, which then leaves the page: focus goes on to the scene,
  // unless the visitor has put it somewhere else meanwhile.
  const asked = useRef(false);
  useEffect(() => {
    if (!gone || !asked.current) return;
    asked.current = false;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    document.querySelector<HTMLElement>('.dock a[aria-current="page"], .dock a')?.focus();
  }, [gone]);
  const open = () => {
    asked.current = true;
    openScene();
  };
  const phase = drawn ? 'open' : waiting ? 'waiting' : cue ? 'cue' : 'loading';
  const resume = !scene || contextLost || !gone || printing;
  // Fading out under the scene: still drawn for a moment, but no longer there to focus or read.
  const leaving = scene && drawn && !contextLost && !printing;
  return (
    <>
      {/* In the first render, to match the built page; after that, only while the scene loads.
          Ahead of the resume, so its button is the first thing the Tab key reaches. */}
      {(!started || (scene && !gone)) && <Loader stage={stage} phase={phase} onOpen={open} />}
      {resume && (
        <div className={leaving ? 'resume-layer leaving' : 'resume-layer'} inert={leaving}>
          {/* The way back to the scene is offered only where there is a scene to go back to. */}
          <Resume sceneLink={started && PLAIN} printButton={started} />
        </div>
      )}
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
