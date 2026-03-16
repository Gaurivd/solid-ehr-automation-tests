const { BasePage } = require('../BasePage');

/**
 * ReferralsPage — Page object for the Referrals management page.
 *
 * Selectors captured from Playwright codegen recording on 2026-03-16.
 *
 * API endpoints:
 *   CREATE:  POST   /api/referrals (201)
 *   LIST:    GET    /api/referrals (200)
 *   STATUS:  PATCH  /api/referrals/:id/status?status=<STATUS> (200)
 */
class ReferralsPage extends BasePage {
  constructor(page) {
    super(page);

    // ── Navigation ──
    this.referralLink = page.getByRole('link', { name: 'Referral' });
    this.newReferralButton = page.getByRole('button', { name: 'New Referral' });

    // ── New Referral Form Fields ──
    this.patientSearchInput = page.getByRole('textbox', { name: 'Search patients by name...' });
    this.referringProviderSelect = page.getByRole('combobox');
    this.specialistNameInput = page.getByRole('textbox', { name: 'Enter specialist name' });
    this.specialtyInput = page.getByRole('textbox', { name: 'e.g., Cardiology, Orthopedics' });
    this.phoneInput = page.getByRole('textbox', { name: '(555) 123-4567' });
    this.faxInput = page.getByRole('textbox', { name: '(555) 123-4568' });
    this.reasonInput = page.getByRole('textbox', { name: 'Reason for referral' });
    this.diagnosisCodeInput = page.getByRole('textbox', { name: 'e.g., I10, M54.5' });
    this.insuranceInfoInput = page.getByRole('textbox', { name: 'Insurance details,' });
    this.notesInput = page.getByRole('textbox', { name: 'Additional notes' });
    this.createReferralButton = page.getByRole('button', { name: 'Create Referral' });

    // ── Referral List ──
    this.viewDetailsButton = page.getByRole('button', { name: 'View Details' }).first();

    // ── Referral Detail ──
    this.updateStatusButton = page.getByText('Update Status');
  }

  /**
   * Navigate to the Referrals page.
   */
  async navigateToReferrals() {
    await this.click(this.referralLink);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Open the New Referral form.
   */
  async clickNewReferral() {
    await this.click(this.newReferralButton);
  }

  /**
   * Search and select a patient for the referral.
   * @param {string} searchText - partial name to search
   * @param {string} patientName - full "FirstName LastName" to match
   * @param {string} mrn - MRN string to match
   */
  async searchAndSelectPatient(searchText, patientName, mrn) {
    await this.fill(this.patientSearchInput, searchText);
    await this.page.waitForTimeout(600);
    const resultButton = this.page.getByRole('button', { name: new RegExp(`${patientName}.*MRN: ${mrn}`) });
    await resultButton.waitFor({ state: 'visible', timeout: 10000 });
    await resultButton.click();
  }

  /**
   * Fill the New Referral form.
   * @param {object} data - { referringProviderId, specialistName, specialty, phone, fax, reason, diagnosisCode, insuranceInfo, notes }
   */
  async fillReferralForm(data) {
    if (data.referringProviderId) {
      await this.referringProviderSelect.selectOption(String(data.referringProviderId));
    }
    if (data.specialistName) await this.fill(this.specialistNameInput, data.specialistName);
    if (data.specialty) await this.fill(this.specialtyInput, data.specialty);
    if (data.phone) await this.fill(this.phoneInput, data.phone);
    if (data.fax) await this.fill(this.faxInput, data.fax);
    if (data.reason) await this.fill(this.reasonInput, data.reason);
    if (data.diagnosisCode) await this.fill(this.diagnosisCodeInput, data.diagnosisCode);
    if (data.insuranceInfo) await this.fill(this.insuranceInfoInput, data.insuranceInfo);
    if (data.notes) await this.fill(this.notesInput, data.notes);
  }

  /**
   * Submit the referral form and wait for API response.
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitReferral() {
    return this.clickAndWaitForApi(this.createReferralButton, '/api/referrals', 'POST');
  }

  /**
   * Click "View Details" on the first referral in the list.
   */
  async clickViewDetails() {
    await this.click(this.viewDetailsButton);
    await this.page.waitForTimeout(500);
  }

  /**
   * Update referral status (e.g., to COMPLETED).
   * @param {string} statusLabel - label text to click (e.g., 'Completed')
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async updateStatus(statusLabel) {
    // Click "Update Status" to open the status options
    await this.click(this.updateStatusButton);
    await this.page.waitForTimeout(300);

    // Select the status radio/label
    const statusOption = this.page.locator('label').filter({ hasText: statusLabel });
    await statusOption.click();

    // Click "Update Status" again to confirm and wait for API response
    return this.clickAndWaitForApi(this.updateStatusButton, '/api/referrals', 'PATCH');
  }
}

module.exports = { ReferralsPage };
