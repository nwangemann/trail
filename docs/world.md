# The world

This is the design of the scene: what is where, what each thing means, how a visitor moves, and how it looks. Positions and camera stations are defined in `src/core/layout.ts`; this page explains them. When the two disagree, the code is right and this page is out of date.

## The idea

Dusk in the desert. A campfire burns at the centre; behind it the sun has just set over a small frontier town. The resume is laid out as places:

| Space    | Place                             | What it holds                         | Link                                                |
| -------- | --------------------------------- | ------------------------------------- | --------------------------------------------------- |
| Home     | The campfire and the signpost     | Name, title, summary, headline facts  | `#/`                                                |
| Career   | Main street, across the horizon   | Seven stops, the current role first   | `#/career/<stop id>`, `#/career` (the whole street) |
| Projects | Six wagons circled round the fire | The six repositories pinned on GitHub | `#/projects`, `#/projects/<repository>`             |
| Contact  | The telegraph office              | GitHub and LinkedIn links             | `#/contact`                                         |

## Most recent first

One rule decides every default: **when something must be shown or focused by default, it is the most recent, most relevant experience.** Where it applies today:

- **The home view.** The building straight behind the campfire is the current role's (the three-storey headquarters), with the two earlier roles at the same company beside it; older stops run off to the left (`STREET.lastX` in `layout.ts`, and a test at every window size).
- **Career opens at the current role**, and stepping onward goes back in time (see "The order of the career visit").
- **The career overview** shows the whole street where there is room; a narrow window keeps the recent end of it, with the current role in view, and lets the oldest stops go.
- **Counting and lists.** The current role is "Stop 1 of 7"; the legend, the plain resume and the printed resume all list the latest role first.
- **The figure** stands at the current role whenever the career space is shown without a stop chosen.

The street itself is still built in the order things happened, oldest on the left: that is what makes the growth readable. The rule is about what is in front of the visitor first, not about the order of the world. A new feature that has to pick one stop, one project state or one fact to show first picks the most recent.

## Map

One unit is one metre. +Y is up. The sun sets toward −Z. Seen from above:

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

                      ◉ home camera, in the gap between W5 and W0
                          (+Z)
```

The telegraph office stands east of the camp, outside the circle and behind every camera that looks at a career stop: those stand between the camp and the street, and an office in that strip hid a stop behind its roof (a test keeps it clear). It is outside the home view on all but very wide windows; the signpost's "Contact" arm points to it.

Inside the circle: the cactus at (−4.5, −2.6), the signpost at (4.5, −2.5) and the figure at (−1.8, 0) beside the fire. All three are whole in the home view on a wide window; on a narrow one the view keeps to the fire and the figure. They stand where no camera goes: a panel shifts a project camera sideways off the line from the fire to its wagon, so their places were found by testing every station at window sizes from a phone to an ultrawide screen (`layout.test.ts`). Wagon numbering follows `wagonBearing(i)`: W0 is at bearing 30° (front right), then round through +X, the back, and −X to W5 at 330° (front left). The picture is schematic; trust `core/layout.ts`.

## Camera

The camera is guided, not free. It rests at a **station** for the current route and eases to the next station when the route changes (`stationFor(route, ctx)` in `layout.ts`).

Each station names a subject, a box of a given width and height, and the side to see it from. The camera stands as far back as it takes for the subject to fill the free part of the window, so a portrait phone stands further back and sees the same things as a wide monitor.

| Route             | Stands                                                        | Subject                                                                                                |
| ----------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Home              | At the fireside, in the gap between the two nearest wagons    | The fire, the figure, the cactus and signpost, with the town beyond                                    |
| Career overview   | High on the camp side of the street, level with its middle    | The whole street; on a narrow window, its recent end                                                   |
| A career stop     | On the camp side of the street, at eye level above the wagons | The ground where the figure walks, the mileposts, and that stop's building to the top of three storeys |
| Projects overview | Above and in front of the wagon circle                        | All six wagons                                                                                         |
| A project         | Between the fire and that wagon, the same for every wagon     | That wagon                                                                                             |
| Contact           | In front of the telegraph office, outside the wagon circle    | The office, horse and hitching post                                                                    |

- **Room for the panel:** when one stop, one project or the contact card is open, a panel covers part of the window: the right side of a wide window, the bottom of a narrow one (`panelInset` and `PANEL` in `layout.ts`; the interface lays the panel out from the same numbers). The station moves the camera sideways, or aims it lower, so the subject sits in the middle of the part that stays free.
- **A stop's view is anchored at the ground:** the camera tilts so the ground just in front of the mileposts lies on the lower edge of the free part of the window, above the dock or the bottom sheet, and the building rises from there (`STOP_VIEW` in `layout.ts`). Every stop gets the same frame, so the buildings can be compared. A portrait phone with the sheet open shows a three-storey building up to its top windows; the cornice and flag are cut.
- **Room for the dock:** the home camera stands at eye level and treats the strip the dock covers at the foot of the window as taken (`dockInset` and `DOCK` in `layout.ts`), so the whole campfire, stones included, sits above the dock on any screen. A test checks this at window sizes from a phone to an ultrawide screen.
- **Narrow screens:** where a narrow window pushes the project camera back past the fire, it rises to look over the flames. The home view narrows to the fire and the figure so it can stay close. The career overview cannot hold all seven stops on a portrait phone: it shows the recent end of the street, with the current role near the right edge.
- **Travel:** position and target each move on a critically damped spring (`core/rig.ts`, omega 3.5, so a move settles in a little over a second). No fixed-duration tweens: a new route during a move simply changes the target. A long move also arcs upward in the middle, like a crane shot, which carries the camera over the wagons instead of through them.
- **Arrival:** when the page opens at home, the camera starts 6 m behind and 2 m above the home station and settles in (`arriveRig` in `core/rig.ts`). A link to any other place opens at that place's station, and so does reduced motion.
- **Look-around:** dragging with the mouse turns the view by at most 12° left or right and 6° up or down; the scene follows the pointer, and it springs back on release. It never changes the route, and a drag never counts as a click. On touch screens a one-finger drag is a swipe between items instead.
- **Reduced motion:** with `prefers-reduced-motion`, the camera cuts to the station instead of travelling, and idle motion (flicker, sway, embers) is stilled or slowed.

## Controls

Every control changes the route; the camera and the panels follow the route.

| Input                                 | Effect                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Dock: Home, Career, Projects, Contact | Opens that space; Career opens at the current role. Always on screen; real links, so they work without the scene   |
| `1` `2` `3` `4`                       | Home, Career (the current role), Projects, Contact                                                                 |
| `→` / `←` (also `D` / `A`)            | Next / previous stop or project (`stepRoute`). In career, next is the role before this one                         |
| Scroll wheel, trackpad, swipe         | The same as the arrows, one step per gesture; swipe left or up for the next                                        |
| `Esc`                                 | Up one level: item → its space → home (`parentRoute`)                                                              |
| `H`                                   | Home                                                                                                               |
| `?`                                   | Shows the key list                                                                                                 |
| Click or tap in the scene             | Signpost arm → that space. Wagon → that project. Building → that stop. Telegraph office → contact. Campfire → home |
| Drag                                  | Look around a little                                                                                               |
| Browser Back                          | The previous place                                                                                                 |

Projects wrap round the circle. Career is a line with two ends.

### The order of the career visit

The street is built in the order things happened: the oldest stop on the left, the current role on the right, each building a little grander than the last. The visit runs the other way. Career opens at the current role, because that is the one a reader most wants to see, and every step onward (Next, `→`, a scroll, a swipe) goes to the role before it, back to the schoolhouse at the far left. The panel counts in the same order: the current role is "Stop 1 of 7".

- The dock, the `2` key and the signpost's arm all open the current role (`entryRoute` in `state/known.ts`).
- Close, or `Esc`, goes up one level to the whole street (`#/career`), with its legend, which lists the current role first. From there, stepping onward opens the current role again, and stepping back opens the oldest stop.
- Going back in time, the camera travels left along the street and the figure walks back with it, losing what he had gained at the stops he passes; the windows of the buildings he has not yet reached, to his right, go dark. Going forward again, he gains it all back.
- Previous is greyed at the current role and Next at the oldest stop.
- Only the order of the visit is turned round (`VISIT_ORDER` in `state/known.ts`). The content (`CAREER`) and the layout still count the stops oldest first.

## Interface over the scene

DOM elements, so they are sharp, selectable and readable by a screen reader:

- **Loading mark:** while the scene loads over the plain resume, a small mark at the foot of the window, where the dock will be: an ember that breathes, the words "Loading the 3D scene", and a thin line that fills as loading really advances. It shows only where the scene can load, fades out with the resume as the scene fades in, and holds still under reduced motion.
- **Dock:** four links, bottom centre. The current space is marked with `aria-current="page"`.
- **Title block (home only):** name, title, summary and the facts from `PROFILE`, on a soft dark backdrop opaque enough for the text to pass WCAG AA over anything in the scene. It keeps clear of the campfire: top left on a wide window; on a portrait phone the heading sits over the sky and the facts over the ground between the fire and the dock; on a short window (a phone on its side) the summary is left out.
- **Panel:** an `<aside>` for the current stop or project. A stop shows role, organisation, dates, the growth sentence, highlights, milestones and skills. A project shows title, description, up to three screenshots from its README in a strip that scrolls sideways (each opens at full size), tags, and "Repository" and "Live page" links. It has Previous, Next and Close buttons.
- **Career legend (career overview only):** the seven stops, the current role first, each a link with its years, role and organisation, in a strip above the dock. On a short window (a phone on its side) it keeps to the years and one line of the role, so the street shows above it.
- **Projects list (projects overview only):** one link per wagon, in the order of the circle, in a strip above the dock.
- **Contact card (contact only):** a small card with the name, the title and the two links from `PROFILE.links` as large buttons, each showing its service and its address. Both are in view the moment it opens, at any window size, with nothing to scroll: side by side where there is room, one above the other where not. It stands at the right of a wide window and at the foot of a narrow one, where a panel would. Opened from the keyboard, the first link takes focus.
- **Keys:** a button at the top right (not shown on a touch-only screen) and the `?` key open the list of keys.
- **Hint:** on a first visit at home, one line above the dock says how to get about ("Use the dock or the arrow keys"; on a touch screen, "Use the dock, or swipe"). It goes at the first move.
- **About:** a button at the top right that opens a dialog about the site itself.
- **Plain resume link:** always available; shows the plain HTML resume in place of the scene (`?plain`). The plain resume has a "Print or save as PDF" button; printing, from there or from the scene, gives the resume in black on white with each link's address.
- **Status line:** a visually hidden `aria-live="polite"` line that says where the visitor is after each move.

## The objects

Everything is built in code from simple shapes (boxes, cylinders, cones, planes, extruded outlines). No model files. Flat-shaded, few polygons, strong silhouettes: at dusk, outline matters more than detail.

### Camp

- **Campfire:** a ring of eight stones, three logs crossed like the poles of a tipi, and a flame of three cones, one inside the next (`ember`, `fire`, `fireCore`), that add their light together and stretch and narrow with the flicker. Forty embers rise from the heart of the fire, drift a little and fade within three seconds (`core/embers.ts`); they are small squares whose size on screen is kept between 1.5 and 5 pixels. A soft halo 3 m across glows round it. One warm point light, flickering in step with the flames, is the main light on everything near the camp. Clicking the fire goes home. Under reduced motion the flames and embers hold still.
- **Ambient life:** about seventy dust motes drift up through the firelight; a thin wisp of smoke rises from the flames and sways, always turned to face the camera; and about every forty seconds a shooting star crosses the sky over the town for under a second. Under reduced motion the motes and the smoke hold still and no star falls.
- **Signpost:** a post with three arms: "Career" pointing toward the street, "Projects" toward the wagons, "Contact" toward the telegraph office. The lettering is drawn to a canvas texture. Each arm is clickable.
- **Cactus (the guide):** a saguaro with two arms, a simple face (two eyes, a small mouth) and a neckerchief. It idles with a slow sway, waves one arm when the visitor arrives home, and turns to face the space the pointer is over in the dock. It never speaks in text.
- **Horse:** a low-poly horse at the hitching post beside the telegraph office, side-on to the contact view with its head away from the office. It idles (tail sway and flick, a head dip every eight seconds). In the career space, from the stop where the figure gains it, it is on the street with the figure instead: led on the reins at the sixth stop, ridden at the seventh.

### Projects: the wagon circle

Six identical covered wagons (bed, four wheels, canvas hood on hoops), each turned so its open side faces the fire. In the bed stands a small model for the project, about 1.2 m across, lit by a lantern on the wagon:

| Project       | Model                                                             |
| ------------- | ----------------------------------------------------------------- |
| `raindrop`    | A globe with one bright river line running to the sea, and a drop |
| `elemental`   | A few element tiles in a row, one raised and glowing              |
| `solar`       | A sun with three planets on orbit rings, slowly turning           |
| `stellar`     | A constellation: points joined by thin lines on a dark disc       |
| `bubble-box`  | A glass box with a few bubbles drifting inside                    |
| `fore`        | A small green with a flag, and a sun-and-cloud weather mark       |
| anything else | A lantern-lit crate with the repository's initial on it           |

A name board on each wagon carries the project title (canvas texture). The wagons, their lighting and their distance from the camera are identical, so no project is favoured.

### Career: main street

Seven stops, 6 m apart, oldest on the left; they are visited from the right, the current role first (see "The order of the career visit"). Each has a structure, a name board, and one or more mileposts for its milestones. The three Extra Space Storage stops are three buildings side by side that share one style and gain a storey each time, so the growth reads at a glance.

| Stop id                | Structure                     | The figure at this stop                                                                                                         |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `origins`              | Schoolhouse with a small bell | Bare-headed, on foot, a book under one arm                                                                                      |
| `promineo`             | Canvas tent                   | Gains a plain hat                                                                                                               |
| `hovrtek`              | Lean-to shack                 | Gains a satchel of tools                                                                                                        |
| `busyhuman`            | Storefront with a false front | Gains a vest and a coiled rope                                                                                                  |
| `extra-space-junior`   | Headquarters, one storey      | Wider hat and boots; stands taller                                                                                              |
| `extra-space-engineer` | Headquarters, two storeys     | Leads the horse by the reins                                                                                                    |
| `extra-space-lead`     | Headquarters, three storeys   | Rides the horse and carries a lit lantern; eight small lantern lights line the street behind, one for each engineer on the team |

- **The figure:** the small figure from solar and elemental, with accessories added per stage (`CareerStop.stage`, 0 to 6). Accessories only ever accumulate, and its height grows from 0.85 to 1.0 of full size across the stages. There are two of him:
  - **By the fire** (`CAMP.figure`): as he is today, in the full kit of the last stage, standing and warming his hands. He is there in the home, projects and contact spaces and fades out in the career space.
  - **On the street:** the journey. He fades in when the career space opens, at the stage of the current stop, and walks along `STREET.walkZ` between stops while the camera travels with him. At the career overview he stands at the latest stop, which is also where the career space opens.
- **Mileposts:** short posts in front of each structure, one per entry in `CareerStop.milestones`, with the label on a small board. They stand to either side of where the figure stops, never in front of him, in the order of the milestones (`milepostPosition` in `layout.ts`). They light up when their stop is current: brighter boards, full lettering and a small lantern on each.
- **Team lanterns:** eight small lanterns on thin posts behind the figure at the last stop, one for each engineer on the team, lit once the last stop has been reached.
- **Windows:** lit windows on a structure show that its stop has been reached; structures to the right of the current stop are dark. At the overview, and from anywhere outside the career space, all are lit.
- **Name boards:** each building carries its organisation's name on a board over the door (the tent has a sign on two stakes beside the way in).

### Contact: the telegraph office

A small office with a porch, a signboard reading "Contact", three telegraph poles with wires running off to the east, and the hitching post where the horse stands.

## Look

- **Sky:** a large inward-facing sphere that moves with the camera, with a vertical gradient: `skyHorizon` → `skyLow` → `skyMid` → `skyHigh` (see `palette.ts`), a soft sun glow lying along the horizon at −Z, and 300 stars that fade in above the warm band and twinkle slowly. The gradient is steep: the warm colours fill the first 12° above the horizon and deep blue is reached at about 27°, so the level home view runs from orange through purple toward blue, with the first stars at the top. The stops, the glow and the stars are data in `core/sky.ts`. The sky ignores fog and tone mapping, so it shows the palette's colours exactly.
- **Mesas:** three bands of flat silhouettes behind the street, at 60, 90 and 130 m, each taller than the one in front (`MESA_BANDS` in `layout.ts`). All are drawn in `mesaNear`; the haze turns each further band paler, toward `mesaFar`. Their outlines are flat tops with stepped sides, made from a seed (`core/mesa.ts`), so the skyline is the same on every visit. The seeds were chosen so that, from the home view, the skyline opens behind the middle of the town and the sun's glow shows through. The bands stand only toward the sunset: a view that faces sideways sees where they end.
- **Ground:** one plane 400 m square in `sand`, brightened to `sandLit` near the fire by the fire's light.
- **Light:** three lights (`scene/Lights.tsx`; where they stand is `LIGHTS` in `layout.ts`).
  - The fire: a warm point light 0.9 m above the fire that reaches 22 m, past the wagons and short of the street, so the town stays in the dusk. Its brightness flickers between 0.85 and 1.15 of its level (`core/flicker.ts`: two slow sine waves and a little smooth noise) and holds steady under reduced motion. It fades with distance more gently than real light does: at the true rate, a fire bright enough to reach the wagons would burn the ground beside it white.
  - The afterglow: a weak orange directional light, 12° above the horizon and 30° to the left of where the sun set. From straight behind the town it would light only the backs of the buildings; from a little to one side it catches a side wall of each, which gives them form.
  - The sky: a dim hemisphere light, pale violet from above (`skyLight`) and `sand` from below.
  - Lanterns and windows are unlit emissive colours, not lights.
- **Colour and tone:** the renderer writes sRGB and applies no tone mapping. A surface in plain light then shows the colour the palette gives it, and the unlit sky and mesas match the lit things beside them. The lights are kept low enough that little reaches full brightness. The tone curves three.js offers were tried and set aside: the default filmic curve darkens and reddens the whole scene, and the neutral curve, which leaves mid-tones alone, still darkens and shifts the dark colours a dusk scene is made of.
- **Glow:** flames, embers, lanterns and windows use additive, unlit materials and soft sprite halos. There is no post-processing pass (ADR 2).
- **Fog:** distance haze in `mesaFar`, from 40 m to 200 m from the camera (`FOG` in `layout.ts`). The camp and the street as seen from home are clear of it; the mesas and the edge of the ground fade into it. The sky ignores it.
- **Shadows:** none from shadow maps. A soft dark oval under the figures, the horse, the wagons, the cactus and the signpost is enough at dusk.

## Quality

- Resolution adapts to frame rate (`core/quality.ts`, copied from solar): the device pixel ratio steps down when frames run slow and back up when there is room.
- If WebGL cannot start, or the graphics context is lost and does not come back, the plain resume is shown instead and nothing else breaks.
- The frame loop stops while the tab is hidden, so a background tab uses no GPU.

## Planned: the rider's path

Not built yet. This section is the design for it; everything above describes the site as it is.

**The idea.** Today a change of section moves only the camera: the figure by the fire stays there, and another one appears on the street. In this design there is one figure, and he goes where the visitor goes. Choosing Career, Projects, Contact or Home sends him along a fixed path through the camp to that place, on foot inside the camp and on his horse beyond it, with the camera travelling beside him. The sections then read as places in one small world, joined by the trip between them.

**The paths.** A small network of straight legs, fixed in `core` and tested like the rest of the layout:

```text
   main street (he walks or rides along z = −21, as now)
   ───●────●────●────●────●────●────●───
                     │ junction (0, −21), in front of the current role
                     │ the trail to town
                     ● north gate (0, −8.5): the gap between W2 and W3; the horse waits here
               ╭─────┼─────╮
            W3 │  ring path │ W2      a ring 6 m from the fire, in front of the wagons,
            W4 │  ☺ fire    │ W1      with a spur to a mark beside each wagon's name board
            W5 ╰─────┬──╲───╯ W0
                     │   ╲ east gate (7.4, 4.3): the gap between W0 and W1
                 south gap  ╲
              (home camera)   ● the telegraph office's porch, and the hitching post
```

- **Marks:** each route has a place where he stands. Home: by the fire, warming his hands, as now. A project: beside that wagon's name board, clear of its model. The projects overview: by the fire. A career stop: on the walk line in front of it, as now. The career overview: at the current role. Contact: at the foot of the office's porch, the horse at the hitching post.
- **Legs:** fire to ring, round the ring to a wagon or a gate, north gate to the junction, along the street, east gate to the office. A journey is the shortest way through the network from where he is to the new mark.
- **On foot or riding:** on foot round the camp (the ring and the spurs). Riding on the trail to town, along the street to the current role, and out to the telegraph office. He mounts at the gate where the horse waits (a short beat, about 0.4 s) and gets down where the journey ends, unless it ends at the current role, where he stays in the saddle as he does now.

**The camera.** The address is still the source of truth and the camera still ends at the station of the route; nothing about the stations changes. What changes is the way there: while he is travelling the camera looks at him instead of at the far station, and its move is paced to his, so the two leave together and arrive together. The panel, the dock and the status line do not wait: they change at once, as now.

**How long a move takes.** By distance, within limits: the shortest (one wagon to the next, one stop to the next) about 1.2 s, the longest (the fire to the oldest stop, about 60 m) about 3.4 s; the fire to the current role, straight up the trail, is about 21 m and 2.4 s. He is never drawn moving faster than a canter (about 12 m/s riding, 6 m/s on foot). Where a trip would need more than that, the middle is left out: he sets off, fades, and is seen again arriving on the last few metres.

**Interruptions and far jumps.** A new choice in the middle of a journey re-plans from where he is on the path; he turns and goes, and nothing is queued. A page opened on a link starts with him already at that place. A jump across the whole world in one step (the oldest stop to the telegraph office) uses the rule above: leave, fade, arrive.

**Reduced motion.** No journeys: he is at the new mark at once and the camera cuts, as now.

**Phones.** The same paths and timings. A portrait window cannot hold a long ride in view, so the camera keeps him in the free part of the window as he leaves and as he arrives, and looks ahead in between.

**The career order.** Career opens at the current role, and the current role stands at the end of the trail, straight behind the fire. So the first journey most visitors see is also the simplest: up from the fire, into the saddle at the north gate, and down the trail to the tallest building, in full view from the camp. He arrives there as he is today, which is how the street figure already stands at that stop. Stepping back in time is on foot from the sixth stop on, as now, and the horse waits where he left it.

**One figure, not two.** This replaces the two figures described under "Career: main street". The one case that needs care is leaving the street from an early stop, where he is a younger man with no horse: there the younger figure fades at his stop and today's rider comes in from the junction. Whether to keep that cut, or to have him change on the way, is an open question.

**Cost.** One figure fewer (about twelve draw calls), no new geometry. The budgets stay as they are and gain three checks: frame work during a journey, reduced motion cutting it, and navigation never waiting for it.

## Known limits

- On a portrait phone the home title block covers the top storey of the building behind the fire.
- On a portrait phone with a stop's panel open, the three-storey building is shown up to its top windows; its cornice and flag are cut.
- The mesa bands stand only toward the sunset, so the views that face sideways (a project on the east or west of the circle, and contact) see where they end.
- Looking around is for a mouse; on a touch screen a drag is a swipe between items.
- The site has been tested in Chromium. Other browsers, real phones and screen readers have not been checked yet.

## About this site

A small "About" button at the top right, beside the plain resume link, opens a dialog for other engineers: the stack, how the scene is made, and that there are no start-up downloads and no trackers. The measured bundle size and frame cost, and links to the source and to these documents, are added to it as they become available.

## Tone

The theme is in the visuals. All text is plain and professional: the labels are "Career", "Projects" and "Contact". No frontier slang, no jokes in copy, no weapons, no alcohol, and no caricatures of people.
