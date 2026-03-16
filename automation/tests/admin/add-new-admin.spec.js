const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { UsersAndRolesPage } = require('../../pages/admin/UsersAndRolesPage');
const { InviteUserModal } = require('../../pages/admin/InviteUserModal');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;

/**
 * Generate dynamic admin user data using faker.
 */
function generateAdminData() {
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
  };
}

test.describe('Admin — Add New Admin User', () => {
  let loginPage;
  let usersPage;
  let inviteModal;
  let adminData;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    usersPage = new UsersAndRolesPage(page);
    inviteModal = new InviteUserModal(page);
    adminData = generateAdminData();
  });

  test('should create a new admin user and verify in table', async ({ page }) => {
    // Step 1: Login
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);

    // Step 2: Navigate to Settings > Users & Roles
    await usersPage.navigateToUsersAndRoles();

    // Step 3: Open Invite User form
    await usersPage.clickInviteUser();

    // Step 4: Fill admin form (role + basic info only)
    await inviteModal.fillAdminForm(adminData);

    // Step 5: Submit and wait for API response
    const response = await inviteModal.submitForm();

    // ── API Verification ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();

    // ── UI Verification ──
    // Verify the new admin appears in the Users & Roles table
    await expect(page.getByText(adminData.fullName, { exact: false })).toBeVisible();
    await usersPage.verifyUserEmailInTable(adminData.email);

    // Verify ADMIN role is displayed
    await expect(page.getByText('ADMIN', { exact: true }).first()).toBeVisible();
  });
});
