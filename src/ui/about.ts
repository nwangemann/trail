/**
 * The text of the "About this site" panel: what the site is made of, for other engineers. It
 * is about the site, not the person, so it is not part of the resume content.
 */
export const ABOUT = {
  title: 'About this site',
  intro:
    'An interactive resume drawn in the browser. The career is a main street, the projects are wagons round the fire, and the same content is always available as a plain page.',
  stack: ['Vite', 'React 19', 'TypeScript', 'three.js', 'React Three Fiber'],
  points: [
    'Everything in the scene is built in code from simple shapes: no model, texture or font is downloaded.',
    'The page makes no requests after it loads, and has no trackers or analytics.',
    'The address is the source of truth for navigation, so every place has a link and Back works.',
    'Without WebGL, and under reduced motion, the content and the controls stay the same.',
  ],
  /** Measured sizes and frame cost, as label and value; filled in from `docs/performance.md`. */
  measured: [] as readonly { label: string; value: string }[],
  /** Links to the source and the documents; added when the repository is public. */
  links: [] as readonly { label: string; href: string }[],
} as const;
