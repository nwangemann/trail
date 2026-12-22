import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PROJECTS } from '../src/content/projects.ts';
import { copyScreenshots, fitted, pictureSize } from './copy-screenshots.mjs';

// The screenshots the content lists (`src/content/projects.ts`) against the files that
// `npm run screenshots` wrote to `public/screenshots/` (ADR 6).

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));

/** The width and height in a JPEG's frame header. */
function jpegSize(bytes: Uint8Array): { width: number; height: number } {
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes[at + 1]!;
    const length = (bytes[at + 2]! << 8) | bytes[at + 3]!;
    // Start-of-frame markers, baseline to progressive, but not the tables that share the range.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return {
        height: (bytes[at + 5]! << 8) | bytes[at + 6]!,
        width: (bytes[at + 7]! << 8) | bytes[at + 8]!,
      };
    }
    at += 2 + length;
  }
  throw new Error('not a JPEG with a frame header');
}

describe('project screenshots on disk', () => {
  it('are all there, at the size the content says, and small', () => {
    let total = 0;
    for (const p of PROJECTS) {
      for (const s of p.screenshots) {
        const file = `${PUBLIC}${s.src}`;
        expect(existsSync(file), s.src).toBe(true);
        const bytes = readFileSync(file);
        total += bytes.length;
        // The page reserves the picture's place from these numbers: they must be the file's.
        expect(jpegSize(bytes), s.src).toEqual({ width: s.width, height: s.height });
        expect(s.width, s.src).toBeLessThanOrEqual(1280);
        expect(s.height, s.src).toBeLessThanOrEqual(1000);
        expect(bytes.length, s.src).toBeLessThan(200 * 1024);
      }
    }
    // All of them together; a visitor only ever loads one project's.
    expect(total).toBeLessThan(1500 * 1024);
  });
});

/** The first bytes of a PNG `width` × `height`: all the script reads of a source. */
function pngHeader(width: number, height: number, mark = 0): Uint8Array {
  const bytes = new Uint8Array(25);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(bytes.buffer).setUint32(16, width);
  new DataView(bytes.buffer).setUint32(20, height);
  bytes[24] = mark;
  return bytes;
}

/** Stands in for the encoder: the copy's bytes do not matter to these tests. */
const encode = (_source: string, out: string) => writeFileSync(out, 'jpeg');

describe('copying the screenshots', () => {
  it('fits a picture inside the limits without enlarging it', () => {
    expect(fitted(pictureSize(pngHeader(2560, 1600)))).toEqual({ width: 1280, height: 800 });
    expect(fitted(pictureSize(pngHeader(1170, 2532)))).toEqual({ width: 462, height: 1000 });
    expect(fitted(pictureSize(pngHeader(300, 200)))).toEqual({ width: 300, height: 200 });
  });

  it('writes a picture only when its source has changed, and records every size', () => {
    const dir = mkdtempSync(join(tmpdir(), 'screenshots-'));
    try {
      const from = join(dir, 'repos');
      const root = join(dir, 'site');
      for (const d of [
        join(from, 'one', 'docs'),
        join(root, 'src', 'content'),
        join(root, 'scripts'),
      ])
        mkdirSync(d, { recursive: true });
      const a = join(from, 'one', 'docs', 'a.png');
      const b = join(from, 'one', 'docs', 'b.png');
      writeFileSync(a, pngHeader(2560, 1600));
      writeFileSync(b, pngHeader(300, 200));
      const sources = {
        one: [
          ['docs/a.png', 'a'],
          ['docs/b.png', 'b'],
        ],
      } as const;
      const run = () => copyScreenshots({ sources, from, root, encode });
      const sizes = () =>
        JSON.parse(readFileSync(join(root, 'src', 'content', 'screenshots.json'), 'utf8'));

      expect(run()).toEqual(['one/a', 'one/b']);
      expect(sizes()).toEqual({
        'one/a': { width: 1280, height: 800 },
        'one/b': { width: 300, height: 200 },
      });
      expect(run()).toEqual([]);

      writeFileSync(b, pngHeader(600, 400, 1));
      expect(run()).toEqual(['one/b']);
      expect(sizes()['one/b']).toEqual({ width: 600, height: 400 });

      // A copy that has gone missing is written again, and a picture no longer listed is forgotten.
      rmSync(join(root, 'public', 'screenshots', 'one', 'a.jpg'));
      expect(
        copyScreenshots({ sources: { one: [['docs/a.png', 'a']] }, from, root, encode }),
      ).toEqual(['one/a']);
      expect(Object.keys(sizes())).toEqual(['one/a']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
