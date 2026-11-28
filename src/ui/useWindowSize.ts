import { useSyncExternalStore } from 'react';

let size = { width: window.innerWidth, height: window.innerHeight };

function subscribe(notify: () => void): () => void {
  const onResize = () => {
    size = { width: window.innerWidth, height: window.innerHeight };
    notify();
  };
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}

/** The window's size in CSS pixels, kept current. */
export function useWindowSize(): { width: number; height: number } {
  return useSyncExternalStore(subscribe, () => size);
}
