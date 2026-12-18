# Performance

Measured numbers for the production build, and how to take them again. The budgets are in `docs/standards.md`.

## How to measure

- `npm run perf` builds the app, serves it with `vite preview` and runs `e2e/perf/perf.spec.ts` in Chromium on the GPU, one test at a time, at twice the CSS resolution (a laptop's Retina screen) with the adaptive resolution pinned (`?quality=off`). It is not part of `npm run test:e2e`: run it before and after any change that could cost load or frame time.
- **Load** is taken three times with the cache off, on a "fast connection" (20 Mbps down, 40 ms round trip) and on Lighthouse's slow mobile profile (1.6 Mbps, 150 ms). Two moments are read: the first paint (first contentful paint: the loading sky with the name, or the resume where the scene cannot load; both are in the HTML, ADR 5) and the scene drawn (the mark `trail:scene-drawn`, two frames after the renderer is ready, which is when the resume gives way to the scene).
- **Frame work** is the time one frame takes from the start of its callback to the end of the GPU's work (`gl.finish`), so it is the cost of a frame, not the display's refresh interval. Draw calls are counted at the WebGL calls themselves.
- `npm run size:check` reports the gzipped JavaScript and where it goes by package.
- In the browser, `?perf` shows draw calls, triangles, frame interval and the pixel ratio over the scene.

## Results

Taken on 2026-12-17 on a Apple M1 Pro laptop, 1280 × 720 CSS pixels at 2×. Ranges are across three runs.

### Load

| Connection      | Resume painted | Scene drawn | Budget        |
| --------------- | -------------- | ----------- | ------------- |
| Fast (20 Mbps)  | 0.11 s         | 0.38 s      | 1 s and 2 s   |
| Slow (1.6 Mbps) | 0.37 s         | 2.08 s      | reported only |

The page asks for the scene's two chunks itself, one frame after the first paint, instead of waiting for the entry script to ask: on a fast connection that took the scene from about 0.44 s to 0.38 s. The first load of a fresh browser also starts its GPU process, which can add more than a second to that run. On the slow connection the scene's chunk (three.js) is what the two seconds are spent on; the resume is readable throughout.

### Frames at rest

| View                  | Frame work, 95th percentile | Draw calls |
| --------------------- | --------------------------- | ---------- |
| Home (the overlook)   | 3.1 to 3.6 ms               | 86         |
| Career overview       | 2.5 to 3.4 ms               | 85         |
| A career stop (seven) | 2.0 to 3.4 ms               | 37 to 57   |
| Projects overview     | 3.2 to 3.5 ms               | 118        |
| A project (six)       | 0.9 to 3.4 ms               | 17 to 54   |
| Contact               | 0.8 to 3.6 ms               | 89         |

Budget: 8 ms at the 95th percentile and 150 draw calls, in any view. On this machine a view's frame work sits near 0.5 ms in some runs and near 3 ms in others, with little in between, which points at the browser's own scheduling and not the scene.

Home is the widest view: the whole basin, the town and the name on the horizon. It stays at 86 draw calls because small detail (names on boards, the models on the wagons, mileposts) is drawn only for a camera within 70 m of it.

### Frames during a move

Each of these includes the rider's ride and the camera following him. The moves to and from home are the descent from the rim and the way back up, about three seconds each.

| Move                                           | Frame work, 95th percentile | Slowest frame                  | Most draw calls |
| ---------------------------------------------- | --------------------------- | ------------------------------ | --------------- |
| The reveal at home (after the first 20 frames) | 3.1 to 3.7 ms               | 12 to 14 ms (the first frames) | 89              |
| Home down to the current role                  | 2.7 to 3.5 ms               | 11 to 16 ms                    | 147             |
| Along the whole street                         | 1.9 to 3.2 ms               | 5.7 to 9.5 ms                  | 58              |
| To the projects overview                       | 2.7 to 2.8 ms               | 4.1 to 5.0 ms                  | 113             |
| Across the wagon circle                        | 2.7 to 2.8 ms               | 4.0 to 5.8 ms                  | 113             |
| A project back up to home                      | 2.8 to 3.6 ms               | 4.7 to 6.6 ms                  | 126             |
| Home down to a project                         | 1.9 to 3.5 ms               | 3.2 to 7.9 ms                  | 129             |
| The current role back up to home               | 3.0 to 3.2 ms               | 4.1 to 9.7 ms                  | 118             |

The adaptive resolution stayed at the device's full pixel ratio throughout.

The descent to the current role is the busiest moment, 147 draw calls against the budget of 150: part-way down, the camera is near enough to the camp and the street for their detail to be drawn while the far land is still in view. Its slowest frame is the one that first draws that detail, when the names' textures are uploaded; it is under one 60 Hz frame.

Every visible material compiles as soon as the scene mounts (`compileAsync` in `scene/Scene.tsx`), in parallel, instead of on the frame that first draws it. It does so only where the browser compiles in parallel (`KHR_parallel_shader_compile`); without that, compiling everything at once would hold back the first frame, and each material compiles when first drawn as before. Compiling ahead took the slowest frame of the page's opening from about 49 ms to about 24 ms, measured the same day with and without it on the earlier fireside home.

### Size

| What                                        | Gzipped | Ceiling | Budget |
| ------------------------------------------- | ------- | ------- | ------ |
| JavaScript before the resume is interactive | 72 kB   | 73 kB   | 80 kB  |
| All JavaScript, with the scene              | 300 kB  | 306 kB  | 320 kB |

three.js is 133 kB of it, React Three Fiber 51 kB, React 67 kB and the app 46 kB (each gzipped alone). `index.html` is 11 kB with the resume in it. The page's stylesheet, which the first paint waits for, is 4 kB (1.5 kB gzipped); the scene interface's 10 kB comes with its chunk.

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
| raindrop   | 3        | 408 kB |
| solar      | 3        | 246 kB |
| stellar    | 3        | 159 kB |
| bubble-box | 3        | 168 kB |
| fore       | 3        | 320 kB |
| elemental  | none     | 0      |

All together 1.3 MB; a visitor loads only the open project's, and each picture only when it is near the visible part of the strip. The largest single file is 185 kB.

## What keeps it cheap

- **One draw call per object.** A building, a wagon, the horse's body or the campfire's hearth is a list of simple shapes baked into one geometry with a colour per vertex (`scene/build.ts`). Three shared materials draw nearly everything.
- **State swaps, it does not rebuild.** Lit and dark windows, the figure's kit at each stage and lit mileposts are prebuilt geometries or materials that are switched.
- **Nothing is drawn that cannot be read.** Names on boards, the models on the wagons and the mileposts are drawn only for a camera within 70 m (`scene/Near.tsx`); milepost lettering and the glow round the street lanterns only in the career space. From further off they are a few pixels.
- **Shadows without shadow maps.** A dark oval under each thing; the wagons' six are one mesh.
- **Shaders compile ahead.** Where the browser compiles in parallel, every visible material compiles once the scene mounts, so no frame waits for a shader the first time something comes into view.
- **No per-frame allocation.** Frame code mutates refs and reused objects.
- **The frame loop stops** while the page is hidden or the graphics context is lost.
- **three.js is tree-shaken** through a catalogue of the classes the scene uses (ADR 2).

## Not yet measured

- A mid-range phone and Safari on an iPhone: the budget there is 30 frames a second, by lowering resolution first. It needs real devices.
