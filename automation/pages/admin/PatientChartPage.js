const { BasePage } = require('../BasePage');

/**
 * PatientChartPage — Page object for patient charting tabs.
 *
 * Handles: Vitals, Medications, Diagnoses, Allergies on the patient detail page.
 *
 * API endpoints:
 *   POST /api/clinical/vitals (201)
 *   POST /api/clinical/medications (201)
 *   POST /api/clinical/diagnoses (201)
 *   POST /api/clinical/allergies (201)
 */
class PatientChartPage extends BasePage {
  constructor(page) {
    super(page);

    // ── Chart Tabs ──
    this.vitalsTab = page.getByRole('button', { name: 'Vitals', exact: true });
    this.medicationsTab = page.getByRole('button', { name: 'Medications', exact: true });
    this.diagnosesTab = page.getByRole('button', { name: 'Diagnoses', exact: true });
    this.allergiesTab = page.getByRole('button', { name: 'Allergies', exact: true });
    this.addButton = page.getByRole('button', { name: 'Add', exact: true });
    this.submitAddButton = page.locator('button').filter({ hasText: /^Add$/ });

    // ── Vitals Fields ──
    this.systolicInput = page.getByPlaceholder('Systolic (mmHg)');
    this.diastolicInput = page.getByPlaceholder('Diastolic (mmHg)');
    this.heartRateInput = page.getByPlaceholder('Heart Rate (bpm)');
    this.temperatureInput = page.getByPlaceholder('Temperature');
    this.weightInput = page.getByPlaceholder('Weight (lbs)');
    this.heightInput = page.getByPlaceholder('Height (in)');
    this.respiratoryRateInput = page.getByPlaceholder('Respiratory Rate');
    this.o2SaturationInput = page.getByPlaceholder('O2 Saturation (%)');

    // ── Medications Fields ──
    this.medNameInput = page.getByRole('textbox', { name: 'Medication Name *' });
    this.medDosageInput = page.getByRole('textbox', { name: 'Dosage' });
    this.medFrequencyInput = page.getByRole('textbox', { name: 'Frequency' });
    this.medRouteInput = page.getByRole('textbox', { name: 'Route' });
    this.medPrescriberInput = page.getByRole('textbox', { name: 'Prescriber' });
    this.medStartDateInput = page.getByPlaceholder('Start Date');

    // ── Diagnoses Fields ──
    this.icdSearchInput = page.getByRole('textbox', { name: 'Search ICD code...' });
    this.diagnosisOnsetDateInput = page.getByPlaceholder('Onset Date');

    // ── Allergies Fields ──
    this.substanceInput = page.getByRole('textbox', { name: 'Substance *' });
    this.reactionInput = page.getByRole('textbox', { name: 'Reaction' });
    this.allergyOnsetDateInput = page.getByPlaceholder('Onset Date');
  }

  // ── Vitals ──

  async openVitalsTab() {
    await this.click(this.vitalsTab);
  }

  async addVitals(data) {
    await this.openVitalsTab();
    await this.click(this.addButton);
    await this.fill(this.systolicInput, String(data.systolic));
    await this.fill(this.diastolicInput, String(data.diastolic));
    await this.fill(this.heartRateInput, String(data.heartRate));
    await this.fill(this.temperatureInput, String(data.temperature));
    await this.fill(this.weightInput, String(data.weight));
    await this.fill(this.heightInput, String(data.height));
    await this.fill(this.respiratoryRateInput, String(data.respiratoryRate));
    await this.fill(this.o2SaturationInput, String(data.o2Saturation));
    return this.clickAndWaitForApi(this.submitAddButton, '/api/clinical/vitals', 'POST');
  }

  // ── Medications ──

  async openMedicationsTab() {
    await this.click(this.medicationsTab);
  }

  async addMedication(data) {
    await this.openMedicationsTab();
    await this.click(this.addButton);
    await this.fill(this.medNameInput, data.name);
    await this.fill(this.medDosageInput, data.dosage);
    await this.fill(this.medFrequencyInput, data.frequency);
    await this.fill(this.medRouteInput, data.route);
    await this.fill(this.medPrescriberInput, data.prescriber);
    await this.fill(this.medStartDateInput, data.startDate);
    return this.clickAndWaitForApi(this.submitAddButton, '/api/clinical/medications', 'POST');
  }

  // ── Diagnoses ──

  async openDiagnosesTab() {
    await this.click(this.diagnosesTab);
  }

  async addDiagnosis(data) {
    await this.openDiagnosesTab();
    await this.click(this.addButton);
    await this.fill(this.icdSearchInput, data.icdSearch);
    await this.page.waitForTimeout(600);
    const resultBtn = this.page.getByRole('button', { name: data.icdResult });
    await resultBtn.waitFor({ state: 'visible', timeout: 10000 });
    await resultBtn.click();
    await this.page.getByRole('combobox').selectOption(data.status || 'ACTIVE');
    await this.fill(this.diagnosisOnsetDateInput, data.onsetDate);
    return this.clickAndWaitForApi(this.submitAddButton, '/api/clinical/diagnoses', 'POST');
  }

  // ── Allergies ──

  async openAllergiesTab() {
    await this.click(this.allergiesTab);
  }

  async addAllergy(data) {
    await this.openAllergiesTab();
    await this.click(this.addButton);
    await this.fill(this.substanceInput, data.substance);
    await this.fill(this.reactionInput, data.reaction);
    await this.page.getByRole('combobox').selectOption(data.severity || 'MILD');
    await this.fill(this.allergyOnsetDateInput, data.onsetDate);
    return this.clickAndWaitForApi(this.submitAddButton, '/api/clinical/allergies', 'POST');
  }
}

module.exports = { PatientChartPage };
