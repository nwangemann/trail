// Copies the project screenshots this site shows from the projects' own repositories into
// `public/screenshots/`, as small JPEGs (ADR 6). Run it when a project's README pictures change
// (`npm run screenshots`); it never fetches anything. The repositories are looked for beside
// this one, or in the folder given as an argument (`node scripts/copy-screenshots.mjs <folder>`).
// `--list` prints the repositories' names and copies nothing.
//
// It adds no dependency: the pictures are resized by `sips` on macOS and by ImageMagick
// elsewhere. Two encoders never write the same bytes, so a picture is written again only when
// its source has changed: `scripts/screenshots.lock.json` keeps each source's SHA-256. The sizes
// of the pictures go to `src/content/screenshots.json`, where the content reads them.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/** A copied picture is at most this wide and this tall, in pixels; never enlarged. JPEG quality 0 to 100. */
export const MAX_WIDTH = 1280;
export const MAX_HEIGHT = 1000;
const QUALITY = 68;

/** Repository → the pictures to take, in the order of its README: [path in the repository, name here]. */
export const SOURCES = {
  soundscape: [['docs/screenshot.png', 'analysis']],
  solar: [
    ['docs/images/moon-jump.jpg', 'moon-jump'],
    ['docs/images/system.jpg', 'system'],
    ['docs/images/explorer.jpg', 'explorer'],
  ],
  stellar: [
    ['docs/images/sky.jpg', 'sky'],
    ['docs/images/satellite.jpg', 'satellite'],
    ['docs/images/pass.jpg', 'pass'],
  ],
  'bubble-box': [
    ['docs/images/calm.jpg', 'calm'],
    ['docs/images/showdown.jpg', 'showdown'],
    ['docs/images/8-ball.jpg', '8-ball'],
  ],
  fore: [
    ['docs/images/course-day.png', 'course-day'],
    ['docs/images/course-phone.png', 'course-phone'],
    ['docs/images/course-night.png', 'course-night'],
  ],
};

/** The width and height in a PNG's or a JPEG's header. */
export function pictureSize(bytes) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) {
    const at = (i) =>
      ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
    return { width: at(16), height: at(20) };
  }
  let i = 2;
  while (bytes[0] === 0xff && i < bytes.length) {
    const marker = bytes[i + 1];
    // Start-of-frame markers, baseline to progressive, but not the tables that share the range.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return {
        height: (bytes[i + 5] << 8) | bytes[i + 6],
        width: (bytes[i + 7] << 8) | bytes[i + 8],
      };
    }
    i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
  }
  throw new Error('screenshots: neither a PNG nor a JPEG with a frame header');
}

/** The size a picture is copied at: inside the limits, in proportion, never enlarged. */
export function fitted({ width, height }) {
  const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

const runs = (command) => {
  try {
    execFileSync(command, ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

/** What writes `source` to `out` as a JPEG of `size`: `sips` on macOS, ImageMagick elsewhere. */
export function encoder(platform = process.platform) {
  if (platform === 'darwin') {
    return (source, out, { width, height }) =>
      execFileSync(
        'sips',
        ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(QUALITY)].concat([
          '--resampleHeightWidth',
          String(height),
          String(width),
          source,
          '--out',
          out,
        ]),
        { stdio: 'ignore' },
      );
  }
  const magick = ['magick', 'convert'].find(runs);
  if (!magick) throw new Error('screenshots: ImageMagick (magick or convert) is not installed');
  return (source, out, { width, height }) =>
    execFileSync(
      magick,
      [source, '-resize', `${width}x${height}!`, '-strip', '-quality', String(QUALITY), out],
      { stdio: 'ignore' },
    );
}

const readJson = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

/**
 * Copies every picture of `sources` from the repositories in `from` into `root`, and returns
 * the names (`<repository>/<name>`) of those it wrote. A picture whose source is the one the
 * lock file remembers, and whose copy is on disk, is left alone. The sizes file and the lock
 * file end up listing exactly the pictures of `sources`.
 */
export function copyScreenshots({ sources = SOURCES, from, root = ROOT, encode, log = () => {} }) {
  const sizesFile = join(root, 'src', 'content', 'screenshots.json');
  const lockFile = join(root, 'scripts', 'screenshots.lock.json');
  const before = { sizes: readJson(sizesFile), lock: readJson(lockFile) };
  const sizes = {};
  const lock = {};
  const written = [];
  for (const [repo, pictures] of Object.entries(sources)) {
    for (const [path, name] of pictures) {
      const key = `${repo}/${name}`;
      const source = join(from, repo, path);
      if (!existsSync(source)) throw new Error(`screenshots: ${source} is missing`);
      const bytes = readFileSync(source);
      const out = join(root, 'public', 'screenshots', repo, `${name}.jpg`);
      const size = fitted(pictureSize(bytes));
      lock[key] = createHash('sha256').update(bytes).digest('hex');
      sizes[key] = size;
      if (before.lock[key] === lock[key] && before.sizes[key] && existsSync(out)) {
        sizes[key] = before.sizes[key];
        continue;
      }
      mkdirSync(dirname(out), { recursive: true });
      encode(source, out, size);
      written.push(key);
      log(
        `screenshots/${key}.jpg  ${size.width} × ${size.height}  ${(statSync(out).size / 1024).toFixed(0)} kB`,
      );
    }
  }
  writeJson(sizesFile, sizes);
  writeJson(lockFile, lock);
  return written;
}

if (import.meta.main) {
  if (process.argv[2] === '--list') {
    // The repositories the pictures come from, one a line: the refresh workflow checks these out.
    console.log(Object.keys(SOURCES).join('\n'));
  } else {
    const from = resolve(process.argv[2] ?? join(ROOT, '..'));
    const written = copyScreenshots({ from, encode: encoder(), log: console.log });
    console.log(written.length ? `${written.length} written` : 'every picture is up to date');
  }
}
