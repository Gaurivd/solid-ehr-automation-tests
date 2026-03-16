const { BasePage } = require('../BasePage');

/**
 * ProviderAvailabilityPage — Page object for Settings > Provider Availability.
 *
 * Selectors captured from Playwright codegen recordings.
 *
 * Two sub-features:
 *   1) Weekly Schedule Slots — per-day time slots with location assignment
 *   2) Block Times — date-based blocking (vacation, holiday, etc.)
 *
 * API endpoints — Schedule Slots:
 *   LIST:   GET    /api/provider-schedules/:providerId
 *   CREATE: POST   /api/provider-schedules (201)
 *   UPDATE: PUT    /api/provider-schedules/:id (200)
 *   DELETE: DELETE  /api/provider-schedules/:id (204)
 *
 * API endpoints — Block Times:
 *   LIST:   GET    /api/block-times/provider/:providerId
 *   CREATE: POST   /api/block-times (201)
 *   DELETE: DELETE  /api/block-times/:id (204)
 */
class ProviderAvailabilityPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    // Source: recording line 16
    this.providerAvailabilityButton = page.getByRole('button', { name: 'Provider Availability' });
    // Source: recording line 17 — first combobox is the provider dropdown
    this.providerSelect = page.getByRole('combobox').first();

    // ── Block Time Form ──
    // Source: recording line 22
    this.addBlockTimeButton = page.getByRole('button', { name: 'Add Block Time' });
    // Source: recording line 23
    this.blockDateInput = page.locator('input[type="date"]');
    // Source: recording line 24
    this.blockReasonInput = page.getByRole('textbox', { name: 'e.g., Vacation' });
    // Source: recording line 26
    this.saveBlockTimeButton = page.getByRole('button', { name: 'Save Block Time' });
  }

  /**
   * Navigate to Settings > Provider Availability page.
   */
  async navigateToProviderAvailability() {
    await this.click(this.settingsLink);
    await this.click(this.providerAvailabilityButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Re-click Provider Availability to refresh the view.
   */
  async refreshView() {
    await this.click(this.providerAvailabilityButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Select a provider by ID from the dropdown.
   * @param {string|number} providerId
   */
  async selectProvider(providerId) {
    await this.providerSelect.selectOption(String(providerId));
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Select the first available provider from the dropdown.
   * @returns {Promise<string>} Selected provider ID (option value)
   */
  async selectFirstProvider() {
    await this.waitForDropdownOptions(this.providerSelect);
    const options = this.providerSelect.locator('option');
    const count = await options.count();
    for (let i = 0; i < count; i++) {
      const value = await options.nth(i).getAttribute('value');
      if (value && value !== '') {
        await this.providerSelect.selectOption(value);
        await this.page.waitForLoadState('networkidle');
        return value;
      }
    }
    throw new Error('No providers available in dropdown');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Schedule Slot Methods
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Add a time slot for a specific day row.
   * Source: recording line 18 — getByRole('button', { name: 'Add Slot' }).nth(N)
   * @param {number} dayIndex — 0 = first day shown (Sunday)
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async addSlot(dayIndex = 0) {
    const addSlotButton = this.page.getByRole('button', { name: 'Add Slot' }).nth(dayIndex);
    return this.clickAndWaitForApi(addSlotButton, '/api/provider-schedules', 'POST');
  }

  /**
   * Change the location of a schedule slot.
   * Source: recording line 21 — getByRole('combobox').nth(N).selectOption(locationId)
   * The location dropdown is the last combobox on the page after a slot is added.
   * @param {string|number} locationId — location ID to select
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async changeSlotLocation(locationId) {
    const locationSelect = this.page.getByRole('combobox').last();

    const [response] = await Promise.all([
      this.page.waitForResponse(
        (resp) =>
          resp.url().includes('/api/provider-schedules') &&
          resp.request().method() === 'PUT',
        { timeout: 15000 }
      ),
      locationSelect.selectOption(String(locationId)),
    ]);
    return response;
  }

  /**
   * Remove a time slot and wait for the DELETE response.
   * Source: recording line 27 — getByRole('button', { name: 'Remove this time slot' })
   * @param {number} slotIndex
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async removeSlot(slotIndex = 0) {
    const removeButton = this.page.getByRole('button', { name: 'Remove this time slot' }).nth(slotIndex);
    return this.clickAndWaitForApi(removeButton, '/api/provider-schedules', 'DELETE');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Block Time Methods
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Add a block time (vacation/holiday).
   * Source: recording lines 22-26
   * @param {string} date — YYYY-MM-DD format
   * @param {string} reason — e.g. 'Holiday', 'Vacation'
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async addBlockTime(date, reason) {
    await this.click(this.addBlockTimeButton);
    await this.blockDateInput.fill(date);
    await this.fill(this.blockReasonInput, reason);
    return this.clickAndWaitForApi(this.saveBlockTimeButton, '/api/block-times', 'POST');
  }
}

module.exports = { ProviderAvailabilityPage };
