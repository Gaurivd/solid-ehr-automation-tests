/**
 * Shared login helper — used in every spec's beforeEach.
 *
 * App uses Keycloak OIDC — login page redirects to auth.stage.primaryplus.life.
 * Selectors are Keycloak-native: #username, #password, #kc-login (NOT app form labels).
 *
 * Usage:
 *   const { login } = require('../../utils/login');
 *   test.beforeEach(async ({ page }) => { await login(page); });
 */

const { expect } = require('@playwright/test');
require('dotenv').config();

const BASE_URL = process.env.BASE_URL || 'https://stage.primaryplus.life';
const TEST_EMAIL = process.env.TEST_EMAIL || 'jackrio@mailinator.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'Primary@1234';

/**
 * Performs a full login via Keycloak OIDC and waits for the dashboard.
 * No storageState is used — every call logs in fresh.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ email?: string, password?: string }} [opts] - override credentials
 */
async function login(page, opts = {}) {
  const email = opts.email || TEST_EMAIL;
  const password = opts.password || TEST_PASSWORD;

  await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'domcontentloaded' });

  // Wait for Keycloak redirect
  await page.waitForSelector('#username', { timeout: 15000 });

  await page.locator('#username').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('#kc-login').click();

  // Wait for redirect back to app dashboard
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
}

/**
 * Logs in and navigates directly to the Admin module dashboard.
 *
 * @param {import('@playwright/test').Page} page
 */
async function loginAndGoToAdmin(page) {
  await login(page);
  await page.getByRole('button', { name: 'Admin' }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/, { timeout: 10000 });
}

module.exports = { login, loginAndGoToAdmin };
