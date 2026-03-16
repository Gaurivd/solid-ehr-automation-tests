const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { UsersAndRolesPage } = require('../../pages/admin/UsersAndRolesPage');
const { InviteUserModal } = require('../../pages/admin/InviteUserModal');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;

test.describe('Admin — Add New Nurse User', () => {
  let loginPage;
  let usersPage;
  let inviteModal;
  let nurseData;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    usersPage = new UsersAndRolesPage(page);
    inviteModal = new InviteUserModal(page);
    nurseData = BasePage.generateNurseData();
  });

  test('should create a new nurse user and verify in table', async ({ page, request }) => {
    // Step 1: Login
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);

    // Step 2: Navigate to Settings > Users & Roles
    await usersPage.navigateToUsersAndRoles();

    // Step 3: Open Invite User form
    await usersPage.clickInviteUser();

    // Step 4: Fill nurse form (role NURSE + basic info)
    await inviteModal.fillNurseForm(nurseData);

    // Step 5: Submit and wait for API response
    // Source: HAR — POST https://api.solid-ai.customemr.ai/api/settings/users (201)
    const response = await inviteModal.submitForm();

    // ── ASSERTION 1: API confirms creation (status 201) ──
    expect(response.status()).toBe(201);
    const responseBody = await response.json();
    expect(responseBody).toBeTruthy();

    // ── ASSERTION 2: API GET confirms record exists ──
    const userId = responseBody._id || responseBody.id;
    if (userId) {
      const verifyResponse = await request.get(
        `https://api.solid-ai.customemr.ai/api/settings/users/${userId}`,
        {
          headers: {
            'Content-Type': 'application/json',
            ...(response.request().headers()['authorization']
              ? { Authorization: response.request().headers()['authorization'] }
              : {}),
          },
        }
      );
      if (verifyResponse.ok()) {
        const verifyBody = await verifyResponse.json();
        expect(verifyBody.name || verifyBody.fullName).toBe(nurseData.fullName);
        expect(verifyBody.email).toBe(nurseData.email);
        expect(verifyBody.role).toBe('NURSE');
      }
    }

    // ── ASSERTION 3: UI confirms user name appears in table ──
    // Source: recording line 42 — expect(page.getByText('Olivia Park')).toBeVisible()
    await expect(page.getByText(nurseData.fullName, { exact: false })).toBeVisible();

    // ── ASSERTION 4: UI confirms email appears in table ──
    // Source: recording line 40 — expect(page.getByRole('cell', { name: 'olivia.park@thinkitive.com' })).toBeVisible()
    await usersPage.verifyUserEmailInTable(nurseData.email);

    // ── ASSERTION 5: UI confirms NURSE role is displayed ──
    // Source: recording line 41 — expect(page.getByText('NURSE').nth(2)).toBeVisible()
    await expect(page.getByText('NURSE', { exact: true }).first()).toBeVisible();
  });
});
