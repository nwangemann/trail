# 4. Content as data, with a plain resume alongside the scene

- Status: accepted
- Date: 2026-11-27

## Context

The resume will change, and the pinned projects change whenever the GitHub profile does. A 3D scene is invisible to screen readers and search engines and cannot run everywhere. The page should make no calls to third-party services while someone is viewing it.

## Decision

- All resume text lives in `src/content/resume.ts` as typed data. Components never contain resume text.
- The same data renders two ways: the 3D scene, and a plain HTML resume (`src/ui/Resume.tsx`). The plain resume paints first, is what assistive technology reads, and is what a device without WebGL gets. Since 2026-12-01 it holds the profile, career, skills and contact only; the projects are shown only in the scene.
- Pinned projects are fetched by a script (`npm run pinned`) from GitHub's GraphQL API and committed as `src/content/pinned.json`. The browser never calls GitHub and no token is shipped. Since 2026-12-21 the list no longer follows the profile's pins: the site highlights six projects chosen in `src/content/repositories.json`, edited by hand, and the script (now `npm run projects:refresh`) refreshes only their facts.
- The scene always has six wagons. What the site adds per project (title, tags, model) is keyed by repository name; an unknown repository gets a generic model and tags from its own metadata, so changing the list never breaks the page.
- Contact details shown are the public GitHub and LinkedIn profiles only. No email address and no phone number; a test guards this. Traffic and revenue figures for an employer's platform are not published; a test guards this.

## Consequences

- Updating the resume is an edit to one file, checked by tests (ids, date order, steady progression).
- The facts about the projects are as fresh as the last refresh. The refresh is started by hand, locally or with the `refresh-projects` workflow (`refresh-pinned` until 2026-12-21), which commits and redeploys only when a fact changed. It is not scheduled, so the site never changes without the author starting it.
- A project newly added to the list appears at once with the generic model; giving it its own model is a small, separate change.
