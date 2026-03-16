const { BasePage } = require('../BasePage');

/**
 * LocationsPage — Page object for the Settings > Locations list page.
 *
 * Selectors captured from Playwright codegen recording (location-crud-raw.spec.js).
 */
class LocationsPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    this.locationsButton = page.getByRole('button', { name: 'Locations' });
    // Source: recording line 17 — page.getByRole('button', { name: 'Add Location' })
    this.addLocationButton = page.getByRole('button', { name: 'Add Location' });
  }

  /**
   * Navigate to Settings > Locations page.
   */
  async navigateToLocations() {
    await this.click(this.settingsLink);
    await this.click(this.locationsButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Add Location button to open the location form.
   */
  async clickAddLocation() {
    await this.click(this.addLocationButton);
  }

  /**
   * Verify a location exists in the list by its name (shown as heading).
   * Source: recording line 61 — expect(page.getByRole('heading', { name: 'Lifecare Hospital' })).toBeVisible()
   * @param {string} locationName
   */
  async verifyLocationInList(locationName) {
    const heading = this.page.getByRole('heading', { name: locationName });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    return heading;
  }

  /**
   * Verify a location is NOT visible in the list.
   * @param {string} locationName
   */
  async verifyLocationNotInList(locationName) {
    const heading = this.page.getByRole('heading', { name: locationName });
    await heading.waitFor({ state: 'hidden', timeout: 10000 });
  }

  /**
   * Refresh the Locations list (re-click the nav button).
   */
  async refreshList() {
    await this.click(this.locationsButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the edit icon for a location by its name.
   * Source: recording line 62 — div:nth-child(N) > .flex.items-start > .text-text-secondary
   * Uses the card container that holds the heading, then clicks the pencil icon.
   * @param {string} locationName
   */
  async clickEditLocationByName(locationName) {
    const card = this.page
      .locator('.flex.items-start')
      .filter({ has: this.page.getByRole('heading', { name: locationName }) })
      .first();
    const editIcon = card.locator('.text-text-secondary').first();
    await this.click(editIcon);
  }
}

module.exports = { LocationsPage };
