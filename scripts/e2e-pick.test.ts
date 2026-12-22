import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RULES, SMOKE, pick } from './e2e-pick.mjs';

describe('pick', () => {
  it('runs nothing for docs, dev notes, unit tests and upkeep scripts', () => {
    expect(
      pick([
        'docs/world.md',
        'dev/plan.md',
        'src/core/trail.test.ts',
        'scripts/refresh-projects.ts',
      ]),
    ).toBeNull();
  });

  it('runs the smoke set and the specs a path points to', () => {
    expect(pick(['src/scene/Cactus.tsx'])).toEqual(['fallback', 'nojs', 'smoke']);
    expect(pick(['src/ui/ContactCard.tsx', 'e2e/print.spec.ts'])).toEqual([
      'contact',
      'fallback',
      'nojs',
      'print',
      'smoke',
    ]);
  });

  it('runs everything when the build changes, its own plugins included', () => {
    expect(pick(['package.json'])).toBe('all');
    expect(pick(['scripts/prerender.ts'])).toBe('all');
  });

  it('names only specs that exist', () => {
    const named = new Set(SMOKE);
    for (const [, to] of RULES.slice(1))
      for (const s of to([] as unknown as RegExpMatchArray)) named.add(s);
    for (const s of named) expect(existsSync(`e2e/${s}.spec.ts`), s).toBe(true);
  });
});
