const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { CommunicationPage } = require('../../pages/admin/CommunicationPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Communication: New Conversation → Send Messages → Verify', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let commPage;
  let authToken;
  let conversationId;
  let recipientName;

  const message1 = `Hello ${BasePage.faker.string.numeric(6)}`;
  const message2 = `Good Morning ${BasePage.faker.string.numeric(6)}`;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    commPage = new CommunicationPage(sharedPage);

    // Capture auth token from login
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    authToken = loginBody.token;

    // Resolve a staff user to message (exclude self)
    const usersRes = await fetch(
      `${API_BASE}/settings/users`,
      { headers: authHeaders() }
    );
    const users = await usersRes.json();
    const currentUserId = loginBody.user.id;
    const otherUser = users.find((u) => u.id !== currentUserId && u.isActive !== false);
    expect(otherUser).toBeTruthy();
    recipientName = otherUser.name;
  });

  test.afterAll(async () => {
    await sharedPage.context().close();
  });

  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    };
  }

  test('Step 1: START new conversation', async () => {
    await commPage.navigateToCommunications();
    await commPage.clickNewConversation();

    const response = await commPage.selectUser(recipientName);
    expect(response.status()).toBe(200);
    const body = await response.json();
    conversationId = body.id;
    expect(body.chatType).toBe('INTERNAL');

    // Verify message input is ready
    await commPage.messageInput.waitFor({ state: 'visible', timeout: 10000 });
  });

  test('Step 2: SEND first message', async () => {
    const response = await commPage.sendMessage(message1);
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.messageText).toBe(message1);
    expect(body.conversationId).toBe(conversationId);
    expect(body.deliveryStatus).toBe('SENT');
  });

  test('Step 3: VERIFY first message visible', async () => {
    await expect(sharedPage.getByText(message1).first()).toBeVisible();
  });

  test('Step 4: SEND second message', async () => {
    const response = await commPage.sendMessage(message2);
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.messageText).toBe(message2);
    expect(body.conversationId).toBe(conversationId);
  });

  test('Step 5: VERIFY both messages visible', async () => {
    await expect(sharedPage.getByText(message1).first()).toBeVisible();
    await expect(sharedPage.getByText(message2).first()).toBeVisible();
  });

  test('Step 6: VERIFY conversation via API', async ({ request }) => {
    const messagesResponse = await request.get(
      `${API_BASE}/messages/conversations/${conversationId}/messages?page=0&size=50`,
      { headers: authHeaders() }
    );
    expect(messagesResponse.status()).toBe(200);
    const data = await messagesResponse.json();
    const messages = data.content || data;
    expect(messages.length).toBeGreaterThanOrEqual(2);
    const texts = messages.map((m) => m.messageText);
    expect(texts).toContain(message1);
    expect(texts).toContain(message2);
  });
});
