const { BasePage } = require('../BasePage');

/**
 * InviteUserModal — Page object for the Invite User / Add Provider form.
 *
 * Selectors captured from Playwright codegen recording on 2026-03-12.
 * Form uses native <select> elements (not MUI combobox).
 *
 * Valid option values (from recording):
 *   Role:       ADMIN, PROVIDER, FRONT_DESK, NURSE, BILLING
 *   Credential: MD, DO, NP, PA, PA-C, APRN, RN, BSN, MSN, DNP, PhD, Other
 *   Gender:     Male, Female, Non-Binary, Prefer not to say
 *   License State: AL, AK, AZ, AR, CA, ... (US state abbreviations)
 */
class InviteUserModal extends BasePage {
  constructor(page) {
    super(page);

    // ── Text Inputs ──
    this.fullNameInput = page.getByRole('textbox', { name: 'Enter full name' });
    this.emailInput = page.getByRole('textbox', { name: 'user@example.com' });
    this.passwordInput = page.getByRole('textbox', { name: 'Min 8 characters' });
    this.phoneInput = page.getByRole('textbox', { name: '(555) 000-' });
    this.specialtyInput = page.getByRole('textbox', { name: 'e.g., Family Medicine,' });
    this.npiInput = page.getByRole('textbox', { name: '-digit NPI' });
    this.deaInput = page.getByRole('textbox', { name: 'DEA number' });
    this.licenseNumberInput = page.getByRole('textbox', { name: 'License number' });
    this.taxonomyCodeInput = page.getByRole('textbox', { name: 'Taxonomy code' });
    this.boardCertificationsInput = page.getByRole('textbox', { name: 'Board certifications' });
    this.languagesInput = page.getByRole('textbox', { name: 'English, Spanish, etc.' });

    // ── Native Select Dropdowns (nth-index order confirmed from DOM) ──
    // nth(0) = Role, nth(1) = Credential, nth(2) = License State, nth(3) = Gender
    this.roleSelect = page.getByRole('combobox').nth(0);
    this.credentialSelect = page.getByRole('combobox').nth(1);
    this.licenseStateSelect = page.getByRole('combobox').nth(2);
    this.genderSelect = page.getByRole('combobox').nth(3);

    // ── Date Input ──
    this.dobInput = page.locator('input[type="date"]');

    // ── Submit ──
    this.createUserButton = page.getByRole('button', { name: 'Create User' });
  }

  /**
   * Fill the entire Invite User form with provider data.
   * @param {object} data - Provider data (use BasePage.generateProviderData())
   */
  async fillProviderForm(data) {
    // Basic user info
    await this.fill(this.fullNameInput, data.fullName);
    await this.fill(this.emailInput, data.email);
    await this.fill(this.passwordInput, data.password);

    // Phone
    await this.fill(this.phoneInput, data.phone);

    // Role dropdown
    await this.roleSelect.selectOption(data.role);

    // Credential dropdown
    await this.credentialSelect.selectOption(data.credential);

    // Provider details
    await this.fill(this.specialtyInput, data.specialty);
    await this.fill(this.npiInput, data.npi);
    await this.fill(this.deaInput, data.deaNumber);
    await this.fill(this.licenseNumberInput, data.licenseNumber);

    // License state dropdown
    await this.licenseStateSelect.selectOption(data.licenseState);

    // Additional provider info
    await this.fill(this.taxonomyCodeInput, data.taxonomyCode);
    await this.fill(this.boardCertificationsInput, data.boardCertification);
    await this.fill(this.languagesInput, data.languages);

    // Gender dropdown
    await this.genderSelect.selectOption(data.gender);

    // Date of birth
    await this.dobInput.fill(data.dob);
  }

  /**
   * Fill the Invite User form for an Admin user (no provider details needed).
   * @param {object} data - Admin data { fullName, email, password, phone }
   */
  async fillAdminForm(data) {
    await this.fill(this.fullNameInput, data.fullName);
    await this.fill(this.emailInput, data.email);
    await this.fill(this.passwordInput, data.password);
    await this.fill(this.phoneInput, data.phone);
    await this.roleSelect.selectOption('ADMIN');
  }

  /**
   * Fill the Invite User form for a Front Desk user (basic info + FRONT_DESK role).
   * Source: Playwright codegen recording (frontdesk-creation-raw.spec.js)
   * API: POST /api/settings/users with role: "FRONT_DESK"
   * @param {object} data - Front desk data { fullName, email, password, phone }
   */
  async fillFrontDeskForm(data) {
    await this.fill(this.fullNameInput, data.fullName);
    await this.fill(this.emailInput, data.email);
    await this.fill(this.passwordInput, data.password);
    await this.fill(this.phoneInput, data.phone);
    // Source: recording line 37 — page.getByRole('combobox').selectOption('FRONT_DESK')
    await this.roleSelect.selectOption('FRONT_DESK');
  }

  /**
   * Fill the Invite User form for a Nurse user (basic info + NURSE role).
   * Source: Playwright codegen recording (nurse-creation-raw.spec.js)
   * API: POST /api/settings/users with role: "NURSE"
   * @param {object} data - Nurse data { fullName, email, password, phone }
   */
  async fillNurseForm(data) {
    await this.fill(this.fullNameInput, data.fullName);
    await this.fill(this.emailInput, data.email);
    await this.fill(this.passwordInput, data.password);
    await this.fill(this.phoneInput, data.phone);
    // Source: recording line 38 — page.getByRole('combobox').selectOption('NURSE')
    await this.roleSelect.selectOption('NURSE');
  }

  /**
   * Fill the Invite User form for a Billing user (basic info + BILLING role).
   * Source: Playwright codegen recording (biller-creation-raw.spec.js)
   * API: POST /api/settings/users with role: "BILLING"
   * @param {object} data - Billing data { fullName, email, password, phone }
   */
  async fillBillingForm(data) {
    await this.fill(this.fullNameInput, data.fullName);
    await this.fill(this.emailInput, data.email);
    await this.fill(this.passwordInput, data.password);
    await this.fill(this.phoneInput, data.phone);
    // Source: recording line 37 — page.getByRole('combobox').selectOption('BILLING')
    await this.roleSelect.selectOption('BILLING');
  }

  /**
   * Click Create User and wait for the API response.
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitForm() {
    return this.clickAndWaitForApi(this.createUserButton, '/api/settings/users');
  }
}

module.exports = { InviteUserModal };
