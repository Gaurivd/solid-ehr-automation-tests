const { BasePage } = require('./BasePage');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.emailInput = page.getByRole('textbox', { name: 'Email' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Log In' });
  }

  /**
   * Full login flow — navigate to login page, fill credentials, submit, wait for dashboard.
   * @param {string} email
   * @param {string} password
   */
  async login(email, password) {
    await this.goto('/login');
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    await this.clickAndWaitForApi(this.loginButton, '/api/auth/login');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Logout — click User menu then Sign out, wait for login page.
   */
  async logout() {
    await this.click(this.page.getByRole('button', { name: 'User menu' }));
    await this.click(this.page.getByRole('button', { name: 'Sign out' }));
    await this.page.waitForURL('**/login');
  }
}

module.exports = { LoginPage };
