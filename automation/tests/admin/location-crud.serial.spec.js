const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { LocationsPage } = require('../../pages/admin/LocationsPage');
const { LocationFormModal } = require('../../pages/admin/LocationFormModal');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Location CRUD Lifecycle', () => {
  // Serial mode: tests run in order — if CREATE fails, EDIT and DELETE are skipped
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let loginPage;
  let locationsPage;
  let locationForm;
  let locationData;
  let createdLocationId;
  let authToken;

  // Generate location data once for the entire serial chain
  const originalData = BasePage.generateLocationData();

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    locationsPage = new LocationsPage(sharedPage);
    locationForm = new LocationFormModal(sharedPage);
    locationData = originalData;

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
   * Helper: fetch all locations from list endpoint and find by ID.
   * Individual GET /api/settings/locations/:id returns 500, so use the list.
   */
  async function findLocationById(request, id) {
    const listResponse = await request.get(
      `${API_BASE}/settings/locations`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const list = await listResponse.json();
    return list.find((loc) => loc.id === id);
  }

  test('Step 1: CREATE location and verify it exists', async () => {
    // Navigate to Settings > Locations
    await locationsPage.navigateToLocations();

    // Click Add Location
    await locationsPage.clickAddLocation();

    // Fill the location form
    await locationForm.fillLocationForm(locationData);

    // Submit and wait for API response
    const response = await locationForm.submitAddLocation();

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toBeTruthy();
    expect(body.id).toBeTruthy();
    createdLocationId = body.id;

    // ── ASSERTION 2: API response data matches input (HAR-verified field names) ──
    expect(body.name).toBe(locationData.name);
    expect(body.phone).toBe(locationData.phone);
    expect(body.email).toBe(locationData.email);
    expect(body.contactPersonName).toBe(locationData.contactPerson);
    expect(body.placeOfService).toBe(locationData.placeOfService);
    expect(body.specialtyType).toBe(locationData.specialtyType);
    expect(body.timezone).toBe(locationData.timezone);
    expect(body.city).toBe(locationData.city);
    expect(body.state).toBe(locationData.state);

    // Refresh the list to verify in UI
    await locationsPage.refreshList();

    // ── ASSERTION 3: UI confirms location appears in list ──
    await locationsPage.verifyLocationInList(locationData.name);
  });

  test('Step 2: VERIFY created location via API list', async ({ request }) => {
    expect(createdLocationId).toBeTruthy();

    // ── ASSERTION: API list contains the created record ──
    const found = await findLocationById(request, createdLocationId);
    expect(found).toBeTruthy();
    expect(found.name).toBe(locationData.name);
    expect(found.phone).toBe(locationData.phone);
    expect(found.contactPersonName).toBe(locationData.contactPerson);
    expect(found.placeOfService).toBe(locationData.placeOfService);
    expect(found.specialtyType).toBe(locationData.specialtyType);
    expect(found.timezone).toBe(locationData.timezone);
  });

  test('Step 3: EDIT location — update name and phone', async () => {
    const updatedName = `${locationData.name} Updated`;
    const updatedPhone = BasePage.faker.string.numeric(10);

    // Navigate to Locations list
    await locationsPage.navigateToLocations();

    // Click edit on the created location
    await locationsPage.clickEditLocationByName(locationData.name);

    // Wait for edit form to load
    await locationForm.nameInput.waitFor({ state: 'visible', timeout: 10000 });

    // Update fields
    await locationForm.updateFields({
      name: updatedName,
      phone: updatedPhone,
    });

    // Submit update
    const response = await locationForm.submitUpdateLocation();

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const body = await response.json();

    // ── ASSERTION 2: API response reflects updated fields ──
    expect(body.name).toBe(updatedName);
    expect(body.phone).toBe(updatedPhone);

    // Refresh list
    await locationsPage.refreshList();

    // ── ASSERTION 3: UI shows updated name ──
    await locationsPage.verifyLocationInList(updatedName);

    // Store updated data for subsequent steps
    locationData.name = updatedName;
    locationData.phone = updatedPhone;
  });

  test('Step 4: VERIFY updated location via API list', async ({ request }) => {
    expect(createdLocationId).toBeTruthy();

    // ── ASSERTION: API list confirms updated data persisted ──
    const found = await findLocationById(request, createdLocationId);
    expect(found).toBeTruthy();
    expect(found.name).toBe(locationData.name);
    expect(found.phone).toBe(locationData.phone);
  });

});
