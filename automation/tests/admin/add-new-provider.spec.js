const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { UsersAndRolesPage } = require('../../pages/admin/UsersAndRolesPage');
const { InviteUserModal } = require('../../pages/admin/InviteUserModal');
const { BasePage } = require('../../pages/BasePage');

// ── Test Data ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;

/**
 * Generate dynamic provider data using faker.
 * All dropdown values are from live recording — not guessed.
 */
function generateProviderData() {
  const faker = BasePage.faker;
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const fullName = `${firstName} ${lastName}`;

  return {
    fullName,
    firstName,
    lastName,
    email: faker.internet.email({ firstName, lastName, provider: 'mailinator.com' }).toLowerCase(),
    password: 'Pass@123!',
    phone: faker.string.numeric(10),
    role: 'PROVIDER',
    credential: faker.helpers.arrayElement(['MD', 'DO', 'NP', 'PA', 'PA-C', 'APRN', 'DNP']),
    specialty: faker.helpers.arrayElement([
      'Internal Medicine', 'Family Medicine', 'Pediatrics', 'Cardiology', 'Orthopedics',
    ]),
    npi: faker.string.numeric(10),
    deaNumber: `${faker.string.alpha({ length: 2, casing: 'upper' })}${faker.string.numeric(7)}`,
    licenseNumber: faker.string.alphanumeric(8).toUpperCase(),
    licenseState: faker.helpers.arrayElement(['AL', 'AK', 'AZ', 'CA', 'CO', 'FL', 'NY', 'OK', 'TX']),
    taxonomyCode: faker.string.numeric(6),
    boardCertification: faker.helpers.arrayElement([
      'ABIM Board Certified', 'ABFM Board Certified', 'ABP Board Certified',
    ]),
    languages: faker.helpers.arrayElement(['English', 'English, Spanish', 'English, French']),
    gender: faker.helpers.arrayElement(['Male', 'Female', 'Non-Binary']),
    dob: faker.date.birthdate({ min: 28, max: 65, mode: 'age' }).toISOString().split('T')[0],
  };
}

test.describe('Admin — Add New Provider', () => {
  let loginPage;
  let usersPage;
  let inviteModal;
  let providerData;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    usersPage = new UsersAndRolesPage(page);
    inviteModal = new InviteUserModal(page);
    providerData = generateProviderData();
  });

  test('should create a new provider user and verify in table', async ({ page }) => {
    // Step 1: Login
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);

    // Step 2: Navigate to Settings > Users & Roles
    await usersPage.navigateToUsersAndRoles();

    // Step 3: Open Invite User form
    await usersPage.clickInviteUser();

    // Step 4: Fill the provider form with faker data
    await inviteModal.fillProviderForm(providerData);

    // Step 5: Submit and wait for API response
    const response = await inviteModal.submitForm();

    // ── API Verification ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();

    // ── UI Verification ──
    // Verify the new provider appears in the Users & Roles table
    await usersPage.verifyUserInTable(providerData.fullName);
    await usersPage.verifyUserEmailInTable(providerData.email);

    // Verify name is visible on the page
    await expect(page.getByText(providerData.fullName, { exact: false })).toBeVisible();
  });
});
