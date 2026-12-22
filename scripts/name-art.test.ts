import { describe, expect, it } from 'vitest';
import { nameArt } from './name-art.ts';

// The name's letters for the resume's first view, placed in the page by the build.

describe('nameArt', () => {
  const art = nameArt('Ada Lovelace');

  it('draws one symbol for each word, numbered in order', () => {
    expect(art.sprite.match(/<symbol /g)).toHaveLength(2);
    expect(art.sprite).toContain('id="name-word-0"');
    expect(art.sprite).toContain('id="name-word-1"');
    expect(art.sprite).toMatch(/^<svg class="name-sprite" aria-hidden="true"/);
  });

  it('gives each word its width, and the heading the widest', () => {
    const widths = [...art.sprite.matchAll(/viewBox="0 0 ([\d.]+) 1"/g)].map((m) => Number(m[1]));
    expect(widths).toHaveLength(2);
    expect(widths[1]).toBeGreaterThan(widths[0]!);
    expect(art.css).toContain(`.first-name{--widest:${widths[1]}}`);
    expect(art.css).toContain(`.first-name svg:nth-of-type(1){--wide:${widths[0]}}`);
    expect(art.css).toContain(`.first-name svg:nth-of-type(2){--wide:${widths[1]}}`);
  });

  it('holds nothing the page could not carry in its stylesheet or markup', () => {
    expect(art.css).not.toMatch(/url\(|<|&/);
    expect(art.sprite).not.toContain('style=');
  });
});
