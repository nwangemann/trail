import react from '@vitejs/plugin-react';
import { createServer, type Plugin } from 'vite';

import { readFileSync } from 'node:fs';

const ROOT = '<div id="root"></div>';
/** In `index.html`'s head: where the JSON-LD `Person` goes. */
const PERSON = '<!--person-ld-->';
/** The Pages address, which the JSON-LD names as the page's URL (ADR 7). */
const HOMEPAGE = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    homepage: string;
  }
).homepage;
/** In `index.html`'s inline script: the list of the scene's chunks, empty until the build fills it. */
const EARLY = '/*scene-chunks*/ []';
/** The lazily loaded chunks the scene needs: the interface over it, and the scene itself. */
const SCENE_CHUNKS = ['World', 'Scene'];

/**
 * Puts the plain resume into `index.html` at build time (ADR 5). It renders the app's first
 * render, which is the resume, to static markup and places it inside `#root`; the browser then
 * shows the resume before any script runs, and without scripts at all, and React takes over
 * that markup (`hydrateRoot` in `src/main.tsx`) instead of drawing it again.
 *
 * It also writes the JSON-LD `Person` (`src/core/person.ts`) into the head, from the resume
 * content and `package.json`'s `homepage`, so search engines read the same facts the page shows.
 *
 * It also tells the page's inline script which files the scene's two lazy chunks are, so the
 * browser can start downloading them while the first script is still on its way: on a slow
 * connection that is most of half a second sooner. The plain page (`?plain`) does not ask for
 * them.
 *
 * The page's modules are TypeScript with JSX, so they are loaded through a short-lived Vite
 * server in middleware mode, the same way Vite renders on a server. Build only: the dev
 * server keeps an empty `#root` and renders in the browser.
 */
export function prerender(): Plugin {
  let base = '/';
  return {
    name: 'trail:prerender',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      async handler(html, ctx) {
        if (!html.includes(ROOT)) throw new Error('prerender: index.html has no empty #root');
        if (!html.includes(EARLY))
          throw new Error('prerender: index.html has no scene-chunks list');
        if (!html.includes(PERSON)) throw new Error('prerender: index.html has no person-ld mark');
        const early = Object.values(ctx.bundle ?? {})
          .filter((file) => file.type === 'chunk' && SCENE_CHUNKS.includes(file.name))
          .map((file) => `${base}${file.fileName}`)
          .toSorted();
        if (early.length !== SCENE_CHUNKS.length) {
          throw new Error(
            `prerender: expected the chunks ${SCENE_CHUNKS.join(', ')}, found ${early.length}`,
          );
        }
        const server = await createServer({
          configFile: false,
          plugins: [react()],
          appType: 'custom',
          logLevel: 'error',
          server: { middlewareMode: true, hmr: false, ws: false },
          optimizeDeps: { noDiscovery: true, include: [] },
        });
        try {
          const entry = (await server.ssrLoadModule('/src/prerender.tsx')) as {
            renderApp: () => string;
            renderPersonLd: (homepage: string) => string;
          };
          return html
            .replace(EARLY, JSON.stringify(early))
            .replace(
              PERSON,
              `<script type="application/ld+json">${entry.renderPersonLd(HOMEPAGE)}</script>`,
            )
            .replace(ROOT, `<div id="root">${entry.renderApp()}</div>`);
        } finally {
          await server.close();
        }
      },
    },
  };
}
