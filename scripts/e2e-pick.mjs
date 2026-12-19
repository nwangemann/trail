// Runs only the browser tests a change can affect (`npm run test:changed`), copied from circuit.
//
//   npm run test:changed                     # uncommitted changes (staged, unstaged, new files)
//   npm run test:changed -- --base v0.7.0    # everything since a ref, plus uncommitted changes
//   npm run test:changed -- --dry            # print the choice, run nothing
//   npm run test:changed -- --project webkit # another browser (Chromium alone by default)
//
// A change that cannot reach the built page (docs, dev notes, unit tests, upkeep scripts) runs
// nothing. Anything else runs the smoke set (the plain page and the scene starting without
// errors, the page without JavaScript, the fallback without WebGL) plus the specs its paths
// point to below. A change to the build itself (dependencies, Vite or Playwright config, the
// build's own plugins) runs everything. Other arguments go to Playwright.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const baseAt = args.indexOf('--base');
const base = baseAt >= 0 ? args[baseAt + 1] : undefined;
const passOn = args.filter((a, i) => a !== '--dry' && i !== baseAt && i !== baseAt + 1);

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).split('\n').filter(Boolean);

export const SMOKE = ['smoke', 'nojs', 'fallback'];

/** Paths that change the build as a whole: run every spec. */
const EVERYTHING =
  /^(package(-lock)?\.json|vite\.config\.ts|playwright\.config\.ts|tsconfig.*\.json|scripts\/(prerender|glsl-strip|three-catalogue)\.ts)$/;

/** Paths that never reach the page. */
const NOTHING =
  /^(docs\/|dev\/|\.claude\/|\.github\/|\.husky\/|scripts\/|e2e\/(perf|pages|shots)\/|[^/]+\.md$)|\.test\.ts$/;

/** Path patterns and the specs they point to, beyond the smoke set. Every matching rule counts. */
export const RULES = [
  [/^e2e\/(\w+)\.spec\.ts$/, (m) => [m[1]]],
  [/^e2e\/contrast\.ts$/, () => ['a11y', 'contact', 'phone']],
  [/^e2e\/keyboard\.ts$/, () => ['a11y', 'contact', 'keys', 'screenshots']],
  [/^src\/content\/|^public\/screenshots\//, () => ['panel', 'screenshots', 'tour']],
  [
    /^src\/(index\.css|App\.tsx|main\.tsx|prerender\.tsx)$|^index\.html$|^src\/core\/csp\.ts$/,
    () => ['a11y', 'loading', 'phone', 'print', 'tour'],
  ],
  [
    /^src\/ui\/(Dock|KeyCap|KeyHelp|useKeys|keys|AboutPanel|about|focus)\.tsx?$/,
    () => ['a11y', 'keys'],
  ],
  [/^src\/ui\/(Panel|StopPanel|ProjectPanel|ProjectList|Timeline)\.tsx$/, () => ['panel', 'phone']],
  [/^src\/ui\/Screenshots\.tsx$/, () => ['screenshots']],
  [/^src\/ui\/ContactCard\.tsx$/, () => ['contact']],
  [/^src\/ui\/(Loader|SceneBoundary|StatusLine)\.tsx$/, () => ['lifecycle', 'loading']],
  [/^src\/ui\/(Resume|World)\.tsx$/, () => ['panel', 'print']],
  [
    /^src\/ui\/(useGestures|Hint)\.tsx?$|^src\/core\/gesture\.ts$|^src\/state\/input\.ts$/,
    () => ['gestures', 'phone'],
  ],
  [/^src\/ui\/(TitleBlock|WaypointLabels|useWindowSize)\.tsx?$/, () => ['phone', 'waypoints']],
  [
    /^src\/core\/(route|describe)\.ts$|^src\/state\/(route|known)\.ts$/,
    () => ['journey', 'keys', 'tour'],
  ],
  [/^src\/(core|state)\/reveal\.ts$|^src\/scene\/RevealGlow\.tsx$/, () => ['reveal']],
  [
    /^src\/core\/(journey|trail|rig|gait|walk|horse|figure)\.ts$|^src\/scene\/(Rider|Walker|Horse|Figure|FigureKit|CameraRig)\.tsx$|^src\/state\/(traveller|motion)\.ts$/,
    () => ['journey'],
  ],
  [/^src\/core\/layout\.ts$/, () => ['contact', 'journey', 'phone', 'waypoints']],
  [
    /^src\/scene\/(Waypoints\.tsx|clickable\.ts)$|^src\/state\/(waypoints|hover)\.ts$/,
    () => ['waypoints'],
  ],
  [
    /^src\/scene\/(Scene|PerfProbe|QualityGovernor)\.tsx$|^src\/state\/visibility\.ts$|^src\/core\/quality\.ts$/,
    () => ['lifecycle'],
  ],
];

/** The specs to run for these paths: `null` for none, `'all'` for the whole suite. */
export function pick(paths) {
  const live = paths.filter((p) => !NOTHING.test(p) || EVERYTHING.test(p));
  if (live.length === 0) return null;
  if (live.some((p) => EVERYTHING.test(p))) return 'all';
  const specs = new Set(SMOKE);
  for (const p of live)
    for (const [re, to] of RULES) {
      const m = p.match(re);
      if (m) for (const s of to(m)) specs.add(s);
    }
  return [...specs].filter((s) => existsSync(`e2e/${s}.spec.ts`)).toSorted();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const paths = [
    ...new Set([
      ...git('diff', '--name-only', 'HEAD'),
      ...git('ls-files', '--others', '--exclude-standard'),
      ...(base ? git('diff', '--name-only', `${base}...HEAD`) : []),
    ]),
  ];
  const specs = pick(paths);
  if (specs === null) {
    console.log(`No change that reaches the page (${paths.length} files): no browser tests.`);
    process.exit(0);
  }
  console.log(specs === 'all' ? 'The build changed: every spec.' : `Specs: ${specs.join(', ')}`);
  if (dry) process.exit(0);
  const files = specs === 'all' ? [] : specs.map((s) => `e2e/${s}.spec.ts`);
  const project = passOn.some((a) => a.startsWith('--project')) ? [] : ['--project=chromium'];
  const run = spawnSync(
    'npx',
    ['playwright', 'test', '--trace', 'off', ...project, ...passOn, ...files],
    {
      stdio: 'inherit',
    },
  );
  process.exit(run.status ?? 1);
}
