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
- **The projects refresh is the one exception to "releases only".** When the `refresh-projects` workflow (`refresh-pinned` until 2026-12-21), started by hand, finds a changed fact about a project, it commits it to `main` and starts the deploy with that commit as `ref`, so what goes live is `main` at that moment. A push made with the workflow's token starts no other workflow, which is why it starts the deploy by name. Run the refresh only when `main` is fit to publish, or untick its `deploy` input and release with a tag later.

## Consequences

- The live site is the latest release, at https://nwangemann.github.io/trail/ (`homepage` in `package.json`). Work on `main` goes live only when a tag is pushed or a refresh is started by hand.
- A release is: move the changelog's Unreleased entries under the version, set `version` in `package.json`, tag `vX.Y.Z`, push the tag.
- A new absolute URL that skips Vite breaks under `/trail/`; `npm run test:pages` catches it.
- Pages sets its own short cache headers; Vite's hashed file names keep updates safe. Screenshots are not hashed (`public/screenshots/`), so a changed picture can take a few minutes to reach a returning visitor.

## Amendment, 2026-11-28: link previews and the JSON-LD Person

A shared link should unfurl with a picture and a sentence, and link-preview crawlers need absolute URLs, so they point at the Pages address. As in solar:

- `index.html` carries `og:*` and `twitter:card` tags, a canonical link and `theme-color` (the page's panel colour), with `og:url` and `og:image` under `package.json`'s `homepage`.
- The card is `public/social-card.jpg`, 1280 × 640, a JPEG under 300 KB (about 75 KB): the home view, the rider on the rim above the basin with the name on the horizon and the title and facts at the foot, with the dock and buttons hidden. `npm run shots` (`playwright.shots.config.ts`, `e2e/shots/`) takes it from the production build in Chromium on the GPU. It is run by hand after a visible change at home, not in CI.
- `scripts/share-meta.test.ts` checks that the tags exist, that their URLs match `homepage`, that the title matches the resume content, and that the card is bundled at the size the tags state.

Added for a resume: a schema.org `Person` as JSON-LD, so search engines read who the page is about. It is built from `PROFILE` and the current role by `personLd` (`src/core/person.ts`, unit-tested, with no email or phone) and written into the head by the prerender at build time, so the resume text still lives only in `src/content`. `npm run test:pages` checks it in the built page.

If the repository or its Pages address changes, `homepage` and these tags change with it.
