# 6. Project screenshots are copied in and loaded only when asked for

- Status: accepted
- Date: 2026-11-28

## Context

A wagon's small model says what a project is about, but not what it looks like. Five of the six projects shown have screenshots in their own READMEs. Showing them on the project's panel helps a reader decide whether to follow the link. The site makes no calls to other services while someone is viewing it (ADR 4) and downloads no models, textures or fonts at start-up (ADR 2); both should stay true.

## Decision

- Up to three screenshots per project, the first three still pictures in its README, are **copied** into this repository as files under `public/screenshots/<repository>/`. They come from the projects' own repositories checked out beside this one, by `npm run screenshots` (`scripts/copy-screenshots.mjs`), run by hand. Nothing is fetched from GitHub or the web, at build time or in the browser.
- The script converts each to a JPEG no wider than 1280 px and no taller than 1000 px, never enlarged, using `sips` on macOS and ImageMagick elsewhere. No dependency is added. Two encoders do not write the same bytes, so the script keeps each source's SHA-256 in `scripts/screenshots.lock.json` and writes a picture only when its source has changed. Animated pictures are left out.
- The list lives with the project's other details in `src/content/projects.ts`: path, size in pixels, and a description taken from the README's own caption or alt text. A project with no pictures in its README has an empty list and its panel is as before.
- The pictures are ordinary files, not part of the JavaScript bundle. The page asks for one only when a project's panel is open and the picture is near the visible part of its strip (`loading="lazy"`), with its width and height set so nothing moves when it arrives. They are requests to this site, not to another service.
- On the panel they are a strip that scrolls sideways: links to the full picture, named by their descriptions, reachable with Tab, by touch and by the wheel.

## Consequences

- Home, career, contact, the projects overview and the plain resume load no screenshot. A browser test fails if one is requested there.
- Opening a project's panel loads at most that project's three pictures: between 120 and 320 kB, about 1.0 MB for all five projects together. Unit tests hold each file under 200 kB and the set under 1.5 MB, and check that the sizes in the content are the files' own.
- The pictures go stale when a project's README changes. Refreshing is started by hand, like the facts about the projects, and the same workflow does both; locally: run the script, which also writes the pictures' sizes to `src/content/screenshots.json` for the content to read, and commit.
- "The page makes no requests after it loads" now has one exception, stated wherever the claim is made: a project's own screenshots, from this site, when its panel is open.
- The script needs `sips` (macOS) or ImageMagick (anywhere else); the refresh workflow installs ImageMagick when its runner has none. A picture written by one is never rewritten by the other unless its source changes.
- The screenshots show the author's own applications. Where an application shows third-party material (NASA data, a sample recording), the screenshot shows it too; `THIRD_PARTY_NOTICES.md` points to each project's own notices.
