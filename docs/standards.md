# Standards

- Strict TypeScript with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- Components PascalCase, modules camelCase, named exports.
- `src/core` stays free of React, three and DOM imports and is unit-tested. `src/content` holds all resume text.
- One source of truth each: content in `src/content`, positions and camera stations in `src/core/layout.ts`, links in `src/core/route.ts`, colors in `src/core/palette.ts`.
- Per-frame code mutates refs and reused objects; it allocates nothing and never sets React state.
- Security: the built page carries a Content Security Policy (ADR 8). Everything loads from the site's own origin, and the only inline code is what the build wrote, named by hash. No `'unsafe-inline'`, no `'unsafe-eval'`, no other hosts.
- Tone: all visible text is plain, professional and neutral. The theme is visual.
- Accessibility: everything the scene offers is reachable by keyboard and by screen reader through the DOM (dock, panels, plain resume). Visible focus ring, WCAG AA text contrast (tested in `palette.test.ts`, and against the scene's own pixels in the browser tests), and `prefers-reduced-motion` replaces camera travel with a cut.
- Conventional Commits. `npm run check` must pass before every commit (pre-commit hook) and in CI.
- The browser tests (`npm run test:e2e`) run in Chromium, WebKit (Safari's engine) and an iPhone-sized WebKit window with touch; tests of desktop-only input are tagged `@desktop` and skipped on the phone. CI runs each browser as its own job, side by side. There WebGL is drawn on the CPU, so each job runs its tests one at a time with 120 s per test; locally they run in parallel with 30 s.
- Every data source is recorded in `docs/data-sources.md`; every dependency in `docs/dependencies.md` (`npm run docs:check` enforces this).

## Budgets

`npm run size:check` (part of `npm run check`) builds the app and fails when the gzipped JavaScript passes a ceiling set just above today's size: 74 kB for what the page needs before the resume is interactive, 287 kB in all. Measured on 2026-12-22: 73 kB and 285 kB (three.js 114, React Three Fiber 51, React 67, the app 49). The resume itself needs no JavaScript to show: it is in the HTML (ADR 5).

| What                                                         | Budget                                         |
| ------------------------------------------------------------ | ---------------------------------------------- |
| JavaScript needed before the resume is interactive (gzipped) | 80 kB                                          |
| All JavaScript, including the lazily loaded scene (gzipped)  | 320 kB                                         |
| Project screenshots loaded before a project's panel is open  | none                                           |
| Models, textures and fonts downloaded at start-up            | none                                           |
| First paint, fast connection                                 | 1 s                                            |
| Scene's first frame, fast connection                         | 2 s                                            |
| Scene's first frame, slow connection (1.6 Mbps, 150 ms)      | 2.5 s                                          |
| Longest stop of the page while it loads, processor slowed 4× | 0.2 s                                          |
| Frame work, 95th percentile, any view, recent laptop         | 8 ms (60 fps needs 16.7 ms)                    |
| Frame rate on a mid-range phone                              | 30 fps or better, by lowering resolution first |
| Draw calls in any view                                       | 150 or fewer                                   |

`npm run perf` measures the load, frame and draw-call rows; the results are in `docs/performance.md`.
