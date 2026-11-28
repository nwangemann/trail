import { Suspense, lazy } from 'react';
import { AboutPanel } from './ui/AboutPanel.tsx';
import { ContactCard } from './ui/ContactCard.tsx';
import { Dock } from './ui/Dock.tsx';
import { ProjectList } from './ui/ProjectList.tsx';
import { ProjectPanel } from './ui/ProjectPanel.tsx';
import { Resume } from './ui/Resume.tsx';
import { SceneBoundary } from './ui/SceneBoundary.tsx';
import { StatusLine } from './ui/StatusLine.tsx';
import { StopPanel } from './ui/StopPanel.tsx';
import { Timeline } from './ui/Timeline.tsx';
import { TitleBlock } from './ui/TitleBlock.tsx';
import { useGestures } from './ui/useGestures.ts';
import { useKeys } from './ui/useKeys.ts';

// The scene (three, React Three Fiber) is its own chunk, so the page does not wait for it (ADR 2).
const Scene = lazy(() => import('./scene/Scene.tsx'));

/** `?plain` shows the plain resume in place of the scene. */
const PLAIN = new URLSearchParams(window.location.search).has('plain');

/** The scene with the interface over it: title block, dock, keys, wheel and swipe, and the status line. */
function World() {
  useKeys();
  useGestures();
  return (
    <>
      <Suspense>
        <Scene />
      </Suspense>
      <TitleBlock />
      <div className="corner-links">
        <AboutPanel />
        <a className="plain-link" href="?plain">
          Plain resume
        </a>
      </div>
      <Dock />
      <StopPanel />
      <Timeline />
      <ProjectPanel />
      <ProjectList />
      <ContactCard />
      <StatusLine />
    </>
  );
}

export function App() {
  if (PLAIN) return <Resume />;
  return (
    // Without WebGL the scene gives way to the plain resume, with no link back to the scene.
    <SceneBoundary fallback={<Resume sceneLink={false} />}>
      <World />
    </SceneBoundary>
  );
}
