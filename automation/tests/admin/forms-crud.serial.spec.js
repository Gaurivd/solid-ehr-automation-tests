const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { FormsPage } = require('../../pages/admin/FormsPage');
const { FormTemplatePage } = require('../../pages/admin/FormTemplatePage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Form Templates CRUD Lifecycle', () => {
  // Serial mode: tests run in order — if CREATE fails, EDIT and DELETE are skipped
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let loginPage;
  let formsPage;
  let templatePage;
  let formData;
  let createdFormId;
  let authToken;

  // Generate form data once for the entire serial chain
  const originalData = BasePage.generateFormTemplateData();

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    formsPage = new FormsPage(sharedPage);
    templatePage = new FormTemplatePage(sharedPage);
    formData = originalData;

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
   * Helper: fetch all form templates from list endpoint and find by ID.
   */
  async function findFormById(request, id) {
    const listResponse = await request.get(
      `${API_BASE}/settings/form-templates`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const list = await listResponse.json();
    return list.find((f) => f.id === id);
  }

  test('Step 1: CREATE form template and verify it exists', async () => {
    // Navigate to Settings > Forms
    await formsPage.navigateToForms();

    // Click Create Template
    await formsPage.clickCreateTemplate();

    // Build a simple form with one text field
    await templatePage.buildSimpleForm(formData);

    // Save and wait for API response
    const response = await templatePage.saveTemplate('POST');

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toBeTruthy();
    expect(body.id).toBeTruthy();
    createdFormId = body.id;

    // ── ASSERTION 2: API response data matches input ──
    expect(body.name).toBe(formData.name);
    expect(body.formType).toBe(formData.formType);
    expect(body.isActive).toBe(true);

    // ── ASSERTION 3: UI confirms form appears in list ──
    await formsPage.verifyFormInList(formData.name);
  });

  test('Step 2: VERIFY created form via API list', async ({ request }) => {
    expect(createdFormId).toBeTruthy();

    // ── ASSERTION: API list contains the created record ──
    const found = await findFormById(request, createdFormId);
    expect(found).toBeTruthy();
    expect(found.name).toBe(formData.name);
    expect(found.formType).toBe(formData.formType);
    expect(found.isActive).toBe(true);
  });

  test('Step 3: EDIT form template — update name', async () => {
    const updatedName = `${formData.name} Updated`;

    // Click edit on the created form
    await formsPage.clickEditForm(formData.name);

    // Wait for editor to load
    await templatePage.nameInput.waitFor({ state: 'visible', timeout: 10000 });

    // Update the name
    await templatePage.fillHeader({ name: updatedName });

    // Save update
    const response = await templatePage.saveTemplate('PUT');

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const body = await response.json();

    // ── ASSERTION 2: API response reflects updated name ──
    expect(body.name).toBe(updatedName);

    // ── ASSERTION 3: UI shows updated name ──
    await formsPage.verifyFormInList(updatedName);

    // Store updated name for subsequent steps
    formData.name = updatedName;
  });

  test('Step 4: VERIFY updated form via API list', async ({ request }) => {
    expect(createdFormId).toBeTruthy();

    // ── ASSERTION: API list confirms updated name persisted ──
    const found = await findFormById(request, createdFormId);
    expect(found).toBeTruthy();
    expect(found.name).toBe(formData.name);
  });

  test('Step 5: TOGGLE status — deactivate form', async () => {
    // Toggle status (active → inactive)
    const response = await formsPage.toggleFormStatus(formData.name);

    // ── ASSERTION 1: API confirms status change ──
    expect(response.status()).toBe(200);
    const body = await response.json();

    // ── ASSERTION 2: isActive is now false ──
    expect(body.isActive).toBe(false);
  });

  test('Step 6: VERIFY deactivated status via API list', async ({ request }) => {
    expect(createdFormId).toBeTruthy();

    // ── ASSERTION: API confirms isActive = false ──
    const found = await findFormById(request, createdFormId);
    expect(found).toBeTruthy();
    expect(found.isActive).toBe(false);
  });

  test('Step 7: TOGGLE status — reactivate form', async () => {
    // Toggle status (inactive → active)
    const response = await formsPage.toggleFormStatus(formData.name);

    // ── ASSERTION 1: API confirms status change ──
    expect(response.status()).toBe(200);
    const body = await response.json();

    // ── ASSERTION 2: isActive is now true ──
    expect(body.isActive).toBe(true);
  });

  test('Step 8: DELETE form template and verify removal', async () => {
    // Click delete on the form
    await formsPage.clickDeleteForm(formData.name);

    // Confirm deletion
    const response = await formsPage.confirmDelete();

    // ── ASSERTION 1: API confirms deletion ──
    expect(response.status()).toBe(204);

    // Refresh list
    await formsPage.refreshList();

    // ── ASSERTION 2: UI confirms form removed from list ──
    await formsPage.verifyFormNotInList(formData.name);
  });

  test('Step 9: VERIFY deleted form gone from API list', async ({ request }) => {
    expect(createdFormId).toBeTruthy();

    // ── ASSERTION: API list no longer contains the deleted record ──
    const found = await findFormById(request, createdFormId);
    expect(found).toBeUndefined();
  });
});
