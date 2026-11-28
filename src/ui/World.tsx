import { Suspense, lazy } from 'react';
import { AboutPanel } from './AboutPanel.tsx';
import { ContactCard } from './ContactCard.tsx';
import { Dock } from './Dock.tsx';
import { ProjectList } from './ProjectList.tsx';
import { ProjectPanel } from './ProjectPanel.tsx';
import { StatusLine } from './StatusLine.tsx';
import { StopPanel } from './StopPanel.tsx';
import { Timeline } from './Timeline.tsx';
import { TitleBlock } from './TitleBlock.tsx';
import { useGestures } from './useGestures.ts';
import { useKeys } from './useKeys.ts';

const Scene = lazy(() => import('../scene/Scene.tsx'));

/**
 * The scene with the interface over it: title block, dock, panels, legends, keys, wheel and
 * swipe, and the status line. Loaded as its own chunk, after the resume has painted.
 */
export default function World() {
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
