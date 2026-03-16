const { BasePage } = require('../BasePage');

class UsersAndRolesPage extends BasePage {
  constructor(page) {
    super(page);
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    this.usersAndRolesButton = page.getByRole('button', { name: 'Users & Roles' });
    this.inviteUserButton = page.getByRole('button', { name: 'Invite User' });
  }

  /**
   * Navigate to Settings > Users & Roles page.
   */
  async navigateToUsersAndRoles() {
    await this.click(this.settingsLink);
    await this.click(this.usersAndRolesButton);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click the Invite User button to open the invite form.
   */
  async clickInviteUser() {
    await this.click(this.inviteUserButton);
  }

  /**
   * Verify a user exists in the table by name.
   * @param {string} fullName
   */
  async verifyUserInTable(fullName) {
    const initials = fullName
      .split(' ')
      .map((n) => n[0].toUpperCase())
      .join('');
    const cell = this.page.getByRole('cell', { name: new RegExp(`${initials}.*${fullName}`, 'i') });
    await cell.waitFor({ state: 'visible', timeout: 10000 });
    return cell;
  }

  /**
   * Verify user email is visible in the table.
   * @param {string} email
   */
  async verifyUserEmailInTable(email) {
    const cell = this.page.getByRole('cell', { name: email });
    await cell.waitFor({ state: 'visible', timeout: 10000 });
    return cell;
  }
}

module.exports = { UsersAndRolesPage };
