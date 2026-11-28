# 1. Tooling

- Status: accepted
- Date: 2026-11-27

## Context

trail is a browser app: a 3D scene with a DOM interface over it, built from typed content. It should be checked the same way on every commit and match the other browser projects in this portfolio, so that proven code can move between them.

## Decision

- Vite 8 with React 19, Node 24, npm.
- TypeScript 7 in strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- oxlint instead of ESLint, and Prettier for formatting.
- Vitest for unit tests, Playwright for a smoke test against the production build.
- Husky runs `npm run check` before each commit; commitlint enforces Conventional Commits. A GitHub Actions workflow runs the same checks.
- MIT licence.

## Consequences

The baseline is identical to solar and elemental, so their pure modules (damping, adaptive resolution, frame statistics) were copied in with their tests unchanged.
