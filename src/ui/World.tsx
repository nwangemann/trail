import { createElement, useSyncExternalStore } from 'react';
import '../styles/world.css';
import { AboutPanel } from './AboutPanel.tsx';
import { ContactCard } from './ContactCard.tsx';
import { Dock } from './Dock.tsx';
import { Hint } from './Hint.tsx';
import { KeyHelp } from './KeyHelp.tsx';
import { ProjectList } from './ProjectList.tsx';
import { ProjectPanel } from './ProjectPanel.tsx';
import { StatusLine } from './StatusLine.tsx';
import { StopPanel } from './StopPanel.tsx';
import { revealWords, subscribeReveal } from '../state/reveal.ts';
import { Timeline } from './Timeline.tsx';
import { TitleBlock } from './TitleBlock.tsx';
import { WaypointLabels } from './WaypointLabels.tsx';
import { useChunk } from './useChunk.ts';
import { useGestures } from './useGestures.ts';
import { useKeys } from './useKeys.ts';

const loadScene = () => import('../scene/Scene.tsx');

/**
 * The scene with the interface over it: title block, dock, panels, legends, the key list and
 * the first-visit hint, keys, wheel and swipe, and the status line. Loaded as its own chunk, after the resume has painted.
 */
export default function World() {
  useKeys();
  useGestures();
  const Scene = useChunk(loadScene);
  const shown = useSyncExternalStore(subscribeReveal, revealWords);
  return (
    <>
      {Scene && createElement(Scene)}
      <WaypointLabels />
      <TitleBlock />
      <div className={shown ? 'corner-links' : 'corner-links before-reveal'}>
        <KeyHelp />
        <AboutPanel />
        <a className="plain-link" href="?plain">
          Plain resume
        </a>
      </div>
      <Hint />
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
