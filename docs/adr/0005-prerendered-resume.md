# 5. The resume is built into the page

- Status: accepted
- Date: 2026-11-28

## Context

The plain resume is the part of the site that must always work: for a reader without JavaScript, for a search engine, for a slow connection, and for a device that cannot draw the scene. Rendering it in the browser meant none of those got anything until the script had loaded and run, and a reader without JavaScript got a one-line apology.

## Decision

- At build time a Vite plugin (`scripts/prerender.ts`) renders the app's first render to static markup with `react-dom/server` and places it inside `#root` in `index.html`. That first render is the plain resume and nothing else.
- In the browser, `src/main.tsx` takes that markup over with `hydrateRoot`. The first render in the browser is the same tree, so nothing is drawn twice and nothing flickers. The dev server sends an empty `#root` and renders into it as before.
- After that first render the page starts the scene (`src/App.tsx`): the scene's interface and the scene itself load as two further chunks, at once. When the scene has drawn its first frames, the resume fades out and is removed; the scene and its interface fade in. No spinner.
- While the scene loads, a small mark at the foot of the window says so: an ember that breathes, the words "Loading the 3D scene", and a thin line that fills as the real steps finish (the interface's code, the scene's code, the first frame). It tells a visitor that the page is about to change, so the cross-fade is expected and not a surprise. It is part of the first render, and so of the built page, but it is hidden there; a short inline script in `index.html` shows it only where the scene can load: a script is running, the address does not ask for the plain page, and a WebGL 2 context can be made. The check runs on the first frame, after the first paint, so it never delays the resume. The mark fades out with the resume.
- The resume returns whenever the scene cannot draw: no WebGL, a chunk that failed to load, or a lost graphics context. With `?plain` the scene never loads.
- The plugin loads the page's TypeScript modules through a short-lived Vite server in middleware mode. That is Vite's own way to render on a server and needs no new dependency.
- Anything read during the first render must exist without a browser. Modules the first render imports (`App.tsx`, `Resume.tsx`, `state/visibility.ts`, the content) touch `window` and `document` only inside functions or behind a check.

## Consequences

- With JavaScript off the built page is the whole resume, styled, with working links. A test opens it that way.
- The resume is on screen as soon as the HTML and the stylesheet arrive. The script needed before the resume becomes interactive no longer includes the dock or the panels.
- The way back to the 3D view ("3D view" in the resume's navigation) appears only once the script has run and only with `?plain`, because without a script there is no scene to go back to.
- A change that makes the first render differ between the build and the browser shows up as a hydration warning; a test fails on one.
- The `<noscript>` message is gone: the page no longer needs it.
- The loading mark never shows without JavaScript, without WebGL or on the plain page; tests hold each of those. It is a status for screen readers while the scene is not there, and holds still under reduced motion.
- `index.html` now has one inline script (the check for the loading mark). A Content Security Policy for the site will need its hash.

## Amendment, 2026-12-17: the first paint where the scene can load

With the overlook as home (ADR 10), a page of text that showed for a few tenths of a second and then cross-faded to a landscape read as a flash of the wrong page. Where the scene can load, the first paint is now a dusk sky with the name, and the scene fades in over a sky like its own.

- The first render, and so the built page, is unchanged in kind: the resume, and beside it what the loading time shows (`ui/Loader.tsx`). That now includes a full-window sky (a CSS gradient in the scene's sky colors), the name as the page's heading in the scene's slab letters (inline SVG from `core/glyphs.ts`, so no font is downloaded), the title, and a link to the plain resume. All of it is hidden by default.
- The inline script in the head decides before the first paint, not one frame after it: where the address does not ask for the plain page and a WebGL 2 context can be made, it puts `scene-loading` on the root element. Under that class the sky and the mark are shown and the resume is not displayed. It is still in the HTML, for search engines and for every case below.
- The check makes a WebGL context while the stylesheet is still on its way, so it does not hold the first paint back by an amount that shows in the measurements (`docs/performance.md`).
- The class comes off, and the resume is the page again, when the scene has faded in (the resume is then removed as before), when the scene fails or loses its graphics context, and when one of the page's scripts fails to arrive (the inline script listens for that). Print always shows the resume.
- A reader on a slow connection sees the sky, the name and the mark for as long as the scene's code takes (about two seconds at 1.6 Mbps), not the resume. The "Plain resume" link on the sky is there for them; it is an ordinary link and works before any script has run.
- Without JavaScript, without WebGL 2 and with `?plain`, nothing changed: the class is never set and the resume is the first paint. Tests hold each of those, and that the sky's heading is the only one while it shows.
- The name's letters come into the entry chunk with this (about 1 kB gzipped), which is now 73 kB; its ceiling is 74 kB, under the budget of 80.

## Amendment, 2026-12-22: the resume is the first paint everywhere

This replaces the sky of the 2026-12-17 amendment. A reader on a slow connection had a sky and a name for two seconds and nothing to read, and the way out was a link that threw the scene's download away.

- The sky is now the resume's own first screen, not a layer in its place: a window-high band with the sky's gradient, the name on the horizon and the title and summary on dark ground (`ui/Resume.tsx`, `styles/page.css`), then the resume. It is the same page with `?plain`, without JavaScript and without WebGL 2.
- The resume is never hidden while the scene loads. The class `scene-loading` now only shows the loading mark over the foot of the window.
- The name's letters are drawn by the build and placed in the page ahead of `#root`, outside React, as SVG symbols (`scripts/name-art.ts`); the heading refers to them, and holds the name as text for assistive technology and for print. The letters no longer travel in the entry chunk, which is back to 72 kB.
- The page has one `h1` in every case. Print is as it was: the picture and the letters are left out.
- The scene still takes over by itself when it has drawn (changed by the next amendment but one).

## Amendment, 2026-12-22: nothing ahead of the first paint

- The build places the page's stylesheet in the page itself (`inlineStylesheet` in `scripts/prerender.ts`), so the first paint needs the HTML and nothing else: 0.21 s on a slow connection, from 0.37 s. The stylesheet of the scene's interface is not part of this; it still arrives with its chunk.
- The script in the head asks for the scene's two chunks as it runs, not one frame after the first paint. The frame's wait was there so the chunks never queued ahead of the stylesheet, and there is no stylesheet to queue ahead of now.
- Vite lists the page's stylesheet among the files a lazy chunk fetches first, and fails the import if the file is missing. The build takes it out of those lists and fails if a chunk still names it. A static host answers 404 for a missing file where `vite preview` answers with the page, so this is checked against a server that answers 404.
- The policy names the stylesheet by its hash (ADR 8).

## Amendment, 2026-12-22: the scene waits for a reader

The resume is readable while the scene loads, so some visitors are reading it when the scene is ready. Taking the page from under them dropped their place.

- "Drawn" is now two moments (`state/visibility.ts`): the scene is ready when its first frames are drawn, and open when the page shows it. Between the two it draws nothing.
- A visitor who has not used the resume gets the scene by itself, after a cue of 0.6 s on the loading mark. Using the resume means a scroll past 8 px, selected text, a key other than a modifier, or focus inside the resume (`state/engaged.ts`); moving the pointer is not use. The question is asked once, as the scene becomes ready: a cue that has begun is not called off.
- A visitor who has used it keeps the resume, and the mark offers an Open button, placed ahead of the resume in the page so it is the first stop of the Tab key. The mark is a polite status, so a screen reader hears that the view is ready.
- Only focus inside the resume counts. The scene's interface moves focus to its own panels on a link to a place, and that is not the visitor.
- The hand-over is a cross-fade of 0.6 s. Under reduced motion it is 0.3 s of opacity, not a cut: opacity moves nothing, and a cut from a bright page to a dusk scene reads as a fault.
- The reveal at home starts at the opening, and input counts against it only from then.

## Amendment, 2026-12-22: the wait says what is happening

- The mark's line is filled by the stages of the start (`state/stages.ts`), counted on the root element and drawn by CSS with `transform`. React state filled it before, by `width`, and stood still exactly when the scene's code was busy.
- No mark before 0.4 s: a scene ready sooner opens without a mark and without a cue, since a mark that shows for a few frames reads as a fault.
- At 4 s the mark says the resume on the page is complete; at 10 s it offers to keep waiting or to stay on the plain page. No new stage for 30 s in a visible page is a failed start, and so is a chunk that does not arrive: one line says so. A hidden page's time does not count, because a hidden page draws nothing.
- Where `navigator.connection` reports `saveData` or a 2G connection, the scene is offered with its size and not fetched. The check is in the head script, so not even the early requests go out.

## Amendment, 2026-12-22: the scene mounts in steps

The resume is in use while the scene starts, so the start must not hold the page still. On a processor slowed four times, building the whole scene in one go stopped it for 0.23 s.

- The scene's parts mount in five steps, each a task of its own (`Parts` in `scene/Scene.tsx`). Between two steps the browser can answer a scroll or a key.
- The first frame waits for the last step. The frame loop starts, and the scene can become ready, only when everything is in place, so a half-built scene is never drawn.
- The parts mount in the order they had before, because frame callbacks of one priority run in the order they mounted.
- The price is 0.02 to 0.06 s more before the first frame. The longest stop is held by a budget (`docs/standards.md`).
