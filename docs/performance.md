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

| Connection      | First paint    | Scene drawn    | Budget        |
| --------------- | -------------- | -------------- | ------------- |
| Fast (20 Mbps)  | 0.11 to 0.12 s | 0.38 to 0.40 s | 1 s and 2 s   |
| Slow (1.6 Mbps) | 0.38 to 0.39 s | 2.11 s         | reported only |

The page asks for the scene's two chunks itself, from the script in its head, instead of waiting for the entry script to ask: on a fast connection that took the scene from about 0.44 s to 0.38 s. The table is from before the stylesheet went into the page; "Load, by stage" below has the first paint since. The first load of a fresh browser also starts its GPU process, which can add more than a second to that run. On the slow connection the scene's chunk (three.js) is what the two seconds are spent on; the loading sky with the name is on screen throughout, with a link to the plain resume on it.

### Load, by stage

Taken on 2026-12-22 on the same machine, 1280 × 720 at 2×, cache off, the median of three runs, in seconds from the start of navigation. The machine was busy with other work throughout (a load average of 30 to 55), so read each figure as within about a tenth. The page marks each stage of the scene's start (`performance.mark('trail:<stage>')`, `src/state/stages.ts`): `shell` when the page's own script has run, `scene-chunk` when the scene's code has run, `canvas` when the renderer exists, `mounted` when the whole scene is in place, `compiled` when the shaders compiled ahead are ready, and `reveal` when the reveal at home begins; `scene-drawn` is two frames after the renderer. The slower processors are the browser's own throttle (4× and 6×), standing in for a mid-range and a low-end phone.

| Profile                         | First paint | Page's script run | Scene's code arrived | Code run | Renderer | First frames | Long tasks from the scene's code arriving |
| ------------------------------- | ----------- | ----------------- | -------------------- | -------- | -------- | ------------ | ----------------------------------------- |
| Fast (20 Mbps, 40 ms)           | 0.12        | 0.15              | 0.25                 | 0.29     | 0.40     | 0.44         | 0.06                                      |
| Slow (1.6 Mbps, 150 ms)         | 0.37        | 1.00              | 1.95                 | 1.99     | 2.12     | 2.16         | 0.09                                      |
| Slow, processor 4× slower       | 0.42        | 1.06              | 1.97                 | 2.14     | 2.42     | 2.61         | 0.16, 0.28, 0.07                          |
| Fast, processor 6× slower       | 0.22        | 0.31              | 0.30                 | 0.66     | 1.42     | 1.72         | 0.27, 0.45, 0.16                          |
| Slow, second visit (cache warm) | 0.34        | 0.35              | from cache           | 0.52     | 0.91     | 0.96         | none over 0.05                            |

- **On a slow connection the wait is the download.** The HTML is there at 0.19 s; the first paint waits a further 0.18 s for the stylesheet, and the scene's code is asked for only after that paint. The scene's code then takes 1.6 of the 2.16 s.
- **On a slow processor it is the main thread.** Between the scene's code arriving and the first frames there are three long tasks: running the code, building the scene, and the first draw. At 4× the longest is 0.28 s; at 6×, 0.45 s.
- **Nothing stalls after the first frames.** The shaders compiled ahead are ready within a few milliseconds of the first frames on every profile, and no long task falls in the 4.5 s after them, which is the whole reveal.
- **A second visit** downloads nothing (the host answers each file "not changed"), and still takes 0.4 s from the scene's code to the renderer with no long task in it.

After the stylesheet went into the page and the scene's request moved ahead of the first paint (2026-12-22), the same run, taken twice in turn with the build before it:

| Profile                   | First paint      | Scene's code asked for | First frames     |
| ------------------------- | ---------------- | ---------------------- | ---------------- |
| Fast                      | 0.08 (from 0.14) | 0.05 (from 0.11)       | 0.43 (from 0.45) |
| Slow                      | 0.21 (from 0.37) | 0.18 (from 0.36)       | 2.13 (from 2.16) |
| Slow, processor 4× slower | 0.28 (from 0.42) | 0.21 (from 0.38)       | 2.61 (from 2.66) |
| Slow, second visit        | 0.19 (from 0.34) | 0.18 (from 0.33)       | 0.98 (from 0.98) |

The first paint now needs the HTML alone. The scene's first frames barely move: on a slow connection the scene's code and the page's own script share one connection's worth of bytes, so asking sooner changes the order they arrive in and not the total. The differences in the last column are within what two runs of the same build give.

The scene's two chunks are then shown the moment they arrive (`src/ui/useChunk.ts`) and no longer through React's `lazy` and `Suspense`, which hold back a suspended part for up to 0.3 s after its placeholder last showed. That wait was the unexplained 0.4 s of the second visit. Taken twice in turn with the build before it, the machine quieter than above (a load average of 6 to 8):

| Profile            | Scene's code run | Renderer         | First frames     |
| ------------------ | ---------------- | ---------------- | ---------------- |
| Fast               | 0.26 (from 0.26) | 0.38 (from 0.38) | 0.42 (from 0.42) |
| Slow, second visit | 0.53 (from 0.53) | 0.63 (from 0.93) | 0.67 (from 0.96) |

A second visit on a slow connection reaches its first frames 0.3 s sooner. A first visit is unchanged: there the scene's code arrives after the wait would have ended anyway.

### Frames at rest

| View                  | Frame work, 95th percentile | Draw calls |
| --------------------- | --------------------------- | ---------- |
| Home (the overlook)   | 3.4 to 4.1 ms               | 86         |
| Career overview       | 3.3 to 4.0 ms               | 85         |
| A career stop (seven) | 2.5 to 4.0 ms               | 37 to 57   |
| Projects overview     | 3.6 to 4.2 ms               | 118        |
| A project (six)       | 2.2 to 3.6 ms               | 17 to 54   |
| Contact               | 3.0 to 3.8 ms               | 89         |

Budget: 8 ms at the 95th percentile and 150 draw calls, in any view. A view's frame work varies by about a millisecond from run to run on this machine, with the same draw calls each time, which points at the browser's own scheduling and not the scene.

Home is the widest view: the whole basin, the town and the name on the horizon. It stays at 86 draw calls because small detail (names on boards, the models on the wagons, mileposts) is drawn only for a camera within 70 m of it.

### Frames during a move

Each of these includes the rider's ride and the camera following him. The moves to and from home are the descent from the rim and the way back up, about three seconds each.

| Move                                           | Frame work, 95th percentile | Slowest frame            | Most draw calls |
| ---------------------------------------------- | --------------------------- | ------------------------ | --------------- |
| The reveal at home (after the first 20 frames) | 3.4 to 3.6 ms               | 13 ms (the first frames) | 89              |
| Home down to the current role                  | 3.3 to 4.0 ms               | 10 to 17 ms              | 147             |
| Along the whole street                         | 2.7 to 3.2 ms               | 7.2 to 9.5 ms            | 58              |
| To the projects overview                       | 2.8 to 3.6 ms               | 4.1 to 7.3 ms            | 113             |
| Across the wagon circle                        | 2.6 to 2.7 ms               | 3.8 to 5.9 ms            | 113             |
| A project back up to home                      | 3.0 to 3.5 ms               | 4.3 to 6.5 ms            | 126             |
| Home down to a project                         | 3.0 to 3.3 ms               | 4.5 to 4.8 ms            | 129             |
| The current role back up to home               | 3.1 to 3.5 ms               | 4.6 to 5.2 ms            | 118             |

The adaptive resolution stayed at the device's full pixel ratio throughout.

The descent to the current role is the busiest moment, 147 draw calls against the budget of 150: part-way down, the camera is near enough to the camp and the street for their detail to be drawn while the far land is still in view. Its slowest frame is the one that first draws that detail, when the names' textures are uploaded; it is about one 60 Hz frame.

Every visible material compiles as soon as the scene mounts (`compileAsync` in `scene/Scene.tsx`), in parallel, instead of on the frame that first draws it. It does so only where the browser compiles in parallel (`KHR_parallel_shader_compile`); without that, compiling everything at once would hold back the first frame, and each material compiles when first drawn as before. Compiling ahead took the slowest frame of the page's opening from about 49 ms to about 24 ms, measured the same day with and without it on the earlier fireside home.

### Size

| What                                        | Gzipped | Ceiling | Budget |
| ------------------------------------------- | ------- | ------- | ------ |
| JavaScript before the resume is interactive | 73 kB   | 74 kB   | 80 kB  |
| All JavaScript, with the scene              | 285 kB  | 287 kB  | 320 kB |

three.js is 133 kB of it, React Three Fiber 51 kB, React 67 kB and the app 48 kB (each gzipped alone). `index.html` is 20 kB (7.5 kB gzipped) with the resume, the loading sky's name and the page's stylesheet in it (5 kB, 1.9 kB gzipped); the scene interface's 11 kB of styles comes with its chunk.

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
- **Shaders compile ahead.** Where the browser compiles in parallel, every visible material compiles once the scene mounts, so no frame waits for a shader the first time something comes into view.
- **No per-frame allocation.** Frame code mutates refs and reused objects.
- **The frame loop stops** while the page is hidden or the graphics context is lost.
- **three.js is tree-shaken** through a catalog of the classes the scene uses (ADR 2).
- **three's shader library is trimmed in the build** to the materials and features the scene uses (`scripts/three-shaders.ts`, ADR 2): 19 kB gzipped of 304.
- **Shader text is stripped in the build.** Comments, indentation and blank lines go from every template tagged `/* glsl */` (`scripts/glsl-strip.ts`); the minifier leaves shader text as written, since it is only a string to it. The shaders' notes are mostly JavaScript comments above them, so it saves little (about 0.1 KB gzipped); it keeps a new note inside a shader from costing bytes.

## Not yet measured

- A mid-range phone and Safari on an iPhone: the budget there is 30 frames a second, by lowering resolution first. It needs real devices.
