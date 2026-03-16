const { BasePage } = require('../BasePage');

/**
 * CptCodesPage — Page object for Settings > CPT Codes.
 *
 * Selectors identified from codegen recording + HAR analysis.
 *
 * API endpoints:
 *   LIST:   GET    /api/settings/cpt-codes
 *   CREATE: POST   /api/settings/cpt-codes (201)
 *   UPDATE: PUT    /api/settings/cpt-codes/:id (200)
 *   DELETE: DELETE  /api/settings/cpt-codes/:id (204)
 */
class CptCodesPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    this.cptCodesButton = page.getByRole('button', { name: 'CPT Codes' });
    this.addCptCodeButton = page.getByRole('button', { name: 'Add CPT Code' });
    this.searchInput = page.getByPlaceholder('Search codes...');

    // ── Form Fields ──
    this.codeInput = page.getByRole('textbox', { name: 'e.g.' });
    this.descriptionInput = page.getByRole('textbox', { name: 'Office visit - established' });
    this.categorySelect = page.getByRole('combobox');
    this.defaultAmountInput = page.getByPlaceholder('0.00');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });
  }

  /**
   * Navigate to Settings > CPT Codes page.
   */
  async navigateToCptCodes() {
    await this.click(this.settingsLink);
    await this.click(this.cptCodesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Refresh the CPT Codes list.
   */
  async refreshList() {
    await this.click(this.cptCodesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Add CPT Code button to open the form.
   */
  async clickAddCptCode() {
    await this.click(this.addCptCodeButton);
  }

  /**
   * Fill the CPT code form fields.
   * @param {object} data - { code, description, category, defaultAmount }
   */
  async fillForm(data) {
    if (data.code !== undefined) await this.fill(this.codeInput, data.code);
    if (data.description !== undefined) await this.fill(this.descriptionInput, data.description);
    if (data.category !== undefined) await this.categorySelect.selectOption(data.category);
    if (data.defaultAmount !== undefined) await this.fill(this.defaultAmountInput, String(data.defaultAmount));
  }

  /**
   * Save the form and wait for API response.
   * @param {'POST'|'PUT'} [method='POST']
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async saveForm(method = 'POST') {
    return this.clickAndWaitForApi(this.saveButton, '/api/settings/cpt-codes', method);
  }

  /**
   * Verify a CPT code exists in the table by its code value.
   * @param {string} code
   */
  async verifyCodeInList(code) {
    const cell = this.page.getByRole('cell', { name: code, exact: true });
    await cell.waitFor({ state: 'visible', timeout: 10000 });
    return cell;
  }

  /**
   * Verify a CPT code is NOT visible in the table.
   * @param {string} code
   */
  async verifyCodeNotInList(code) {
    const cell = this.page.getByRole('cell', { name: code, exact: true });
    await cell.waitFor({ state: 'hidden', timeout: 10000 });
  }

  /**
   * Click the Edit button for a specific CPT code row.
   * Each row has a button with title="Edit".
   * @param {string} code
   */
  async clickEditCode(code) {
    const row = this.page.getByRole('row').filter({ hasText: code });
    const editBtn = row.getByRole('button', { name: 'Edit' });
    await editBtn.click();
  }

  /**
   * Click the Delete button for a specific CPT code row and wait for API.
   * Each row has a button with title="Delete".
   * The app uses a native browser confirm() dialog.
   * @param {string} code
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async deleteCode(code) {
    const row = this.page.getByRole('row').filter({ hasText: code });
    const deleteBtn = row.getByRole('button', { name: 'Delete' });

    // Accept the native confirm() dialog that appears on delete
    this.page.once('dialog', (dialog) => dialog.accept());

    return this.clickAndWaitForApi(deleteBtn, '/api/settings/cpt-codes', 'DELETE');
  }
}

module.exports = { CptCodesPage };
