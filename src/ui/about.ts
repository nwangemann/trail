/**
 * The text of the "About this site" panel: what the site is made of, for other engineers. It
 * is about the site, not its author, so it is not part of the resume content.
 */
/** The site's own repository. */
const REPO = 'https://github.com/nwangemann/trail';

export const ABOUT = {
  title: 'About this site',
  intro:
    'An interactive resume drawn in the browser. Home is a rim above a desert basin; the career is a main street, the projects are wagons round the fire, and the resume is always available as a plain page.',
  stack: ['Vite', 'React 19', 'TypeScript', 'three.js', 'React Three Fiber'],
  points: [
    'Everything in the scene is built in code from simple shapes: no model, texture or font is downloaded.',
    "The page has no trackers or analytics and calls no other service. After it loads it asks only for a project's screenshots, from this site, when that project's panel is open.",
    'The address is the source of truth for navigation, so every place has a link and Back works.',
    'Without WebGL the resume shows as a plain page. Under reduced motion the camera cuts between places and the scene holds still.',
  ],
  /** Measured sizes and frame cost, as label and value; filled in from `docs/performance.md`. */
  measured: [
    { label: 'JavaScript before the resume is interactive', value: '73 kB gzipped' },
    { label: 'All JavaScript, with the scene', value: '285 kB gzipped' },
    { label: 'Draw calls, busiest moment', value: '147' },
    {
      label: 'Frame work, 95th percentile, on a recent laptop',
      value: 'about 5 ms; 9 ms on the opening view',
    },
  ] as readonly { label: string; value: string }[],
  /** Links to the source and the documents, which open in a new tab. */
  links: [
    { label: 'Source on GitHub', href: `${REPO}` },
    { label: 'Architecture', href: `${REPO}/blob/main/docs/architecture.md` },
    { label: 'Decisions', href: `${REPO}/tree/main/docs/adr` },
  ] as readonly { label: string; href: string }[],
} as const;
