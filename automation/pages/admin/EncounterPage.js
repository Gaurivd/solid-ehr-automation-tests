const { BasePage } = require('../BasePage');

/**
 * EncounterPage — Page object for the encounter/charting workflow.
 *
 * Handles: Start Encounter, Copy SOAP data, Treatment plan, Prescription, Sign & Lock.
 *
 * API endpoints:
 *   CREATE:  POST  /api/encounters (201)
 *   DRAFT:   PUT   /api/encounters/:id/draft (200)
 *   RX:      POST  /api/prescriptions (201)
 *   DX:      POST  /api/encounters/:id/diagnoses (201)
 *   SIGN:    POST  /api/encounters/:id/sign-with-signature (200)
 *   CHECKIN: PATCH /api/appointments/:id/status?status=CHECKED_IN (200)
 */
class EncounterPage extends BasePage {
  constructor(page) {
    super(page);

    // ── Encounter Actions ──
    this.startEncounterButton = page.getByRole('button', { name: 'Start Encounter' });
    this.signAndLockButton = page.getByRole('button', { name: 'Sign & Lock' });
    this.nextButton = page.getByRole('button', { name: 'Next' });

    // ── Copy Buttons ──
    this.copyAllergiesButton = page.getByRole('button', { name: 'Copy Allergies to notes' });
    this.copyMedicationsButton = page.getByRole('button', { name: 'Copy Active Medications to' });
    this.copyDiagnosesButton = page.getByRole('button', { name: 'Copy Active Diagnoses to notes' });
    this.copyVitalsButton = page.getByRole('button', { name: 'Copy Latest Vitals to notes' });

    // ── SOAP Fields ──
    this.planInput = page.getByRole('textbox', { name: 'Document treatment plan' });

    // ── Prescription Fields ──
    this.addPrescriptionButton = page.getByRole('button', { name: 'Add Prescription' });
    this.rxMedNameInput = page.getByRole('textbox', { name: 'Medication Name *' });
    this.rxDosageInput = page.getByRole('textbox', { name: 'Dosage' });
    this.rxFrequencyInput = page.getByRole('textbox', { name: 'Frequency' });
    this.rxQuantityInput = page.getByPlaceholder('Quantity');
    this.rxRefillsInput = page.getByPlaceholder('Refills');
    this.rxPharmacyInput = page.getByRole('textbox', { name: 'Pharmacy Name' });
    this.rxInstructionsInput = page.getByRole('textbox', { name: 'Instructions (Sig)' });
    this.rxSaveButton = page.getByRole('button', { name: 'Save', exact: true });

    // ── Encounter Billing ──
    this.icdSearchInput = page.getByRole('textbox', { name: 'Search ICD-10 codes...' });

    // ── Sign Modal ──
    this.signatureInput = page.getByRole('textbox', { name: 'Type your full name' });
  }

  /**
   * Start encounter — clicks the Start Encounter button and waits for API.
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async startEncounter() {
    return this.clickAndWaitForApi(this.startEncounterButton, '/api/encounters', 'POST');
  }

  /**
   * Copy all clinical data to SOAP notes (allergies, medications, diagnoses, vitals).
   */
  async copyClinicalDataToNotes() {
    await this.click(this.copyAllergiesButton);
    await this.page.waitForTimeout(500);
    await this.click(this.copyMedicationsButton);
    await this.page.waitForTimeout(500);
    await this.click(this.copyDiagnosesButton);
    await this.page.waitForTimeout(500);
    await this.click(this.copyVitalsButton);
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill the treatment plan field.
   * @param {string} planText
   */
  async fillPlan(planText) {
    await this.fill(this.planInput, planText);
    // Wait for auto-save draft
    await this.page.waitForTimeout(1000);
  }

  /**
   * Add a prescription during an encounter.
   * @param {object} data - { medicationName, dosage, frequency, quantity, refills, pharmacyName, instructions }
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async addPrescription(data) {
    await this.click(this.addPrescriptionButton);
    await this.fill(this.rxMedNameInput, data.medicationName);
    await this.fill(this.rxDosageInput, data.dosage);
    await this.fill(this.rxFrequencyInput, data.frequency);
    await this.fill(this.rxQuantityInput, String(data.quantity));
    await this.fill(this.rxRefillsInput, String(data.refills));
    await this.fill(this.rxPharmacyInput, data.pharmacyName);
    await this.fill(this.rxInstructionsInput, data.instructions);
    return this.clickAndWaitForApi(this.rxSaveButton, '/api/prescriptions', 'POST');
  }

  /**
   * Add an ICD diagnosis to the encounter billing section.
   * @param {string} searchText - ICD code to search
   * @param {string} resultName - button name to click from search results
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async addEncounterDiagnosis(searchText, resultName) {
    await this.fill(this.icdSearchInput, searchText);
    await this.page.waitForTimeout(600);
    const resultBtn = this.page.getByRole('button', { name: resultName });
    await resultBtn.waitFor({ state: 'visible', timeout: 10000 });
    return this.clickAndWaitForApi(resultBtn, '/api/encounters', 'POST');
  }

  /**
   * Sign and lock the encounter.
   * Steps: Click Sign & Lock → Next → Next → Type name → Sign & Lock (confirm).
   * @param {string} providerName - full name for typed signature
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async signAndLock(providerName) {
    await this.click(this.signAndLockButton);
    await this.page.waitForTimeout(500);
    await this.click(this.nextButton);
    await this.page.waitForTimeout(300);
    await this.click(this.nextButton);
    await this.page.waitForTimeout(300);
    await this.fill(this.signatureInput, providerName);
    return this.clickAndWaitForApi(
      this.signAndLockButton.first(),
      '/api/encounters',
      'POST'
    );
  }
}

module.exports = { EncounterPage };
