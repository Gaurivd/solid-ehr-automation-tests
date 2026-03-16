const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { ProviderAvailabilityPage } = require('../../pages/admin/ProviderAvailabilityPage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Provider Availability CRUD Lifecycle', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let loginPage;
  let availabilityPage;
  let authToken;
  let selectedProviderId;
  let createdSlotId;
  let defaultLocationId;
  let targetLocationId;
  let createdBlockTimeId;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    availabilityPage = new ProviderAvailabilityPage(sharedPage);

    // Capture auth token from login API response
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    authToken = loginBody.token;
  });

  test.afterAll(async () => {
    await sharedPage.context().close();
  });

  /** Helper: returns auth headers for API requests */
  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    };
  }

  /**
   * Helper: fetch all schedules for a provider.
   */
  async function getSchedules(request, providerId) {
    const response = await request.get(
      `${API_BASE}/provider-schedules/${providerId}`,
      { headers: authHeaders() }
    );
    expect(response.status()).toBe(200);
    return response.json();
  }

  /**
   * Helper: fetch all block times for a provider.
   */
  async function getBlockTimes(request, providerId) {
    const response = await request.get(
      `${API_BASE}/block-times/provider/${providerId}`,
      { headers: authHeaders() }
    );
    expect(response.status()).toBe(200);
    return response.json();
  }

  test('Step 1: Navigate, SELECT provider, and fetch locations', async ({ request }) => {
    await availabilityPage.navigateToProviderAvailability();
    selectedProviderId = await availabilityPage.selectFirstProvider();
    expect(selectedProviderId).toBeTruthy();

    // Fetch available locations to determine edit target
    const locResponse = await request.get(
      `${API_BASE}/lookup/locations`,
      { headers: authHeaders() }
    );
    const locations = await locResponse.json();
    expect(locations.length).toBeGreaterThan(0);
    defaultLocationId = locations[0].id;
    // Pick a different location for the edit step
    targetLocationId = locations.length > 1 ? locations[1].id : locations[0].id;
  });

  test('Step 2: ADD schedule slot and verify creation', async () => {
    const response = await availabilityPage.addSlot(0);

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.id).toBeTruthy();
    createdSlotId = body.id;

    // ── ASSERTION 2: API response has default times and location ──
    expect(body.startTime).toContain('09:00');
    expect(body.endTime).toContain('17:00');
    expect(body.locationId).toBe(defaultLocationId);
    expect(body.isActive).toBe(true);
  });

  test('Step 3: VERIFY created slot via API', async ({ request }) => {
    expect(createdSlotId).toBeTruthy();

    const schedules = await getSchedules(request, selectedProviderId);
    const found = schedules.find((s) => s.id === createdSlotId);
    expect(found).toBeTruthy();
    expect(found.startTime).toContain('09:00');
    expect(found.endTime).toContain('17:00');
  });

  test('Step 4: EDIT slot — change location', async () => {
    const response = await availabilityPage.changeSlotLocation(targetLocationId);

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const body = await response.json();

    // ── ASSERTION 2: API response reflects updated location ──
    expect(body.locationId).toBe(targetLocationId);
  });

  test('Step 5: VERIFY edited slot via API', async ({ request }) => {
    expect(createdSlotId).toBeTruthy();

    const schedules = await getSchedules(request, selectedProviderId);
    const found = schedules.find((s) => s.id === createdSlotId);
    expect(found).toBeTruthy();
    expect(found.locationId).toBe(targetLocationId);
  });

  test('Step 6: ADD block time', async () => {
    // Use a future date for the block time
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 14);
    const blockDate = futureDate.toISOString().split('T')[0];

    const response = await availabilityPage.addBlockTime(blockDate, 'Holiday');

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.id).toBeTruthy();
    createdBlockTimeId = body.id;

    // ── ASSERTION 2: API response data matches ──
    expect(body.reason).toBe('Holiday');
    expect(body.blockDate).toContain(blockDate);
  });

  test('Step 7: VERIFY block time via API', async ({ request }) => {
    expect(createdBlockTimeId).toBeTruthy();

    const blockTimes = await getBlockTimes(request, selectedProviderId);
    const found = blockTimes.find((b) => b.id === createdBlockTimeId);
    expect(found).toBeTruthy();
    expect(found.reason).toBe('Holiday');
  });

  test('Step 8: DELETE schedule slot', async () => {
    const response = await availabilityPage.removeSlot();

    // ── ASSERTION: API confirms deletion ──
    expect(response.status()).toBe(204);
  });

  test('Step 9: VERIFY slot removed via API', async ({ request }) => {
    expect(createdSlotId).toBeTruthy();

    const schedules = await getSchedules(request, selectedProviderId);
    const found = schedules.find((s) => s.id === createdSlotId);
    expect(found).toBeUndefined();
  });

  test('Step 10: DELETE block time via API', async ({ request }) => {
    expect(createdBlockTimeId).toBeTruthy();

    const response = await request.delete(
      `${API_BASE}/block-times/${createdBlockTimeId}`,
      { headers: authHeaders() }
    );
    expect(response.status()).toBe(204);
  });

  test('Step 11: VERIFY block time removed via API', async ({ request }) => {
    expect(createdBlockTimeId).toBeTruthy();

    const blockTimes = await getBlockTimes(request, selectedProviderId);
    const found = blockTimes.find((b) => b.id === createdBlockTimeId);
    expect(found).toBeUndefined();
  });
});
