const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { CptCodesPage } = require('../../pages/admin/CptCodesPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — CPT Codes CRUD Lifecycle', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let cptPage;
  let createdCodeId;
  let authToken;

  // Generate data once for the entire serial chain
  const cptData = BasePage.generateCptCodeData();
  const updatedData = {
    code: BasePage.faker.string.numeric(5),
    description: `Updated CPT ${BasePage.faker.lorem.words(2)} ${BasePage.faker.string.numeric(4)}`,
    defaultAmount: 150,
  };

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    cptPage = new CptCodesPage(sharedPage);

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
   * Helper: fetch all CPT codes from list endpoint and find by ID.
   */
  async function findCodeById(request, id) {
    const listResponse = await request.get(
      `${API_BASE}/settings/cpt-codes`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const list = await listResponse.json();
    return list.find((item) => item.id === id);
  }

  test('Step 1: CREATE CPT code and verify it exists', async () => {
    // Navigate to Settings > CPT Codes
    await cptPage.navigateToCptCodes();

    // Click Add CPT Code
    await cptPage.clickAddCptCode();

    // Fill the form
    await cptPage.fillForm(cptData);

    // Submit and wait for API response
    const response = await cptPage.saveForm('POST');

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();
    expect(responseBody.id).toBeTruthy();
    createdCodeId = responseBody.id;

    // ── ASSERTION 2: API response data matches input ──
    expect(responseBody.code).toBe(cptData.code);
    expect(responseBody.description).toBe(cptData.description);
    expect(responseBody.category).toBe(cptData.category);

    // Refresh list to verify in UI
    await cptPage.refreshList();

    // ── ASSERTION 3: UI confirms CPT code appears in list ──
    await cptPage.verifyCodeInList(cptData.code);
  });

  test('Step 2: VERIFY created CPT code via API list', async ({ request }) => {
    expect(createdCodeId).toBeTruthy();

    // ── ASSERTION: API list contains the created record ──
    const found = await findCodeById(request, createdCodeId);
    expect(found).toBeTruthy();
    expect(found.code).toBe(cptData.code);
    expect(found.description).toBe(cptData.description);
    expect(found.category).toBe(cptData.category);
    expect(found.isActive).toBe(true);
  });

  test('Step 3: EDIT CPT code — update code, description and amount', async () => {
    // Navigate to CPT Codes list
    await cptPage.navigateToCptCodes();

    // Click Edit on the created code
    await cptPage.clickEditCode(cptData.code);

    // Wait for edit form to load
    await cptPage.codeInput.waitFor({ state: 'visible', timeout: 10000 });

    // Update fields
    await cptPage.fillForm(updatedData);

    // Submit update
    const response = await cptPage.saveForm('PUT');

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const responseBody = await response.json();

    // ── ASSERTION 2: API response reflects updated values ──
    expect(responseBody.code).toBe(updatedData.code);
    expect(responseBody.description).toBe(updatedData.description);

    // Refresh list
    await cptPage.refreshList();

    // ── ASSERTION 3: UI shows updated CPT code ──
    await cptPage.verifyCodeInList(updatedData.code);
  });

  test('Step 4: VERIFY updated CPT code via API list', async ({ request }) => {
    expect(createdCodeId).toBeTruthy();

    // ── ASSERTION: API list confirms updated values persisted ──
    const found = await findCodeById(request, createdCodeId);
    expect(found).toBeTruthy();
    expect(found.code).toBe(updatedData.code);
    expect(found.description).toBe(updatedData.description);
  });

  test('Step 5: DELETE CPT code and verify removal', async () => {
    // Navigate to CPT Codes list
    await cptPage.navigateToCptCodes();

    // Delete the code (handles native confirm() dialog)
    const response = await cptPage.deleteCode(updatedData.code);

    // ── ASSERTION 1: API confirms deletion ──
    expect(response.status()).toBe(204);

    // Refresh list
    await cptPage.refreshList();

    // ── ASSERTION 2: UI confirms code removed from list ──
    await cptPage.verifyCodeNotInList(updatedData.code);
  });

  test('Step 6: VERIFY deleted CPT code gone from API list', async ({ request }) => {
    expect(createdCodeId).toBeTruthy();

    // ── ASSERTION: API list no longer contains the deleted record ──
    const found = await findCodeById(request, createdCodeId);
    expect(found).toBeUndefined();
  });
});
