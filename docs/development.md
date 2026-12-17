# Development

How to check, release and maintain trail. To run it, see the [README](../README.md#run-it).

## Check it

The browser tests need Playwright's browsers once: `npx playwright install chromium webkit`.

```bash
npm run check      # types, lint, formatting, unit tests, docs, bundle size
npm run test:e2e   # the production build in Chromium, WebKit and a phone-sized WebKit
npm run perf       # load times, frame work and draw calls on the GPU
npm run test:pages # the production build under /trail/, as GitHub Pages serves it
npm run shots      # retakes the link-preview card, public/social-card.jpg, on the GPU
```

Address switches for looking at the scene: `?perf` shows draw calls and frame times, `?quality=off` pins the resolution, `?overlook` makes home the overlook on the rim, and with it `?name=monument` (the default), `?name=sky` or `?name=rays` picks how the name on the horizon is drawn and `?fx` adds the screen passes (rays and bloom) (`src/state/flags.ts`).

`check` also reads the README and fails on development detail there (commands like these, CI, release steps, agent files): that belongs in this file.

## Release

The live site is https://nwangemann.github.io/trail/. Move the changelog's Unreleased entries under a new version heading, set `version` in `package.json`, then tag and push, for example `git tag v0.1.0 && git push origin v0.1.0`. The tag deploys itself to GitHub Pages (`.github/workflows/deploy.yml`, [ADR 7](adr/0007-pages-deploy.md)); `main` alone never goes live.

## Refresh the pinned projects

```bash
GITHUB_TOKEN=$(gh auth token) npm run pinned
```

Or on GitHub, from the Actions tab (**refresh-pinned**, Run workflow) or from a terminal:

```bash
gh workflow run refresh-pinned.yml
```

The workflow runs only when started by hand. If the pinned list changed, it runs the checks, commits `src/content/pinned.json` to `main` and deploys that commit (so `main` as it stands goes live: untick `deploy` if it is not ready); with no change it does nothing.
