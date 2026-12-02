# trail

An interactive 3D resume for the browser. A campfire at dusk in the desert: the career is a main street to walk, the six projects pinned on GitHub are wagons circled round the fire, and contact details are at the telegraph office. The resume (profile, career, skills and contact) is always there as a plain page, which is what loads first and what prints; the pinned projects are shown only in the scene.

![The camp at dusk: the campfire, the figure and the cactus guide, two wagons, and main street against the sunset](docs/images/home.png)

## What is in it

- **Home:** the campfire, with name, title and summary, a signpost to the three sections, a cactus that waves when you arrive, and the figure warming his hands with his horse behind him. When you choose Career or Contact he rides there, and the camera rides with him.
- **Career:** seven stops along main street. It opens at the current role, stop 7 of 7, and Previous steps back in time to the first. A figure walks from stop to stop; over the years he gains a book, a hat, a satchel, a vest, boots, a horse and a lantern, so walking back he sheds them. The buildings grow with the roles, and each stop has mileposts for its milestones and a panel with the details.
- **Projects:** the six repositories pinned on GitHub, one per wagon, each with a small moving model and a panel with screenshots of the real thing and its links.
- **Contact:** the telegraph office, with links to GitHub and LinkedIn.

| A career stop                                                                                                                  | A project                                                                                                         | On a phone                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![The last stop: a three-storey building, the figure on horseback, lit mileposts and the stop's panel](docs/images/career.png) | ![A covered wagon carrying a small model of the solar system, with the project's panel](docs/images/projects.png) | ![A career stop on a phone: the building above, the panel as a sheet below](docs/images/phone.png) |

## How to get about

- The dock (Home, Career, Projects, Contact) is always on screen.
- Keys: `1`–`4` for the sections, the arrows or `A` / `D` to step, `Esc` to go up a level, `H` for home, `?` for the list. Each control shows its key beside its label.
- Scroll or swipe to step through stops and projects; click a building, a wagon, a signpost arm or the telegraph office to open it; drag to look around a little.
- Every place has a link, such as `#/career/hovrtek` or `#/projects/solar`, and the browser's Back button works.
- "Plain resume" (or `?plain`) shows the resume as an ordinary page, with a button to print it or save it as a PDF.

## How it is made

- **Everything in the scene is built in code** from boxes, cylinders and cones. No models, textures or fonts are downloaded, and the page makes no requests to anyone else. There are no trackers. The only files it asks for after loading are a project's own screenshots, when that project's panel is open.
- **The resume is in the HTML.** It is rendered into the page at build time, so it shows before any script runs and the page is the whole resume with JavaScript off. The scene loads over it and they cross-fade.
- **The address is the source of truth.** Controls change the route; the camera follows the route to a fixed station for each place, framed for any screen shape and kept clear of the panel and the dock.
- **It degrades on purpose.** Without WebGL, or if the graphics context is lost, the plain resume stands in. With reduced motion the camera cuts and the scene holds still.
- **It is measured.** On a recent laptop a frame costs under 4 ms and the busiest moment is 115 draw calls; the scene is on screen 0.4 s after a cold load on a fast connection; all the JavaScript is 291 kB gzipped. See [performance](docs/performance.md).

## Stack

- three.js through React Three Fiber, with no helper libraries
- React 19 for the interface; plain TypeScript for content, layout, routing and motion
- Vite 8, TypeScript 7 (strict), oxlint, Prettier
- Vitest for unit tests, Playwright for browser tests of the production build

## Run it

Requires Node 24 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

The browser tests need Playwright's browsers once: `npx playwright install chromium webkit`.

## Check it

```bash
npm run check      # types, lint, formatting, unit tests, docs, bundle size
npm run test:e2e   # the production build in Chromium, WebKit and a phone-sized WebKit
npm run perf       # load times, frame work and draw calls on the GPU
npm run test:pages # the production build under /trail/, as GitHub Pages serves it
npm run shots      # retakes the link-preview card, public/social-card.jpg, on the GPU
```

## Release

The live site is https://nwangemann.github.io/trail/. Move the changelog's Unreleased entries under a new version heading, set `version` in `package.json`, then tag and push, for example `git tag v0.1.0 && git push origin v0.1.0`. The tag deploys itself to GitHub Pages (`.github/workflows/deploy.yml`, [ADR 7](docs/adr/0007-pages-deploy.md)); `main` alone never goes live.

## Refresh the pinned projects

```bash
GITHUB_TOKEN=$(gh auth token) npm run pinned
```

Or on GitHub, from the Actions tab (**refresh-pinned**, Run workflow) or from a terminal:

```bash
gh workflow run refresh-pinned.yml
```

The workflow runs only when started by hand. If the pinned list changed, it runs the checks, commits `src/content/pinned.json` to `main` and deploys that commit (so `main` as it stands goes live: untick `deploy` if it is not ready); with no change it does nothing.

## Docs

- [The world: map, spaces, controls and look](docs/world.md)
- [Architecture](docs/architecture.md)
- [Performance](docs/performance.md)
- [Decisions (ADRs)](docs/adr/)
- [Standards and budgets](docs/standards.md)
- [Dependencies](docs/dependencies.md)
- [Data sources](docs/data-sources.md)
- [How it was built with an AI agent](docs/ai-workflow.md)
- [Changelog](CHANGELOG.md)

## Licence

MIT. Third-party data and assets are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
