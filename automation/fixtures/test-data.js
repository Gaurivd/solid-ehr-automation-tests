const { faker } = require('@faker-js/faker');
const fs = require('fs');
const path = require('path');

/** Path to the auth state file saved by auth.setup.js */
const AUTH_STATE_PATH = path.resolve(__dirname, '../.auth/user.json');

/** Path to the dynamically-created test user credentials (written by auth.setup.js) */
const TEST_CREDS_PATH = path.resolve(__dirname, '../.auth/test-credentials.json');

/**
 * TestDataFactory - Generates test data and provides API-based CRUD helpers.
 * Uses faker.js for realistic dynamic data.
 */
class TestDataFactory {
  /**
   * Generate a valid user object
   * @param {Object} overrides - Fields to override defaults
   * @returns {Object} User data
   */
  static createUser(overrides = {}) {
    return {
      email: faker.internet.email(),
      name: faker.person.fullName(),
      password: 'TestPass123!',
      role: 'user',
      ...overrides,
    };
  }

  /**
   * Generate multiple users
   * @param {number} count
   * @param {Object} overrides
   * @returns {Array}
   */
  static createUsers(count, overrides = {}) {
    return Array.from({ length: count }, () => this.createUser(overrides));
  }

  /** Invalid user data for negative testing */
  static get invalidUsers() {
    return {
      missingEmail: { name: 'John Doe', password: 'Pass123!' },
      invalidEmail: { email: 'not-an-email', name: 'John', password: 'Pass123!' },
      shortPassword: { email: 'john@test.com', name: 'John', password: '12' },
      emptyFields: { email: '', name: '', password: '' },
      sqlInjection: { email: "admin'--@test.com", name: "'; DROP TABLE users;--", password: 'Pass123!' },
      xssPayload: { email: 'xss@test.com', name: '<script>alert("xss")</script>', password: 'Pass123!' },
    };
  }

  /**
   * Credentials for login testing.
   * Reads from .auth/test-credentials.json (written by auth.setup.js) first,
   * so all specs automatically use the dynamically registered user.
   */
  static get credentials() {
    let valid = {
      email: process.env.TEST_USER_EMAIL || 'testuser@example.com',
      password: process.env.TEST_USER_PASSWORD || 'TestPass123!',
    };

    try {
      if (fs.existsSync(TEST_CREDS_PATH)) {
        const creds = JSON.parse(fs.readFileSync(TEST_CREDS_PATH, 'utf-8'));
        if (creds.email && creds.password) {
          valid = { email: creds.email, password: creds.password };
        }
      }
    } catch {
      // Fall through to env/defaults
    }

    return {
      valid,
      admin: {
        email: process.env.TEST_ADMIN_EMAIL || 'admin@example.com',
        password: process.env.TEST_ADMIN_PASSWORD || 'AdminPass123!',
      },
      invalid: {
        email: 'wrong@example.com',
        password: 'WrongPassword123!',
      },
    };
  }

  /**
   * Generate a unique identifier with a prefix.
   * Combines timestamp and random string to avoid collisions across parallel workers.
   * @param {string} [prefix='test'] - Prefix for the ID
   * @returns {string} Unique identifier like "test_1708900000000_a3f2x"
   */
  static uniqueId(prefix = 'test') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  /**
   * Read the Bearer token from the storageState file saved by auth.setup.js.
   * Falls back to process.env.AUTH_TOKEN for backward compatibility.
   * @returns {string|null} Bearer token or null
   */
  static getAuthToken() {
    try {
      if (fs.existsSync(AUTH_STATE_PATH)) {
        const state = JSON.parse(fs.readFileSync(AUTH_STATE_PATH, 'utf-8'));
        // Look for the token in localStorage origins
        for (const origin of state.origins || []) {
          for (const item of origin.localStorage || []) {
            if (/token|auth|session/i.test(item.name)) {
              return item.value;
            }
          }
        }
        // Look in cookies
        for (const cookie of state.cookies || []) {
          if (/token|auth|session/i.test(cookie.name)) {
            return cookie.value;
          }
        }
      }
    } catch {
      // Fall through to env var
    }
    return process.env.AUTH_TOKEN || null;
  }

  /**
   * Create a record via API. Use this in beforeEach to seed test data.
   * @param {import('@playwright/test').APIRequestContext} request
   * @param {string} endpoint - API endpoint (e.g., '/api/staff')
   * @param {Object} data - The record data to create
   * @returns {Promise<Object>} The created record (parsed JSON response)
   */
  static async createViaApi(request, endpoint, data) {
    const token = this.getAuthToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const response = await request.post(endpoint, { headers, data });

    if (!response.ok()) {
      const body = await response.text().catch(() => 'No body');
      throw new Error(
        `createViaApi failed: POST ${endpoint} returned ${response.status()} - ${body}`
      );
    }

    return await response.json();
  }

  /**
   * Delete a record via API. Use this in afterEach to clean up test data.
   * Swallows errors gracefully to avoid masking test failures.
   * @param {import('@playwright/test').APIRequestContext} request
   * @param {string} endpoint - API endpoint (e.g., '/api/staff')
   * @param {string|number} id - The record ID to delete
   * @returns {Promise<boolean>} true if deletion succeeded
   */
  static async deleteViaApi(request, endpoint, id) {
    if (!id) return false;

    try {
      const token = this.getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await request.delete(`${endpoint}/${id}`, { headers });
      return response.ok();
    } catch (error) {
      console.warn(`[TestDataFactory.deleteViaApi] Failed to delete ${endpoint}/${id}: ${error.message}`);
      return false;
    }
  }
}

module.exports = { TestDataFactory };
