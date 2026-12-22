# Development

How to check, release and maintain trail. To run it, see the [README](../README.md#run-it).

## Check it

The browser tests need Playwright's browsers once: `npx playwright install chromium webkit`.

```bash
npm run check      # types, lint, formatting, unit tests, docs, bundle size
npm run test:changed # only the browser tests the uncommitted change can affect, in Chromium
npm run test:e2e   # the production build in Chromium, WebKit and a phone-sized WebKit
npm run perf       # load times, frame work and draw calls on the GPU
npm run test:pages # the production build under /trail/, as GitHub Pages serves it
npm run shots      # retakes the link-preview card, public/social-card.jpg, on the GPU
```

`test:changed` (`scripts/e2e-pick.mjs`) reads the uncommitted paths (`-- --base <ref>` adds the commits since a ref; `-- --dry` only prints the choice; `-- --project webkit` or `phone` picks another browser). A path that cannot reach the page (docs, unit tests, upkeep scripts) runs nothing; any other runs the smoke set (`smoke`, `nojs`, `fallback`) plus the specs its rules name; a change to dependencies, the build config or the build's own plugins runs every spec. A new spec, or a module a spec depends on, gets a rule there; a unit test fails if a rule names a spec that does not exist. `test:e2e` stays the full run before a release.

Address switches for looking at the scene: `?perf` shows draw calls and frame times, and `?quality=off` pins the resolution.

`check` also reads the README and fails on development detail there (commands like these, CI, release steps, agent files): that belongs in this file.

## Release

The live site is https://nwangemann.github.io/trail/. Move the changelog's Unreleased entries under a new version heading, set `version` in `package.json`, then tag and push, for example `git tag v0.1.0 && git push origin v0.1.0`. The tag deploys itself to GitHub Pages (`.github/workflows/deploy.yml`, [ADR 7](adr/0007-pages-deploy.md)); `main` alone never goes live.

## Refresh the projects

`src/content/repositories.json` lists the six projects, chosen and ordered by hand. This updates their description, links, language and topics from GitHub, and never adds, drops or reorders one (`-- --dry` prints the result and writes nothing):

```bash
GITHUB_TOKEN=$(gh auth token) npm run projects:refresh
```

Or on GitHub, from the Actions tab (**refresh-projects**, Run workflow) or from a terminal:

```bash
gh workflow run refresh-projects.yml
```

The workflow runs only when started by hand. It also refreshes the screenshots (below): it fetches the `docs` folder of each project's repository and runs the same script. If a fact or a picture changed, it runs the checks, commits what changed (`src/content/repositories.json`, the pictures, their sizes and the lock file) to `main` and deploys that commit (so `main` as it stands goes live: untick `deploy` if it is not ready); with no change it does nothing.

## Refresh the screenshots

The pictures on the projects' panels are copies of the pictures in the projects' own READMEs ([ADR 6](adr/0006-project-screenshots.md)). With the projects' repositories checked out beside this one:

```bash
npm run screenshots
```

To read them from another folder, name it: `node scripts/copy-screenshots.mjs <folder>`. `--list` prints the repositories it reads, which is how the workflow knows what to fetch. The script resizes with `sips` on macOS and with ImageMagick elsewhere. It writes a picture only when its source has changed since the last run (`scripts/screenshots.lock.json` remembers each source), and writes every picture's size to `src/content/screenshots.json`. Commit the pictures and both files together.
