const { BasePage } = require('../BasePage');

/**
 * AppointmentTypeFormModal — Page object for the Add/Edit Appointment Type form.
 *
 * Selectors captured from Playwright codegen recording (appointment-types-crud-raw.spec.js).
 *
 * API payload fields:
 *   { name, durationMinutes, colorCode, intakeFormId }
 */
class AppointmentTypeFormModal extends BasePage {
  constructor(page) {
    super(page);

    // ── Text Inputs ──
    // Source: recording line 19 — page.getByRole('textbox', { name: 'e.g. Follow-Up Visit' })
    this.nameInput = page.getByRole('textbox', { name: 'e.g. Follow-Up Visit' });
    // Source: recording line 31 — page.getByRole('spinbutton')
    this.durationInput = page.getByRole('spinbutton');
    // Source: recording line 33 — input[type="color"][title="Custom color"]
    // This is a native color picker, NOT a text input — cannot use fill()/clear()
    this.colorInput = page.locator('input[type="color"][title="Custom color"]');

    // ── Color Preset Buttons ──
    // Source: recording line 38 — button:nth-child(N) within color picker area
    // Preset colors discovered from recording: child(4) = red (#ef4444)
    this.colorPresetButtons = page.locator('.flex-wrap button, .gap-2 button');

    // ── Submit Buttons ──
    // Source: recording line 34 — page.getByRole('button', { name: 'Add Appointment Type' })
    this.addButton = page.getByRole('button', { name: 'Add Appointment Type' });
    // Source: recording line 41 — page.getByRole('button', { name: 'Update Appointment Type' })
    this.updateButton = page.getByRole('button', { name: 'Update Appointment Type' });
  }

  /**
   * Fill the appointment type form (for both create and edit).
   * @param {object} data - Appointment type data (use BasePage.generateAppointmentTypeData())
   */
  async fillForm(data) {
    // Name — text input
    if (data.name !== undefined) {
      await this.fill(this.nameInput, data.name);
    }

    // Duration — spinbutton (number input)
    // Source: recording had 7 duplicate clicks (lines 24-30), deduplicated to single fill
    if (data.durationMinutes !== undefined) {
      await this.durationInput.click();
      await this.durationInput.fill(String(data.durationMinutes));
    }

    // Color — native <input type="color"> — must use evaluate() to set value
    if (data.colorCode !== undefined) {
      await this.colorInput.evaluate((el, color) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(el, color);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, data.colorCode);
    }
  }

  /**
   * Select a preset color button by index (0-based).
   * Source: recording line 38 — button:nth-child(4) selected red preset
   * @param {number} index — 0-based index of the color preset
   */
  async selectColorPreset(index) {
    const preset = this.colorPresetButtons.nth(index);
    await this.click(preset);
  }

  /**
   * Submit the Add Appointment Type form and wait for API response.
   * Source: HAR — POST /api/appointment-types (200)
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitAdd() {
    return this.clickAndWaitForApi(this.addButton, '/api/appointment-types', 'POST');
  }

  /**
   * Submit the Update Appointment Type form and wait for API response.
   * Source: HAR — PUT /api/appointment-types/:id (200)
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitUpdate() {
    return this.clickAndWaitForApi(this.updateButton, '/api/appointment-types', 'PUT');
  }
}

module.exports = { AppointmentTypeFormModal };
