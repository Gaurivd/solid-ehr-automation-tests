const { BasePage } = require('../BasePage');

/**
 * IcdCodesPage — Page object for Settings > ICD Codes.
 *
 * Selectors identified via headless browser inspection.
 *
 * API endpoints:
 *   LIST:   GET    /api/settings/icd-codes
 *   CREATE: POST   /api/settings/icd-codes (201)
 *   UPDATE: PUT    /api/settings/icd-codes/:id (200)
 *   DELETE: DELETE  /api/settings/icd-codes/:id (204)
 */
class IcdCodesPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    this.icdCodesButton = page.getByRole('button', { name: 'ICD Codes' });
    this.addIcdCodeButton = page.getByRole('button', { name: 'Add ICD Code' });
    this.searchInput = page.getByPlaceholder('Search codes...');

    // ── Form Fields ──
    this.codeInput = page.getByPlaceholder('e.g. E11.9');
    this.descriptionInput = page.getByPlaceholder('Type 2 diabetes mellitus without complications');
    this.categorySelect = page.getByRole('combobox');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
  }

  /**
   * Navigate to Settings > ICD Codes page.
   */
  async navigateToIcdCodes() {
    await this.click(this.settingsLink);
    await this.click(this.icdCodesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Refresh the ICD Codes list.
   */
  async refreshList() {
    await this.click(this.icdCodesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Add ICD Code button to open the form.
   */
  async clickAddIcdCode() {
    await this.click(this.addIcdCodeButton);
  }

  /**
   * Fill the ICD code form fields.
   * @param {object} data - { code, description, category }
   */
  async fillForm(data) {
    if (data.code !== undefined) await this.fill(this.codeInput, data.code);
    if (data.description !== undefined) await this.fill(this.descriptionInput, data.description);
    if (data.category !== undefined) await this.categorySelect.selectOption(data.category);
  }

  /**
   * Save the form and wait for API response.
   * @param {'POST'|'PUT'} [method='POST']
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async saveForm(method = 'POST') {
    return this.clickAndWaitForApi(this.saveButton, '/api/settings/icd-codes', method);
  }

  /**
   * Verify an ICD code exists in the table by its code value.
   * @param {string} code
   */
  async verifyCodeInList(code) {
    const cell = this.page.getByRole('cell', { name: code, exact: true });
    await cell.waitFor({ state: 'visible', timeout: 10000 });
    return cell;
  }

  /**
   * Verify an ICD code is NOT visible in the table.
   * @param {string} code
   */
  async verifyCodeNotInList(code) {
    const cell = this.page.getByRole('cell', { name: code, exact: true });
    await cell.waitFor({ state: 'hidden', timeout: 10000 });
  }

  /**
   * Click the Edit button for a specific ICD code row.
   * Each row has a button with title="Edit".
   * @param {string} code
   */
  async clickEditCode(code) {
    const row = this.page.getByRole('row').filter({ hasText: code });
    const editBtn = row.getByRole('button', { name: 'Edit' });
    await editBtn.click();
  }

  /**
   * Click the Delete button for a specific ICD code row and wait for API.
   * Each row has a button with title="Delete".
   * The app uses a native browser confirm() dialog — "Delete this ICD code?"
   * @param {string} code
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async deleteCode(code) {
    const row = this.page.getByRole('row').filter({ hasText: code });
    const deleteBtn = row.getByRole('button', { name: 'Delete' });

    // Accept the native confirm() dialog that appears on delete
    this.page.once('dialog', (dialog) => dialog.accept());

    return this.clickAndWaitForApi(deleteBtn, '/api/settings/icd-codes', 'DELETE');
  }
}

module.exports = { IcdCodesPage };
