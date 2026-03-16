// @ts-check
require('dotenv').config();

const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',

  /* Run tests in files sequentially; parallel across files */
  fullyParallel: false,

  /* Fail the build on accidental .only in CI */
  forbidOnly: !!process.env.CI,

  /* No retries — every test re-logins, stale session state is never a cause of flakiness */
  retries: process.env.CI ? 1 : 0,

  /* Workers: 1 in CI, up to 2 locally */
  workers: process.env.CI ? 1 : 2,

  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'https://solid-ai.customemr.ai',

    /* Capture trace / screenshot / video on failure */
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',

    /* Action timeout (click, fill, type, etc.) */
    actionTimeout: 10000,

    /* Headless by default; set HEADLESS=false to watch */
    headless: process.env.HEADLESS !== 'false',

    /* Disable automation detection so the React SPA renders in Playwright/codegen */
    launchOptions: {
      args: ['--disable-blink-features=AutomationControlled'],
    },
  },

  /* Per-test timeout — provider onboarding form is long */
  timeout: 90000,

  /* Assertion timeout */
  expect: {
    timeout: 10000,
  },

  projects: [
    // ── UI Tests ─────────────────────────────────────────────────────────
    // No setup project, no storageState.
    // Every test calls LoginPage.login() in beforeEach and runs the full flow.
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // ── API Tests ─────────────────────────────────────────────────────────
    {
      name: 'api',
      testMatch: /.*\.api\.spec\.js/,
      use: {
        baseURL: (process.env.API_BASE_URL || 'https://api.stage.primaryplus.life/api').replace(/\/?$/, '/'),
        extraHTTPHeaders: { 'Content-Type': 'application/json' },
      },
    },
  ],
});
