const { BasePage } = require('../BasePage');

/**
 * CommunicationPage — Page object for the Communications / Messaging page.
 *
 * Selectors captured from Playwright codegen recording on 2026-03-16.
 *
 * API endpoints:
 *   CONVERSATIONS:  GET   /api/messages/conversations (200)
 *   DIRECT:         POST  /api/messages/conversations/direct/:userId (200)
 *   MESSAGES:       GET   /api/messages/conversations/:id/messages (200)
 *   SEND:           POST  /api/messages (201)
 *   UNREAD:         GET   /api/messages/unread-count (200)
 */
class CommunicationPage extends BasePage {
  constructor(page) {
    super(page);

    // ── Navigation ──
    this.communicationsLink = page.getByRole('link', { name: 'Communications' });
    this.newConversationButton = page.getByRole('button', { name: 'New conversation', exact: true });

    // ── Chat ──
    this.messageInput = page.getByRole('textbox', { name: 'Type a message...' });
  }

  /**
   * Navigate to the Communications page.
   */
  async navigateToCommunications() {
    await this.click(this.communicationsLink);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Click "New conversation" button.
   */
  async clickNewConversation() {
    await this.click(this.newConversationButton);
    await this.page.waitForTimeout(500);
  }

  /**
   * Select a user from the new conversation modal user list.
   * Scoped to the modal dialog to avoid matching sidebar conversation buttons.
   * @param {string} userName - the user's full name to match (e.g., "Macie Wolf")
   */
  async selectUser(userName) {
    // Scope to the "New Conversation" modal dialog
    const modal = this.page.locator('.fixed.inset-0.z-50');
    const userButton = modal.getByRole('button', { name: new RegExp(userName) });
    await userButton.first().waitFor({ state: 'visible', timeout: 10000 });
    // Wait for the direct conversation API response
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (resp) => resp.url().includes('/api/messages/conversations/direct/') && resp.request().method() === 'POST',
        { timeout: 15000 }
      ),
      userButton.first().click(),
    ]);
    return response;
  }

  /**
   * Send a message by typing text and pressing Enter.
   * Waits for the POST /api/messages response.
   * @param {string} messageText - the message to send
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async sendMessage(messageText) {
    await this.fill(this.messageInput, messageText);
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (resp) => resp.url().includes('/api/messages') &&
          !resp.url().includes('conversations') &&
          !resp.url().includes('unread') &&
          !resp.url().includes('presence') &&
          resp.request().method() === 'POST',
        { timeout: 15000 }
      ),
      this.page.keyboard.press('Enter'),
    ]);
    return response;
  }
}

module.exports = { CommunicationPage };
