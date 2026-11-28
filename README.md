# trail

An interactive 3D resume. A dusk campfire scene in the desert, where a career is a main street to walk, six pinned projects are wagons circled round the fire, and contact details hang at the telegraph office.

> Status: early development. The world is a grey-box: plain boxes stand where the campfire, wagons, buildings and characters will be. It is fully navigable: the dock, the keys (`1`–`4`, arrows, `Esc`), a click on a box, the wheel or a swipe all move the camera between places, and every place has a link (try `#/career/hovrtek` or `#/projects/solar`). The look of the scene (sky, terrain, light and the campfire) is next, then the real objects and the panels. Add `?plain` for the plain HTML resume.

## What it will be

- **Home:** the campfire, with a signpost to the three spaces.
- **Career:** main street against the sunset. A figure walks from the first stop to the latest and gains something at each one; the buildings grow with the roles.
- **Projects:** the six repositories pinned on GitHub, one per wagon, each the same distance from the fire.
- **Contact:** the telegraph office, with links to GitHub and LinkedIn.

Every place has a link (`#/career/hovrtek`, `#/projects/solar`), a dock is always on screen, and the same content is available as a plain page for screen readers and for devices without WebGL.

## Stack

- three.js through React Three Fiber, with no helper libraries: geometry is built in code and nothing is downloaded at start-up
- React 19 for the interface; plain TypeScript for content, layout and routing
- Vite 8, TypeScript 7 (strict), oxlint, Prettier
- Vitest for unit tests, Playwright for browser tests of the production build

## Run it

Requires Node 24 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Check it

```bash
npm run check      # types, lint, formatting, unit tests, docs
npm run test:e2e   # production build in headless Chromium
```

## Refresh the pinned projects

```bash
GITHUB_TOKEN=$(gh auth token) npm run pinned
```

## Docs

- [The world: map, spaces, controls and look](docs/world.md)
- [Architecture](docs/architecture.md)
- [Decisions (ADRs)](docs/adr/)
- [Standards and budgets](docs/standards.md)
- [Dependencies](docs/dependencies.md)
- [Data sources](docs/data-sources.md)
- [How it was built with an AI agent](docs/ai-workflow.md)

## Licence

MIT. Third-party data and assets are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
