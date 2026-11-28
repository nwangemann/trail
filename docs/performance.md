# Performance

Measured numbers for the production build, and how to take them again. The budgets are in `docs/standards.md`.

## How to measure

- `npm run perf` builds the app, serves it with `vite preview` and runs `e2e/perf/perf.spec.ts` in Chromium on the GPU, one test at a time, at twice the CSS resolution (a laptop's Retina screen) with the adaptive resolution pinned (`?quality=off`). It is not part of `npm run test:e2e`: run it before and after any change that could cost load or frame time.
- **Load** is taken three times with the cache off, on a "fast connection" (20 Mbps down, 40 ms round trip) and on Lighthouse's slow mobile profile (1.6 Mbps, 150 ms). Two moments are read: the resume painted (first contentful paint; the resume is in the HTML, ADR 5) and the scene drawn (the mark `trail:scene-drawn`, two frames after the renderer is ready, which is when the resume gives way to the scene).
- **Frame work** is the time one frame takes from the start of its callback to the end of the GPU's work (`gl.finish`), so it is the cost of a frame, not the display's refresh interval. Draw calls are counted at the WebGL calls themselves.
- `npm run size:check` reports the gzipped JavaScript and where it goes by package.
- In the browser, `?perf` shows draw calls, triangles, frame interval and the pixel ratio over the scene.

## Results

Taken on 2026-11-28 on a Apple M1 Pro laptop, 1280 × 720 CSS pixels at 2×.

### Load

| Connection      | Resume painted | Scene drawn | Budget        |
| --------------- | -------------- | ----------- | ------------- |
| Fast (20 Mbps)  | 0.12 s         | 0.58 s      | 1 s and 2 s   |
| Slow (1.6 Mbps) | 0.38 s         | 2.16 s      | reported only |

The first load of a fresh browser also starts its GPU process: that run drew the scene at about 1.8 s, the two after it at 0.58 s. On the slow connection the scene's chunk (three.js) is what the two seconds are spent on; the resume is readable throughout.

### Frames at rest

| View                  | Frame work, median | Frame work, 95th percentile | Draw calls |
| --------------------- | ------------------ | --------------------------- | ---------- |
| Home                  | 0.4 ms             | 0.6 ms                      | 89         |
| Career overview       | 0.5 ms             | 0.6 ms                      | 105        |
| A career stop (seven) | 0.3 to 0.4 ms      | 0.4 to 0.6 ms               | 34 to 54   |
| Projects overview     | 0.4 ms             | 0.6 ms                      | 123        |
| A project (six)       | 0.2 to 0.3 ms      | 0.4 to 0.7 ms               | 15 to 47   |
| Contact               | 0.4 ms             | 0.5 ms                      | 51         |

Budget: 8 ms at the 95th percentile and 150 draw calls, in any view.

### Frames during a move

| Move                                        | Frame work, 95th percentile | Slowest frame                                 | Most draw calls |
| ------------------------------------------- | --------------------------- | --------------------------------------------- | --------------- |
| Arrival at home (after the first 20 frames) | 3.3 ms                      | 46 ms (the first frame: shaders and geometry) | 126             |
| Home to the last stop                       | 0.7 ms                      | 8.9 ms                                        | 135             |
| Along the whole street                      | 0.5 ms                      | 4.4 ms                                        | 55              |
| To the projects overview                    | 0.6 ms                      | 2.6 ms                                        | 125             |
| Across the wagon circle                     | 0.5 ms                      | 0.6 ms                                        | 123             |
| Back home                                   | 0.6 ms                      | 0.6 ms                                        | 90              |

Run to run, the 95th percentile during a move has been between 0.5 and 3.8 ms on this machine. The adaptive resolution stayed at the device's full pixel ratio throughout.

### Size

| What                                        | Gzipped | Ceiling | Budget |
| ------------------------------------------- | ------- | ------- | ------ |
| JavaScript before the resume is interactive | 73 kB   | 75 kB   | 80 kB  |
| All JavaScript, with the scene              | 287 kB  | 290 kB  | 320 kB |

three.js is 133 kB of it, React Three Fiber 51 kB, React 67 kB and the app 33 kB. `index.html` is 9 kB with the resume in it, and the stylesheet 11 kB. Nothing else is downloaded: no models, textures or fonts.

## What keeps it cheap

- **One draw call per object.** A building, a wagon, the horse's body or the campfire's hearth is a list of simple shapes baked into one geometry with a colour per vertex (`scene/build.ts`). Three shared materials draw nearly everything.
- **State swaps, it does not rebuild.** Lit and dark windows, the figure's kit at each stage and lit mileposts are prebuilt geometries or materials that are switched.
- **Nothing is drawn that cannot be read.** Milepost lettering and the glow round the street lanterns are drawn only in the career space; from the camp they are a few pixels.
- **Shadows without shadow maps.** A dark oval under each thing; the wagons' six are one mesh.
- **No per-frame allocation.** Frame code mutates refs and reused objects.
- **The frame loop stops** while the page is hidden or the graphics context is lost.
- **three.js is tree-shaken** through a catalogue of the classes the scene uses (ADR 2).

## Not yet measured

- A mid-range phone and Safari on an iPhone: the budget there is 30 frames a second, by lowering resolution first. It needs real devices.
