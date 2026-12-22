import { describe, expect, it } from 'vitest';
import { inlineStylesheet, pageStylesheets, withoutStylesheetDeps } from './prerender.ts';

// The page's stylesheet goes into the page, and its file leaves the build (ADR 5). A lazy chunk
// that still listed the file would fail to load on a host that answers 404 for it.

const deps = (list: string) =>
  `const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=[${list}])))=>i.map(i=>d[i]);`;

describe('withoutStylesheetDeps', () => {
  it("gives the page stylesheet's place to a script, and keeps the list as long", () => {
    const code = deps('"assets/Scene-a.js","assets/index-b.js","assets/index-c.css","assets/d.js"');
    expect(withoutStylesheetDeps(code, ['assets/index-c.css'])).toBe(
      deps('"assets/Scene-a.js","assets/index-b.js","assets/Scene-a.js","assets/d.js"'),
    );
  });

  it('leaves a stylesheet that arrives with a lazy chunk', () => {
    const code = deps('"assets/World-a.js","assets/World-b.css"');
    expect(withoutStylesheetDeps(code, ['assets/index-c.css'])).toBe(code);
  });

  it('leaves code with no list alone', () => {
    expect(withoutStylesheetDeps('export const a = 1;', ['assets/index-c.css'])).toBe(
      'export const a = 1;',
    );
  });
});

describe('pageStylesheets', () => {
  it("names the entry script's stylesheets only", () => {
    const bundle = {
      a: { type: 'chunk', isEntry: true, viteMetadata: { importedCss: new Set(['assets/i.css']) } },
      b: {
        type: 'chunk',
        isEntry: false,
        viteMetadata: { importedCss: new Set(['assets/w.css']) },
      },
      c: { type: 'asset' },
    };
    expect(pageStylesheets(bundle)).toEqual(['assets/i.css']);
  });
});

describe('inlineStylesheet', () => {
  const link = '<link rel="stylesheet" crossorigin href="/trail/assets/index-c.css">';

  it('puts the stylesheet in the page and drops its file', () => {
    const bundle = {
      'assets/index-c.css': { type: 'asset', fileName: 'assets/index-c.css', source: 'a{b:c}\n' },
    };
    expect(inlineStylesheet(`<head>${link}</head>`, bundle)).toBe(
      '<head><style>a{b:c}</style></head>',
    );
    expect(bundle).toEqual({});
  });

  it('refuses a stylesheet that would not survive the move', () => {
    const bundle = {
      'assets/index-c.css': {
        type: 'asset',
        fileName: 'assets/index-c.css',
        source: 'a{background:url(x.png)}',
      },
    };
    expect(() => inlineStylesheet(link, bundle)).toThrow(/cannot be placed/);
  });
});
