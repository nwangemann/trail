import react from '@vitejs/plugin-react';
import { createServer, type Plugin } from 'vite';

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PROFILE } from '../src/content/resume.ts';
import { contentSecurityPolicy } from '../src/core/csp.ts';
import { NAME_ART, nameArt } from './name-art.ts';

const ROOT = '<div id="root"></div>';
/** In `index.html`'s head: where the JSON-LD `Person` goes. */
const PERSON = '<!--person-ld-->';
/** In `index.html`'s head, first after the charset: where the Content Security Policy goes. */
const CSP = '<!--csp-->';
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
 * Last, it writes the Content Security Policy (`src/core/csp.ts`, ADR 8) at the top of the head,
 * with the hashes of the page's own inline script, stylesheet and style attributes as served.
 *
 * It also writes the JSON-LD `Person` (`src/core/person.ts`) into the head, from the resume
 * content and `package.json`'s `homepage`, so search engines read the same facts the page shows.
 *
 * It also tells the page's inline script which files the scene's two lazy chunks are, so the
 * browser can start downloading them while the first script is still on its way: on a slow
 * connection that is most of half a second sooner. The plain page (`?plain`) does not ask for
 * them.
 *
 * It draws the name's letters for the resume's first view into the page ahead of `#root`
 * (`scripts/name-art.ts`), so the heading has them with no script and nothing to fetch.
 *
 * It places the page's stylesheet in the page (`inlineStylesheet`), so the first paint waits for
 * no second request. The stylesheet of the scene's interface still arrives with its chunk.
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
    enforce: 'post',
    configResolved(config) {
      base = config.base;
    },
    generateBundle: {
      // After Vite has written each chunk's list of files to fetch first.
      order: 'post',
      handler(_, bundle) {
        const inlined = pageStylesheets(bundle);
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== 'chunk') continue;
          chunk.code = withoutStylesheetDeps(chunk.code, inlined);
          for (const file of inlined) {
            if (depsList(chunk.code)?.includes(file)) {
              throw new Error(`prerender: ${chunk.fileName} still names ${file}`);
            }
          }
        }
      },
    },
    transformIndexHtml: {
      order: 'post',
      async handler(source, ctx) {
        const art = nameArt(PROFILE.name);
        const html = inlineStylesheet(source, ctx.bundle ?? {}, art.css);
        if (!html.includes(ROOT)) throw new Error('prerender: index.html has no empty #root');
        if (!html.includes(EARLY))
          throw new Error('prerender: index.html has no scene-chunks list');
        if (!html.includes(PERSON)) throw new Error('prerender: index.html has no person-ld mark');
        if (!html.includes(NAME_ART)) throw new Error('prerender: index.html has no name-art mark');
        if (!html.includes(CSP)) throw new Error('prerender: index.html has no csp mark');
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
          const page = html
            .replace(EARLY, JSON.stringify(early))
            .replace(
              PERSON,
              `<script type="application/ld+json">${entry.renderPersonLd(HOMEPAGE)}</script>`,
            )
            .replace(NAME_ART, art.sprite)
            .replace(ROOT, `<div id="root">${entry.renderApp()}</div>`);
          return page.replace(CSP, cspMeta(page));
        } finally {
          await server.close();
        }
      },
    },
  };
}

/** The stylesheets the page's own entry script brings: the ones that go into the page. */
export function pageStylesheets(bundle: Record<string, object>): string[] {
  const files: string[] = [];
  for (const chunk of Object.values(bundle) as {
    type?: string;
    isEntry?: boolean;
    viteMetadata?: { importedCss?: Set<string> };
  }[]) {
    if (chunk.type === 'chunk' && chunk.isEntry)
      files.push(...(chunk.viteMetadata?.importedCss ?? []));
  }
  return files;
}

/**
 * Puts the page's stylesheet into the page itself, in place of its `<link>`: the first paint
 * then needs the HTML alone, with no second request ahead of it. The file is dropped from the
 * build. Stylesheets that arrive with a lazy chunk are not touched. `more` is rules the build
 * itself adds at the end (the widths of the name's words).
 */
export function inlineStylesheet(
  html: string,
  bundle: Record<string, { type: string; fileName: string; source?: string | Uint8Array }>,
  more = '',
): string {
  const links = [...html.matchAll(/<link rel="stylesheet"[^>]*href="[^"]*?([^"/]+\.css)"[^>]*>/g)];
  if (links.length !== 1) {
    throw new Error(`prerender: expected one stylesheet link in index.html, found ${links.length}`);
  }
  const link = links[0]!;
  const key = Object.keys(bundle).find((k) => bundle[k]!.fileName.endsWith(link[1]!));
  const asset = key === undefined ? undefined : bundle[key];
  if (key === undefined || asset?.type !== 'asset' || typeof asset.source !== 'string') {
    throw new Error(`prerender: no stylesheet ${link[1]} in the build`);
  }
  const css = asset.source.trim() + more;
  if (css.includes('</style') || css.includes('url(')) {
    throw new Error('prerender: the stylesheet cannot be placed in the page as it is');
  }
  delete bundle[key];
  return html.replace(link[0], () => `<style>${css}</style>`);
}

const DEPS = /(__vite__mapDeps=[^[]*\[)([^\]]*)(\])/;

/** A chunk's list of files to fetch before a lazy import, as written, or undefined without one. */
function depsList(code: string): string | undefined {
  return DEPS.exec(code)?.[2];
}

/**
 * Takes the stylesheets in `inlined` out of a chunk's list of files to fetch before a lazy
 * import. Vite lists the page's stylesheet there, and its loader fails the import when the file
 * is missing; that stylesheet is in the page (`inlineStylesheet`) and its file is gone. Its
 * place in the list is given to a script already in it, which the loader then skips as a
 * repeat, so the numbers that point into the list stay right. Other stylesheets stay.
 */
export function withoutStylesheetDeps(code: string, inlined: readonly string[]): string {
  const gone = (item: string) => inlined.some((file) => item.includes(file));
  return code.replace(DEPS, (_, open: string, list: string, close: string) => {
    const items = list.split(',');
    if (!items.some(gone)) return `${open}${list}${close}`;
    const script = items.find((item) => /\.js["'`]$/.test(item.trim()));
    if (script === undefined) throw new Error('prerender: a chunk waits on stylesheets alone');
    return `${open}${items.map((item) => (gone(item) ? script : item)).join(',')}${close}`;
  });
}

const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('base64');

/**
 * The Content Security Policy for the finished page (ADR 8), as a `<meta>` element: the hashes
 * of its inline scripts (those with no `src` and no `type`, so not the JSON-LD block, which is
 * never run), of its inline stylesheet and of its style attributes, taken from the page exactly as it will be served.
 */
export function cspMeta(page: string): string {
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => sha256(m[1]!));
  const styles = [...new Set([...page.matchAll(/ style="([^"]*)"/g)].map((m) => m[1]!))];
  for (const style of styles) {
    // The hash is of the attribute's value as the browser reads it; escapes would change it.
    if (style.includes('&')) throw new Error(`prerender: style attribute with an escape: ${style}`);
  }
  const sheets = [...page.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => sha256(m[1]!));
  const policy = contentSecurityPolicy({
    scripts,
    styles: sheets,
    styleAttributes: styles.map(sha256),
  });
  return `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
}
