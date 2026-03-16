const { BasePage } = require('../BasePage');

/**
 * SchedulingPage — Page object for Scheduling (calendar + appointment modal).
 *
 * Selectors identified from codegen recording + HAR analysis.
 *
 * API endpoints:
 *   LIST BY DATE: GET    /api/appointments/date/:date
 *   CREATE:       POST   /api/appointments (201)
 *   CANCEL:       PUT    /api/appointments/:id/cancel (if available)
 */
class SchedulingPage extends BasePage {
  constructor(page) {
    super(page);
    this.schedulingLink = page.getByRole('link', { name: 'Scheduling' });
    this.scheduleAppointmentButton = page.getByRole('button', { name: 'Schedule Appointment' }).first();

    // ── Appointment Modal Fields ──
    this.patientSearchInput = page.getByRole('textbox', { name: 'Search by name or MRN...' });
    this.providerSelect = page.getByRole('combobox').first();
    this.locationSelect = page.getByRole('combobox').nth(1);
    this.appointmentTypeSelect = page.getByRole('combobox').nth(2);
    this.appointmentDateInput = page.locator('input[type="date"]');
    this.reasonInput = page.getByRole('textbox', { name: 'Reason for visit...' });
    this.submitAppointmentButton = page.getByRole('button', { name: 'Schedule Appointment' }).nth(1);
  }

  /**
   * Navigate to the Scheduling page.
   */
  async navigateToScheduling() {
    await this.click(this.schedulingLink);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Schedule Appointment button on the calendar page.
   */
  async clickScheduleAppointment() {
    await this.click(this.scheduleAppointmentButton);
  }

  /**
   * Search for a patient and select from dropdown results.
   * Results appear as buttons with format "FirstName LastNameMRN: MRNxxxxxx".
   * @param {string} searchText - partial name or MRN to search
   * @param {string} patientName - full "FirstName LastName" to match in results
   * @param {string} mrn - MRN string to match in results
   */
  async searchAndSelectPatient(searchText, patientName, mrn) {
    await this.fill(this.patientSearchInput, searchText);
    await this.page.waitForTimeout(600); // debounce
    const resultButton = this.page.getByRole('button', { name: `${patientName}MRN: ${mrn}` });
    await resultButton.waitFor({ state: 'visible', timeout: 10000 });
    await resultButton.click();
  }

  /**
   * Select a provider from the combobox by provider ID.
   * @param {string|number} providerId
   */
  async selectProvider(providerId) {
    await this.providerSelect.selectOption(String(providerId));
  }

  /**
   * Select a location from the combobox by location ID.
   * @param {string|number} locationId
   */
  async selectLocation(locationId) {
    await this.locationSelect.selectOption(String(locationId));
  }

  /**
   * Select an appointment type from the combobox by type ID.
   * @param {string|number} typeId
   */
  async selectAppointmentType(typeId) {
    await this.appointmentTypeSelect.selectOption(String(typeId));
  }

  /**
   * Click a specific time slot button (e.g., "9:00 AM", "9:30 AM").
   * @param {string} timeLabel - the button text for the time slot
   */
  async selectTimeSlot(timeLabel) {
    const slotBtn = this.page.getByRole('button', { name: timeLabel });
    await slotBtn.waitFor({ state: 'visible', timeout: 10000 });
    await slotBtn.click();
  }

  /**
   * Set the appointment date in the scheduling modal.
   * @param {string} date - YYYY-MM-DD format
   */
  async setAppointmentDate(date) {
    await this.appointmentDateInput.fill(date);
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill the reason for visit.
   * @param {string} reason
   */
  async fillReason(reason) {
    await this.fill(this.reasonInput, reason);
  }

  /**
   * Submit the appointment and wait for API response.
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitAppointment() {
    return this.clickAndWaitForApi(this.submitAppointmentButton, '/api/appointments', 'POST');
  }

  /**
   * Navigate the calendar forward by clicking the next-day arrow button.
   * The forward arrow is the last button inside the Today button's parent container.
   * @param {number} clicks - number of times to click forward
   */
  async navigateCalendarForward(clicks = 1) {
    for (let i = 0; i < clicks; i++) {
      const todayParent = this.page.getByRole('button', { name: 'Today' }).locator('xpath=..');
      const forwardButton = todayParent.locator('button').last();
      await forwardButton.click();
      await this.page.waitForTimeout(500);
    }
  }

  /**
   * Select the first available time slot button in the scheduling modal.
   * Time slots appear as buttons with format like "9:00 AM", "9:30 AM".
   */
  async selectFirstAvailableTimeSlot() {
    const timeSlotBtn = this.page.getByRole('button', { name: /^\d{1,2}:\d{2}\s(AM|PM)$/ }).first();
    await timeSlotBtn.waitFor({ state: 'visible', timeout: 10000 });
    await timeSlotBtn.click();
  }

  /**
   * Verify appointment is visible in the calendar by location name.
   * @param {string} locationName
   */
  async verifyAppointmentInCalendar(locationName) {
    const cell = this.page.getByRole('cell', { name: locationName }).first();
    await cell.waitFor({ state: 'visible', timeout: 10000 });
    return cell;
  }

  /**
   * Verify Check In button is visible (confirms appointment card rendered).
   */
  async verifyCheckInButton() {
    const checkInBtn = this.page.getByRole('button', { name: 'Check In' }).first();
    await checkInBtn.waitFor({ state: 'visible', timeout: 10000 });
    return checkInBtn;
  }
}

module.exports = { SchedulingPage };
