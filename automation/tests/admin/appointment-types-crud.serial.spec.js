const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { AppointmentTypesPage } = require('../../pages/admin/AppointmentTypesPage');
const { AppointmentTypeFormModal } = require('../../pages/admin/AppointmentTypeFormModal');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Appointment Types CRUD Lifecycle', () => {
  // Serial mode: tests run in order — if CREATE fails, EDIT and DELETE are skipped
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let typesPage;
  let typeForm;
  let createdTypeId;
  let authToken;

  // Generate data once for the entire serial chain
  const typeData = BasePage.generateAppointmentTypeData();
  const updatedColor = '#ef4444'; // red preset — from recording edit step

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    typesPage = new AppointmentTypesPage(sharedPage);
    typeForm = new AppointmentTypeFormModal(sharedPage);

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
   * Helper: fetch all appointment types from list endpoint and find by ID.
   * HAR shows the list endpoint is GET /api/lookup/appointment-types (no individual GET by ID).
   */
  async function findTypeById(request, id) {
    const listResponse = await request.get(
      `${API_BASE}/lookup/appointment-types`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const list = await listResponse.json();
    return list.find((t) => t.id === id);
  }

  test('Step 1: CREATE appointment type and verify it exists', async () => {
    // Navigate to Settings > Appointment Types
    await typesPage.navigateToAppointmentTypes();

    // Click Add Type
    await typesPage.clickAddType();

    // Fill the form
    await typeForm.fillForm(typeData);

    // Submit and wait for API response
    const response = await typeForm.submitAdd();

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(200);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();
    expect(responseBody.id).toBeTruthy();
    createdTypeId = responseBody.id;

    // ── ASSERTION 2: API response data matches input ──
    expect(responseBody.name).toBe(typeData.name);
    expect(responseBody.durationMinutes).toBe(typeData.durationMinutes);
    expect(responseBody.colorCode).toBe(typeData.colorCode);

    // Navigate back to list to verify in UI
    await typesPage.refreshList();

    // ── ASSERTION 3: UI confirms appointment type appears in list ──
    await typesPage.verifyTypeInList(typeData.name);
  });

  test('Step 2: VERIFY created appointment type via API list', async ({ request }) => {
    expect(createdTypeId).toBeTruthy();

    // ── ASSERTION: API list contains the created record ──
    const found = await findTypeById(request, createdTypeId);
    expect(found).toBeTruthy();
    expect(found.name).toBe(typeData.name);
    expect(found.durationMinutes).toBe(typeData.durationMinutes);
    expect(found.colorCode).toBe(typeData.colorCode);
    expect(found.isActive).toBe(true);
  });

  test('Step 3: EDIT appointment type — update color', async () => {
    // Navigate to Appointment Types list
    await typesPage.navigateToAppointmentTypes();

    // Click Edit on the created type
    await typesPage.clickEditType(typeData.name);

    // Wait for edit form to load
    await typeForm.nameInput.waitFor({ state: 'visible', timeout: 10000 });

    // Update color to red preset
    await typeForm.fillForm({ colorCode: updatedColor });

    // Submit update
    const response = await typeForm.submitUpdate();

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const responseBody = await response.json();

    // ── ASSERTION 2: API response reflects updated color ──
    expect(responseBody.colorCode).toBe(updatedColor);
    expect(responseBody.name).toBe(typeData.name);

    // Navigate back to list
    await typesPage.refreshList();

    // ── ASSERTION 3: UI still shows the appointment type ──
    await typesPage.verifyTypeInList(typeData.name);
  });

  test('Step 4: VERIFY updated appointment type via API list', async ({ request }) => {
    expect(createdTypeId).toBeTruthy();

    // ── ASSERTION: API list confirms updated color persisted ──
    const found = await findTypeById(request, createdTypeId);
    expect(found).toBeTruthy();
    expect(found.colorCode).toBe(updatedColor);
    expect(found.name).toBe(typeData.name);
    expect(found.durationMinutes).toBe(typeData.durationMinutes);
  });

  test('Step 5: DELETE appointment type and verify removal', async () => {
    // Navigate to Appointment Types list
    await typesPage.navigateToAppointmentTypes();

    // Click Delete on the created type
    await typesPage.clickDeleteType(typeData.name);

    // Confirm deletion
    const response = await typesPage.confirmDelete();

    // ── ASSERTION 1: API confirms deletion ──
    expect(response.status()).toBe(200);
    const responseBody = await response.json();
    expect(responseBody.message).toBe('Appointment type deleted');

    // Refresh list
    await typesPage.refreshList();

    // ── ASSERTION 2: UI confirms type removed from list ──
    await typesPage.verifyTypeNotInList(typeData.name);
  });

  test('Step 6: VERIFY deleted appointment type gone from API list', async ({ request }) => {
    expect(createdTypeId).toBeTruthy();

    // ── ASSERTION: API list no longer contains the deleted record ──
    const found = await findTypeById(request, createdTypeId);
    expect(found).toBeUndefined();
  });
});
