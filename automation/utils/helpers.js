/**
 * Helper utilities for Playwright tests
 */

/**
 * Wait for API response after an action
 * @param {import('@playwright/test').Page} page
 * @param {string} urlPattern - URL pattern to wait for
 * @param {Function} action - Action that triggers the API call
 * @returns {Promise<import('@playwright/test').Response>}
 */
async function waitForApiResponse(page, urlPattern, action) {
  const [response] = await Promise.all([
    page.waitForResponse((resp) => resp.url().includes(urlPattern)),
    action(),
  ]);
  return response;
}

/**
 * Get auth headers for API requests.
 * Reads token from storageState file first, falls back to process.env.AUTH_TOKEN.
 * @returns {Object} Headers with Bearer token
 */
function getAuthHeaders() {
  const { TestDataFactory } = require('../fixtures/test-data');
  const token = TestDataFactory.getAuthToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Generate a unique string for test data
 * @param {string} prefix
 * @returns {string}
 */
function uniqueId(prefix = 'test') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Retry an async function with delay
 * @param {Function} fn - Async function to retry
 * @param {number} retries - Number of retries
 * @param {number} delay - Delay between retries in ms
 */
async function retry(fn, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/**
 * Verify that a selector resolves to at least one visible element on the page.
 * Useful for debug/validation during the "Verify & Fix Loop" step.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} locator
 * @param {string} description - Human-readable description for error messages
 * @param {number} [timeout=5000] - Max wait time in ms
 * @returns {Promise<boolean>} true if the element is found and visible
 */
async function verifySelector(page, locator, description, timeout = 5000) {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    const count = await locator.count();
    if (count === 0) {
      console.warn(`[verifySelector] "${description}" - locator resolved to 0 elements`);
      return false;
    }
    if (count > 1) {
      console.warn(`[verifySelector] "${description}" - locator resolved to ${count} elements (may cause strict mode violation)`);
    }
    return true;
  } catch (error) {
    console.error(`[verifySelector] "${description}" - FAILED: ${error.message}`);
    return false;
  }
}

/**
 * Clean up test data by sending a DELETE request to the given API endpoint.
 * Safe to call in afterEach — swallows errors to avoid masking test failures.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} endpoint - API endpoint (e.g., '/api/staff')
 * @param {string|number} id - ID of the record to delete
 * @returns {Promise<boolean>} true if deletion succeeded (2xx response)
 */
async function cleanupTestData(request, endpoint, id) {
  if (!id) return false;
  try {
    const response = await request.delete(`${endpoint}/${id}`, {
      headers: getAuthHeaders(),
    });
    if (response.ok()) {
      return true;
    }
    console.warn(`[cleanupTestData] DELETE ${endpoint}/${id} returned ${response.status()}`);
    return false;
  } catch (error) {
    console.warn(`[cleanupTestData] Failed to delete ${endpoint}/${id}: ${error.message}`);
    return false;
  }
}

module.exports = { waitForApiResponse, getAuthHeaders, uniqueId, retry, verifySelector, cleanupTestData };
