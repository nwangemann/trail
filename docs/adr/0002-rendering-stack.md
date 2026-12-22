# 2. Rendering: three.js and React Three Fiber, and nothing else

- Status: accepted
- Date: 2026-11-27

## Context

The scene must look striking, start fast and run on phones. The priorities, in order: impressive, then performant, then broadly compatible. Every library added to a 3D page is paid for in download size by every visitor.

## Options

- **three.js with React Three Fiber only.** The scene is a React tree; three.js is tree-shaken to the classes used. Text, glow and helpers are written here.
- **Add drei.** Many ready helpers (text, cameras, loaders), but it is easy to pull in tens of kilobytes for a few lines of use, and its text needs a font download.
- **Add a post-processing library for bloom.** Real bloom looks good on fire and lanterns, but it adds a library, extra render passes on every frame, and its cost is highest on the phones with the least to spare.
- **Model files (glTF).** Richer characters, but downloads at start-up, a loader, and licenses to track.
- **WebGPU renderer.** Not yet available everywhere; no benefit for a scene this size.

## Decision

- three.js through React Three Fiber, WebGL 2. No drei, no post-processing library.
- All geometry is built in code from simple shapes. No model, texture or font files are downloaded at start-up.
- Short text in the world (signs, name boards) is drawn to canvas textures with the system font. Anything longer is DOM over the canvas.
- Glow is done with additive, unlit materials and sprite halos.
- Only the three.js classes in use are registered with React Three Fiber, as in solar, so the rest is left out of the bundle.
- The scene is a lazily loaded chunk. The plain resume paints first and does not wait for it.

## Consequences

- The whole page stays within the size budget in `docs/standards.md`, and start-up needs one HTML file, one stylesheet and two scripts.
- Characters are stylized and simple. If the cowboy, horse or cactus cannot be made to look good from code, a small compressed model for that one character is the fallback, by a new ADR that records its size and license.
- Bloom can be revisited after the scene is complete, with its measured frame cost on a phone in the ADR.

## Amendment, 2026-12-22: the shader library is trimmed in the build

three keeps the shader text of every built-in material in one library, and the bundler cannot shake a string out of an object. The scene draws with three of those materials (basic, Lambert, sprite) and its own shaders.

- A build plugin (`scripts/three-shaders.ts`) rewrites the library as three's file is read: the shader pairs of the materials the scene does not use, and every chunk only they include, become empty strings, and what stays loses the branches behind features the scene never turns on (shadows, morphing, skinning, the texture maps beyond `map`, tone mapping, clipping planes, spot and area lights).
- All the JavaScript falls from 304 to 285 kB gzipped. Eight views of the build, taken before and after under reduced motion, are the same picture byte for byte.
- Build only. The dev server keeps the whole library, so a material or feature outside the plugin's lists works there and draws nothing in the build until the lists name it. A test reads the scene's source and fails on any feature whose text was removed, and on any chunk a shader of the scene's own includes that the plugin does not keep.
- The plugin throws when three's file is not laid out as it expects, so an upgrade of three that moves the library fails the build and does not pass through untrimmed.
