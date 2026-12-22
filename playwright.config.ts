import { defineConfig, devices } from '@playwright/test';

// Smoke tests run against the production build, served by `vite preview`.
export default defineConfig({
  testDir: 'e2e',
  // The measurements in e2e/perf run on their own (`npm run perf`), and so do the build under
  // the Pages base path in e2e/pages (`npm run test:pages`) and the social card in e2e/shots
  // (`npm run shots`).
  testIgnore: ['**/perf/**', '**/pages/**', '**/shots/**'],
  fullyParallel: true,
  // CI renders WebGL on the CPU: one worker keeps two scenes from sharing it (as in solar).
  ...(process.env.CI ? { workers: 1 } : {}),
  timeout: process.env.CI ? 120_000 : 30_000,
  // The scene opens only once it is drawn, which can take more than 5 s on a CPU.
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4177' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    // A phone: touch, no mouse wheel, no Keys button. Tests of desktop input are tagged
    // `@desktop` and left out here.
    { name: 'phone', use: { ...devices['iPhone 15'] }, grepInvert: /@desktop/ },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4177 --strictPort',
    url: 'http://localhost:4177',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
