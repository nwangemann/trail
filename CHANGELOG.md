# Changelog

## 0.8.1 — 2026-12-22

- On a device that draws the 3D scene very slowly, the page could stay on "Loading the 3D scene" while the scene was already drawing behind it. The scene now opens after its first frames.
- On a short phone screen the name Projects in the valley no longer lies on the title line: it stands just above it.

## 0.8.0 — 2026-12-22

- The plain resume has a first view of its own: the overlook as a still picture, with the name on the horizon in the scene's letters and the title and summary on the ground below. Under it the resume is set as a page, with the facts as tiles and dates in their own column. Print is unchanged.
- The resume stays on screen and readable while the 3D scene loads, under the loading mark; before, a sky with the name stood in its place.
- The 3D scene no longer takes the page from a visitor who is reading. If the resume has been scrolled, selected from or reached with the keyboard when the scene is ready, the scene waits behind it and the mark offers an Open button. An untouched page is told the scene is about to open, and then it opens. The opening shot at home starts when the scene is opened.
- The loading mark says more on a long wait: its line fills by the real stages of the start, at 4 s it adds that the resume on the page is complete, and at 10 s it offers to keep waiting or to stay on the plain page. A scene that fails to load, or stops for 30 s, leaves one line saying so. A scene that is ready within 0.4 s shows no mark.
- A visitor whose browser asks to save data, or reports a 2G connection, is offered the 3D view with its size (about 210 KB); nothing of it is fetched until they ask.
- The 3D scene's code is 19 kB smaller (285 kB gzipped in all, from 304): the build leaves out the shader text of three.js materials and features the scene never uses. The picture is unchanged.
- The page answers sooner while the 3D scene is built on a slow processor: the scene is put together in five short steps in place of one long one (the longest stop is 0.14 s, from 0.23, on a processor slowed four times).
- The resume and the scene cross-fade over 0.6 s; under reduced motion, a 0.3 s fade in place of a cut.
- The page paints sooner: its stylesheet is part of the page, so the first paint needs the HTML alone (about 0.2 s on a slow connection, from 0.37 s), and the 3D scene's code is asked for before that paint, not after it.
- On a repeat visit the 3D scene appears about 0.3 s sooner (0.67 s on a slow connection, from 0.96 s): its code is shown the moment it arrives.
- Frame cost is measured with the GPU's own timer. The earlier figure of about 4 ms missed the GPU's part: a frame costs about 5 ms or less in the camp and the town, and up to about 9 ms on the opening view. The scene itself costs what it did. The budget is 10 ms, from 8, now that it covers the GPU.
- `npm run perf` also holds the scene's first frame on a slow connection to 2.5 s, and the longest stop of the page on a slow processor to 0.2 s.
- `npm run screenshots` runs on Linux as well as macOS, takes the folder that holds the projects' repositories as an argument, writes a picture only when its source has changed, and records the pictures' sizes itself (`src/content/screenshots.json`).
- The refresh-projects workflow also refreshes the screenshots, from the projects' own repositories, and commits a picture only when its source has changed.

## 0.7.1 — 2026-12-21

- soundscape is one of the six projects, in the first wagon: a sound wave of glowing bars over a small stage, and its panel shows the picture from its README. It replaces an earlier project, whose model and screenshots are gone.
- The name on each wagon's board stands clear of the wheels; longer names were partly hidden.
- The resume text uses American spelling and DevMountain's own name, and the student stop shows its start date alone.
- The six projects are described as selected projects, in the page's description and the README; the list no longer follows the GitHub profile's pins. `npm run projects:refresh` (before, `npm run pinned`) and the `refresh-projects` workflow update the facts about the listed projects and never change which are listed.

## 0.7.0 — 2026-12-17

- The names in the valley (Career, Projects, Contact) can be clicked or tapped themselves: the pointer on a name shows a hand and lights it and its place, and a press opens that section.
- The rider wears his neckerchief only on the rim, where he is seen from behind; it fades out as he rides off and back in as he arrives. Down in the basin and on the street, where he faces the visitor, it no longer covers his eyes.

## 0.6.0 — 2026-12-17

- A new home: the overlook. The page opens on a rim of rock above the basin, where the rider sits his horse and looks out over the camp and the town to the name, which stands on the horizon in letters of rock against the setting sun (ADR 10). The letters are part of the land, so every other view has them in the distance.
- The land has depth: mesas with tops, side ranges, lone buttes and a river, and haze that stands further off for a distant camera.
- Out on the rim it is golden hour (a sun on the horizon, lit clouds); the sun goes down as the camera comes in to the camp.
- Home's words are a lower third (title, place and the headline facts) in place of the title block, small and without a box, at the foot of the window where the rim rock is dark; the name is in the scene and in the page's heading. The summary now opens the current role's panel.
- Seen close on the rim: the horse has reins, a mane, taller ears and a fuller tail that sways; the rider wears a neckerchief whose tail stirs; the rim has a lit top, ledges down its flank and blocks of rock.
- Choosing a section from home is a descent: the camera comes down off the rim and across the basin in about three seconds, the sun setting on the way, and goes back up the same way. A new choice part-way turns it.
- Coming into Projects, the horse stays until the rider has got down by the fire; before, it vanished at once and left him riding on nothing.
- An opening shot at home: the camera starts on the sky behind the rim and crests it, the name's letters light one after another, then the words come in and a glow passes over the street, the camp and the telegraph office. It plays once, any input ends it, and reduced motion skips it.
- Small detail (names on boards, the models on the wagons, mileposts) is drawn only for a camera near it, so the view from the rim, which holds the whole world, draws about 85 things in place of about 130.
- The valley is the menu: from home the street, the camp and the telegraph office each open their section, with a name pinned beside each and a glow under the pointer (and when its item in the dock is pointed at). Scrolling down at home, or swiping up, opens Career at the current role. The first-visit hint says so.
- Life seen from the rim: a flock of birds crosses the sky above the sun, dust lifts off the rim rock and drifts past the rider, and the camp's smoke stands as a tall column over the basin. All three are drawn only from outside the camp and hold still under reduced motion.
- Measured again with the new home (`docs/performance.md`): a frame still costs about 4 ms or less, the busiest moment is the descent to the current role at 147 draw calls, and the opening's slowest frame is about 13 ms.
- While the scene loads, the page shows a dusk sky with the name in the scene's letters, in place of the resume document, so the scene fades up out of a sky like its own. A "Plain resume" link is on it. Without JavaScript or WebGL, and at `?plain`, the resume is the page as before (ADR 5, amended).
- The rider goes between the rim and the camp out of sight: he turns back from the edge and fades, and rides in on the last few meters from the south gap.

## 0.5.2 — 2026-12-01

- Closing a panel hands focus to the dock a frame later only if nothing else has taken it by then. On a slow renderer that frame could come after the next panel had opened, pull focus away from it, or send a quick Enter to the dock instead.

## 0.5.1 — 2026-12-01

- Shaders compile ahead only where the browser can compile them in parallel; elsewhere (WebKit on a software renderer, as in CI) they compile when first drawn, as before 0.5.0, so the first frame is never held back.
- Every control shows its key beside its label: `1` to `4` on the dock, `←` `→` on Previous and Next, `Esc` on Close and `?` on Keys. Each control also names its key for assistive technology, and the caps are hidden on touch-only screens. The first-visit hint names the number keys.
- The key list and the design say Previous goes back in time, as it has since 0.5.0.

## 0.5.0 — 2026-12-01

- The plain resume, the no-script page and the print hold the profile, career, skills and contact; the pinned projects are shown only in the scene.
- Career stops are counted in the order they happened: the first role is "Stop 1 of 7" and the current role "Stop 7 of 7". Career still opens at the current role, and Previous (or `←`) steps back in time, one building to the left (ADR 9).
- Every visible material compiles as soon as the scene mounts, so no frame stalls when a part of the camp first comes into view: the slowest frame of the arrival drops from about 49 ms to about 24 ms.
- The page no longer carries Vite's modulepreload polyfill; every browser that can draw the scene supports module preloading.

## 0.4.0 — 2026-11-28

- The browser tests run in WebKit (Safari's engine) and on an iPhone-sized touch screen as well as Chromium, each as its own CI job. The page no longer adds a second preload link for a script the app has already asked for (seen in Safari and on slow machines), and the contact card on a phone is centered without a transform, so it lines up with the window to the pixel.

## 0.3.0 — 2026-11-28

- A Content Security Policy: the page loads only from its own origin and runs only the inline code the build wrote, named by hash (ADR 8). The browser tests fail on any violation.

## 0.2.0 — 2026-11-28

- Shared links unfurl with a card, a title and a sentence (Open Graph and Twitter tags, `public/social-card.jpg`, retaken by `npm run shots`). The page carries a schema.org `Person` as JSON-LD, built from the resume content at build time.

## 0.1.0 — 2026-11-28

The first release.

### Foundation

- Project scaffold: Vite, React, strict TypeScript, oxlint, Prettier, Vitest, Playwright, commit hooks and docs.
- Resume content as typed data (`src/content`), shown as a plain HTML page.
- Pinned repositories fetched by `npm run pinned` into `src/content/pinned.json`.
- The About dialog links to the source on GitHub, the architecture and the decisions.
- Releases deploy to GitHub Pages when a `v*` tag is pushed (ADR 7); `npm run test:pages` checks the build under the repository's path, in CI too.
- A `refresh-pinned` workflow, started by hand, that refreshes the pinned list and commits and deploys it when it changed.

### World shell

- A gray-box world (one box per object) with a guided camera that follows the address. Stations frame each subject for any screen shape and keep it clear of the panel area; long moves arc over the camp.
- The dock (Home, Career, Projects, Contact), keyboard controls (`1`–`4`, arrows or `A` / `D`, `Esc`, `H`) and a status line for screen readers.
- Clicking a wagon, building or the telegraph office opens it; the wheel, a trackpad flick or a swipe steps through stops and projects, one step per gesture.
- Dragging with the mouse looks around a little and eases back on release.
- `?plain` shows the plain resume, which links back to the 3D view and to its own sections; a device without WebGL gets it automatically.
- The scene stops drawing while its tab is hidden. If the browser takes the WebGL context away, the plain resume stands in until the context comes back.
- Adaptive resolution (`?quality=off` pins it) and a `?perf` overlay with draw calls and frame times.
- Browser tests for the keys, gestures, lifecycle, and a tour of every route. The tour found project views where the camera stood inside a camp prop, so the cactus, signpost and figure moved to places no camera reaches, guarded by a unit test across window sizes.

### The look

- The dusk sky: a gradient from a warm horizon to deep blue, the glow of the sun just set behind the town, and stars that come out higher up and twinkle slowly (still under reduced motion).
- Mesas on the horizon: three bands of flat-topped silhouettes that pale with distance, with a gap behind the town for the sun's glow, and haze that fades the far ground into the dusk.
- Lighting: a flickering fire that lights the camp, a low afterglow that gives the buildings form, and a dim violet light from the sky. No tone mapping, so lit colors match the palette.
- The campfire: stones, crossed logs, three flames that move with the light, a halo and rising embers. Clicking it goes home.
- The home view keeps the whole campfire above the dock on every screen size.
- The second headline fact reads "Dev Lead for a team of developers".
- The home title block: name, title, summary and headline facts over the scene, placed clear of the fire on wide, portrait and short windows, on a backdrop tested for contrast.

### Career

- Main street: a schoolhouse with a bell, a canvas tent, a lean-to shack, a storefront with a false front, and a headquarters that gains a story at each of its three stops. Each is one merged shape with a color per vertex, carries its organization's name on a board, and lights its windows once its stop has been reached.
- The figure from solar and elemental walks main street: he stands at the current stop, walks to the next when it changes while the camera travels with him, and fades out outside the career space.
- He gains something at every stop: a book, a hat, a satchel, a vest and rope, a wider hat and boots, and at the last stop a lit lantern; he also stands a little taller each time.
- The same figure, as he is today, stands by the campfire warming his hands in every space but career.
- The horse: hitched by the telegraph office, led along the street at the sixth stop and ridden at the seventh.
- Mileposts for every milestone, lit at the current stop, and eight lanterns along the street at the last stop, one for each engineer on the team.
- The stop panel: role, organization, dates, what changed at that stop, highlights, milestones and skills, with Previous, Next and Close. A side panel on a wide window and a sheet above the dock on a phone; it takes focus when opened from the keyboard.
- The street is shifted so the current role's building stands straight behind the campfire in the home view; earlier stops run off to the left. On a narrow window the career overview keeps the recent end of the street.
- Career opens at the current role, and stepping onward goes back in time. The stops are counted and listed in that order (the current role is "Stop 1 of 7"); the street itself still runs oldest to newest, left to right. Close or Escape shows the whole street.
- The career overview has a legend: all seven stops with their years, as links. It is one line shorter on a phone held sideways, so it does not cover the street.
- A stop's view now starts at the ground in front of the building, clear of the dock, instead of centering on the building's middle.

### Projects

- A small moving model on each wagon: a globe with a river and a falling drop, a row of element tiles, a sun with planets, a constellation, a glass box of bubbles, a green with a flag; any other repository gets a lettered crate.
- The project panel (title, description, tags, repository and live page links) and a list of the six projects at the overview.
- Six covered wagons round the fire, each open toward it, with a lantern and the project's title on a board. Clicking one opens its project.

### Contact

- The contact card is reworked: a compact card with the two links as large buttons, both in view at once at every window size with nothing to scroll. Before, the LinkedIn link could sit below the fold of the sheet.
- The telegraph office stands east of the camp, behind the cameras that look at the career stops: in its first place its roof hid a stop on a phone and its wires crossed the last stop. A layout test keeps it clear.
- The telegraph office, with its poles and wires and the hitching post, and the contact card with the GitHub and LinkedIn links.

### Camp

- Ambient life: dust motes in the firelight, a wisp of smoke over the fire and a rare shooting star, in three draw calls.
- An arrival: opening the page at home, the camera settles in from behind and above the camp.
- The signpost by the fire: three arms pointing to Career, Projects and Contact, each clickable.
- The cactus guide: a saguaro with a face and a neckerchief that sways, waves when you arrive home, and turns toward whichever section you point at in the dock.

### Interface

- The About and plain resume links stand on a darker backdrop, so they pass contrast over the brightest sky.
- A key list (`?` or the Keys button) and a one-line hint at home on a first visit.
- While the resume fades out under the scene it can no longer take focus.
- Closing a panel now hands focus to the dock's link for the section you land in (it could land on the one you left).
- An About dialog for other engineers: the stack, how the scene is made, and that the page has no downloads after load and no trackers.

### Loading

- The plain resume is built into the HTML: it shows before any script runs, and the page is the whole resume with JavaScript off (ADR 5).
- A size check in `npm run check` holds the gzipped JavaScript under 75 kB before the resume is interactive and 290 kB in all.
- A loading mark shows while the scene loads: a breathing ember, "Loading the 3D scene" and a line that fills by real steps, at the foot of the window where the dock will appear. It shows only where the scene can load (never without JavaScript, without WebGL or on the plain page) and fades out with the resume.
- The scene loads over the resume and they cross-fade when the scene has drawn its first frames. No spinner.

### Performance

- Measured (`npm run perf`, `docs/performance.md`): the resume paints in 0.1 s and the scene draws in 0.4 s on a fast connection; a frame costs under 4 ms at the 95th percentile in every view and move; the busiest moment is 115 draw calls.
- Fewer draw calls: the campfire's stones and logs are one shape, the wagons share one shadow mesh, and milepost lettering and lantern glows are drawn only on the street.
- The page asks for the scene's chunks itself, one frame after the first paint, so they download beside the entry script instead of after it.
- The stylesheet is split: the first paint waits only for the resume's and the loading mark's styles (4 kB); the scene interface's styles arrive with its chunk.
- The total-JavaScript ceiling is 293 kB, just above today's 291 kB.

### Tests

- Browser tests for accessibility (keyboard-only tour, focus order and rings, reduced motion, text contrast over the scene), for a phone-sized touch screen, and for a browser without WebGL.

### Print

- Printing gives the plain resume in black on white, with link addresses and no scene or controls, from the plain page or from the scene. "Print or save as PDF" on the plain resume is the downloadable resume.

### Docs

- README with screenshots; the world, architecture, performance and standards documents brought up to the finished scene.

### Project screenshots

- A project's panel shows up to three screenshots from the project's own README, in a strip that scrolls sideways; each opens at full size. They are copied in from the projects' repositories (`npm run screenshots`), listed with their descriptions in the content, and loaded only while that panel is open (ADR 6). elemental has none yet.

### The rider's path

- There is now one figure, and he goes where the visitor goes: choosing Home, Career or Contact sends him in the saddle along a fixed trail between the fire, the street and the telegraph office, and the camera keeps pace and looks at him on the way. Nothing waits for him: the address, the panel and the status change at once.
- He gets down at the fire, to warm his hands with the horse behind him, and at the office, where the horse stands at the hitching post. On the street the figure of each stop takes over from him at the junction in front of the current role, and hands back when he leaves.
- In Projects there is no horse and no ride: only the camera moves between the wagons.
- Reduced motion has no rides; a page opened on a link starts with him already there.
- The total-JavaScript ceiling is raised from 290 to 296 kB for this (the budget is 320).
