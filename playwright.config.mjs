// Playwright smoke tests for the front end (#105): `npm run e2e`, `npm run e2e:ui`.
// Run through scripts/playwright.mjs, which keeps the browsers in .playwright/.
import { defineConfig, devices } from '@playwright/test';

import { APP_PORT, APP_URL } from './e2e/env.mjs';

export default defineConfig({
  testDir: 'e2e',
  // one shared test chain, rolled back after each test: run one test at a time
  fullyParallel: false,
  workers: 1,
  globalSetup: './e2e/global-setup.mjs',
  reporter: [['list'], ['html', { open: 'never', }]],
  timeout: 60_000,
  use: {
    baseURL: APP_URL,
    // a click on a missing button fails after 10 s instead of waiting out the test timeout
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], }, },
  ],
  webServer: {
    // --bypass-lock: Vite 8 allows one dev server per project; this one may run next to `npm start`
    command: `npx vite --host 127.0.0.1 --port ${APP_PORT} --strictPort --bypass-lock`,
    url: APP_URL,
    // always our own server: a running dev server would talk to the dev chain's addresses
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
