# Performance

Measured numbers for the production build, and how to take them again. The budgets are in `docs/standards.md`.

## How to measure

- `npm run perf` builds the app, serves it with `vite preview` and runs `e2e/perf/perf.spec.ts` in Chromium on the GPU, one test at a time, at twice the CSS resolution (a laptop's Retina screen) with the adaptive resolution pinned (`?quality=off`). It is not part of `npm run test:e2e`: run it before and after any change that could cost load or frame time.
- **Load** is taken three times with the cache off, on a "fast connection" (20 Mbps down, 40 ms round trip) and on Lighthouse's slow mobile profile (1.6 Mbps, 150 ms). Three moments are read: the first paint (first contentful paint: the resume, which is in the HTML, ADR 5), the scene ready (the mark `trail:scene-drawn`: its first frames are drawn, behind the resume) and the scene opened (`trail:opened`: the resume gives way to it).
- **The longest stop** is the longest stretch in which the page's main thread is busy and cannot answer a scroll or a key (the browser's own "long task"), on the slow connection with the processor slowed four times. Each load is a first visit in a browser context of its own, since a browser that has run the code before starts it faster.
- **Frame work** is the time a frame's script takes plus the GPU's own time for what it drew, from a timer query (`EXT_disjoint_timer_query_webgl2`), so it is the cost of a frame, not the display's refresh interval. `gl.finish()` does not serve for this: Chromium returns from it before the drawing is done. Draw calls are counted at the WebGL calls themselves.
- `npm run size:check` reports the gzipped JavaScript and where it goes by package.
- In the browser, `?perf` shows draw calls, triangles, frame interval and the pixel ratio over the scene.

## Results

Taken on 2026-12-22 on an Apple M1 Pro laptop, 1280 × 720 CSS pixels at 2×.

### Load

Cache off, a first visit each time, the median of three runs, in seconds from the start of navigation. The slower processors are the browser's own throttle (4× and 6×), standing in for a mid-range and a low-end phone.

| Profile                         | First paint | Scene ready | Scene opened | Longest stop | Budget                     |
| ------------------------------- | ----------- | ----------- | ------------ | ------------ | -------------------------- |
| Fast (20 Mbps, 40 ms)           | 0.09        | 0.42        | 1.02         | under 0.05   | first paint 1 s, ready 2 s |
| Slow (1.6 Mbps, 150 ms)         | 0.23        | 2.05        | 2.65         | under 0.05   | ready 2.5 s                |
| Slow, processor 4× slower       | 0.30        | 2.43        | 3.03         | 0.15         | longest stop 0.2 s         |
| Fast, processor 6× slower       | 0.26        | 1.37        | 1.97         | 0.23         | none                       |
| Slow, second visit (cache warm) | 0.18        | 0.67        | 1.27         | under 0.05   | none                       |

The scene opens 0.6 s after it is ready, because the loading mark first says that it is about to. A scene ready within 0.4 s opens at once with no mark, which on a fast connection happens from the second load in a running browser on. A visitor who is reading keeps the resume until they press Open. The first load of a fresh browser also starts its GPU process, which can add more than a second to that run.

### Load, by stage

The same runs. The page marks each stage of the scene's start (`performance.mark('trail:<stage>')`, `src/state/stages.ts`): `shell` when the page's own script has run, `scene-chunk` when the scene's code has run, `canvas` when the renderer exists, `mounted` when the last of the scene's five steps is in place, `compiled` when the shaders compiled ahead are ready, and `reveal` when the reveal at home begins. `scene-drawn` is two frames after `mounted`, and `opened` is when the page shows the scene.

| Profile                         | Page's script run | Scene's code run | Renderer | Whole scene mounted | Scene ready | Long tasks                  |
| ------------------------------- | ----------------- | ---------------- | -------- | ------------------- | ----------- | --------------------------- |
| Fast                            | 0.18              | 0.26             | 0.35     | 0.38                | 0.42        | none                        |
| Slow                            | 1.14              | 1.88             | 1.97     | 2.01                | 2.05        | none                        |
| Slow, processor 4× slower       | 1.19              | 2.01             | 2.16     | 2.31                | 2.43        | 0.15, 0.08, 0.05            |
| Fast, processor 6× slower       | 0.34              | 0.64             | 0.90     | 1.16                | 1.37        | 0.23, 0.13, four under 0.09 |
| Slow, second visit (cache warm) | 0.35              | 0.53             | 0.62     | 0.63                | 0.67        | none                        |

- **The first paint needs the HTML alone.** The page's stylesheet is in it, and the resume is what it shows.
- **On a slow connection the wait is the download.** The script in the page's head asks for the scene's two chunks before the first paint, and they share the connection with the page's own script; from the scene's code running to its first frames is under 0.2 s.
- **On a slow processor it is the main thread**, in short pieces. The longest at 4× is running the scene's code (0.15 s). Building the scene, once a single stop of 0.23 s, is spread over five tasks (`Parts` in `scene/Scene.tsx`).
- **Nothing stalls after the first frames.** The shaders compiled ahead are ready by then on every profile, and no long task falls in the 4.5 s after them, which is the whole reveal.
- **A second visit** downloads nothing (the host answers each file "not changed"). The chunks are shown the moment they arrive (`src/ui/useChunk.ts`) and not through React's `lazy` and `Suspense`, which hold a suspended part back for up to 0.3 s.

### Frames at rest

Ranges are across three runs.

| View                  | Frame work, median | Frame work, 95th percentile | Draw calls |
| --------------------- | ------------------ | --------------------------- | ---------- |
| Home (the overlook)   | 4.0 to 4.9 ms      | 8.2 to 8.9 ms               | 87         |
| Career overview       | 1.7 to 3.1 ms      | 2.9 to 4.1 ms               | 85         |
| A career stop (seven) | 1.7 to 2.5 ms      | 2.4 to 4.5 ms               | 37 to 57   |
| Projects overview     | 2.6 to 2.7 ms      | 3.3 to 4.8 ms               | 117        |
| A project (six)       | 1.4 to 2.9 ms      | 2.4 to 5.4 ms               | 17 to 54   |
| Contact               | 2.3 to 2.4 ms      | 2.6 to 3.4 ms               | 88         |

Budget: 10 ms at the 95th percentile and 150 draw calls, in any view. Home comes closest to it; every other view is well inside. The budget leaves 40% of a 60 Hz frame free. It was 8 ms while frames were timed without the GPU's part.

The GPU's time depends on the clock it runs at, which the system lowers when there is little to draw, and on what other applications draw: the same view at home has frames from 2.7 ms to over 9 ms within one run, and its median falls from about 5 to about 3.5 ms when the GPU is kept busy. The build of 0.7.0, timed in turn with this one, costs the same. With other browsers drawing on the same machine, home has read 9.4 and 11 ms: take the measurement with nothing else running.

Earlier versions of this page gave 4 ms for home. Those figures came from `gl.finish()`, and are not comparable.

Home is the widest view: the whole basin, the town and the name on the horizon. It stays at 87 draw calls because small detail (names on boards, the models on the wagons, mileposts) is drawn only for a camera within 70 m of it.

### Frames during a move

Each of these includes the rider's ride and the camera following him. The moves to and from home are the descent from the rim and the way back up, about three seconds each.

| Move                                           | Frame work, 95th percentile | Slowest frame  | Most draw calls |
| ---------------------------------------------- | --------------------------- | -------------- | --------------- |
| The reveal at home (after the first 20 frames) | 7.5 to 8.6 ms               | 19 to 28 ms    | 90              |
| Home down to the current role                  | 7.6 to 9.3 ms               | 23 to 61 ms    | 147             |
| Along the whole street                         | 3.8 to 4.5 ms               | 7.3 to 8.7 ms  | 58              |
| To the projects overview                       | 3.3 to 3.9 ms               | 4.3 to 7.2 ms  | 113             |
| Across the wagon circle                        | 3.4 to 5.4 ms               | 6.9 to 10.4 ms | 113             |
| A project back up to home                      | 7.6 to 8.7 ms               | 11 to 15 ms    | 126             |
| Home down to a project                         | 6.0 to 7.2 ms               | 8.0 to 9.7 ms  | 128             |
| The current role back up to home               | 7.0 to 8.8 ms               | 9.8 to 13 ms   | 116             |

The moves that show the view from the rim cost what home costs. The adaptive resolution stayed at the device's full pixel ratio throughout.

The descent to the current role is the busiest moment, 147 draw calls against the budget of 150: part-way down, the camera is near enough to the camp and the street for their detail to be drawn while the far land is still in view. Its slowest frame is the one that first draws that detail, when the names' textures are uploaded; it takes from one and a half to four 60 Hz frames, once.

Every visible material compiles as soon as the scene mounts (`compileAsync` in `scene/Scene.tsx`), in parallel, instead of on the frame that first draws it. It does so only where the browser compiles in parallel (`KHR_parallel_shader_compile`); without that, compiling everything at once would hold back the first frame, and each material compiles when first drawn as before. Compiling ahead took the slowest frame of the page's opening from about 49 ms to about 24 ms, measured the same day with and without it on the earlier fireside home.

### Size

| What                                        | Gzipped | Ceiling | Budget |
| ------------------------------------------- | ------- | ------- | ------ |
| JavaScript before the resume is interactive | 73 kB   | 74 kB   | 80 kB  |
| All JavaScript, with the scene              | 285 kB  | 287 kB  | 320 kB |

three.js is 114 kB of it, React Three Fiber 51 kB, React 67 kB and the app 49 kB (each gzipped alone). `index.html` is 25 kB (8.7 kB gzipped) with the resume, the name's letters and the page's stylesheet in it (9.6 kB, 3 kB gzipped alone); the scene interface's 11 kB of styles comes with its chunk.

### Memory

| What                       | JavaScript heap | On the GPU                                    |
| -------------------------- | --------------- | --------------------------------------------- |
| The plain resume           | 1.3 MB          | nothing                                       |
| Home, after the reveal     | 8.5 MB          | 55 geometries, 2 textures, 24 shader programs |
| After visiting every place | 9.6 MB          | 124 geometries, 17 textures, 27 programs      |
| The same tour eight times  | 10.0 to 10.8 MB | the same                                      |

Places build their parts the first time they are seen and keep them; nothing on the GPU grows after one full tour. The heap, read after a forced collection, rises by about 0.1 MB for each further tour of all seventeen places. `?perf` records the GPU counts as data attributes on its overlay (and adds about 0.5 MB to the heap itself). Nothing else is downloaded: no models, textures or fonts.

### Project screenshots

Not part of the JavaScript, and not loaded until a project's panel is open (ADR 6). JPEG, at most 1280 px wide and 1000 px tall.

| Project    | Pictures | Weight |
| ---------- | -------- | ------ |
| solar      | 3        | 246 kB |
| stellar    | 3        | 159 kB |
| bubble-box | 3        | 168 kB |
| fore       | 3        | 320 kB |
| soundscape | 1        | 121 kB |
| elemental  | none     | 0      |

All together 1.0 MB; a visitor loads only the open project's, and each picture only when it is near the visible part of the strip. The largest single file is 131 kB.

## What keeps it cheap

- **One draw call per object.** A building, a wagon, the horse's body or the campfire's hearth is a list of simple shapes baked into one geometry with a color per vertex (`scene/build.ts`). Three shared materials draw nearly everything.
- **State swaps, it does not rebuild.** Lit and dark windows, the figure's kit at each stage and lit mileposts are prebuilt geometries or materials that are switched.
- **Nothing is drawn that cannot be read.** Names on boards, the models on the wagons and the mileposts are drawn only for a camera within 70 m (`scene/Near.tsx`); milepost lettering and the glow round the street lanterns only in the career space. From further off they are a few pixels.
- **Shadows without shadow maps.** A dark oval under each thing; the wagons' six are one mesh.
- **The scene mounts in steps.** Five tasks in place of one, all before the first frame, so the resume still answers a scroll or a key while the scene is built on a slow processor.
- **Shaders compile ahead.** Where the browser compiles in parallel, every visible material compiles once the scene mounts, so no frame waits for a shader the first time something comes into view.
- **No per-frame allocation.** Frame code mutates refs and reused objects.
- **The frame loop stops** while the page is hidden or the graphics context is lost.
- **three.js is tree-shaken** through a catalog of the classes the scene uses (ADR 2).
- **three's shader library is trimmed in the build** to the materials and features the scene uses (`scripts/three-shaders.ts`, ADR 2): 19 kB gzipped of 304.
- **Shader text is stripped in the build.** Comments, indentation and blank lines go from every template tagged `/* glsl */` (`scripts/glsl-strip.ts`); the minifier leaves shader text as written, since it is only a string to it. The shaders' notes are mostly JavaScript comments above them, so it saves little (about 0.1 KB gzipped); it keeps a new note inside a shader from costing bytes.

## Not yet measured

- A mid-range phone and Safari on an iPhone: the budget there is 30 frames a second, by lowering resolution first. It needs real devices.
