# trail

An interactive 3D resume for the browser. A desert basin at sunset, seen first from a rim above it, with the name standing on the horizon; below is a camp round a fire: the career is a main street to walk, six projects are wagons circled round the fire, and contact details are at the telegraph office. The resume (profile, career, skills and contact) is always there as a plain page, which is what shows wherever the scene cannot and what prints; the projects are shown only in the scene.

**Live:** https://nwangemann.github.io/trail/

![The overlook at sunset: a rider on a rim of rock above the basin, the camp and main street below, and the name in rock letters on the horizon](docs/images/home.png)

## What is in it

- **Home:** the overlook. A rider on a rim of rock looks out over the whole basin: the camp and its fire, main street, and the name in letters of rock against the setting sun, with the title and headline facts beneath. Choose a section and the view comes down into the camp; between the places down there he rides, and the camera rides with him.
- **Career:** seven stops along main street. It opens at the current role, stop 7 of 7, and Previous steps back in time to the first. A figure walks from stop to stop; over the years he gains a book, a hat, a satchel, a vest, boots, a horse and a lantern, so walking back he sheds them. The buildings grow with the roles, and each stop has mileposts for its milestones and a panel with the details.
- **Projects:** six selected projects, one per wagon, each with a small moving model and a panel with its links and, for most, screenshots of the real thing.
- **Contact:** the telegraph office, with links to GitHub and LinkedIn.

| A career stop                                                                                                                 | A project                                                                                                         | On a phone                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![The last stop: a three-story building, the figure on horseback, lit mileposts and the stop's panel](docs/images/career.png) | ![A covered wagon carrying a small model of the solar system, with the project's panel](docs/images/projects.png) | ![A career stop on a phone: the building above, the panel as a sheet below](docs/images/phone.png) |

## How to get about

- The dock (Home, Career, Projects, Contact) is always on screen.
- Keys: `1`–`4` for the sections, the arrows or `A` / `D` to step, `Esc` to go up a level, `H` for home, `?` for the list. Each control shows its key beside its label.
- From the opening view, click the street, the camp or the telegraph office in the valley to go there, or scroll down to start with the career.
- Scroll or swipe to step through stops and projects; click a building, a wagon, a signpost arm or the telegraph office to open it; drag to look around a little.
- Every place has a link, such as `#/career/hovrtek` or `#/projects/solar`, and the browser's Back button works.
- "Plain resume" (or `?plain`) shows the resume as an ordinary page, with a button to print it or save it as a PDF.

## How it is made

- **Everything in the scene is built in code** from boxes, cylinders and cones. No models, textures or fonts are downloaded, and the page makes no requests to anyone else. There are no trackers. The only files it asks for after loading are a project's own screenshots, when that project's panel is open.
- **The resume is in the HTML.** It is rendered into the page at build time, so the page is the whole resume with JavaScript off or without WebGL. Its first screen is a still picture of the overlook with the name on the horizon, and it stays readable while the scene loads; the scene then fades in over it.
- **The address is the source of truth.** Controls change the route; the camera follows the route to a fixed station for each place, framed for any screen shape and kept clear of the panel and the dock.
- **It degrades on purpose.** Without WebGL, or if the graphics context is lost, the plain resume stands in. With reduced motion the camera cuts and the scene holds still.
- **It is measured.** On a recent laptop a frame costs about 5 ms or less down in the camp and up to about 9 ms on the wide opening view, and the busiest moment is 147 draw calls; on a fast connection the scene is ready 0.4 s after a cold load and opens by itself at about 1 s; all the JavaScript is 285 kB gzipped. See [performance](docs/performance.md).

## Stack

- three.js through React Three Fiber, with no helper libraries
- React 19 for the interface; plain TypeScript for content, layout, routing and motion
- Vite 8, TypeScript 7 (strict), oxlint, Prettier
- Vitest for unit tests, Playwright for browser tests of the production build

## Known limits

- It has not yet been tried on a real phone, in Firefox or with a screen reader.
- Looking around is for a mouse; on a touch screen a drag steps to the next item instead.
- On a portrait phone some buildings are cut at the top, and the telegraph office is outside the opening view, so Contact is reached from the dock there.
- On a phone held on its side the opening view is crowded: the title and facts stand in a narrow column beside the rider.

## Run it

Requires Node 24 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Docs

- [The world: map, spaces, controls and look](docs/world.md)
- [Architecture](docs/architecture.md)
- [Performance](docs/performance.md)
- [Decisions (ADRs)](docs/adr/)
- [Standards and budgets](docs/standards.md)
- [Dependencies](docs/dependencies.md)
- [Data sources](docs/data-sources.md)
- [Development: checks, releases and upkeep](docs/development.md)
- [How it was built with an AI agent](docs/ai-workflow.md)
- [Changelog](CHANGELOG.md)

## License

MIT. Third-party data and assets are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
