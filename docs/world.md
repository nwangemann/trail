# The world

This is the design of the scene: what is where, what each thing means, how a visitor moves, and how it looks. Positions and camera stations are defined in `src/core/layout.ts`; this page explains them. When the two disagree, the code is right and this page is out of date.

## The idea

Dusk in the desert. A rider sits his horse on a rim of rock and looks out over a basin: a camp round a fire below him, a small frontier town behind it, and on the horizon, against the setting sun, the name in letters of rock. That is home. The resume is laid out as places in the basin:

| Space    | Place                             | What it holds                            | Link                                                |
| -------- | --------------------------------- | ---------------------------------------- | --------------------------------------------------- |
| Home     | The overlook, on the rim          | Name, title, headline facts              | `#/`                                                |
| Career   | Main street, across the horizon   | Seven stops, opening at the current role | `#/career/<stop id>`, `#/career` (the whole street) |
| Projects | Six wagons circled round the fire | Six selected projects                    | `#/projects`, `#/projects/<repository>`             |
| Contact  | The telegraph office              | GitHub and LinkedIn links                | `#/contact`                                         |

## Most recent first

One rule decides every default: **when something must be shown or focused by default, it is the most recent, most relevant experience.** Where it applies today:

- **The street from the camp.** The building straight behind the campfire, as the camp looks toward the town, is the current role's (the three-story headquarters), with the two earlier roles at the same company beside it; older stops run off to the left (`STREET.lastX` in `layout.ts`).
- **Career opens at the current role**, the last of seven stops, and Previous goes back in time (see "The order of the career visit").
- **The career overview** shows the whole street where there is room; a narrow window keeps the recent end of it, with the current role in view, and lets the oldest stops go.
- **Counting and lists.** Stops are counted in the order they happened, so the current role, the first thing shown, is "Stop 7 of 7"; the legend, the plain resume and the printed resume all list the latest role first.
- **The figure** stands at the current role whenever the career space is shown without a stop chosen, and the trail he rides from the fire ends in front of the current role.

The street itself is still built in the order things happened, oldest on the left: that is what makes the growth readable. The rule is about what is in front of the visitor first, not about the order of the world. A new feature that has to pick one stop, one project state or one fact to show first picks the most recent.

## Map

One unit is one meter. +Y is up. The sun sets toward −Z. Seen from above:

```text
                         sunset  (−Z)
   ~~~~~~~~~~~~~~~ mesas, far silhouettes ~~~~~~~~~~~~~~~

  x: -36    -30    -24    -18    -12     -6      0
      ▟▙     △      ▖      ▛▜     ▉      ▉▉     ▉▉▉      main street, z = −24
   origins promineo hovrtek busy   ES 1   ES 2   ES 3    (buildings face the camp;
                                                 ▲         ES 3, the current role, is
                                                 │         straight behind the fire)
      ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·    the figure walks here, z = −21



                  W3 ╱‾‾‾‾‾‾‾‾‾‾╲ W2
                    ╱🌵          ⚑╲
               W4  │    ☺ 🔥      │  W1       wagons W0–W5: 8.5 m from the fire,
                    ╲    (0,0)    ╱            at bearings 30°, 90°, … 330°
                  W5 ╲__________╱ W0      ▣ telegraph office (15.5, 4.5)
                                         ♞ horse (12.7, 6.6)   ╌╌ poles lead east

                             (+Z)

   ▒▒▒▒▒▒▒▒▒▒▒◣  ♞ the rider, on the point of a spur (−8.2, 74.6)
   ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒   the rim, 22 m up, from z = 84 south
                   ◉ home camera, behind him and to his right
```

The telegraph office stands east of the camp, outside the circle and behind every camera that looks at a career stop: those stand between the camp and the street, and an office in that strip hid a stop behind its roof (a test keeps it clear). The signpost's "Contact" arm points to it.

Inside the circle: the cactus at (−4.5, −2.6), the signpost at (4.5, −2.5) and the figure at (−1.8, 0) beside the fire. They stand where no camera goes: a panel shifts a project camera sideways off the line from the fire to its wagon, so their places were found by testing every station at window sizes from a phone to an ultrawide screen (`layout.test.ts`). Wagon numbering follows `wagonBearing(i)`: W0 is at bearing 30° (front right), then round through +X, the back, and −X to W5 at 330° (front left). The picture is schematic; trust `core/layout.ts`.

## Camera

The camera is guided, not free. It rests at a **station** for the current route and eases to the next station when the route changes (`stationFor(route, ctx)` in `layout.ts`).

Each station names a subject, a box of a given width and height, and the side to see it from. The camera stands as far back as it takes for the subject to fill the free part of the window, so a portrait phone stands further back and sees the same things as a wide monitor.

| Route             | Stands                                                          | Subject                                                                                                |
| ----------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Home              | On the rim south of the camp, behind the rider and to his right | The rider at the left, the camp and the street in the basin, and the name on the horizon               |
| Career overview   | High on the camp side of the street, level with its middle      | The whole street; on a narrow window, its recent end                                                   |
| A career stop     | On the camp side of the street, at eye level above the wagons   | The ground where the figure walks, the mileposts, and that stop's building to the top of three stories |
| Projects overview | Above and in front of the wagon circle                          | All six wagons                                                                                         |
| A project         | Between the fire and that wagon, the same for every wagon       | That wagon                                                                                             |
| Contact           | In front of the telegraph office, outside the wagon circle      | The office, horse and hitching post                                                                    |

- **Room for the panel:** when one stop, one project or the contact card is open, a panel covers part of the window: the right side of a wide window, the bottom of a narrow one (`panelInset` and `PANEL` in `layout.ts`; the interface lays the panel out from the same numbers). The station moves the camera sideways, or aims it lower, so the subject sits in the middle of the part that stays free.
- **A stop's view is anchored at the ground:** the camera tilts so the ground just in front of the mileposts lies on the lower edge of the free part of the window, above the dock or the bottom sheet, and the building rises from there (`STOP_VIEW` in `layout.ts`). Every stop gets the same frame, so the buildings can be compared. A portrait phone with the sheet open shows a three-story building up to its top windows; the cornice and flag are cut.
- **The overlook:** the home camera hovers just off the rim, to the right of the spur the rider stands on (`OVERLOOK` and `overlookStation` in `layout.ts`). Rock in front of a camera hides what lies below it, so the spur is pointed and the rider is at its right edge: the basin is seen beside him, not over him. The horizon lies on the upper third of the window, and the name is sized to the window (`nameFit`): one line on a wide window, two on a narrow one. A test holds the rider, the campfire, the street and the whole name in view, and the campfire above the dock, at window sizes from a phone to an ultrawide screen.
- **Narrow screens:** where a narrow window pushes the project camera back past the fire, it rises to look over the flames. The career overview cannot hold all seven stops on a portrait phone: it shows the recent end of the street, with the current role near the right edge.
- **Travel:** position and target each move on a critically damped spring (`core/rig.ts`, omega 3.5, so a move settles in a little over a second; slower, to keep pace with him, while the rider is on his way: see "The rider's path"). No fixed-duration tweens: a new route during a move simply changes the target. A long move also arcs upward in the middle, like a crane shot, which carries the camera over the wagons instead of through them. A far move is slower: beyond 25 m over the ground the springs ease off, down to omega 2.1 at 60 m and more (`RIG_FAR`), so the descent from the rim into the camp, and the way back up, crosses the basin in about three seconds. On the way down the sun sets and the haze closes in, because the hour and the haze follow the camera's distance from the fire; a new choice part-way bends the move like any other. A test flies every such move, both ways, at every window size, and keeps the camera above the rim's rock.
- **The reveal:** when the page opens at home, the first four seconds are an opening shot (`core/reveal.ts` has its times, `state/reveal.ts` its clock). Its clock starts when the scene is opened, so a scene that waited behind the resume for its reader still plays it whole. The camera starts low behind the rim, 7 m back from its station, looking up at the sky; it waits a moment while the scene fades in, then crests the rim slowly (springs at omega 1.7), so the rider's hat, the horizon and the basin come up into the frame from below. The name stands dark against the sun at first; from 1.6 s its letters light in reading order, 60 ms apart, and the shafts of light between them come up. At 2.8 s the words come in (the lower third and the corner links fade in and the dock rises into place), and a glow swells once over the street, the camp and the telegraph office, in the dock's order, so the places below read as the sections. It plays once: never on a link to another place, never on coming back home, and not under reduced motion, where the view is whole from the first frame. Any key, press, wheel or touch ends it at once: the words show, the letters are lit, and the usual springs finish the camera's move. While the words wait they are clear, not hidden, so the dock can still be reached and used.
- **Look-around:** dragging with the mouse turns the view by at most 12° left or right and 6° up or down; the scene follows the pointer, and it springs back on release. It never changes the route, and a drag never counts as a click. On touch screens a one-finger drag is a swipe between items instead.
- **Reduced motion:** with `prefers-reduced-motion`, the camera cuts to the station instead of traveling, and idle motion (flicker, sway, embers) is stilled or slowed.

## Controls

Every control changes the route; the camera and the panels follow the route.

Every on-screen control that has a key shows it in a small key cap beside its label: `1` to `4` on the dock, `←` `→` on Previous and Next, `Esc` on Close and `?` on Keys. So the keys are learned by looking, with no separate list needed. Each control also names its key with `aria-keyshortcuts`, and the caps are hidden from assistive technology, on a touch-only screen, and on the dock below 480 px wide, where the labels need the room.

| Input                                 | Effect                                                                                                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dock: Home, Career, Projects, Contact | Opens that space; Career opens at the current role. Always on screen; real links, so they work without the scene                                                                            |
| `1` `2` `3` `4`                       | Home, Career (the current role), Projects, Contact                                                                                                                                          |
| `→` / `←` (also `D` / `A`)            | Next / previous stop or project (`stepRoute`). In career, previous is back in time, to the role before this one                                                                             |
| Scroll wheel, trackpad, swipe         | The same as the arrows, one step per gesture; swipe left or up for the next. At home, scrolling down (or swiping up) opens Career at the current role                                       |
| `Esc`                                 | Up one level: item → its space → home (`parentRoute`)                                                                                                                                       |
| `H`                                   | Home                                                                                                                                                                                        |
| `?`                                   | Shows the key list                                                                                                                                                                          |
| Click or tap in the scene             | Signpost arm → that space. Wagon → that project. Building → that stop. Telegraph office → contact. Campfire → home. At home: the street → Career, the camp → Projects, the office → Contact |
| Drag                                  | Look around a little                                                                                                                                                                        |
| Browser Back                          | The previous place                                                                                                                                                                          |

Projects wrap round the circle. Career is a line with two ends.

### The valley is the menu

At home the three places below the rim are the sections, and each is one large target: the whole street opens Career at the current role, the camp opens Projects and the telegraph office opens Contact, the same places the dock leads to (`waypoints` in `layout.ts`, `scene/Waypoints.tsx`). A small name is pinned beside each: Career above the current role's building, Projects in front of the wagons, Contact above the office roof. The names follow their places as the view turns, keep inside the window, above the dock and off the title and facts (on a short phone the camp's name rises to stand just above them), and are left out when their place is outside the window (the office on an upright phone). A place glows while the pointer is on it, and also while the pointer or the keyboard focus is on its item in the dock, so the dock and the valley are read as one menu. Each name is a target of its own, the size of its pill (a little larger on a touch screen): the pointer on it shows a hand and lights both the name and its place, and a press on it opens the place. The names repeat the dock's links, so they are hidden from assistive technology and take no focus. They cannot be pressed until they have faded in.

Scrolling down at home, or swiping up, opens Career at the current role (most recent first). Scrolling up does nothing. The first-visit hint says both: "Click a place in the valley, or scroll down to begin", and on a touch screen "Tap a place in the valley, or swipe up to begin".

The targets and names exist only at home. In every other view each building, wagon and signpost arm answers for itself.

### The order of the career visit

The street is built in the order things happened: the oldest stop on the left, the current role on the right, each building a little grander than the last. The stops are counted the same way: the schoolhouse is "Stop 1 of 7" and the current role "Stop 7 of 7" (ADR 9). Career opens at the end, at the current role, because that is the one a reader most wants to see. Every step back (Previous, `←`, a scroll up, a swipe to the right) goes to the role before it, one building to the left, down to the schoolhouse; every step forward (Next, `→`, a scroll down, a swipe to the left) comes back toward the present.

- The dock, the `2` key and the signpost's arm all open the current role (`entryRoute` in `state/known.ts`).
- Close, or `Esc`, goes up one level to the whole street (`#/career`), with its legend, which lists the current role first. From there, stepping back opens the current role again, and stepping forward opens the first stop.
- Going back in time, the camera travels left along the street and the figure walks back with it, losing what he had gained at the stops he passes; the windows of the buildings he has not yet reached, to his right, go dark. Going forward again, he gains it all back.
- Next is grayed at the current role and Previous at the first stop.
- The content (`CAREER`), the layout and the count share one order, oldest first (`KNOWN.stops` in `state/known.ts`); only the lists a reader scans (the legend and the plain resume) turn it round.

## Interface over the scene

DOM elements, so they are sharp, selectable and readable by a screen reader:

- **The resume's first view:** the plain resume opens on the overlook as a still picture made of CSS: a window-high band with the dusk sky, indigo at the top through violet and coral to gold, a line of mesas along its foot, and the name standing on them in the scene's slab letters, dark against the last light, on one line in a wide window and one word over the other in an upright one. The title and the summary lie on the dark ground below, where the scene has its own title block, with a link down to the rest of the resume. Text lies only on the dark of the upper sky and on the ground. Below the band the resume is set as a page: the facts as tiles, small-caps headings, dates in their own column. It is the page while the scene loads, with `?plain`, without JavaScript and without WebGL; print leaves the picture out.
- **Loading mark:** while the scene loads, a small mark lies over the foot of the window, where the dock will be: an ember that breathes, the words "Loading the 3D scene", and a thin line that fills as loading really advances, one step for each stage reached. It shows only where the scene can load, and only from 0.4 s, so a fast start shows none; it fades out as the scene fades in, and holds still under reduced motion. After 4 s it adds that the resume on the page is complete and ready to read; after 10 s it offers "Keep waiting" and a link to the plain page. If the scene fails to load, or its start stops for 30 s, one line says so and the resume stays. A visitor whose browser asks to save data gets a button in its place, "Load the 3D view, about 210 KB", and nothing of the scene is fetched until they press it. When the scene is ready the mark says "Opening the 3D view" for a moment and the scene opens. If the visitor has started to use the resume (scrolled it, selected text, pressed a key, moved focus into it), the scene waits instead: the mark says "The 3D view is ready" and has an Open button, and the resume stays where the visitor left it until they press it.
- **Dock:** four links, bottom center, each with its number key (1 to 4). The current space is marked with `aria-current="page"`.
- **Lower third (home only):** the scene shows the name itself, so the page's heading is there for screen readers only, and what is written over the scene is small: the title and place on one line and the facts from `PROFILE` under it, one to a line, at the foot of the window on the left. It has no box. The dark rim rock lies under it there, a soft shadow lifts the letters, and a test measures the text against the scene's own pixels at WCAG AA at three window sizes. A wide window has it beside the dock; a narrower one above the dock and its hint. Only a short, wide window (a phone on its side), where the dock leaves a narrow column taller than the rock, keeps a soft dark backdrop behind it. The profile's summary is not on the landing: it opens the current role's panel.
- **Panel:** an `<aside>` for the current stop or project. A stop shows role, organization, dates, the growth sentence, highlights, milestones and skills; the current role's panel, where Career opens, begins with the profile's summary. A project shows title, description, up to three screenshots from its README in a strip that scrolls sideways (each opens at full size), tags, and "Repository" and "Live page" links. It has Previous, Next and Close buttons.
- **Career legend (career overview only):** the seven stops, the current role first, each a link with its years, role and organization, in a strip above the dock. On a short window (a phone on its side) it keeps to the years and one line of the role, so the street shows above it.
- **Projects list (projects overview only):** one link per wagon, in the order of the circle, in a strip above the dock.
- **Contact card (contact only):** a small card with the name, the title and the two links from `PROFILE.links` as large buttons, each showing its service and its address. Both are in view the moment it opens, at any window size, with nothing to scroll: side by side where there is room, one above the other where not. It stands at the right of a wide window and at the foot of a narrow one, where a panel would. Opened from the keyboard, the first link takes focus.
- **Keys:** a button at the top right (not shown on a touch-only screen) and the `?` key open the list of keys.
- **Hint:** on a first visit at home, one line above the dock says how to get about ("Press 1 to 4 for a section, and ← → to step through it"; on a touch screen, "Use the dock, or swipe"). It goes at the first move.
- **About:** a button at the top right that opens a dialog about the site itself, with links to its source, its architecture and its decisions on GitHub.
- **Plain resume link:** always available; shows the plain HTML resume in place of the scene (`?plain`). The plain resume holds the profile, career, skills and contact; the projects are shown only in the scene. It has a "Print or save as PDF" button; printing, from there or from the scene, gives the resume in black on white, with contact links whose text is their address.
- **Status line:** a visually hidden `aria-live="polite"` line that says where the visitor is after each move.

## The objects

Everything is built in code from simple shapes (boxes, cylinders, cones, planes, extruded outlines). No model files. Flat-shaded, few polygons, strong silhouettes: at dusk, outline matters more than detail.

### Camp

- **Campfire:** a ring of eight stones, three logs crossed like the poles of a tipi, and a flame of three cones, one inside the next (`ember`, `fire`, `fireCore`), that add their light together and stretch and narrow with the flicker. Forty embers rise from the heart of the fire, drift a little and fade within three seconds (`core/embers.ts`); they are small squares whose size on screen is kept between 1.5 and 5 pixels. A soft halo 3 m across glows round it. One warm point light, flickering in step with the flames, is the main light on everything near the camp. Clicking the fire goes home. Under reduced motion the flames and embers hold still.
- **Ambient life:** about seventy dust motes drift up through the firelight; a thin wisp of smoke rises from the flames and sways, always turned to face the camera; and about every forty seconds a shooting star crosses the sky over the town for under a second. Under reduced motion the motes and the smoke hold still and no star falls.
- **Life seen from the rim:** three things that are drawn only for a camera outside the camp, and fade in on the way out to the rim. A flock of seven large birds, far off, crosses the sky above the sun and the name from left to right in a loose V, wings beating; a crossing takes about 45 seconds and one begins about every minute. Dust lifts off the rim rock left of the rider and drifts across in front of him in the last light. And the camp's smoke stands as a tall, pale column over the fire, leaning down the wind. Under reduced motion all three hold still, the flock part-way across.
- **Signpost:** a post with three arms: "Career" pointing toward the street, "Projects" toward the wagons, "Contact" toward the telegraph office. The lettering is drawn to a canvas texture. Each arm is clickable.
- **Cactus (the guide):** a saguaro with two arms, a simple face (two eyes, a small mouth) and a neckerchief. It idles with a slow sway, waves one arm when the visitor arrives home, and turns to face the space the pointer is over in the dock. It never speaks in text.
- **Horse:** a low-poly horse that goes where he goes. At the fire it stands behind him; at the telegraph office it is at the hitching post, side-on to the contact view with its head away from the office; between places he rides it. It idles (tail sway and flick, a head dip every eight seconds). On the street it is with the figure from the stop where he gains it: led on the reins at the sixth stop, ridden at the seventh, and waiting at the sixth while he is at an earlier one. It is not drawn in Projects.

### Projects: the wagon circle

Six identical covered wagons (bed, four wheels, canvas hood on hoops), each turned so its open side faces the fire. In the bed stands a small model for the project, about 1.2 m across, lit by a lantern on the wagon:

| Project       | Model                                                              |
| ------------- | ------------------------------------------------------------------ |
| `soundscape`  | A sound wave as glowing bars of different heights over a low stage |
| `elemental`   | A few element tiles in a row, one raised and glowing               |
| `solar`       | A sun with three planets on orbit rings, slowly turning            |
| `stellar`     | A constellation: points joined by thin lines on a dark disc        |
| `bubble-box`  | A glass box with a few bubbles drifting inside                     |
| `fore`        | A small green with a flag, and a sun-and-cloud weather mark        |
| anything else | A lantern-lit crate with the repository's initial on it            |

A name board on each wagon carries the project title (canvas texture). The wagons, their lighting and their distance from the camera are identical, so no project is favored.

### Career: main street

Seven stops, 6 m apart, oldest on the left; they are visited from the right, the current role first (see "The order of the career visit"). Each has a structure, a name board, and one or more mileposts for its milestones. The three Extra Space Storage stops are three buildings side by side that share one style and gain a story each time, so the growth reads at a glance.

| Stop id                | Structure                     | The figure at this stop                                                                                                         |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `origins`              | Schoolhouse with a small bell | Bare-headed, on foot, a book under one arm                                                                                      |
| `promineo`             | Canvas tent                   | Gains a plain hat                                                                                                               |
| `hovrtek`              | Lean-to shack                 | Gains a satchel of tools                                                                                                        |
| `busyhuman`            | Storefront with a false front | Gains a vest and a coiled rope                                                                                                  |
| `extra-space-junior`   | Headquarters, one story       | Wider hat and boots; stands taller                                                                                              |
| `extra-space-engineer` | Headquarters, two stories     | Leads the horse by the reins                                                                                                    |
| `extra-space-lead`     | Headquarters, three stories   | Rides the horse and carries a lit lantern; eight small lantern lights line the street behind, one for each engineer on the team |

- **The figure:** the small figure from solar and elemental, with accessories added per stage (`CareerStop.stage`, 0 to 6). Accessories only ever accumulate, and his height grows from 0.85 to 1.0 of full size across the stages. On the street he is the figure of the stop being looked at: he fades or rides in when the career space opens, walks along `STREET.walkZ` between stops while the camera travels with him, and at the career overview stands at the latest stop, which is also where the career space opens. Everywhere else he is today's rider (see "The rider's path").
- **Mileposts:** short posts in front of each structure, one per entry in `CareerStop.milestones`, with the label on a small board. They stand to either side of where the figure stops, never in front of him, in the order of the milestones (`milepostPosition` in `layout.ts`). They light up when their stop is current: brighter boards, full lettering and a small lantern on each.
- **Team lanterns:** eight small lanterns on thin posts behind the figure at the last stop, one for each engineer on the team, lit once the last stop has been reached.
- **Windows:** lit windows on a structure show that its stop has been reached; structures to the right of the current stop are dark. At the overview, and from anywhere outside the career space, all are lit.
- **Name boards:** each building carries its organization's name on a board over the door (the tent has a sign on two stakes beside the way in).

### Contact: the telegraph office

A small office with a porch, a signboard reading "Contact", three telegraph poles with wires running off to the east, and the hitching post where the horse stands.

## Look

- **Sky:** a large inward-facing sphere that moves with the camera, with a vertical gradient: `skyHorizon` → `skyLow` → `skyMid` → `skyHigh` (see `palette.ts`), a soft sun glow lying along the horizon at −Z, and 300 stars that fade in above the warm band and twinkle slowly. The gradient is steep: the warm colors fill the first 12° above the horizon and deep blue is reached at about 27°, so a level view from the camp runs from orange through purple toward blue, with the first stars at the top. The stops, the glow and the stars are data in `core/sky.ts`. The sky ignores fog and tone mapping, so it shows the palette's colors exactly.
- **Golden hour:** the sky has a second, earlier hour, seen by a camera far outside the camp (`afar` in `layout.ts`; `GOLDEN` and `skyAt` in `core/sky.ts`). There the sun stands on the horizon as a disc, the warm band reaches higher, long clouds lie across the low sky, lit gold near the sun and rose further round (seeded noise in the sky's shader, no texture), most stars are gone, and the low sun and the sky light the land more strongly. As the camera comes in toward the camp the sky moves evenly to the dusk above, so the sun goes down on the way in.
- **Mesas:** three bands toward the sunset, at 60, 90 and 130 m, each taller than the one in front (`MESA_BANDS` in `layout.ts`), and two ranges on each side of the basin, east and west (`MESA_SIDES`), so every view has land on its horizon. Their outlines are flat tops with stepped sides, made from a seed (`core/mesa.ts`), so the skyline is the same on every visit; the seeds toward the sunset were chosen so that, from the camp, the skyline opens behind the middle of the town and the sun's glow shows through. Each band has depth: a top runs back from its skyline, in `mesaTop`, which holds the last light and is seen only from above. Walls are `mesaNear`; the haze turns each further band paler, toward `mesaFar`. Three lone buttes stand on the basin floor (`BUTTES`), and a long table mesa far behind the town carries the name (`NAME.mesa`). It is all one unlit mesh.
- **River:** a ribbon in the color of the low sky (`RIVER`): it comes out of the eastern ranges, runs behind the town, turns round the old end of the street and leaves in the west.
- **Ground:** one plane 1200 m square in `sand`, brightened to `sandLit` near the fire by the fire's light.
- **Light:** three lights (`scene/Lights.tsx`; where they stand is `LIGHTS` in `layout.ts`).
  - The fire: a warm point light 0.9 m above the fire that reaches 22 m, past the wagons and short of the street, so the town stays in the dusk. Its brightness flickers between 0.85 and 1.15 of its level (`core/flicker.ts`: two slow sine waves and a little smooth noise) and holds steady under reduced motion. It fades with distance more gently than real light does: at the true rate, a fire bright enough to reach the wagons would burn the ground beside it white.
  - The afterglow: a weak orange directional light, 12° above the horizon and 30° to the left of where the sun set. From straight behind the town it would light only the backs of the buildings; from a little to one side it catches a side wall of each, which gives them form.
  - The sky: a dim hemisphere light, pale violet from above (`skyLight`) and `sand` from below.
  - Lanterns and windows are unlit emissive colors, not lights.
- **Color and tone:** the renderer writes sRGB and applies no tone mapping. A surface in plain light then shows the color the palette gives it, and the unlit sky and mesas match the lit things beside them. The lights are kept low enough that little reaches full brightness. The tone curves three.js offers were tried and set aside: the default filmic curve darkens and reddens the whole scene, and the neutral curve, which leaves mid-tones alone, still darkens and shifts the dark colors a dusk scene is made of.
- **Glow:** flames, embers, lanterns and windows use additive, unlit materials and soft sprite halos. There is no post-processing pass (ADR 2).
- **Fog:** distance haze in `mesaFar`, from 40 m to 200 m from the camera (`FOG` in `layout.ts`). The camp and the street as seen from the camp are clear of it; the mesas and the edge of the ground fade into it. For a camera far outside the camp it stands further off, from 95 m to 385 m (`FOG_AFAR`, `hazeAt`), so a distant view looks across the basin and not into a wall. The sky ignores it, and is drawn as a backdrop behind everything.
- **Shadows:** none from shadow maps. A soft dark oval under the figures, the horse, the wagons, the cactus and the signpost is enough at dusk.

## Quality

- Resolution adapts to frame rate (`core/quality.ts`, copied from solar): the device pixel ratio steps down when frames run slow and back up when there is room.
- If WebGL cannot start, or the graphics context is lost and does not come back, the plain resume is shown instead and nothing else breaks.
- The frame loop stops while the tab is hidden, so a background tab uses no GPU.
- Small detail is drawn only for a camera near it (`DETAIL` in `layout.ts`): names on boards and mileposts within 70 m, the models on the wagons and the mileposts' lettering within 55 m. Every section's camera stands inside those distances from what it shows, and the rim stands outside them, so the view of the whole world is also one of the cheapest.

## The rider's path

There is one figure, and he goes where the visitor goes. Choosing a section sends him along a fixed trail to that place, in the saddle; between the places in the basin the camera travels beside him. The sections read as places in one small world, joined by the ride between them.

**The trail** is one line (`core/trail.ts`), 49 m long:

```text
   main street (the street figure walks and rides here, z = −21)
   ───●────●────●────●────●────●───◆ the junction, in front of the current role
                                  ╱
                    he comes on from the west, facing along the street
                                 │
                                 │  the trail to town
                                 ● the north gap in the wagon circle (0, −8.5)
                   W3          ╱        W2
                        ♞ ◆──╯    ⚑
               W4     ☺ 🔥  ╲            W1
                              ╲___ behind the fire, as home sees it
                   W5              ╲    W0
                                    ● the east gap (7.4, 4.3)
                                     ╲
                                      ╲___◆ the hitching post; ☺ at the foot of the porch
```

- **Three marks** (◆) on the trail: the **street**, at the junction in front of the current role; the **fire**; the **office**. Career is the street, Projects the fire, Contact the office (`markFor`).
- **A fourth mark, the overlook, is off the trail.** Home is the rim, where he stays in the saddle. A second line, the rim leg, runs from the horse's place by the fire out through the south gap in the wagon circle and up onto the spur from behind (`RIM_LEG`). The rim is too far to ride to in view, so a trip to or from it always leaves out its middle: he turns back from the edge and fades, and is seen again on the last 4 m, coming in from the fire's side (`rideEnds`). The camera does not travel with him on such a trip; it makes its own way to the station.
- **At the fire** he is on his feet, warming his hands, as he always was, and the horse stands behind him, side-on. **At the office** he stands at the foot of the porch and the horse is at the hitching post. **On the street** he stays in the saddle. To leave the fire or the office he mounts as the ride begins, and he gets down as it ends.
- **In Projects there is no horse.** He stands by the fire and only the camera moves between the wagons. Coming to Projects from anywhere else, he rides to the fire first, and the horse is under him until he has got down: it goes once he is on his feet, and it is back before he mounts to leave (`horseDrawn` in `core/journey.ts`).
- **A ride** (`core/journey.ts`) takes 0.9 s plus a second for every 14 m, between 1.2 and 3.4 s: 2.7 s from the fire to the street, 2.6 s from the fire to the office, 3.4 s for the whole trail. It eases away and eases in, and the horse's stride follows the ground it covers. A new choice part-way starts a new ride from wherever he has got to; nothing is queued. A trip that would need more than 15 m/s on average would leave out its middle (off, a fade, and in on the last 4 m); no trip between two marks is that long.
- **Nothing waits for him.** The address, the panel, the dock and the status line change at once; only the picture catches up.
- **The camera** still ends at the station of the route, and the stations have not changed. While he rides it moves at a pace set by the length of his ride, so the two arrive together, and it looks at him, in the part of the window no panel covers, until he is most of the way there (`RIG_FOLLOW` in `core/rig.ts`).
- **A page opened on a link** starts with him already at that place. **Reduced motion:** no rides; he is at the new mark at once and the camera cuts.

### One figure, two parts of the world

Off the street he is today's rider, in the full kit of the last stage. On the rim, where he is seen from behind, he also wears a neckerchief whose tail stirs; it fades away as he sets off down and back on as he arrives, so it never covers his eyes when he faces the visitor. On the street he is the figure of the stop being looked at: the same man, younger at each earlier stop, with less kit and, before the sixth stop, no horse. Only one of the two is ever drawn.

- **Arriving on the street:** the rider comes down the trail, turns onto the walk line and stops at the junction, in front of the current role. From that frame the street figure is drawn in his place, in the same saddle, and carries on along the street if an earlier stop was asked for.
- **Leaving from the current role:** the rider is drawn in the street figure's place and rides away.
- **Leaving from an earlier stop:** the younger figure fades at his stop, and today's rider fades in at the junction and rides away.
- **A link from outside the street to a stop two or more back:** he fades where he is, and the street figure fades in at that stop. Riding in and then walking that far back would take too long.

## Known limits

- On a short, wide window (a phone on its side) the home title and facts stand in a narrow column over the rim, beside the rider, and the Projects name lies over the front wagons.
- On an upright phone the telegraph office is outside the home view, so it has no name there and no place to press; Contact is in the dock.
- The resume's first view shows the name on the horizon, where the scene's name will stand, but the scene's opening shot starts on empty sky and brings its own name up over the rim, so the name is out of sight for a moment as the scene takes over.
- On a portrait phone with a stop's panel open, the three-story building is shown up to its top windows; its cornice and flag are cut.
- A ride cannot be held in view on a portrait phone for its whole length: the camera looks at him as he leaves and lets him go as it settles on the station.
- Looking around is for a mouse; on a touch screen a drag is a swipe between items.
- The browser tests run in Chromium, in WebKit (Safari's engine) and on an emulated iPhone-sized touch screen. Firefox, real phones and screen readers have not been tried yet.

## About this site

A small "About" button at the top right, beside the plain resume link, opens a dialog for other engineers: the stack, how the scene is made, and that there are no start-up downloads and no trackers. It lists the measured bundle size, busiest draw-call count and frame cost from `docs/performance.md`. It links to the source on GitHub, the architecture and the decision records, each opening in a new tab.

## Tone

The theme is in the visuals. All text is plain and professional: the labels are "Career", "Projects" and "Contact". No frontier slang, no jokes in copy, no weapons, no alcohol, and no caricatures of people.
