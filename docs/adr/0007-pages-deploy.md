# 7. Deploying releases to GitHub Pages

- Status: accepted
- Date: 2026-11-28

## Context

trail is a static build: Vite, no server, the resume prerendered into `index.html` (ADR 5), no runtime API calls (ADR 4). It needs a public URL. `main` carries work between releases, so what goes live should be a release, not every push. solar, built on the same stack, deploys this way (its ADR 15), and this decision copies it.

## Options

- **GitHub Pages from a workflow.** Free for a public repository, same account as the code, no extra secrets. Serves under `/<repo>/`, so the build needs a base path. No custom headers.
- **A third-party static host** (Netlify, Cloudflare Pages, Vercel). Preview deploys and custom headers, but another account, another integration and its own terms.
- **Deploy every push to `main`.** Always fresh, but publishes work in progress.

## Decision

GitHub Pages, deployed by `.github/workflows/deploy.yml`, copied from solar unchanged:

- Pushing a `v*` tag builds that tag and deploys it. A manual run (`workflow_dispatch`) deploys the ref it is given, or the latest `v*` tag when empty.
- The build runs `npm run build -- --base "/<repo>/"`. The base is set only there, so local dev, `vite preview` and the browser tests keep `/`.
- Every asset path goes through Vite: screenshots are requested as `import.meta.env.BASE_URL + path`, the prerender writes the early-loaded scene chunks under the base, and `index.html`'s icon is rewritten by the build.
- **The base path is tested.** `npm run test:pages` (`playwright.pages.config.ts`, `e2e/pages/`) builds with `--base /trail/`, serves it on port 4179 and fails on any request outside `/trail/` or answered with an error, while it loads the scene, opens each space by its link, opens a project with screenshots and loads the plain page and its icon. CI runs it after the browser tests.
- Deep links are hash-based (`#/career/<stop>`, ADR 3), so Pages needs no 404 fallback for routes.
- The Pages source is "GitHub Actions", set once in the repository settings. Turning it on creates a `github-pages` environment that lets only `main` deploy; a deployment rule for tags matching `v*` is added to it (Settings, Environments), or a tag's deploy is refused.
- **The pinned refresh is the one exception to "releases only".** When the `refresh-pinned` workflow, started by hand, finds a changed list, it commits it to `main` and starts the deploy with that commit as `ref`, so what goes live is `main` at that moment. A push made with the workflow's token starts no other workflow, which is why it starts the deploy by name. Run the refresh only when `main` is fit to publish, or untick its `deploy` input and release with a tag later.

## Consequences

- The live site is the latest release, at https://nwangemann.github.io/trail/ (`homepage` in `package.json`). Work on `main` goes live only when a tag is pushed or a refresh is started by hand.
- A release is: move the changelog's Unreleased entries under the version, set `version` in `package.json`, tag `vX.Y.Z`, push the tag.
- A new absolute URL that skips Vite breaks under `/trail/`; `npm run test:pages` catches it.
- Pages sets its own short cache headers; Vite's hashed file names keep updates safe. Screenshots are not hashed (`public/screenshots/`), so a changed picture can take a few minutes to reach a returning visitor.
