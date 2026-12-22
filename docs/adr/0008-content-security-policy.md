# 8. A Content Security Policy written by the build

- Status: accepted
- Date: 2026-11-28

## Context

The site makes no runtime API calls (ADR 4) and loads nothing from other hosts. A Content Security Policy makes that a rule the browser enforces: if a dependency or a later change tried to load a script, a style or an image from elsewhere, or to run injected code, the browser would refuse it. GitHub Pages (ADR 7) sets no response headers, so the policy has to be in the page as a `<meta http-equiv>` element.

Two parts of the page are inline: the short script in `index.html` that shows the loading sky and its mark and starts the scene's chunks downloading early, and a few style attributes in the prerendered page (the loading line's `--filled`, and the widths of the name's words on the loading sky). The script's text changes with every build, because the build fills in the chunk names.

## Options

- **Allow `'unsafe-inline'`.** Simple, but it lets any injected script run, which removes most of the value.
- **Move the inline script into a file.** No hash needed, but the script would wait for another request, and running on the first frame before any module is the point of it (ADR 5's first paint, 6C's early chunk loading).
- **A nonce.** Needs a server to make a new one per response; a static page cannot.
- **Hashes computed by the build.** The page names exactly the inline code the build wrote.

## Decision

Hashes, computed at build time. The prerender (`scripts/prerender.ts`) finishes the page, then hashes each inline script that runs (not the JSON-LD block, which is data) and each distinct style attribute, and writes the policy at the top of the head in place of `<!--csp-->`. The policy is built by `contentSecurityPolicy` in `src/core/csp.ts` (unit-tested):

```
default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self' 'unsafe-hashes' 'sha256-…';
img-src 'self'; connect-src 'self'; font-src 'none'; object-src 'none'; base-uri 'self';
form-action 'self'
```

- `'unsafe-hashes'` allows only the style attributes named by hash, not inline styles in general. Styles React sets after loading go through the DOM style API, which a policy does not restrict.
- `frame-ancestors`, `report-uri` and `sandbox` are left out: a meta policy ignores them, and the browser warns in the console if they are there.
- Development is unaffected: the dev server serves `index.html` without the policy, since Vite's own client injects inline code.

## Consequences

- The browser tests run with the policy in force. Every route of the tour, the plain page and the About dialog record any violation (`securitypolicyviolation`) and fail on one. A hash that does not match would stop the loading mark, which `e2e/loading.spec.ts` would catch.
- Tests cannot add a `<style>` element or load a `data:` image into the page. They hide elements through each element's `style`, and decode screenshots with `createImageBitmap` from bytes. `npm run shots`, which only takes a picture, bypasses the policy.
- A new inline script or style attribute in the built page is picked up and hashed by the build. Loading anything from another host needs a change here first.

## Amendment, 2026-12-22: the page's stylesheet

The build now places the page's stylesheet in the page (ADR 5). It is hashed like the inline script, and `style-src` names it: `style-src 'self' 'sha256-…' 'unsafe-hashes' 'sha256-…'`. `'self'` stays, for the stylesheet that arrives with the scene's interface.

## Amendment, 2026-12-22: no style attributes left

The loading sky, the loading line's `--filled` and the widths of the name's words, named in the context above, are gone (ADR 5). The built page has no style attribute, so the policy names only the inline script and the stylesheet by hash. The build still hashes a style attribute if one returns.
