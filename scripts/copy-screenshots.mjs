// Copies the project screenshots this site shows from the projects' own repositories, checked
// out beside this one, into `public/screenshots/`, as small JPEGs (ADR 6). Run it by hand
// (`npm run screenshots`) when a project's README pictures change; it never fetches anything.
// It uses `sips`, which ships with macOS, so it adds no dependency. After it runs, copy the
// sizes it prints into `src/content/projects.ts`: a unit test fails until they match.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SIBLINGS = join(ROOT, '..');
/** A copied picture is at most this wide and this tall, in pixels; never enlarged. JPEG quality 0 to 100. */
const MAX_WIDTH = 1280;
const MAX_HEIGHT = 1000;
const QUALITY = 68;

/** Repository → the pictures to take, in the order of its README: [path in the repository, name here]. */
const SOURCES = {
  raindrop: [
    ['docs/media/globe.jpg', 'globe'],
    ['docs/media/landing.jpg', 'landing'],
    ['docs/media/river-stage.jpg', 'river-stage'],
  ],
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

const read = (file, key) =>
  Number(execFileSync('sips', ['-g', key, file]).toString().split(`${key}:`)[1]);

let total = 0;
for (const [repo, pictures] of Object.entries(SOURCES)) {
  for (const [from, name] of pictures) {
    const source = join(SIBLINGS, repo, from);
    if (!existsSync(source)) throw new Error(`screenshots: ${source} is missing`);
    const out = join(ROOT, 'public', 'screenshots', repo, `${name}.jpg`);
    mkdirSync(dirname(out), { recursive: true });
    const scale = Math.min(
      1,
      MAX_WIDTH / read(source, 'pixelWidth'),
      MAX_HEIGHT / read(source, 'pixelHeight'),
    );
    const size = [
      Math.round(read(source, 'pixelHeight') * scale),
      Math.round(read(source, 'pixelWidth') * scale),
    ].map(String);
    execFileSync(
      'sips',
      ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(QUALITY)].concat([
        '--resampleHeightWidth',
        ...size,
        source,
        '--out',
        out,
      ]),
      { stdio: 'ignore' },
    );
    const bytes = statSync(out).size;
    total += bytes;
    const width = read(out, 'pixelWidth');
    const height = read(out, 'pixelHeight');
    console.log(
      `screenshots/${repo}/${name}.jpg  ${width} × ${height}  ${(bytes / 1024).toFixed(0)} kB`,
    );
  }
}
console.log(`total ${(total / 1024).toFixed(0)} kB`);
