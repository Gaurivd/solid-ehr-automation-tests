const { BasePage } = require('../BasePage');

/**
 * PatientPage — Page object for Patients list + Add/Edit patient forms.
 *
 * Selectors identified from codegen recording + HAR analysis.
 *
 * API endpoints:
 *   LIST:   GET    /api/patients?status=ACTIVE&page=0&size=15&sortBy=createdAt&sortDir=desc
 *   GET:    GET    /api/patients/:id (200)
 *   CREATE: POST   /api/patients (201)
 *   UPDATE: PUT    /api/patients/:id (200)
 *   DELETE: DELETE /api/patients/:id (200)
 */
class PatientPage extends BasePage {
  constructor(page) {
    super(page);
    this.patientsLink = page.getByRole('link', { name: 'Patients' });
    this.addPatientButton = page.getByRole('button', { name: 'Add Patient' });

    // ── Add Patient Form Fields ──
    this.firstNameInput = page.getByRole('textbox', { name: 'First Name' }).first();
    this.middleNameInput = page.getByRole('textbox', { name: 'Middle Name' });
    this.lastNameInput = page.getByRole('textbox', { name: 'Last Name' }).first();
    this.dobInput = page.getByRole('textbox').nth(5);
    this.genderSelect = page.getByRole('combobox').first();
    this.addressLine1Input = page.getByRole('textbox', { name: 'Address Line 1' });
    this.addressLine2Input = page.getByRole('textbox', { name: 'Address Line 2' });
    this.cityInput = page.getByRole('textbox', { name: 'City' });
    this.stateSelect = page.getByRole('combobox').nth(1);
    this.zipCodeInput = page.getByRole('textbox', { name: 'Zip Code' });
    this.mobileInput = page.getByRole('textbox', { name: 'Mobile Number' });

    // ── Insurance Section ──
    this.insuranceNoRadio = page.getByLabel('No').first();
    this.insuranceNameSelect = page.locator('.space-y-4 > .grid.grid-cols-2.sm\\:grid-cols-3 > div > .w-full').first();
    this.memberIdInput = page.getByRole('textbox', { name: 'Member ID' });

    this.saveButton = page.getByRole('button', { name: 'Save' });

    // ── Patient Detail Page ──
    this.editButton = page.getByRole('button', { name: 'Edit' });
    this.updatePatientButton = page.getByRole('button', { name: 'Update Patient' });
  }

  /**
   * Navigate to Patients list page.
   */
  async navigateToPatients() {
    await this.click(this.patientsLink);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Add Patient button to open the form.
   */
  async clickAddPatient() {
    await this.click(this.addPatientButton);
  }

  /**
   * Fill the Add Patient form fields.
   * @param {object} data - { firstName, lastName, middleName, dob, gender, addressLine1, addressLine2, city, state, zipCode, mobile }
   */
  async fillAddForm(data) {
    if (data.firstName !== undefined) await this.fill(this.firstNameInput, data.firstName);
    if (data.middleName !== undefined) await this.fill(this.middleNameInput, data.middleName);
    if (data.lastName !== undefined) await this.fill(this.lastNameInput, data.lastName);
    if (data.dob !== undefined) await this.fill(this.dobInput, data.dob);
    if (data.gender !== undefined) await this.genderSelect.selectOption(data.gender);
    if (data.addressLine1 !== undefined) await this.fill(this.addressLine1Input, data.addressLine1);
    if (data.addressLine2 !== undefined) await this.fill(this.addressLine2Input, data.addressLine2);
    if (data.city !== undefined) await this.fill(this.cityInput, data.city);
    if (data.state !== undefined) await this.stateSelect.selectOption(data.state);
    if (data.zipCode !== undefined) await this.fill(this.zipCodeInput, data.zipCode);
    if (data.mobile !== undefined) await this.fill(this.mobileInput, data.mobile);

    // Handle insurance — scroll down and fill required insurance fields
    await this.scrollIntoView(this.saveButton);
    if (data.insuranceName !== undefined) {
      await this.insuranceNameSelect.selectOption(data.insuranceName);
      if (data.memberId !== undefined) await this.fill(this.memberIdInput, data.memberId);
    }
  }

  /**
   * Save the new patient and wait for API response.
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async savePatient() {
    return this.clickAndWaitForApi(this.saveButton, '/api/patients', 'POST');
  }

  /**
   * Verify patient name heading on the detail page after create/edit.
   * @param {string} firstName
   * @param {string} lastName
   */
  async verifyPatientHeading(firstName, lastName) {
    const heading = this.page.getByRole('heading', { name: `${firstName} ${lastName}` });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    return heading;
  }

  /**
   * Click Edit on the patient detail page to open inline edit form.
   */
  async clickEdit() {
    await this.click(this.editButton);
  }

  /**
   * Fill the Edit Patient form.
   * On the edit form, textbox selectors differ — first name is nth(0), middle name is nth(1).
   * Gender combobox must be explicitly set or the update fails.
   * DOB uses input[type="date"] locator.
   * @param {object} data - { firstName, middleName, dob, gender }
   */
  async fillEditForm(data) {
    if (data.firstName !== undefined) {
      const firstNameEdit = this.page.getByRole('textbox').first();
      await this.fill(firstNameEdit, data.firstName);
    }
    if (data.middleName !== undefined) {
      const middleNameEdit = this.page.getByRole('textbox').nth(1);
      await this.fill(middleNameEdit, data.middleName);
    }
    if (data.dob !== undefined) {
      await this.page.locator('input[type="date"]').fill(data.dob);
    }
    if (data.gender !== undefined) {
      await this.genderSelect.selectOption(data.gender);
    }
  }

  /**
   * Click Update Patient and wait for API response.
   * @param {number} patientId - the patient ID for URL matching
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async updatePatient(patientId) {
    return this.clickAndWaitForApi(this.updatePatientButton, `/api/patients/${patientId}`, 'PUT');
  }

  /**
   * Verify a patient appears in the patients list.
   * List displays as "LastName, FirstName".
   * @param {string} lastName
   * @param {string} firstName
   */
  async verifyPatientInList(lastName, firstName) {
    const text = this.page.getByText(`${lastName}, ${firstName}`);
    await text.waitFor({ state: 'visible', timeout: 10000 });
    return text;
  }

  /**
   * Verify a patient is NOT visible in the patients list.
   * @param {string} lastName
   * @param {string} firstName
   */
  async verifyPatientNotInList(lastName, firstName) {
    const text = this.page.getByText(`${lastName}, ${firstName}`);
    await text.waitFor({ state: 'hidden', timeout: 10000 });
  }
}

module.exports = { PatientPage };
