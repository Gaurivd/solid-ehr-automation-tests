const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { PatientPage } = require('../../pages/admin/PatientPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Patient CRUD Lifecycle', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let patientPage;
  let createdPatientId;
  let authToken;

  // Generate data once for the entire serial chain
  const patientData = BasePage.generatePatientData();
  const updatedFirstName = BasePage.faker.person.firstName();

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    patientPage = new PatientPage(sharedPage);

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
   * Helper: fetch a patient by ID via API.
   */
  async function getPatientById(request, id) {
    const response = await request.get(
      `${API_BASE}/patients/${id}`,
      { headers: authHeaders() }
    );
    expect(response.status()).toBe(200);
    return response.json();
  }

  test('Step 1: CREATE patient and verify detail page', async () => {
    // Navigate to Patients list
    await patientPage.navigateToPatients();

    // Click Add Patient
    await patientPage.clickAddPatient();

    // Fill the add patient form
    await patientPage.fillAddForm({
      firstName: patientData.firstName,
      lastName: patientData.lastName,
      dob: patientData.dob,
      gender: patientData.gender,
      addressLine1: patientData.addressLine1,
      city: patientData.city,
      state: patientData.state,
      zipCode: patientData.zipCode,
      mobile: patientData.phone.replace(/\D/g, ''),
      insuranceName: 'Blue Cross Blue Shield',
      memberId: BasePage.faker.string.numeric(7),
    });

    // Save and wait for API response
    const response = await patientPage.savePatient();

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();
    expect(responseBody.id).toBeTruthy();
    createdPatientId = responseBody.id;

    // ── ASSERTION 2: API response data matches input ──
    expect(responseBody.firstName).toBe(patientData.firstName);
    expect(responseBody.lastName).toBe(patientData.lastName);
    expect(responseBody.dateOfBirth).toBe(patientData.dob);

    // ── ASSERTION 3: UI shows patient detail heading ──
    await patientPage.verifyPatientHeading(patientData.firstName, patientData.lastName);
  });

  test('Step 2: VERIFY created patient via API', async ({ request }) => {
    expect(createdPatientId).toBeTruthy();

    // ── ASSERTION: API returns the created patient with correct data ──
    const patient = await getPatientById(request, createdPatientId);
    expect(patient.firstName).toBe(patientData.firstName);
    expect(patient.lastName).toBe(patientData.lastName);
    expect(patient.dateOfBirth).toBe(patientData.dob);
    expect(patient.addressLine1).toBe(patientData.addressLine1);
    expect(patient.city).toBe(patientData.city);
    expect(patient.state).toBe(patientData.state);
    expect(patient.zipCode).toBe(patientData.zipCode);
    expect(patient.status).toBe('ACTIVE');
  });

  test('Step 3: EDIT patient — update first name', async () => {
    // Click Edit on patient detail page
    await patientPage.clickEdit();

    // Update first name and ensure gender is set (required for update)
    await patientPage.fillEditForm({
      firstName: updatedFirstName,
      gender: patientData.gender,
    });

    // Submit update
    const response = await patientPage.updatePatient(createdPatientId);

    // ── ASSERTION 1: API confirms update ──
    expect(response.status()).toBe(200);
    const responseBody = await response.json();

    // ── ASSERTION 2: API response reflects updated first name ──
    expect(responseBody.firstName).toBe(updatedFirstName);
    expect(responseBody.lastName).toBe(patientData.lastName);

    // ── ASSERTION 3: UI shows updated patient heading ──
    await patientPage.verifyPatientHeading(updatedFirstName, patientData.lastName);
  });

  test('Step 4: VERIFY updated patient via API', async ({ request }) => {
    expect(createdPatientId).toBeTruthy();

    // ── ASSERTION: API confirms updated first name persisted ──
    const patient = await getPatientById(request, createdPatientId);
    expect(patient.firstName).toBe(updatedFirstName);
    expect(patient.lastName).toBe(patientData.lastName);
  });

  test('Step 5: VERIFY patient appears in patients list', async () => {
    // Navigate back to Patients list
    await patientPage.navigateToPatients();

    // ── ASSERTION: Patient is visible in the list with updated name ──
    await patientPage.verifyPatientInList(patientData.lastName, updatedFirstName);
  });

});
