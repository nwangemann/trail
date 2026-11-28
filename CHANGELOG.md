# Changelog

## Unreleased

- Project scaffold: Vite, React, strict TypeScript, oxlint, Prettier, Vitest, Playwright, commit hooks and docs.
- Resume content as typed data (`src/content`), shown as a plain HTML page.
- Pinned repositories fetched by `npm run pinned` into `src/content/pinned.json`.
- The 3D scene's shell: a grey-box world (one box per object) with a guided camera that follows the address. Stations frame each subject for any screen shape and keep it clear of the panel area; long moves arc over the camp.
- `?plain` shows the plain resume; a device without WebGL gets it automatically.
- Core modules: links (`route.ts`), world layout and camera stations (`layout.ts`), colours (`palette.ts`), damping, adaptive resolution and frame statistics.
