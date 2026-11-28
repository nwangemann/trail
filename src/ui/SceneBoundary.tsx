import { Component, type ReactNode } from 'react';

/**
 * Catches a scene that cannot start (no WebGL, a context lost at start-up, a chunk that failed
 * to load) and shows `fallback` in its place, so the page still gives the whole resume.
 * Without it React would unmount the page.
 */
export class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
