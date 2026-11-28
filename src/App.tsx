import { Suspense, lazy } from 'react';
import { PROFILE } from './content/resume.ts';
import { Resume } from './ui/Resume.tsx';
import { SceneBoundary } from './ui/SceneBoundary.tsx';

// The scene (three, React Three Fiber) is its own chunk, so the page does not wait for it (ADR 2).
const Scene = lazy(() => import('./scene/Scene.tsx'));

/** `?plain` shows the plain resume in place of the scene. */
const PLAIN = new URLSearchParams(window.location.search).has('plain');

export function App() {
  if (PLAIN) return <Resume />;
  return (
    // Without WebGL the scene gives way to the plain resume.
    <SceneBoundary fallback={<Resume />}>
      <h1 className="visually-hidden">
        {PROFILE.name}, {PROFILE.title}
      </h1>
      <Suspense>
        <Scene />
      </Suspense>
    </SceneBoundary>
  );
}
