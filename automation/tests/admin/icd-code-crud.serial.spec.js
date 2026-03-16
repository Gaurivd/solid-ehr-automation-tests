const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { IcdCodesPage } = require('../../pages/admin/IcdCodesPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — ICD Codes CRUD Lifecycle', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let icdPage;
  let createdCodeId;
  let authToken;

  // Generate data once for the entire serial chain
  const icdData = BasePage.generateIcdCodeData();
  const updatedData = {
    code: `T${BasePage.faker.string.numeric(2)}.${BasePage.faker.string.numeric(2)}`,
    description: `Updated ICD ${BasePage.faker.lorem.words(2)} ${BasePage.faker.string.numeric(4)}`,
  };

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    icdPage = new IcdCodesPage(sharedPage);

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
   * Helper: fetch all ICD codes from list endpoint and find by ID.
   */
  async function findCodeById(request, id) {
    const listResponse = await request.get(
      `${API_BASE}/settings/icd-codes`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const list = await listResponse.json();
    return list.find((item) => item.id === id);
  }

  test('Step 1: CREATE ICD code and verify it exists', async () => {
    // Navigate to Settings > ICD Codes
    await icdPage.navigateToIcdCodes();

    // Click Add ICD Code
    await icdPage.clickAddIcdCode();

    // Fill the form
    await icdPage.fillForm(icdData);

    // Submit and wait for API response
    const response = await icdPage.saveForm('POST');

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();
    expect(responseBody.id).toBeTruthy();
    createdCodeId = responseBody.id;

    // ── ASSERTION 2: API response data matches input ──
    expect(responseBody.code).toBe(icdData.code);
    expect(responseBody.description).toBe(icdData.description);
    expect(responseBody.category).toBe(icdData.category);

    // Refresh list to verify in UI
    await icdPage.refreshList();

    // ── ASSERTION 3: UI confirms ICD code appears in list ──
    await icdPage.verifyCodeInList(icdData.code);
  });

  test('Step 2: VERIFY created ICD code via API list', async ({ request }) => {
    expect(createdCodeId).toBeTruthy();

    // ── ASSERTION: API list contains the created record ──
    const found = await findCodeById(request, createdCodeId);
    expect(found).toBeTruthy();
    expect(found.code).toBe(icdData.code);
    expect(found.description).toBe(icdData.description);
    expect(found.category).toBe(icdData.category);
    expect(found.isActive).toBe(true);
  });

  test('Step 3: EDIT ICD code — update code and description', async () => {
    // Navigate to ICD Codes list
    await icdPage.navigateToIcdCodes();

    // Click Edit on the created code
    await icdPage.clickEditCode(icdData.code);

    // Wait for edit form to load
    await icdPage.codeInput.waitFor({ state: 'visible', timeout: 10000 });

    // Update fields
    await icdPage.fillForm(updatedData);

    // Submit update
    const response = await icdPage.saveForm('PUT');

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const responseBody = await response.json();

    // ── ASSERTION 2: API response reflects updated values ──
    expect(responseBody.code).toBe(updatedData.code);
    expect(responseBody.description).toBe(updatedData.description);

    // Refresh list
    await icdPage.refreshList();

    // ── ASSERTION 3: UI shows updated ICD code ──
    await icdPage.verifyCodeInList(updatedData.code);
  });

  test('Step 4: VERIFY updated ICD code via API list', async ({ request }) => {
    expect(createdCodeId).toBeTruthy();

    // ── ASSERTION: API list confirms updated values persisted ──
    const found = await findCodeById(request, createdCodeId);
    expect(found).toBeTruthy();
    expect(found.code).toBe(updatedData.code);
    expect(found.description).toBe(updatedData.description);
  });

  test('Step 5: DELETE ICD code and verify removal', async () => {
    // Navigate to ICD Codes list
    await icdPage.navigateToIcdCodes();

    // Delete the code (handles native confirm() dialog)
    const response = await icdPage.deleteCode(updatedData.code);

    // ── ASSERTION 1: API confirms deletion ──
    expect(response.status()).toBe(204);

    // Refresh list
    await icdPage.refreshList();

    // ── ASSERTION 2: UI confirms code removed from list ──
    await icdPage.verifyCodeNotInList(updatedData.code);
  });

  test('Step 6: VERIFY deleted ICD code gone from API list', async ({ request }) => {
    expect(createdCodeId).toBeTruthy();

    // ── ASSERTION: API list no longer contains the deleted record ──
    const found = await findCodeById(request, createdCodeId);
    expect(found).toBeUndefined();
  });
});
