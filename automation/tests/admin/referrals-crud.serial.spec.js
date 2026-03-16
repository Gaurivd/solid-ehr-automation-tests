const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { ReferralsPage } = require('../../pages/admin/ReferralsPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Referrals: Create → View Details → Complete', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let referralsPage;
  let authToken;
  let createdReferralId;

  // Data resolved in beforeAll
  let patient;
  let referringProviderId;

  const specialistName = `Dr. ${BasePage.faker.person.firstName()} ${BasePage.faker.person.lastName()}`;
  const specialty = BasePage.faker.helpers.arrayElement(['Cardiology', 'Orthopedics', 'Dermatology', 'Neurology', 'Dentistry']);
  const phone = BasePage.faker.string.numeric(10);
  const fax = BasePage.faker.string.numeric(10);
  const reason = 'Automated test referral reason';
  const diagnosisCode = 'I10';
  const insuranceInfo = 'Automated test insurance info';
  const notes = 'Automated test notes';

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    referralsPage = new ReferralsPage(sharedPage);

    // Capture auth token from login
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    authToken = loginBody.token;

    // Resolve first active patient for referral
    const patientsRes = await fetch(
      `${API_BASE}/patients?status=ACTIVE&page=0&size=1&sortBy=createdAt&sortDir=asc`,
      { headers: authHeaders() }
    );
    const patientsData = await patientsRes.json();
    const patientList = patientsData.content || patientsData;
    patient = Array.isArray(patientList) ? patientList[0] : null;
    expect(patient).toBeTruthy();

    // Resolve first provider for referring provider dropdown
    const providersRes = await fetch(
      `${API_BASE}/lookup/providers`,
      { headers: authHeaders() }
    );
    const providers = await providersRes.json();
    expect(providers.length).toBeGreaterThan(0);
    referringProviderId = providers[0].id;
  });

  test.afterAll(async () => {
    await sharedPage.context().close();
  });

  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    };
  }

  test('Step 1: CREATE referral', async () => {
    await referralsPage.navigateToReferrals();
    await referralsPage.clickNewReferral();

    // Search and select patient
    await referralsPage.searchAndSelectPatient(
      patient.lastName.substring(0, 3),
      `${patient.firstName} ${patient.lastName}`,
      patient.mrn
    );

    // Fill referral form
    await referralsPage.fillReferralForm({
      referringProviderId,
      specialistName,
      specialty,
      phone,
      fax,
      reason,
      diagnosisCode,
      insuranceInfo,
      notes,
    });

    const response = await referralsPage.submitReferral();
    expect(response.status()).toBe(201);
    const body = await response.json();
    createdReferralId = body.id;
    expect(body.patientName).toContain(patient.firstName);
    expect(body.referralToName).toBe(specialistName);
    expect(body.referralToSpecialty).toBe(specialty);
    expect(body.reason).toBe(reason);
    expect(body.diagnosisCode).toBe(diagnosisCode);
    expect(body.status).toBe('PENDING');
  });

  test('Step 2: VERIFY referral in list', async () => {
    await expect(sharedPage.getByText(`${patient.firstName} ${patient.lastName}`).first()).toBeVisible();
    await expect(sharedPage.getByText(specialistName).first()).toBeVisible();
    await expect(sharedPage.getByText(reason).first()).toBeVisible();
    await expect(sharedPage.getByText('Pending').first()).toBeVisible();
  });

  test('Step 3: VIEW referral details', async () => {
    await referralsPage.clickViewDetails();
    // Verify detail view shows patient and pending status
    await expect(sharedPage.getByText(`${patient.firstName} ${patient.lastName}`).first()).toBeVisible();
    await expect(sharedPage.getByText('Pending').first()).toBeVisible();
  });

  test('Step 4: UPDATE status to COMPLETED', async () => {
    const response = await referralsPage.updateStatus('Completed');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('COMPLETED');
    expect(body.id).toBe(createdReferralId);
  });

  test('Step 5: VERIFY completed status visible', async () => {
    await expect(sharedPage.getByText('Completed').first()).toBeVisible();
  });

  test('Step 6: VERIFY referral via API', async ({ request }) => {
    const listResponse = await request.get(
      `${API_BASE}/referrals`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const referrals = await listResponse.json();
    const found = referrals.find((r) => r.id === createdReferralId);
    expect(found).toBeTruthy();
    expect(found.status).toBe('COMPLETED');
    expect(found.referralToName).toBe(specialistName);
    expect(found.reason).toBe(reason);
  });
});
