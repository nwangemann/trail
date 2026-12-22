import { REVEAL } from '../core/reveal.ts';
import { prefersReducedMotion } from './motion.ts';
import { reached } from './stages.ts';
import { currentRoute, subscribeRoute } from './route.ts';
import { sceneVisibility, subscribeVisibility } from './visibility.ts';

/**
 * The reveal's clock (`core/reveal.ts`). It plays once, when the page opens at home without
 * reduced motion: it waits until the scene is opened (not merely drawn: a scene may wait behind
 * the resume for its reader), runs for `REVEAL.end` seconds, and is over for good. Once it runs,
 * any key, press, wheel or touch ends it at once; leaving home ends it at any time. What the
 * visitor did in the resume before the scene opened does not count.
 * The scene reads `revealSeconds` every frame; the interface subscribes to `revealWords`,
 * which changes once. Nothing here moves the camera or changes the route.
 */
type Phase = 'waiting' | 'running' | 'over';

let phase: Phase = 'over';
let startedAt = 0;
let words = true;
let started = false;
let timers: ReturnType<typeof setTimeout>[] = [];
const listeners = new Set<() => void>();
const ENDED_BY = ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const;

function showWords() {
  if (words) return;
  words = true;
  for (const l of listeners) l();
}

function end() {
  if (phase === 'over') return;
  phase = 'over';
  for (const t of timers) clearTimeout(t);
  timers = [];
  for (const type of ENDED_BY) window.removeEventListener(type, end, true);
  showWords();
}

function begin() {
  if (phase !== 'waiting') return;
  phase = 'running';
  reached('reveal');
  for (const type of ENDED_BY) window.addEventListener(type, end, { capture: true, passive: true });
  startedAt = performance.now();
  timers = [setTimeout(showWords, REVEAL.words * 1000), setTimeout(end, REVEAL.end * 1000)];
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  if (currentRoute().space !== 'home' || prefersReducedMotion()) return;
  phase = 'waiting';
  words = false;
  subscribeRoute(() => {
    if (currentRoute().space !== 'home') end();
  });
  if (sceneVisibility().drawn) begin();
  else {
    const stop = subscribeVisibility(() => {
      if (!sceneVisibility().drawn) return;
      stop();
      begin();
    });
  }
}

/**
 * Seconds since the reveal began: 0 while it waits for the scene, and `Infinity` once it is
 * over or when there is none, which every function of `core/reveal.ts` takes as "settled".
 */
export function revealSeconds(): number {
  start();
  if (phase === 'over') return Infinity;
  if (phase === 'waiting') return 0;
  return (performance.now() - startedAt) / 1000;
}

/** Whether the words (the lower third, the dock, the corner links) are to be shown yet. */
export function revealWords(): boolean {
  start();
  return words;
}

export function subscribeReveal(onChange: () => void): () => void {
  start();
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
