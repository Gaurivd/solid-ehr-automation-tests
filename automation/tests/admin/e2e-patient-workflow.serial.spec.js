const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { UsersAndRolesPage } = require('../../pages/admin/UsersAndRolesPage');
const { InviteUserModal } = require('../../pages/admin/InviteUserModal');
const { ProviderAvailabilityPage } = require('../../pages/admin/ProviderAvailabilityPage');
const { PatientPage } = require('../../pages/admin/PatientPage');
const { SchedulingPage } = require('../../pages/admin/SchedulingPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const ADMIN_EMAIL = process.env.LOGIN_EMAIL;
const ADMIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

/**
 * Compute the next occurrence of a given weekday (0=Sun … 6=Sat).
 * Always returns a future date (at least 1 day ahead).
 */
function getNextWeekday(targetDay) {
  const today = new Date();
  const diff = ((targetDay - today.getDay()) + 7) % 7 || 7;
  const next = new Date(today);
  next.setDate(today.getDate() + diff);
  return next.toISOString().split('T')[0];
}

/** Generate dynamic provider data for the InviteUserModal. */
function generateProviderData() {
  const faker = BasePage.faker;
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  return {
    fullName: `${firstName} ${lastName}`,
    firstName,
    lastName,
    email: faker.internet.email({ firstName, lastName, provider: 'mailinator.com' }).toLowerCase(),
    password: 'Pass@123',
    phone: faker.string.numeric(10),
    role: 'PROVIDER',
    credential: 'MD',
    specialty: 'Family Medicine',
    npi: faker.string.numeric(10),
    deaNumber: faker.string.numeric(10),
    licenseNumber: faker.string.numeric(10),
    licenseState: 'AK',
    taxonomyCode: faker.string.numeric(7),
    boardCertification: 'ABFM Board Certified',
    languages: 'English',
    gender: 'Male',
    dob: faker.date.birthdate({ min: 28, max: 65, mode: 'age' }).toISOString().split('T')[0],
  };
}

test.describe('E2E — Provider Onboarding → Patient → Scheduling', () => {
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(120000);

  let sharedPage;
  let loginPage, usersPage, inviteModal, providerAvailPage, patientPage, schedulingPage;
  let adminAuthToken, providerAuthToken;
  let createdProviderId;
  let createdPatientId, createdPatientMrn;
  let createdAppointmentId;
  let locationId;

  // ── Generated test data ──
  const providerData = generateProviderData();
  const patientData = BasePage.generatePatientData();
  // Schedule for next Monday (day 1) — covered by provider availability slots
  const appointmentDate = getNextWeekday(1);
  const reason = 'E2E test follow-up visit';

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    usersPage = new UsersAndRolesPage(sharedPage);
    inviteModal = new InviteUserModal(sharedPage);
    providerAvailPage = new ProviderAvailabilityPage(sharedPage);
    patientPage = new PatientPage(sharedPage);
    schedulingPage = new SchedulingPage(sharedPage);
  });

  test.afterAll(async () => {
    await sharedPage.context().close();
  });

  function authHeaders(token) {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  }

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 1: PROVIDER CREATION (as admin)
  // ═══════════════════════════════════════════════════════════════════

  test('Step 1: CREATE provider (admin)', async () => {
    // Login as admin and capture token
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(ADMIN_EMAIL, ADMIN_PASSWORD);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    adminAuthToken = loginBody.token;

    // Resolve first location for scheduling later
    const locationsRes = await fetch(`${API_BASE}/lookup/locations`, { headers: authHeaders(adminAuthToken) });
    const locations = await locationsRes.json();
    locationId = locations[0].id;

    // Navigate to Users & Roles and create provider
    await usersPage.navigateToUsersAndRoles();
    await usersPage.clickInviteUser();
    await inviteModal.fillProviderForm(providerData);

    const response = await inviteModal.submitForm();
    expect(response.status()).toBe(201);
    const body = await response.json();
    createdProviderId = body.providerId;
    expect(body.name).toBe(providerData.fullName);
    expect(body.email).toBe(providerData.email);
    expect(body.role).toBe('PROVIDER');
  });

  test('Step 2: VERIFY provider in table', async () => {
    await usersPage.verifyUserInTable(providerData.fullName);
    await usersPage.verifyUserEmailInTable(providerData.email);
  });

  test('Step 3: SIGN OUT admin', async () => {
    await loginPage.logout();
  });

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 2: PROVIDER LOGIN & AVAILABILITY
  // ═══════════════════════════════════════════════════════════════════

  test('Step 4: LOGIN as new provider', async () => {
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(providerData.email, providerData.password);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    providerAuthToken = loginBody.token;
  });

  test('Step 5: SET UP provider availability', async () => {
    await providerAvailPage.navigateToProviderAvailability();
    await providerAvailPage.selectProvider(String(createdProviderId));

    // Add slots for Sunday (0), Monday (1), Tuesday (2)
    const resp0 = await providerAvailPage.addSlot(0);
    expect(resp0.status()).toBe(201);
    const resp1 = await providerAvailPage.addSlot(1);
    expect(resp1.status()).toBe(201);
    const resp2 = await providerAvailPage.addSlot(2);
    expect(resp2.status()).toBe(201);
  });

  test('Step 6: VERIFY provider availability', async () => {
    await providerAvailPage.refreshView();
    await providerAvailPage.selectProvider(String(createdProviderId));
    // Verify at least one time input is visible (slots were created)
    const timeInput = sharedPage.getByRole('textbox').first();
    await timeInput.waitFor({ state: 'visible', timeout: 10000 });
  });

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 3: PATIENT CREATION
  // ═══════════════════════════════════════════════════════════════════

  test('Step 7: CREATE patient', async () => {
    await patientPage.navigateToPatients();
    await patientPage.clickAddPatient();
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
      insuranceName: 'Aetna',
      memberId: BasePage.faker.string.numeric(7),
    });

    const response = await patientPage.savePatient();
    expect(response.status()).toBe(201);
    const body = await response.json();
    createdPatientId = body.id;
    createdPatientMrn = body.mrn;
    expect(body.firstName).toBe(patientData.firstName);
    expect(body.lastName).toBe(patientData.lastName);
  });

  test('Step 8: VERIFY patient detail page', async () => {
    await patientPage.verifyPatientHeading(patientData.firstName, patientData.lastName);
  });

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 4: PATIENT EDIT
  // ═══════════════════════════════════════════════════════════════════

  test('Step 9: EDIT patient (middle name + DOB)', async () => {
    await patientPage.clickEdit();
    await patientPage.fillEditForm({
      middleName: 'Mike',
      dob: '2000-05-05',
      gender: patientData.gender,
    });

    const response = await patientPage.updatePatient(createdPatientId);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.middleName).toBe('Mike');
    expect(body.dateOfBirth).toBe('2000-05-05');
  });

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 5: SCHEDULING
  // ═══════════════════════════════════════════════════════════════════

  test('Step 10: SCHEDULE appointment', async () => {
    await schedulingPage.navigateToScheduling();
    await schedulingPage.clickScheduleAppointment();

    // Search and select patient
    await schedulingPage.searchAndSelectPatient(
      patientData.lastName.substring(0, 3),
      `${patientData.firstName} ${patientData.lastName}`,
      createdPatientMrn
    );

    // Select provider, location, and first available appointment type
    await schedulingPage.selectProvider(String(createdProviderId));
    await schedulingPage.selectLocation(String(locationId));
    await schedulingPage.selectFirstAvailableOption(schedulingPage.appointmentTypeSelect);

    // Set appointment date and pick first time slot
    await schedulingPage.setAppointmentDate(appointmentDate);
    await schedulingPage.selectFirstAvailableTimeSlot();

    // Fill reason and submit
    await schedulingPage.fillReason(reason);
    const response = await schedulingPage.submitAppointment();
    expect(response.status()).toBe(201);
    const body = await response.json();
    createdAppointmentId = body.id;
    expect(body.patientId).toBe(createdPatientId);
    expect(body.status).toBe('SCHEDULED');
  });

  test('Step 11: VERIFY appointment in calendar', async () => {
    // Compute days to advance from today to appointment date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(appointmentDate);
    const daysDiff = Math.round((target - today) / (1000 * 60 * 60 * 24));
    await schedulingPage.navigateCalendarForward(daysDiff);

    // Verify patient name and Check In button visible
    await expect(sharedPage.getByText(`${patientData.firstName} ${patientData.lastName}`).first()).toBeVisible();
    await schedulingPage.verifyCheckInButton();
  });

  test('Step 12: VERIFY appointment via API', async ({ request }) => {
    const listResponse = await request.get(
      `${API_BASE}/appointments/date/${appointmentDate}`,
      { headers: authHeaders(providerAuthToken) }
    );
    expect(listResponse.status()).toBe(200);
    const appointments = await listResponse.json();
    const found = appointments.find((a) => a.id === createdAppointmentId);
    expect(found).toBeTruthy();
    expect(found.status).toBe('SCHEDULED');
  });
});
