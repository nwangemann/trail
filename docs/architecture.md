# Architecture

## Layers

Each layer imports only from the layers above it in this list. The one exception is types: `src/core` may import a type from `src/content` (`import type`), since that adds no code.

- `src/content`: the resume as typed data, and the projects. No logic beyond formatting dates and joining the list of repositories with display details.
- `src/core`: pure TypeScript. Links, world layout, camera stations and motion, gestures, colors, damping, adaptive resolution. No React, three or DOM, so everything here runs and is unit-tested in Node.
- `src/state`: small external stores read with `useSyncExternalStore` (ADR 3).
- `src/scene`: React Three Fiber components, loaded as their own chunk. They read positions from `core/layout.ts` and content from `src/content`; they hold no resume text and no layout numbers of their own.
- `src/ui`: the DOM interface: the plain resume, and the controls over the scene.
- `src/App.tsx`: the page. Its first render is the plain resume; then it loads the scene over it, and brings the resume back whenever the scene cannot draw.
- `scripts/name-art.ts`: the name's letters for the resume's first view, as SVG symbols the build places in the page.
- `src/prerender.tsx` and `scripts/prerender.ts`: render that first render into `index.html` at build time (ADR 5), with the JSON-LD `Person` in the head (ADR 7) and, last, the Content Security Policy with the hashes of the finished page's inline code (ADR 8).
- `scripts`: Node scripts run by hand, by the build or in CI, such as the projects refresh.
- `.github/workflows`: `check` (the checks, the browser tests and the base-path test on every push and pull request), `deploy` (GitHub Pages, built with `--base "/<repo>/"`, when a `v*` tag is pushed or by hand; ADR 7) and `refresh-projects` (the projects refresh, started by hand, which deploys `main` when a fact changed).

## How a move works

1. A control (dock link, key, wheel or swipe, click in the scene, browser Back) changes the address, for example to `#/career/hovrtek`.
2. The route store parses it with `parseRoute`, rewrites it to its canonical spelling if needed, and notifies its subscribers.
3. The camera rig asks `stationFor(route, …)` for the new station and springs toward it. The dock marks the current space and the status line announces the place.
4. The rider sets off along the trail for that place's mark (`core/trail.ts`, `core/journey.ts`). While he rides, the camera keeps pace with him and looks at him; it ends at the station all the same.

Nothing else moves the camera, so a link, a key press and a click always end in the same place. Looking around with a mouse drag turns only where the camera looks, and eases back on release; it never changes the route.

## How the page loads

1. `index.html` arrives with the plain resume already in it (ADR 5) and the page stylesheet in it too (`styles/page.css`: the resume with its first view, the loading mark, and print; the build places it in the page, so the first paint needs no second request). The scene's interface styles (`styles/world.css`) arrive with the World chunk. With JavaScript off, or where the scene cannot load, the resume is the page and is readable at once.
2. The resume's first screen is its own first view (`ui/Resume.tsx`): a window-high band with the dusk sky as a CSS gradient, the name standing on the horizon in the scene's slab letters, and the title and summary on the dark ground at the foot. The build draws the letters into the page ahead of `#root`, outside React (`scripts/name-art.ts`), and the heading shows them by reference. The rest of the resume follows below. Before anything is painted, a short inline script in the head of `index.html` checks that the scene can load here (the address does not ask for the plain page, and a WebGL 2 context can be made). If so it puts the class `scene-loading` on the root element, which shows the loading mark over the foot of the window (`ui/Loader.tsx`): an ember that breathes, "Loading the 3D scene", and a line that fills as the stages of the start are reached (`state/stages.ts` counts them on the root element as `data-stage`, and CSS fills the line by `transform`, so it moves while the scene's code keeps the main thread busy). The mark fades in at 0.4 s, and a scene that is ready sooner opens with no mark. The resume stays readable under it. Where the visitor has asked the browser to save data, or the connection reports itself as 2G, the script sets `scene-offer` instead and asks for nothing: the mark is a button, "Load the 3D view, about 210 KB", and the scene is fetched when it is pressed. If the entry script fails to arrive, the same inline script takes the class off. It also asks for the scene's two chunks, so they download beside the entry script.
3. The entry script takes over that markup (`hydrateRoot`) and, unless the address has `?plain`, starts loading two more chunks at once: the interface over the scene (`ui/World.tsx`) and the scene (`scene/Scene.tsx`, with three.js).
4. The scene mounts in five short steps (`Parts` in `scene/Scene.tsx`), all before its first frame, so a slow processor is free between them for a scroll or a key press. When the scene has drawn its first frames it says so (`setSceneReady` in `state/visibility.ts`) and stops drawing: it is ready, unseen, behind the resume. The page then decides when it opens (`App.tsx`). A visitor who has not used the resume is told so on the mark ("Opening the 3D view", for 0.6 s) and the scene opens by itself. A visitor who has scrolled, selected text, pressed a key or moved focus into the resume (`state/engaged.ts`) keeps the resume: the mark says "The 3D view is ready" and carries an Open button, the first thing the Tab key reaches, and the scene opens when they press it. Opening (`openScene`) is a cross-fade of 0.6 s with both layers on the page (0.3 s of opacity under reduced motion; nothing moves in either); then the mark and the resume are removed from the page and the class comes off the root element. After the button, focus goes on to the dock.
5. A long wait is given words (`App.tsx`): at 4 s the mark adds that the resume on the page is complete, and at 10 s it offers "Keep waiting" or a link to the plain page. A start that fails, or reaches no new stage for 30 s while the page is in view, ends: the scene is dropped and the mark leaves one line saying the 3D view did not load.
6. The frame loop is stopped between the first frames and the opening, so a scene that waits for its reader costs nothing and nothing in it has moved on.
7. A link to a place opens with the camera already at that place's station. A link to home opens with the reveal (`core/reveal.ts`, `state/reveal.ts`; `docs/world.md`, "Camera"): the camera crests the rim, the name lights, and then the words come in.

## When the scene cannot draw

- **No WebGL, or a failure at start-up:** `SceneBoundary` catches it and tells the page, and the plain resume simply stays, with no link back to the 3D view.
- **The context is lost later** (a GPU reset, too many contexts): the scene stays mounted but hidden, its frame loop stops, and the plain resume shows. When the browser restores the context, the scene comes back where it was.
- **The page is hidden** (another tab, a minimized window): the frame loop stops, and nothing is drawn until the page shows again.

## Content modules

- `content/types.ts`: the shapes: `Profile`, `CareerStop`, `Milestone`, `SkillGroup`, `ProjectRepo`, `Project`.
- `content/resume.ts`: `PROFILE`, `CAREER` (seven stops, oldest first) and `SKILLS`, plus `formatMonth` and `formatRange`.
- `content/repositories.json`: the six repositories, chosen and ordered by hand; `npm run projects:refresh` updates their description, links, language and topics.
- `content/projects.ts`: `PROJECTS`: the list of repositories joined with a display title, tags, which model each wagon carries, and up to three screenshots from the project's README (path, size and description; the sizes come from `content/screenshots.json`, which `npm run screenshots` writes). An unknown repository gets the generic model.

## Core modules

- `route.ts`: the `Route` type and the link scheme. `parseRoute` and `formatRoute` convert between a route and a `location.hash`; `spaceRoute`, `parentRoute` and `stepRoute` are what the dock, Escape and the arrow keys do.
- `layout.ts`: where everything stands (`CAMP`, `wagonPlacement`, `stopPlacement` with the current role's stop straight behind the fire, `TELEGRAPH`, and the far scenery: `MESA_BANDS`, `GROUND_SIZE`, `FOG`, `LIGHTS`) and where the camera rests for each route (`stationFor`). A station frames a subject of a set width and height in the part of the window no panel covers (`panelInset`, `PANEL`), and the home view keeps the campfire above the dock (`dockInset`, `DOCK`), so the same things are in view on any screen shape. Its tests check every station at 16 window sizes, phone to ultrawide, so no camera stands in or looks through a camp prop.
- `rig.ts`: the camera's motion: springs that follow the current station, a cut on the first frame and under reduced motion, an upward arc over long moves, the start of the reveal low behind the station when the page opens at home (`crestRig`) and a set pace for its crest, and keeping pace with the rider and looking at him while he is on his way (`RIG_FOLLOW`).
- `look.ts`: look-around. A mouse drag turns where the camera looks by up to 12° sideways and 6° up or down, and a spring returns it on release. `lookTarget` applies the turn to the station's target, keeping its distance. A press that moves more than 6 px is a drag, not a click.
- `reveal.ts`: the reveal's timing as functions of the seconds since the scene appeared: where the crest starts and its pace, how lit each letter of the name is, how far the shafts have come up, the glow over each of the three places, and when the words are due. A time past the end gives the settled picture, which is what a visit without the reveal gets.
- `embers.ts`: the embers that rise from the fire, stepped in place in typed arrays so a frame allocates nothing.
- `flicker.ts`: the flicker of firelight, a brightness that wanders between 0.85 and 1.15 as a pure function of time.
- `gesture.ts`: turns wheel deltas and swipe distances into at most one step per gesture. After a step it stays locked until the input has been quiet for 350 ms, so a trackpad flick's inertia cannot step twice.
- `describe.ts`: `describeRoute`, the sentence the status line announces ("Career: Software Engineer at Extra Space Storage, stop 6 of 7"), and `SPACE_LABELS`, the dock's names for the spaces.
- `figure.ts`, `gait.ts`, `config.ts`: the figure shared with solar and elemental: its shape as numbers, its walk cycle and breathing, and its tuned values, copied unchanged and pinned by tests. `config.ts` adds this world's scale for it.
- `stages.ts`: what the figure has gained by each of the seven stages (the kit only grows) and how tall he stands.
- `ambient.ts`: ambient life as data and functions of time: the field of dust motes, the smoke's shape, and when and where a shooting star crosses; and what is seen from the rim: the flock of birds (its shape, its path and when it crosses), the dust off the rim, and the tall smoke column.
- `guide.ts`: the cactus guide's manner: its sway, the wave on arriving home, and which way it faces for a hovered dock item.
- `horse.ts`: the horse's small motions: an idle head dip, a swaying tail, legs stepping in diagonal pairs.
- `trail.ts`: the rider's trail: the one fixed line from the street past the fire to the telegraph office, the three marks on it, where he stands on foot, and which mark a route sends him to. No horse in Projects (`horseShown`).
- `journey.ts`: a ride along the trail: how long it takes for its distance, where he is at each moment, mounting and getting down, turning, a new choice part-way, and the jump for a trip too long to show.
- `walk.ts`: the street figure's walk: toward the current stop at a capped pace, facing the way he goes, stopping exactly on the mark.
- `signs.ts`: fitting a label to a board: where to break it into two lines and how large the lettering can be, from an estimate of text width.
- `mesa.ts`: the far mesas: a seeded outline of flat tops and stepped sides, and its triangles for the scene.
- `sky.ts`: the dusk sky as data: the gradient's stops, the sun's glow, and a seeded field of stars (the same sky every time).
- `palette.ts`: every color, with `contrast` to test text against WCAG AA, and `SCRIM_ALPHA`, how opaque the dark backdrop behind text over the scene must be for that text to pass over the brightest thing behind it.
- `repos.ts`: the GraphQL request for the listed repositories by name (`reposRequest`) and `parseRepos`, which validates the answer and keeps the list's order.
- `csp.ts`: `contentSecurityPolicy`, the page's Content Security Policy from the hashes of its inline script and style attributes; the build writes it into `index.html` (ADR 8).
- `person.ts`: `personLd`, the schema.org `Person` built from `PROFILE` and the current role, and `scriptJson`, which makes JSON safe inside a `<script>`. The build writes it into `index.html` (ADR 7).
- `damp.ts`: frame-rate independent smoothing and a critically damped spring.
- `quality.ts`: the adaptive resolution governor. `frame-stats.ts`: rolling frame-time statistics for the performance overlay.

`damp.ts`, `quality.ts` and `frame-stats.ts` are shared with solar and elemental.

## State modules

- `route.ts`: mirrors the address. `currentRoute`, `subscribeRoute` and `go`, which sets the hash and so adds a history entry.
- `known.ts`: the stops and projects that exist (`KNOWN`). Career stops are in the order they happened, as in the content and on the street, which is what stepping, the status line and the panel's count follow (the current role is "Stop 7 of 7"); `stopIndex` gives a stop's place in that order. `entryRoute` is where a section opens: Career at the current role, the last stop (ADR 9).
- `motion.ts`: the reduced-motion setting.
- `traveler.ts`: what the rider and the street figure tell each other (who is on show, and how the street was reached), and the ride in progress for the camera to follow.
- `hover.ts`: which dock item the pointer or keyboard focus is on, read by the cactus each frame.
- `waypoints.ts`: which place in the valley the pointer is on, and the elements of the three names, which the scene moves each frame, kept off home's title and facts (`labelClearOf` in `core/layout.ts`).
- `input.ts`: whether the last input was the keyboard, so a panel opened from it takes focus.
- `visibility.ts`: whether the page is hidden, whether the WebGL context is lost, whether the scene has drawn its first frames (`ready`) and whether it has been opened (`drawn`).
- `engaged.ts`: whether the visitor has started to use the resume while the scene loads (a scroll, a selection, a key, focus inside the resume). Once true it stays true; the scene opens by itself only while it is false.
- `stages.ts`: the moments of the scene's start, each marked once for the load measurements (`performance.mark('trail:<stage>')`): the page's script has run, the scene's code has arrived, the renderer exists, the scene has mounted, its shaders have compiled, the reveal has begun. It also counts them on the root element for the loading mark's line, and says when the latest was reached, which is how a stalled start is found.
- `reveal.ts`: the reveal's clock: it starts when the scene is opened on a first visit to home, and is ended by any input from then on, by leaving home, or by its own length. The scene reads its seconds each frame; the dock, the lower third, the corner links and the hint subscribe to the one moment the words come in.
- Home is the overlook, a view from a rim of rock south of the camp (`OVERLOOK`, `NAME` and `overlookStation` in `core/layout.ts`; the rim is drawn by `scene/Overlook.tsx`, and the rider on it is `scene/Rider.tsx`, at the trail's `overlook` mark). The name stands on the horizon, built by `scene/NameMonument.tsx` from a slab face kept as outline data in `core/glyphs.ts` (convex pieces on a grid one unit tall, with widths, tracking and kerning; no font file) and set by `nameFit` and `nameLetters`. The letters are rock that holds the sunset (gold at the foot, rose above it, dusk at the head, with a lit edge round each face). They take most of the land's haze from the camp, so they stand as a pale landmark on the horizon of every view, and less of it from the rim, where their color carries; out there, light also spills round their edges and shafts of it come through the gaps between them.

## Scene modules

Every object is built in code from simple shapes; nothing is downloaded.

- `Scene.tsx`: the canvas, the renderer's color settings (sRGB, no tone mapping), and the watch on the WebGL context. Its parts mount in five steps, each a task of its own (`Parts`), so building the scene never holds the page for long; the frame loop starts when the last has mounted, and stops while the page is hidden or the context is lost.
- `CameraRig.tsx`: moves the camera to the current route's station each frame (`core/rig.ts`) and applies look-around (`core/look.ts`).
- `Campfire.tsx`: the stones, logs, flames, halo and embers at the center of the camp (`core/embers.ts`, `core/flicker.ts`). Clicking it goes home.
- `build.ts`: how objects are made. An object is a list of parts (boxes, cylinders, cones, prisms, each with a place and a palette color); `merge` bakes the list into one geometry with a color per vertex, so a whole building is one draw call. It also holds the three shared materials: lit, glowing and dark.
- `Street.tsx`: main street. One building per career stop, from `structures/` (`schoolhouse.ts`, `tent.ts`, `shack.ts`, `storefront.ts`, `headquarters.ts`, with the shared door, window, boardwalk and name board in `parts.ts`). `structures/Structure.tsx` draws one: body, glass (glowing when its stop has been reached), the name on its board, and an unseen box that opens the stop when clicked.
- `Figure.tsx`: the figure, copied from solar. Here its materials come from its parent (`figureMaterials.ts`), so the figure and what it wears fade as one, and it has places to hang a kit.
- `FigureKit.tsx`: what the figure wears: book, hat, satchel, vest, rope, boots and lantern, as one merged shape per stage that is swapped as he passes a stop (`core/stages.ts`). `Halo.tsx` is the glow round a lantern.
- `Walker.tsx`: the figure on the street. He is shown only in the career space, stands at the current stop and walks to the next (`core/walk.ts`), wearing the kit of the stop he is nearest. He and the rider are one man and are never drawn together: they change over at the junction in front of the current role (`state/traveler.ts`).
- `Rider.tsx`: today's rider, the one figure off the street: he rides the trail between the fire, the street and the telegraph office (`core/trail.ts`, `core/journey.ts`), gets down at the fire and at the office, and stays by the fire in Projects, where the horse is not drawn.
- `Horse.tsx`: the horse, built from tapered cylinders and faceted balls in seven draw calls. `Rider` and `Walker` each draw it with their figure: ridden, led on the reins, or standing by. `BlobShadow.tsx` is the dark oval under it.
- `Mileposts.tsx`: a short post and board for each milestone in front of its stop; those of the current stop light up. `Street.tsx` also stands the eight team lanterns by the last stop.
- `WagonCircle.tsx` and `Wagon.tsx`: the six covered wagons round the fire, one per project (`wagonModel.ts` holds the shape). A wagon with a project has a lit lantern, the project's title on its board, its model on the bed, and opens the project when clicked.
- `dioramas/`: the model each wagon carries: `Solar`, `Elemental`, `BubbleBox`, `Soundscape`, `Stellar`, `Fore`, and `Generic` (a lettered crate) for any other repository; `Diorama.tsx` picks one by the project's `diorama`. Each is two to four draw calls, moves gently by the scene's clock (`time.ts`) and holds still under reduced motion.
- `Telegraph.tsx`: the telegraph office (`telegraphModel.ts`): a gabled office with a porch and "Contact" on its board, three poles with sagging wires leading away, and the hitching post in front of the horse. Clicking the office opens contact.
- `Signpost.tsx`: the signpost by the fire (`signpostModel.ts`): three arms that point at main street, the wagon circle and the telegraph office (`signpostYaw` in `core/layout.ts`), each opening its space when clicked.
- `Ambient.tsx`: ambient life (`core/ambient.ts`). Three draw calls in every view: dust motes in the firelight and a wisp of smoke over the fire (both moved on the GPU from the time), and a rare shooting star over the town. Three more only for a camera outside the camp (`afar` in `core/layout.ts`): the flock of birds (one mesh, placed by direction from the viewer), the dust off the rim (points) and the smoke column (the wisp's ribbon with other numbers).
- `RevealGlow.tsx`: the reveal's last beat: a glow that swells once over the street, the camp and the telegraph office (`core/reveal.ts`). Nothing is drawn before or after. The letters' lighting is in `NameMonument.tsx`: each letter's corners carry its place in reading order, and one number from the reveal's clock lights them in turn in the vertex shader.
- `Waypoints.tsx`: the valley as the menu, mounted only at home: three unseen boxes (`waypoints` in `core/layout.ts`) that open Career, Projects and Contact, a glow over the place under the pointer or under its dock item, and each frame the place on screen of each name, written to `state/waypoints.ts`. `clickable.ts` (`opens`) tells it when the pointer comes and goes.
- `Cactus.tsx`: the cactus guide (`cactusModel.ts`): it sways, waves when the visitor arrives home, and turns toward the place whose dock item is hovered or focused (`core/guide.ts`, `state/hover.ts`).
- `Near.tsx`: a group drawn only while the camera is near it (`DETAIL` and `detailShown` in `core/layout.ts`): names on boards, the signpost's lettering and each stop's mileposts within 70 m, the models on the wagons and the mileposts' lettering within 55 m. From the rim none of it is drawn, which keeps the widest view to about 85 draw calls, and a camera crossing the basin never draws everything at once.
- `clickable.ts`: `opens(route)`, the props that make an object open a place: the click (unless the press moved more than 6 px) and the pointer cursor.
- `signTexture.ts` and `SignText.tsx`: lettering for boards. The text is drawn once to a canvas, fitted by `core/signs.ts`, and shared as a texture by every board with the same text; the texture is disposed when the last board using it goes.
- `Sky.tsx`: the sky sphere and the stars, each one draw call with a small shader, centered on the camera every frame (`core/sky.ts`).
- `Lights.tsx`: the three lights: the flickering fire, the afterglow of the sunset and the dim light of the sky.
- `Terrain.tsx`: the ground plane, the mesa bands as one unlit mesh (`core/mesa.ts`), and the scene's haze.
- `QualityGovernor.tsx`: lowers the pixel ratio when frames run slow (`?quality=off` pins it).
- `PerfProbe.tsx`: feeds the `?perf` overlay: draw calls, triangles, mean and p95 frame time, pixel ratio, and a frame count in `data-frames`.
- `threeCatalog.ts`: the three.js classes the scene uses, registered with React Three Fiber one by one so the rest of three.js is left out of the build.

## Interface modules

- `Resume.tsx`: the plain resume (its first view with the name, then profile, career, skills and contact; the projects are shown only in the scene): the page's first render, the page itself at `?plain` and wherever the scene cannot draw, and what prints. Its "Print or save as PDF" button is the downloadable resume.
- `Loader.tsx`: the loading mark, shown over the resume while the scene loads and only where it can, with the words for each phase of the hand-over and the Open button for a visitor who is reading (see "How the page loads").
- `SceneBoundary.tsx`: catches a scene that cannot start and tells the page (see "When the scene cannot draw").
- `World.tsx`: the scene and everything over it, as one lazily loaded chunk.
- `Dock.tsx`: four links to the spaces, always on screen, each showing its number key; the current one is marked.
- `KeyCap.tsx`: the small key shown beside a control's label (`1`, `←`, `Esc`), hidden from assistive technology (the control names its key with `aria-keyshortcuts`) and on touch-only screens.
- `useKeys.ts`: the keyboard controls: `1`–`4`, the arrows or `A` / `D`, `Esc` and `H`.
- `useGestures.ts`: wheel, trackpad and swipe stepping. It counts only input that lands on the 3D view. At home a step forward opens Career at the current role.
- `WaypointLabels.tsx`: the three names pinned to the places in the valley at home. The scene moves the elements directly through `state/waypoints.ts`; nothing re-renders. Hidden from assistive technology: the dock has the links.
- `StatusLine.tsx`: a visually hidden line that announces each move to a screen reader.
- `Panel.tsx`: the shell of a panel: a side panel on a wide window, a sheet above the dock on a narrow one, sized from `panelInset` in `core/layout.ts` so it covers what the camera left free. Previous, Next and Close are links to routes, each showing its key (`←`, `→`, `Esc`). Opened from the keyboard it takes focus on its heading (`state/input.ts` knows the last kind of input); closing hands focus to the dock. Only its body scrolls, so the arrow keys keep stepping.
- `StopPanel.tsx`: the panel's content for a career stop.
- `ProjectPanel.tsx`: the panel's content for a project: title, description, screenshots, tags, and links to the repository and the live page.
- `Screenshots.tsx`: a project's screenshots as a strip that scrolls sideways; each is a link to the full picture. The files are in `public/screenshots/` and load only while a panel that shows them is open (ADR 6).
- `AboutPanel.tsx`: the About button, top right, and the dialog it opens for other engineers: the stack, how the scene is made, what the page does not do (`about.ts` holds the text). A native modal dialog: it holds focus and the keyboard, and Escape closes it.
- `KeyHelp.tsx`: the Keys button and the key list it opens, which `?` opens too (`keys.ts` holds the list). `Hint.tsx`: one line above the dock on a first visit at home, gone at the first move.
- `ContactCard.tsx`: the contact card at `#/contact`: the name, the title and the GitHub and LinkedIn links as two large buttons. It is as tall as its content, so everything on it is in view at once at any window size; it stands where a panel would (`panelInset`), and its links come before Close in the Tab order. `focus.ts` holds the hand-off of focus to the dock that it shares with `Panel.tsx`; the hand-off waits a frame and then moves focus only if focus has been lost, so a late one never pulls focus from a panel that has opened since.
- `ProjectList.tsx`: the legend of the projects overview: one link per wagon.
- `Timeline.tsx`: the legend of the career overview: the seven stops as links with their years, role and organization, in a strip above the dock that scrolls sideways on a narrow window.
- `useChunk.ts`: a component from a lazily loaded chunk, shown the moment the chunk arrives. Used for the scene's two chunks in place of `lazy` and `Suspense`, which delay showing a part that arrives soon after its placeholder; a chunk that fails to load is thrown to `SceneBoundary`.
- `useWindowSize.ts`: the window's size, kept current.
- `TitleBlock.tsx`: the page's heading, for screen readers, since the scene shows the name. At home it also draws the lower third over the scene: the title, the place and the headline facts, without a box. The summary is in the current role's panel (`StopPanel.tsx`).

## Testing

- `npm run perf` measures load times, frame work and draw calls on the GPU (`e2e/perf/perf.spec.ts`, `playwright.perf.config.ts`); `docs/performance.md` has the results.
- `npm run test:pages` builds with `--base /trail/` and runs `e2e/pages/` against it (`playwright.pages.config.ts`, port 4179): no request leaves the base or fails while the scene loads, each space and a project's screenshots open, and the plain page and icon load (ADR 7). The main e2e config leaves `e2e/pages` and `e2e/perf` out.
- `npm run size:check` builds the app and holds the gzipped JavaScript under its ceilings (`scripts/size-check.mjs`, copied from solar); it also prints where the bytes go, by package.
- Unit tests (`*.test.ts` next to the code) cover `src/core` and `src/content`. The content tests check the data itself: ids are link-safe and unique, stops are in date order, no stop steps backward.
- `scripts/share-meta.test.ts` checks the link-preview tags in `index.html`: their URLs are `package.json`'s `homepage`, the title matches `PROFILE`, and `public/social-card.jpg` is at the size the tags state and under 300 KB. `npm run shots` (`playwright.shots.config.ts`, `e2e/shots/`) retakes the card from the production build on the GPU; it is run by hand after a visible change at home.
- `scripts/screenshots.test.ts` checks that every screenshot the content lists is on disk, at the size the content says, and under its weight limit; and that the copying script fits a picture inside its limits, writes one only when its source has changed and records every size.
- `scripts/three-catalog.test.ts` checks that every three.js class the scene uses is in the list the production build keeps.
- `scripts/three-shaders.test.ts` checks the build's trim of three's shader library (`scripts/three-shaders.ts`): the kept materials are whole, the dropped ones are gone, every chunk the scene's own shaders include is kept, and the scene's source uses none of the features whose shader text was removed.
- `scripts/e2e-pick.test.ts` checks how `npm run test:changed` maps changed paths to browser specs, and that every spec its rules name exists.
- `scripts/glsl-strip.test.ts` checks the build's stripping of shader text (`scripts/glsl-strip.ts`: comments, indentation and blank lines go from every template tagged `/* glsl */` in `src`; the dev server keeps the source as written).
- Browser tests (`npm run test:e2e`) build the app, serve it with `vite preview` and run in three Playwright projects: `chromium` (desktop Chrome), `webkit` (desktop Safari) and `phone` (an iPhone-sized window in WebKit, with touch). Tests of desktop input (the mouse wheel, a trackpad flick, dragging to look, the Tab order and the Keys button, which a touch screen does not show) are tagged `@desktop` and left out of `phone`. `e2e/keyboard.ts`'s `tab` presses Option+Tab in WebKit, where Tab alone skips links. The base-path, perf and shots configs run in Chromium only.
  - `e2e/smoke.spec.ts`: the plain resume and its sections (career, skills, contact) load, the scene starts without errors, and a link in another spelling is rewritten to its canonical form.
  - `e2e/keys.spec.ts`: the keyboard controls, the dock, the keys shown on the dock and the panel, and the links between the scene and the plain resume.
  - `e2e/gestures.spec.ts`: a trackpad flick steps once, the wheel does nothing over the dock or at home, and a drag starting on a wagon turns the view without opening it.
  - `e2e/lifecycle.spec.ts`: losing and restoring the WebGL context (the plain resume stands in meanwhile), and a hidden page drawing no frames.
  - `e2e/panel.spec.ts`: a stop's panel: its content, Next, Previous and Close, the ends of the street, focus when opened from the keyboard, and its place on a phone and on a wide window; and the career overview's legend; every project's panel against the content, the circle of projects, the projects list, the contact card, the About dialog, the key list and the first-visit hint.
  - `e2e/nojs.spec.ts`: with JavaScript off the built page is the whole resume, styled; with it on, the page takes over the built markup without a hydration warning.
  - `e2e/a11y.spec.ts`: every route by the keys alone; Tab order and a visible focus ring on every control; focus kept by a new panel when a late hand-off to the dock arrives (frames slowed on purpose); reduced motion (the camera cuts and nothing moves); text over the scene at WCAG AA in every kind of view (`e2e/contrast.ts` measures it against the scene's own pixels); headings and landmarks.
  - `e2e/phone.spec.ts`: at 375 × 812 with touch: nothing overlaps, targets are at least 44 px, panels are sheets above the dock, legends scroll inside themselves, and a swipe steps along the street.
  - `e2e/fallback.spec.ts`: without WebGL the plain resume stays, with no dock, panel or link back to the scene.
  - `e2e/print.spec.ts`: print gives the resume in black on white with readable contact links, no projects section and no controls, from the plain page and from the scene; the print button asks the browser to print.
  - `e2e/screenshots.spec.ts`: no screenshot is requested outside a project's panel; a panel shows its project's screenshots, loaded, sized and described; the strip works from the keyboard and on a phone.
  - `e2e/contact.spec.ts`: at seven window sizes, both contact links are wholly in view when the card opens, inside the card, clear of the dock, and nothing scrolls; the links' names, safety and Tab order; focus from the keyboard; contrast; print.
  - `e2e/loading.spec.ts`: the loading mark shows over the resume while the scene loads (with the scene's chunk held back), and the resume is whole and readable under it, with the name as the one heading in the scene's letters; the line fills by real steps, and mark and resume are gone once the scene has drawn; the mark never shows without JavaScript, without WebGL or on the plain page, and goes if the entry script does not arrive; a print is the resume with the name as text; the mark holds still under reduced motion; the name fits a narrow phone; the page does not shift because of it.
  - `e2e/journey.spec.ts`: the rider's path: the address, panel and status change at once, before he arrives; quick choices one after another end at the last; only one figure is ever drawn (by draw calls); no horse in Projects; no ride under reduced motion.
  - `e2e/reveal.spec.ts`: the reveal: at home the words wait and then come in; a key or a press ends it at once, and a section chosen during it opens; no reveal on a link to another place, on coming back home, or under reduced motion (the picture holds still from the first frame).
  - `e2e/waypoints.spec.ts`: the valley as the menu: the names at home and none elsewhere, a press on the street and on the camp, the name lit by the pointer and by the dock, and no pointer hand left behind.
  - `e2e/tour.spec.ts`: every route (home, both overviews, all seven stops, all six projects, contact). It waits for the status line to name the place, and fails on a console error, a failed request or a canvas of one flat color.
