const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { SchedulingPage } = require('../../pages/admin/SchedulingPage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Scheduling: Create Appointment', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let schedulingPage;
  let authToken;
  let createdAppointmentId;

  // Data resolved in beforeAll
  let patient;
  let providerId;
  let locationId;
  let locationName;
  const reason = 'Automated test follow-up visit';

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    schedulingPage = new SchedulingPage(sharedPage);

    // Capture auth token from login API response
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    authToken = loginBody.token;

    // ── Resolve test data via API ──

    // 1. Get first active patient
    const patientsRes = await fetch(
      `${API_BASE}/patients?status=ACTIVE&page=0&size=1&sortBy=createdAt&sortDir=asc`,
      { headers: authHeaders() }
    );
    const patientsData = await patientsRes.json();
    const patientList = patientsData.content || patientsData;
    patient = Array.isArray(patientList) ? patientList[0] : null;
    expect(patient).toBeTruthy();

    // 2. Get first provider
    const providersRes = await fetch(
      `${API_BASE}/lookup/providers`,
      { headers: authHeaders() }
    );
    const providers = await providersRes.json();
    expect(providers.length).toBeGreaterThan(0);
    providerId = providers[0].id;

    // 3. Get first location
    const locationsRes = await fetch(
      `${API_BASE}/lookup/locations`,
      { headers: authHeaders() }
    );
    const locations = await locationsRes.json();
    expect(locations.length).toBeGreaterThan(0);
    locationId = locations[0].id;
    locationName = locations[0].name;

    // 4. Ensure provider has availability for today's day of week
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sunday, 1=Monday, ...

    const schedRes = await fetch(
      `${API_BASE}/provider-schedules/${providerId}`,
      { headers: authHeaders() }
    );
    const schedules = await schedRes.json();
    const hasToday = schedules.some((s) => s.dayOfWeek === dayOfWeek && s.locationId === locationId);

    if (!hasToday) {
      // Create a schedule slot for today's day
      await fetch(`${API_BASE}/provider-schedules`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          providerId,
          dayOfWeek,
          startTime: '09:00',
          endTime: '17:00',
          locationId,
        }),
      });
    }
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

  test('Step 1: SCHEDULE appointment and verify via API', async () => {
    // Navigate to Scheduling page
    await schedulingPage.navigateToScheduling();

    // Click Schedule Appointment
    await schedulingPage.clickScheduleAppointment();

    // Search and select patient
    await schedulingPage.searchAndSelectPatient(
      patient.lastName.substring(0, 3),
      `${patient.firstName} ${patient.lastName}`,
      patient.mrn
    );

    // Select provider and location
    await schedulingPage.selectProvider(providerId);
    await schedulingPage.selectLocation(locationId);

    // Fill reason
    await schedulingPage.fillReason(reason);

    // Submit and wait for API response
    const response = await schedulingPage.submitAppointment();

    // ── ASSERTION 1: API confirms creation ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();
    expect(responseBody.id).toBeTruthy();
    createdAppointmentId = responseBody.id;

    // ── ASSERTION 2: API response data matches input ──
    expect(responseBody.patientId).toBe(patient.id);
    expect(responseBody.providerId).toBe(providerId);
    expect(responseBody.locationId).toBe(locationId);
    expect(responseBody.reason).toBe(reason);
    expect(responseBody.status).toBe('SCHEDULED');
  });

  test('Step 2: VERIFY appointment via API list by date', async ({ request }) => {
    expect(createdAppointmentId).toBeTruthy();

    const today = new Date().toISOString().split('T')[0];
    const listResponse = await request.get(
      `${API_BASE}/appointments/date/${today}`,
      { headers: authHeaders() }
    );
    expect(listResponse.status()).toBe(200);
    const appointments = await listResponse.json();

    // ── ASSERTION: API list contains the created appointment ──
    const found = appointments.find((a) => a.id === createdAppointmentId);
    expect(found).toBeTruthy();
    expect(found.patientName).toContain(patient.lastName);
    expect(found.locationName).toBe(locationName);
    expect(found.reason).toBe(reason);
    expect(found.status).toBe('SCHEDULED');
  });

  test('Step 3: VERIFY appointment visible in calendar UI', async () => {
    // ── ASSERTION 1: Location name visible in calendar ──
    await schedulingPage.verifyAppointmentInCalendar(locationName);

    // ── ASSERTION 2: Check In button visible ──
    await schedulingPage.verifyCheckInButton();
  });
});
