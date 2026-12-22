import { linePath } from '../src/core/glyphs.ts';

/** In `index.html`'s body, ahead of `#root`: where the name's letters go. */
export const NAME_ART = '<!--name-art-->';

/**
 * The name in the scene's slab face (`src/core/glyphs.ts`) for the resume's first view, drawn
 * by the build and placed in the page outside React: one SVG `<symbol>` per word, which the
 * resume's heading shows with `<use href="#name-word-0">`. The letters then cost the page's
 * script nothing, and they are there with no script at all.
 *
 * `css` gives each word its width in letter heights (`--wide`) and the heading the widest
 * (`--widest`), which the stylesheet lays the words out by; it joins the page's stylesheet.
 */
export function nameArt(name: string): { sprite: string; css: string } {
  const words = name.split(' ').map((word) => linePath(word));
  const widest = Math.max(...words.map((word) => word.width));
  const symbols = words
    .map(
      (word, i) =>
        `<symbol id="name-word-${i}" viewBox="0 0 ${word.width} 1"><path d="${word.d}"/></symbol>`,
    )
    .join('');
  const css =
    `.first-name{--widest:${widest}}` +
    words.map((word, i) => `.first-name svg:nth-of-type(${i + 1}){--wide:${word.width}}`).join('');
  return {
    sprite: `<svg class="name-sprite" aria-hidden="true" focusable="false">${symbols}</svg>`,
    css,
  };
}
