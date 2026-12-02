# Performance

Measured numbers for the production build, and how to take them again. The budgets are in `docs/standards.md`.

## How to measure

- `npm run perf` builds the app, serves it with `vite preview` and runs `e2e/perf/perf.spec.ts` in Chromium on the GPU, one test at a time, at twice the CSS resolution (a laptop's Retina screen) with the adaptive resolution pinned (`?quality=off`). It is not part of `npm run test:e2e`: run it before and after any change that could cost load or frame time.
- **Load** is taken three times with the cache off, on a "fast connection" (20 Mbps down, 40 ms round trip) and on Lighthouse's slow mobile profile (1.6 Mbps, 150 ms). Two moments are read: the resume painted (first contentful paint; the resume is in the HTML, ADR 5) and the scene drawn (the mark `trail:scene-drawn`, two frames after the renderer is ready, which is when the resume gives way to the scene).
- **Frame work** is the time one frame takes from the start of its callback to the end of the GPU's work (`gl.finish`), so it is the cost of a frame, not the display's refresh interval. Draw calls are counted at the WebGL calls themselves.
- `npm run size:check` reports the gzipped JavaScript and where it goes by package.
- In the browser, `?perf` shows draw calls, triangles, frame interval and the pixel ratio over the scene.

## Results

Taken on 2026-11-28 on a Apple M1 Pro laptop (the arrival's slowest frame on 2026-12-01), 1280 × 720 CSS pixels at 2×.

### Load

| Connection      | Resume painted | Scene drawn | Budget        |
| --------------- | -------------- | ----------- | ------------- |
| Fast (20 Mbps)  | 0.11 s         | 0.38 s      | 1 s and 2 s   |
| Slow (1.6 Mbps) | 0.36 s         | 2.01 s      | reported only |

The page asks for the scene's two chunks itself, one frame after the first paint, instead of waiting for the entry script to ask: on a fast connection that took the scene from about 0.44 s to 0.38 s. The first load of a fresh browser also starts its GPU process, which can add more than a second to that run. On the slow connection the scene's chunk (three.js) is what the two seconds are spent on; the resume is readable throughout.

### Frames at rest

| View                  | Frame work, 95th percentile | Draw calls |
| --------------------- | --------------------------- | ---------- |
| Home                  | 0.5 to 3.7 ms               | 84         |
| Career overview       | 0.6 to 4.0 ms               | 79         |
| A career stop (seven) | 0.4 to 3.1 ms               | 34 to 54   |
| Projects overview     | 0.6 ms                      | 105        |
| A project (six)       | 0.4 to 3.1 ms               | 15 to 51   |
| Contact               | 0.5 ms                      | 85         |

Budget: 8 ms at the 95th percentile and 150 draw calls, in any view. The ranges are across five runs: on this machine a view's frame work sits near 0.5 ms in some runs and near 3 ms in others, with nothing in between, which points at the browser's own scheduling and not the scene.

### Frames during a move

Each of these now includes the rider's ride and the camera following him.

| Move                                        | Frame work, 95th percentile | Slowest frame                  | Most draw calls |
| ------------------------------------------- | --------------------------- | ------------------------------ | --------------- |
| Arrival at home (after the first 20 frames) | 0.6 to 3.6 ms               | 23 to 25 ms (the first frames) | 113             |
| Home to the current role                    | 0.7 to 3.8 ms               | 9.9 ms                         | 104             |
| Along the whole street                      | 0.5 to 3.1 ms               | 8.0 ms                         | 54              |
| To the projects overview                    | 0.6 to 3.8 ms               | 5.3 ms                         | 101             |
| Across the wagon circle                     | 0.5 to 3.0 ms               | 4.1 ms                         | 101             |
| Back home                                   | 0.5 to 3.6 ms               | 4.7 ms                         | 85              |

The adaptive resolution stayed at the device's full pixel ratio throughout.

Every visible material compiles as soon as the scene mounts (`compileAsync` in `scene/Scene.tsx`), in parallel, instead of on the frame that first draws it. It does so only where the browser compiles in parallel (`KHR_parallel_shader_compile`); without that, compiling everything at once would hold back the first frame, and each material compiles when first drawn as before. Compiling ahead took the arrival's slowest frame from about 49 ms to about 24 ms, measured the same day with and without it. The moves are unchanged within the runs' spread.

### Size

| What                                        | Gzipped | Ceiling | Budget |
| ------------------------------------------- | ------- | ------- | ------ |
| JavaScript before the resume is interactive | 72 kB   | 73 kB   | 80 kB  |
| All JavaScript, with the scene              | 291 kB  | 293 kB  | 320 kB |

three.js is 133 kB of it, React Three Fiber 51 kB, React 67 kB and the app 37 kB (each gzipped alone). `index.html` is 11 kB with the resume in it. The page's stylesheet, which the first paint waits for, is 4 kB (1.5 kB gzipped); the scene interface's 10 kB comes with its chunk.

### Memory

| What                           | JavaScript heap | On the GPU                                     |
| ------------------------------ | --------------- | ---------------------------------------------- |
| The plain resume               | 1.3 MB          | nothing                                        |
| Home, after the arrival        | 8.0 MB          | 80 geometries, 14 textures, 15 shader programs |
| After visiting every place     | 8.7 to 8.8 MB   | 103 geometries, 17 textures, 19 programs       |
| The same tour three times over | 8.7 to 8.8 MB   | the same                                       |

Places build their parts the first time they are seen and keep them; nothing grows after one full tour. `?perf` records the GPU counts as data attributes on its overlay. Nothing else is downloaded: no models, textures or fonts.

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
- **Nothing is drawn that cannot be read.** Milepost lettering and the glow round the street lanterns are drawn only in the career space; from the camp they are a few pixels.
- **Shadows without shadow maps.** A dark oval under each thing; the wagons' six are one mesh.
- **Shaders compile ahead.** Where the browser compiles in parallel, every visible material compiles once the scene mounts, so no frame waits for a shader the first time something comes into view.
- **No per-frame allocation.** Frame code mutates refs and reused objects.
- **The frame loop stops** while the page is hidden or the graphics context is lost.
- **three.js is tree-shaken** through a catalogue of the classes the scene uses (ADR 2).

## Not yet measured

- A mid-range phone and Safari on an iPhone: the budget there is 30 frames a second, by lowering resolution first. It needs real devices.
