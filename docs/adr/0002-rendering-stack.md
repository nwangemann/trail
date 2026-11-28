# 2. Rendering: three.js and React Three Fiber, and nothing else

- Status: accepted
- Date: 2026-11-27

## Context

The scene must look striking, start fast and run on phones. The priorities, in order: impressive, then performant, then broadly compatible. Every library added to a 3D page is paid for in download size by every visitor.

## Options

- **three.js with React Three Fiber only.** The scene is a React tree; three.js is tree-shaken to the classes used. Text, glow and helpers are written here.
- **Add drei.** Many ready helpers (text, cameras, loaders), but it is easy to pull in tens of kilobytes for a few lines of use, and its text needs a font download.
- **Add a post-processing library for bloom.** Real bloom looks good on fire and lanterns, but it adds a library, extra render passes on every frame, and its cost is highest on the phones with the least to spare.
- **Model files (glTF).** Richer characters, but downloads at start-up, a loader, and licences to track.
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
- Characters are stylised and simple. If the cowboy, horse or cactus cannot be made to look good from code, a small compressed model for that one character is the fallback, by a new ADR that records its size and licence.
- Bloom can be revisited after the scene is complete, with its measured frame cost on a phone in the ADR.
