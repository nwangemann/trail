import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.ts';

// `npm run test:pages`: the production build served under `/trail/`, as GitHub Pages serves it
// (ADR 7, copied from solar), on its own port, so a path that skips the base shows up as a
// failed request.
export default defineConfig({
  ...base,
  testDir: 'e2e/pages',
  testIgnore: [],
  // The path a request takes does not depend on the browser: Chromium alone.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  use: { ...base.use, baseURL: 'http://localhost:4179' },
  webServer: {
    command:
      'npm run build -- --base /trail/ --outDir dist-pages && npx vite preview --base /trail/ --outDir dist-pages --port 4179 --strictPort',
    url: 'http://localhost:4179/trail/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
