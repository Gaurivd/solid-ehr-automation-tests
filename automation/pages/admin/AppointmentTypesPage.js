const { BasePage } = require('../BasePage');

/**
 * AppointmentTypesPage — Page object for the Settings > Appointment Types list page.
 *
 * Selectors captured from Playwright codegen recording (appointment-types-crud-raw.spec.js).
 *
 * API endpoints:
 *   LIST:   GET    /api/appointment-types
 *   CREATE: POST   /api/appointment-types (200, returns { id, name, durationMinutes, colorCode, ... })
 *   UPDATE: PUT    /api/appointment-types/:id (200)
 *   DELETE: DELETE  /api/appointment-types/:id (200, { message: "Appointment type deleted" })
 */
class AppointmentTypesPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    // Source: recording line 17 — page.getByRole('button', { name: 'Appointment Types' })
    this.appointmentTypesButton = page.getByRole('button', { name: 'Appointment Types' });
    // Source: recording line 18 — page.getByRole('button', { name: 'Add Type' })
    this.addTypeButton = page.getByRole('button', { name: 'Add Type' });
  }

  /**
   * Navigate to Settings > Appointment Types page.
   */
  async navigateToAppointmentTypes() {
    await this.click(this.settingsLink);
    await this.click(this.appointmentTypesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Refresh the Appointment Types list (re-click the nav button).
   */
  async refreshList() {
    await this.click(this.appointmentTypesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Add Type button to open the form.
   */
  async clickAddType() {
    await this.click(this.addTypeButton);
  }

  /**
   * Verify an appointment type exists in the list by its name (shown as heading).
   * Source: recording line 36 — expect(page.getByRole('heading', { name: 'General checkup' })).toBeVisible()
   * @param {string} typeName
   */
  async verifyTypeInList(typeName) {
    const heading = this.page.getByRole('heading', { name: typeName });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    return heading;
  }

  /**
   * Verify an appointment type is NOT visible in the list.
   * @param {string} typeName
   */
  async verifyTypeNotInList(typeName) {
    const heading = this.page.getByRole('heading', { name: typeName });
    await heading.waitFor({ state: 'hidden', timeout: 10000 });
  }

  /**
   * Click the Edit button (pencil icon) for a specific appointment type row.
   * Each row is a flat list item: [color dot] [heading] [duration] ... [edit btn] [delete btn]
   * From the screenshot, edit/delete are icon buttons with title="Edit"/"Delete".
   * Use XPath: find heading → go up to the row container → find the edit button.
   * @param {string} typeName — name of the appointment type to edit
   */
  async clickEditType(typeName) {
    // Go from heading → following button[@title="Edit"] within the same row
    const editButton = this.page.locator(
      `xpath=//h3[normalize-space()="${typeName}"]/following::button[@title="Edit"][1]`
    );
    await this.click(editButton);
  }

  /**
   * Click the Delete button (trash icon) for a specific appointment type row.
   * @param {string} typeName — name of the appointment type to delete
   */
  async clickDeleteType(typeName) {
    const deleteButton = this.page.locator(
      `xpath=//h3[normalize-space()="${typeName}"]/following::button[@title="Delete"][1]`
    );
    await this.click(deleteButton);
  }

  /**
   * Confirm deletion in the confirmation dialog.
   * Source: recording line 45 — page.getByRole('button', { name: 'Confirm' })
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async confirmDelete() {
    return this.clickAndWaitForApi(
      this.page.getByRole('button', { name: 'Confirm' }),
      '/api/appointment-types',
      'DELETE'
    );
  }
}

module.exports = { AppointmentTypesPage };
