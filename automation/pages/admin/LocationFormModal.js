const { BasePage } = require('../BasePage');

/**
 * LocationFormModal — Page object for the Add/Edit Location form.
 *
 * Selectors captured from Playwright codegen recording (location-crud-raw.spec.js).
 * Form uses native <select> elements for dropdowns.
 *
 * Valid option values (from recording):
 *   Place of Service: '12 - Home', '11 - Office', '21 - Inpatient Hospital', '22 - Outpatient Hospital', ...
 *   Specialty Type:   'Family Medicine', 'Internal Medicine', 'Pediatrics', ...
 *   Timezone:         'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', ...
 *   State:            'KS', 'OK', 'AL', 'AK', 'AZ', ... (US state abbreviations)
 *
 * API endpoints:
 *   CREATE: POST /api/settings/locations (200)
 *   UPDATE: PUT /api/settings/locations/:id (200)
 */
class LocationFormModal extends BasePage {
  constructor(page) {
    super(page);

    // ── Text Inputs ──
    // Source: recording line 18 — page.getByRole('textbox', { name: 'e.g.' })
    this.locationIdInput = page.getByRole('textbox', { name: 'e.g.' });
    // Source: recording line 23 — page.getByRole('textbox').nth(1)
    this.nameInput = page.getByRole('textbox').nth(1);
    // Source: recording line 25 — page.getByRole('textbox', { name: '(555)-000-' }).first()
    this.phoneInput = page.getByRole('textbox', { name: '(555)-000-' }).first();
    // Source: recording line 30 — page.getByRole('textbox').nth(3)
    this.contactPersonInput = page.getByRole('textbox').nth(3);
    // Source: recording line 34 — page.locator('input[type="email"]')
    this.emailInput = page.locator('input[type="email"]');
    // Source: recording line 36 — page.getByRole('textbox', { name: '(555)-000-' }).nth(1)
    this.faxInput = page.getByRole('textbox', { name: '(555)-000-' }).nth(1);
    // Source: recording line 38 — page.getByRole('textbox', { name: 'http://www.example.com' })
    this.websiteInput = page.getByRole('textbox', { name: 'http://www.example.com' });
    // Source: recording line 40 — page.locator('div:nth-child(3) > div:nth-child(3) > .w-full')
    this.specialtyCodeInput = page.locator('div:nth-child(3) > div:nth-child(3) > .w-full');
    // Source: recording line 45 — page.locator('div:nth-child(4) > div:nth-child(3) > .w-full')
    this.groupNpiInput = page.locator('div:nth-child(4) > div:nth-child(3) > .w-full');

    // ── Address Inputs ──
    // Source: recording line 53 — page.locator('.space-y-4 > div > .w-full').first()
    this.addressLine1Input = page.locator('.space-y-4 > div > .w-full').first();
    // Source: recording line 55 — page.locator('.space-y-4 > div:nth-child(2) > .w-full').first()
    this.addressLine2Input = page.locator('.space-y-4 > div:nth-child(2) > .w-full').first();
    // Source: recording line 57 — page.locator('.grid.grid-cols-2 > div > .w-full').first()
    this.cityInput = page.locator('.grid.grid-cols-2 > div > .w-full').first();

    // ── Native Select Dropdowns (nth-index order confirmed from recording) ──
    // Source: recording line 32 — getByRole('combobox').first() = Place of Service
    this.placeOfServiceSelect = page.getByRole('combobox').first();
    // Source: recording line 42 — getByRole('combobox').nth(1) = Specialty Type
    this.specialtyTypeSelect = page.getByRole('combobox').nth(1);
    // Source: recording line 43 — getByRole('combobox').nth(2) = Timezone
    this.timezoneSelect = page.getByRole('combobox').nth(2);
    // Source: recording line 58 — getByRole('combobox').nth(3) = State
    this.stateSelect = page.getByRole('combobox').nth(3);

    // ── File Upload ──
    // Source: recording line 48 — page.locator('body').setInputFiles(...)
    this.imageUploadTrigger = page.getByText('Upload Image');
    this.imageFileInput = page.locator('input[type="file"]');

    // ── Submit Buttons ──
    // Source: recording line 59 — page.getByRole('button', { name: 'Add Location' })
    this.addLocationButton = page.getByRole('button', { name: 'Add Location' });
    // Source: recording line 68 — page.getByRole('button', { name: 'Update Location' })
    this.updateLocationButton = page.getByRole('button', { name: 'Update Location' });
  }

  /**
   * Fill the complete location form.
   * @param {object} data - Location data (use BasePage.generateLocationData())
   */
  async fillLocationForm(data) {
    // Location ID
    await this.fill(this.locationIdInput, data.locationId);

    // Name
    await this.fill(this.nameInput, data.name);

    // Phone — uses fill() (confirmed from recording line 25, no pressSequentially)
    await this.fill(this.phoneInput, data.phone);

    // Contact Person
    await this.fill(this.contactPersonInput, data.contactPerson);

    // Place of Service dropdown
    await this.placeOfServiceSelect.selectOption(data.placeOfService);

    // Email
    await this.fill(this.emailInput, data.email);

    // Fax
    await this.fill(this.faxInput, data.fax);

    // Website
    await this.fill(this.websiteInput, data.website);

    // Specialty Code
    await this.fill(this.specialtyCodeInput, data.specialtyCode);

    // Specialty Type dropdown
    await this.specialtyTypeSelect.selectOption(data.specialtyType);

    // Timezone dropdown
    await this.timezoneSelect.selectOption(data.timezone);

    // Group NPI
    await this.fill(this.groupNpiInput, data.groupNpi);

    // Image upload (optional — skip if no fixture file)
    if (data.imagePath) {
      await this.imageFileInput.setInputFiles(data.imagePath);
    }

    // Address
    await this.fill(this.addressLine1Input, data.addressLine1);
    await this.fill(this.addressLine2Input, data.addressLine2);
    await this.fill(this.cityInput, data.city);

    // State dropdown
    await this.stateSelect.selectOption(data.state);
  }

  /**
   * Submit the Add Location form and wait for API response.
   * Source: HAR — POST /api/settings/locations (200)
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitAddLocation() {
    return this.clickAndWaitForApi(this.addLocationButton, '/api/settings/locations', 'POST');
  }

  /**
   * Submit the Update Location form and wait for API response.
   * Source: HAR — PUT /api/settings/locations/:id (200)
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitUpdateLocation() {
    return this.clickAndWaitForApi(this.updateLocationButton, '/api/settings/locations', 'PUT');
  }

  /**
   * Update specific fields on the edit form.
   * @param {object} updates - Partial data with fields to update
   */
  async updateFields(updates) {
    if (updates.name !== undefined) await this.fill(this.nameInput, updates.name);
    if (updates.phone !== undefined) await this.fill(this.phoneInput, updates.phone);
    if (updates.contactPerson !== undefined) await this.fill(this.contactPersonInput, updates.contactPerson);
    if (updates.email !== undefined) await this.fill(this.emailInput, updates.email);
    if (updates.fax !== undefined) await this.fill(this.faxInput, updates.fax);
    if (updates.website !== undefined) await this.fill(this.websiteInput, updates.website);
    if (updates.addressLine1 !== undefined) await this.fill(this.addressLine1Input, updates.addressLine1);
    if (updates.city !== undefined) await this.fill(this.cityInput, updates.city);
    if (updates.state !== undefined) await this.stateSelect.selectOption(updates.state);
  }
}

module.exports = { LocationFormModal };
