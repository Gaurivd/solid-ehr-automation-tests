const { test: setup, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

/**
 * Path where the authenticated browser state (cookies + localStorage) is saved.
 * Referenced by playwright.config.js so all browser projects inherit the session.
 */
const AUTH_STATE_PATH = path.resolve(__dirname, '../.auth/user.json');

/**
 * Path where the dynamically-created test user credentials are saved.
 * All test specs and page objects read from this file instead of hardcoded creds.
 */
const TEST_CREDS_PATH = path.resolve(__dirname, '../.auth/test-credentials.json');


/**
 * Auth Setup — Keycloak OIDC Login
 *
 * 1. Uses pre-existing Keycloak credentials (username/password from env vars)
 * 2. Logs in via the browser through Keycloak OIDC flow
 * 3. Saves credentials to a shared file so ALL specs can read them
 * 4. Saves browser storageState for authenticated sessions
 *
 * This runs as a "setup" project BEFORE all test projects.
 *
 * Required env vars:
 *   TEST_USERNAME - Keycloak username (default: robert2000)
 *   TEST_PASSWORD - Keycloak password (default: Pass@123)
 *   BASE_URL      - App base URL (default: https://qa.primaryplus.life)
 */
setup('authenticate via Keycloak', async ({ page }) => {
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  const username = process.env.TEST_USERNAME || 'testuser';
  const password = process.env.TEST_PASSWORD || 'password';

  // Ensure .auth directory exists
  const authDir = path.dirname(AUTH_STATE_PATH);
  if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
  }

  // Save credentials to shared file (available to all specs)
  const testUser = { username, password, role: 'PROVIDER' };
  fs.writeFileSync(TEST_CREDS_PATH, JSON.stringify(testUser, null, 2));
  console.log(`\n[Auth Setup] Using Keycloak credentials for: ${username}`);

  // Step 1: Navigate to app login — triggers Keycloak OIDC redirect
  await page.goto(`${baseUrl}/auth/login`, { waitUntil: 'domcontentloaded' });

  // Step 2: Wait for Keycloak login form to appear
  const usernameField = page.locator('#username');
  const passwordField = page.locator('#password');
  const signInButton = page.locator('#kc-login');

  await usernameField.waitFor({ state: 'visible', timeout: 20000 });
  console.log(`[Auth Setup] Keycloak login form loaded`);

  // Step 3: Fill Keycloak credentials and submit
  await usernameField.fill(username);
  await passwordField.fill(password);
  await signInButton.click();

  // Step 4: Wait for OIDC callback and redirect to app dashboard
  await page.waitForURL('**/dashboard', { timeout: 30000 });
  await page.waitForLoadState('domcontentloaded');

  // Verify we are authenticated
  expect(page.url()).toContain('/dashboard');
  console.log(`[Auth Setup] Keycloak login successful, redirected to: ${page.url()}`);

  // Step 5: Save storage state (cookies + localStorage + Keycloak tokens)
  await page.context().storageState({ path: AUTH_STATE_PATH });
  console.log(`[Auth Setup] Auth state saved to: ${AUTH_STATE_PATH}`);
});

module.exports = { AUTH_STATE_PATH, TEST_CREDS_PATH };
