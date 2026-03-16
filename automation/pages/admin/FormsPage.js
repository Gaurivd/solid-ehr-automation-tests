const { BasePage } = require('../BasePage');

/**
 * FormsPage — Page object for the Settings > Forms list page.
 *
 * Selectors captured from Playwright codegen recording (forms-crud-raw.spec.js).
 *
 * API endpoints:
 *   LIST:   GET    /api/settings/form-templates
 *   CREATE: POST   /api/settings/form-templates (200, returns { id, name, formType, templateJson, isActive })
 *   UPDATE: PUT    /api/settings/form-templates/:id (200)
 *   DELETE: DELETE  /api/settings/form-templates/:id (204)
 */
class FormsPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    // Source: recording line 22 — page.getByRole('button', { name: 'Forms' })
    this.formsButton = page.getByRole('button', { name: 'Forms' });
    // Source: recording line 23 — page.getByRole('button', { name: 'Create Template' })
    this.createTemplateButton = page.getByRole('button', { name: 'Create Template' });
  }

  /**
   * Navigate to Settings > Forms page.
   */
  async navigateToForms() {
    await this.click(this.settingsLink);
    await this.click(this.formsButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Refresh the Forms list (re-click the nav button).
   */
  async refreshList() {
    await this.click(this.formsButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Create Template button.
   */
  async clickCreateTemplate() {
    await this.click(this.createTemplateButton);
  }

  /**
   * Verify a form template exists in the list by its name (shown as heading).
   * Source: recording line 44 — expect(page.getByRole('heading', { name: 'Follow-up form' })).toBeVisible()
   * @param {string} formName
   */
  async verifyFormInList(formName) {
    const heading = this.page.getByRole('heading', { name: formName });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    return heading;
  }

  /**
   * Verify a form template is NOT visible in the list.
   * @param {string} formName
   */
  async verifyFormNotInList(formName) {
    const heading = this.page.getByRole('heading', { name: formName });
    await heading.waitFor({ state: 'hidden', timeout: 10000 });
  }

  /**
   * Click the Edit icon (pencil) for a specific form template.
   * Source: recording line 45 — .p-1\.5.hover\:bg-gray-100
   * Uses XPath: find the heading → ancestor row div that contains the edit button → edit button.
   * @param {string} formName
   */
  async clickEditForm(formName) {
    // Scroll to the form heading first
    const heading = this.page.getByRole('heading', { name: formName });
    await heading.scrollIntoViewIfNeeded();
    // Find the edit button (pencil icon with gray hover) in the same row
    const editButton = this.page.locator(
      `xpath=//h3[normalize-space()="${formName}"]/ancestor::div[.//*[contains(@class,"hover:bg-gray-100")]][1]//*[contains(@class,"hover:bg-gray-100")]`
    ).first();
    await editButton.click();
  }

  /**
   * Click the status toggle for a specific form template.
   * Source: recording line 50 — .relative (toggle switch in the action row)
   * @param {string} formName
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async toggleFormStatus(formName) {
    const heading = this.page.getByRole('heading', { name: formName });
    await heading.scrollIntoViewIfNeeded();
    // The toggle is a .relative element inside the action row of the same parent as the heading
    const toggle = this.page.locator(
      `xpath=//h3[normalize-space()="${formName}"]/ancestor::div[.//*[contains(@class,"hover:bg-gray-100")]][1]//*[contains(@class,"relative")][.//input[@type="checkbox"] or .//span[contains(@class,"rounded-full")]]`
    ).first();
    return this.clickAndWaitForApi(toggle, '/api/settings/form-templates', 'PUT');
  }

  /**
   * Click the Delete icon (trash) for a specific form template.
   * Source: recording line 51 — .p-1\.5.hover\:bg-red-50
   * @param {string} formName
   */
  async clickDeleteForm(formName) {
    const heading = this.page.getByRole('heading', { name: formName });
    await heading.scrollIntoViewIfNeeded();
    const deleteButton = this.page.locator(
      `xpath=//h3[normalize-space()="${formName}"]/ancestor::div[.//*[contains(@class,"hover:bg-red-50")]][1]//*[contains(@class,"hover:bg-red-50")]`
    ).first();
    await deleteButton.click();
  }

  /**
   * Confirm deletion in the confirmation dialog.
   * Source: recording line 52 — page.getByRole('button', { name: 'Confirm' })
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async confirmDelete() {
    return this.clickAndWaitForApi(
      this.page.getByRole('button', { name: 'Confirm' }),
      '/api/settings/form-templates',
      'DELETE'
    );
  }
}

module.exports = { FormsPage };
