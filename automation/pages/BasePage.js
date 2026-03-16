/**
 * BasePage — Core wrapper class for all Page Objects.
 *
 * Provides:
 *  - Navigation helpers (goto, waitForUrl)
 *  - Element interaction wrappers (click, fill, sendKeys, scroll, upload)
 *  - Dropdown helpers (MUI combobox, native select, typeahead)
 *  - Wait strategies (element, API response, toast)
 *  - Faker data factory (static methods)
 *  - React controlled input filler
 *  - Smart form auto-fill (healthcare-aware)
 *
 * All page objects extend this class.
 */

const { faker } = require('@faker-js/faker');

class BasePage {
  static DEFAULT_TIMEOUT = 10000;

  constructor(page) {
    this.page = page;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Navigation
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Navigate to a path. Uses domcontentloaded for SPA compatibility.
   * @param {string} path
   */
  async goto(path) {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
    await this.page.locator('body > *').first().waitFor({
      state: 'attached',
      timeout: BasePage.DEFAULT_TIMEOUT,
    });
  }

  /** Returns current URL */
  getUrl() {
    return this.page.url();
  }

  /** Returns page title */
  async getTitle() {
    return this.page.title();
  }

  /** Wait for URL to match a pattern */
  async waitForUrl(urlPattern, timeout = BasePage.DEFAULT_TIMEOUT) {
    await this.page.waitForURL(urlPattern, { timeout });
  }

  /** Wait for domcontentloaded */
  async waitForNavigation() {
    await this.page.waitForLoadState('domcontentloaded');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Element Waits
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Wait for element to be visible.
   * @param {import('@playwright/test').Locator} locator
   * @param {number} [timeout]
   */
  async waitForElement(locator, timeout = BasePage.DEFAULT_TIMEOUT) {
    await locator.waitFor({ state: 'visible', timeout });
  }

  /**
   * Check if element is visible (non-throwing).
   * @param {import('@playwright/test').Locator} locator
   * @returns {Promise<boolean>}
   */
  async isVisible(locator) {
    return locator.isVisible();
  }

  /**
   * Get text content of an element.
   * @param {import('@playwright/test').Locator} locator
   * @returns {Promise<string|null>}
   */
  async getText(locator) {
    return locator.textContent();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Click Wrappers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Safe click — waits for element to be visible and enabled before clicking.
   * @param {import('@playwright/test').Locator} locator
   * @param {number} [timeout]
   */
  async click(locator, timeout = BasePage.DEFAULT_TIMEOUT) {
    await locator.waitFor({ state: 'visible', timeout });
    await locator.click();
  }

  /**
   * Click and wait for domcontentloaded navigation.
   * @param {import('@playwright/test').Locator} locator
   */
  async clickAndWait(locator) {
    await Promise.all([
      this.page.waitForLoadState('domcontentloaded'),
      locator.click(),
    ]);
  }

  /**
   * Click and wait for a specific API response.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} apiUrlPattern  substring match on response URL
   * @param {string} [method='POST']
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async clickAndWaitForApi(locator, apiUrlPattern, method = 'POST') {
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (resp) =>
          resp.url().includes(apiUrlPattern) &&
          resp.request().method() === method,
        { timeout: 15000 }
      ),
      locator.click(),
    ]);
    return response;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Input Wrappers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Fill a text input — waits for visibility, clears, then fills.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} value
   * @param {number} [timeout]
   */
  async fill(locator, value, timeout = BasePage.DEFAULT_TIMEOUT) {
    await locator.waitFor({ state: 'visible', timeout });
    await locator.clear();
    await locator.fill(value);
  }

  /** Alias for fill() — matches common QA naming conventions. */
  async sendKeys(locator, value, timeout = BasePage.DEFAULT_TIMEOUT) {
    await this.fill(locator, value, timeout);
  }

  /**
   * Fill a React-controlled input using keyboard events (fires real onChange).
   * Use when Playwright's fill() doesn't trigger React state updates.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} value
   * @param {number} [delay=20] ms between keystrokes
   */
  async typeText(locator, value, delay = 20) {
    await locator.waitFor({ state: 'visible', timeout: BasePage.DEFAULT_TIMEOUT });
    await locator.click({ clickCount: 3 });
    await locator.press('Backspace');
    await locator.pressSequentially(value, { delay });
    await this.page.waitForTimeout(100);
    const actual = await locator.evaluate((el) => el.value);
    if (actual !== value) {
      await locator.evaluate((el, val) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, value);
    }
  }

  /**
   * Press a keyboard key on the page (e.g., 'Enter', 'Escape', 'Tab').
   * @param {string} key
   */
  async pressKey(key) {
    await this.page.keyboard.press(key);
  }

  /**
   * Upload a file to an <input type="file"> element.
   * @param {import('@playwright/test').Locator} locator
   * @param {string|string[]} filePaths  absolute path(s) to file(s)
   */
  async uploadFile(locator, filePaths) {
    await locator.setInputFiles(filePaths);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Scroll Helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Scroll element into view (works inside fixed-position modal overlays).
   * @param {import('@playwright/test').Locator} locator
   */
  async scrollIntoView(locator) {
    await locator.evaluate((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    await this.page.waitForTimeout(200);
  }

  /**
   * Scroll the page (or a container) by pixel offset.
   * @param {{ x?: number, y?: number }} offset  pixels to scroll
   * @param {import('@playwright/test').Locator} [container]  defaults to window
   */
  async scrollBy(offset = { y: 300 }, container) {
    if (container) {
      await container.evaluate(
        (el, { x = 0, y = 0 }) => el.scrollBy(x, y),
        offset
      );
    } else {
      await this.page.evaluate(
        ({ x = 0, y = 0 }) => window.scrollBy(x, y),
        offset
      );
    }
    await this.page.waitForTimeout(200);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Dropdown / Select Helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Select from a native <select> by option label.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} label
   */
  async selectOption(locator, label) {
    await locator.waitFor({ state: 'visible', timeout: BasePage.DEFAULT_TIMEOUT });
    await locator.selectOption({ label });
  }

  /**
   * Select from a MUI/custom combobox (div[role="combobox"]):
   * clicks to open, then clicks the matching option.
   * @param {import('@playwright/test').Locator} combobox  the trigger element
   * @param {string} optionText  visible text of the option to pick
   */
  async selectMUIOption(combobox, optionText) {
    await combobox.waitFor({ state: 'visible', timeout: BasePage.DEFAULT_TIMEOUT });
    await combobox.click();
    await this.page
      .getByRole('option', { name: optionText })
      .first()
      .click();
  }

  /**
   * Select first available non-empty option from a native <select>.
   * @param {import('@playwright/test').Locator} locator
   * @returns {Promise<string|null>}  selected label text
   */
  async selectFirstAvailableOption(locator) {
    await locator.waitFor({ state: 'visible', timeout: BasePage.DEFAULT_TIMEOUT });
    const options = locator.locator('option');
    const count = await options.count();
    for (let i = 0; i < count; i++) {
      const value = await options.nth(i).getAttribute('value');
      if (value && value !== '') {
        const label = await options.nth(i).textContent();
        await locator.selectOption(value);
        return label?.trim() ?? null;
      }
    }
    return null;
  }

  /**
   * Wait for a <select> to be populated with real options (e.g. from API).
   * @param {import('@playwright/test').Locator} locator
   * @param {number} [timeout]
   */
  async waitForDropdownOptions(locator, timeout = BasePage.DEFAULT_TIMEOUT) {
    await locator.waitFor({ state: 'visible', timeout });
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      const count = await locator.locator('option').count();
      if (count > 1) return;
      await this.page.waitForTimeout(250);
    }
  }

  /**
   * Type in a search typeahead and click first result.
   * @param {import('@playwright/test').Locator} input
   * @param {string} searchText
   * @param {string} [dropdownSelector='[role="listbox"], .absolute.z-10']
   */
  async searchAndSelect(input, searchText, dropdownSelector = '[role="listbox"], .absolute.z-10') {
    await this.fill(input, searchText);
    // Wait for debounce + API response before looking for options
    await this.page.waitForTimeout(600);
    // Use getByRole('option') which re-evaluates at click time — resilient to React re-renders
    const option = this.page.getByRole('option', { name: searchText, exact: false }).first();
    await option.waitFor({ state: 'visible', timeout: 8000 });
    await option.click();
    await this.page.waitForTimeout(300);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Toast / Alert Helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Wait for a toast/snackbar/alert notification and return its text.
   * @param {number} [timeout=8000]
   * @returns {Promise<string|null>}
   */
  async waitForToast(timeout = 8000) {
    const toast = this.page.locator(
      '[role="alert"], [class*="toast"], [class*="snackbar"], [class*="Snackbar"], [class*="MuiAlert"]'
    ).first();
    await toast.waitFor({ state: 'visible', timeout });
    return toast.textContent();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // API Response Helper
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Wait for a specific API response (useful to assert after form submissions).
   * @param {string} urlPattern  substring match
   * @param {string} [method='POST']
   * @param {number} [timeout=15000]
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async waitForApiResponse(urlPattern, method = 'POST', timeout = 15000) {
    return this.page.waitForResponse(
      (resp) =>
        resp.url().includes(urlPattern) &&
        resp.request().method() === method,
      { timeout }
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Screenshot
  // ─────────────────────────────────────────────────────────────────────────

  async takeScreenshot(name) {
    await this.page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: true });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Locate by label helpers (POM convenience)
  // ─────────────────────────────────────────────────────────────────────────

  getSelectByLabel(labelText, scope) {
    const root = scope || this.page;
    return root
      .locator('label')
      .filter({ hasText: new RegExp(labelText) })
      .locator('..')
      .locator('select');
  }

  getInputByLabel(labelText, inputType, scope) {
    const root = scope || this.page;
    const container = root
      .locator('label')
      .filter({ hasText: new RegExp(labelText) })
      .locator('..');
    return inputType
      ? container.locator(`input[type="${inputType}"]`)
      : container.locator('input');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Faker Data Factory (static — call without instantiating)
  // ─────────────────────────────────────────────────────────────────────────

  static get faker() {
    return faker;
  }

  /** Generate realistic provider test data. */
  static generateProviderData(overrides = {}) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      firstName,
      middleName: faker.string.alpha({ length: 1, casing: 'upper' }),
      lastName,
      phone: faker.string.numeric(10),
      email: faker.internet.email({ firstName, lastName, provider: 'mailinator.com' }).toLowerCase(),
      credential: 'MD',
      gender: 'Male',
      tin: faker.string.numeric(9),
      npi: faker.string.numeric(10),
      bio: faker.lorem.sentence(),
      addressLine1: faker.location.streetAddress(),
      addressLine2: `Suite ${faker.string.numeric(3)}`,
      city: faker.location.city(),
      state: 'Oklahoma',
      zipCode: faker.location.zipCode('#####'),
      medicalLicenseNumber: `ML${faker.string.alphanumeric(6).toUpperCase()}`,
      deaNumber: `${faker.string.alpha({ length: 2, casing: 'upper' })}${faker.string.numeric(7)}`,
      scriptSureId: `SS-${faker.string.numeric(3)}`,
      electronicSignatureName: `${firstName} ${lastName}`,
      education: faker.company.name() + ' College of Medicine',
      ...overrides,
    };
  }

  /** Generate realistic front desk user test data. */
  static generateFrontDeskData(overrides = {}) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      fullName: `${firstName} ${lastName}`,
      firstName,
      lastName,
      email: faker.internet.email({ firstName, lastName, provider: 'mailinator.com' }).toLowerCase(),
      password: 'Pass@123!',
      phone: faker.string.numeric(10),
      role: 'FRONT_DESK',
      ...overrides,
    };
  }

  /** Generate realistic billing user test data. */
  static generateBillingData(overrides = {}) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      fullName: `${firstName} ${lastName}`,
      firstName,
      lastName,
      email: faker.internet.email({ firstName, lastName, provider: 'mailinator.com' }).toLowerCase(),
      password: 'Pass@123!',
      phone: faker.string.numeric(10),
      role: 'BILLING',
      ...overrides,
    };
  }

  /** Generate realistic nurse user test data. */
  static generateNurseData(overrides = {}) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      fullName: `${firstName} ${lastName}`,
      firstName,
      lastName,
      email: faker.internet.email({ firstName, lastName, provider: 'mailinator.com' }).toLowerCase(),
      password: 'Pass@123!',
      phone: faker.string.numeric(10),
      role: 'NURSE',
      ...overrides,
    };
  }

  /** Generate realistic location test data. */
  static generateLocationData(overrides = {}) {
    const companyName = faker.company.name();
    const contactFirst = faker.person.firstName();
    const contactLast = faker.person.lastName();
    return {
      locationId: faker.string.numeric(3),
      name: `${companyName} Clinic`,
      phone: faker.string.numeric(10),
      contactPerson: `${contactFirst} ${contactLast}`,
      placeOfService: '20 - Urgent Care Facility', // valid options from HAR
      email: faker.internet.email({ firstName: companyName.split(' ')[0], provider: 'mailinator.com' }).toLowerCase(),
      fax: faker.string.numeric(10),
      website: `www.${companyName.replace(/[^a-zA-Z]/g, '').toLowerCase()}.com`,
      specialtyCode: faker.helpers.arrayElement(['87', '08', '11', '01']),
      specialtyType: 'Family Medicine', // valid option from recording
      timezone: 'America/Chicago',      // valid option from HAR
      groupNpi: faker.string.numeric(10),
      addressLine1: faker.location.streetAddress(),
      addressLine2: `Suite ${faker.string.numeric(3)}`,
      city: faker.location.city(),
      state: 'LA',                      // valid option from HAR (abbreviation)
      zipCode: faker.location.zipCode('#####'),
      imagePath: null,                   // set to fixture path if upload needed
      ...overrides,
    };
  }

  /** Generate realistic appointment type test data. */
  static generateAppointmentTypeData(overrides = {}) {
    const typeNames = [
      'General Checkup', 'Follow-Up Visit', 'Sick Visit', 'Lab Review',
      'Wellness Exam', 'Consultation', 'Physical Therapy', 'Mental Health',
    ];
    return {
      name: `${faker.helpers.arrayElement(typeNames)} ${faker.string.numeric(4)}`,
      durationMinutes: faker.helpers.arrayElement([15, 20, 30, 45, 60]),
      colorCode: faker.color.rgb(),
      ...overrides,
    };
  }

  /** Generate realistic form template test data. */
  static generateFormTemplateData(overrides = {}) {
    const templateNames = [
      'Follow-up Form', 'Intake Questionnaire', 'Consent Form', 'Health History',
      'Screening Form', 'Patient Survey', 'Assessment Form', 'Discharge Summary',
    ];
    return {
      name: `${faker.helpers.arrayElement(templateNames)} ${faker.string.numeric(4)}`,
      formType: 'CUSTOM',
      fieldLabel: 'Chief Complaint',
      ...overrides,
    };
  }

  /** Generate realistic CPT code test data. */
  static generateCptCodeData(overrides = {}) {
    return {
      code: faker.string.numeric(5),
      description: `Test CPT ${faker.lorem.words(3)} ${faker.string.numeric(4)}`,
      category: 'E&M',
      defaultAmount: faker.number.int({ min: 50, max: 500 }),
      ...overrides,
    };
  }

  /** Generate realistic ICD code test data. */
  static generateIcdCodeData(overrides = {}) {
    const categories = ['Endocrine', 'Circulatory', 'Respiratory', 'Mental', 'Musculoskeletal'];
    return {
      code: `T${faker.string.numeric(2)}.${faker.string.numeric(2)}`,
      description: `Test ICD ${faker.lorem.words(3)} ${faker.string.numeric(4)}`,
      category: faker.helpers.arrayElement(categories),
      ...overrides,
    };
  }

  /** Generate realistic patient test data. */
  static generatePatientData(overrides = {}) {
    return {
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      dob: faker.date.birthdate({ min: 18, max: 80, mode: 'age' }).toISOString().split('T')[0],
      email: faker.internet.email({ provider: 'mailinator.com' }).toLowerCase(),
      phone: faker.phone.number('(###) ###-####'),
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      addressLine1: faker.location.streetAddress(),
      city: faker.location.city(),
      state: 'OK',
      zipCode: faker.location.zipCode('#####'),
      ...overrides,
    };
  }

  /** Generate realistic appointment test data. */
  static generateAppointmentData(overrides = {}) {
    return {
      date: faker.date.soon({ days: 7 }).toISOString().split('T')[0],
      time: '09:00',
      reason: faker.helpers.arrayElement([
        'Annual checkup', 'Follow-up visit', 'Sick visit', 'Lab review',
      ]),
      ...overrides,
    };
  }
}

module.exports = { BasePage };
