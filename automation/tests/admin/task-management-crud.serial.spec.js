const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { TasksPage } = require('../../pages/admin/TasksPage');
const { BasePage } = require('../../pages/BasePage');

// ── Credentials from .env ──
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;
const API_BASE = process.env.API_BASE_URL || 'https://api.solid-ai.customemr.ai/api';

test.describe('Admin — Task Management: Create → Start → Complete', () => {
  test.describe.configure({ mode: 'serial' });
  let sharedPage;
  let loginPage;
  let tasksPage;
  let authToken;
  let createdTaskId;

  // Data resolved in beforeAll
  let patient;
  let assigneeProviderId;

  const taskTitle = `Test Task ${BasePage.faker.string.numeric(6)}`;
  const taskDescription = 'Automated test task description';
  const dueDate = BasePage.faker.date.soon({ days: 7 }).toISOString().split('T')[0];

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    tasksPage = new TasksPage(sharedPage);

    // Capture auth token from login
    const loginResponsePromise = sharedPage.waitForResponse(
      (resp) => resp.url().includes('/api/auth/login') && resp.request().method() === 'POST'
    );
    await loginPage.login(LOGIN_EMAIL, LOGIN_PASSWORD);
    const loginResponse = await loginResponsePromise;
    const loginBody = await loginResponse.json();
    authToken = loginBody.token;

    // Resolve first active patient for task assignment
    const patientsRes = await fetch(
      `${API_BASE}/patients?status=ACTIVE&page=0&size=1&sortBy=createdAt&sortDir=asc`,
      { headers: authHeaders() }
    );
    const patientsData = await patientsRes.json();
    const patientList = patientsData.content || patientsData;
    patient = Array.isArray(patientList) ? patientList[0] : null;
    expect(patient).toBeTruthy();

    // Resolve first provider for task assignment (dropdown uses provider IDs)
    const providersRes = await fetch(
      `${API_BASE}/lookup/providers`,
      { headers: authHeaders() }
    );
    const providers = await providersRes.json();
    expect(providers.length).toBeGreaterThan(0);
    assigneeProviderId = providers[0].id;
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

  test('Step 1: CREATE task', async () => {
    await tasksPage.navigateToTasks();
    await tasksPage.clickNewTask();

    await tasksPage.fillTaskForm({
      title: taskTitle,
      description: taskDescription,
      taskType: 'ADMINISTRATIVE',
      category: 'FOLLOW_UP',
      priority: 'HIGH',
      dueDate,
      assignedTo: assigneeProviderId,
      notes: 'Automated test notes',
    });

    // Search and select patient
    await tasksPage.searchAndSelectPatient(
      patient.lastName.substring(0, 3),
      `${patient.firstName} ${patient.lastName}`,
      patient.mrn
    );

    const response = await tasksPage.submitTask();
    expect(response.status()).toBe(201);
    const body = await response.json();
    createdTaskId = body.id;
    expect(body.title).toBe(taskTitle);
    expect(body.priority).toBe('HIGH');
    expect(body.status).toBe('PENDING');
    expect(body.taskType).toBe('ADMINISTRATIVE');
    expect(body.category).toBe('FOLLOW_UP');
  });

  test('Step 2: VERIFY task in "Assigned by Me" tab', async () => {
    await tasksPage.clickAssignedByMe();
    const heading = sharedPage.getByRole('heading', { name: taskTitle });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    await expect(heading).toBeVisible();
    await expect(sharedPage.getByText('HIGH').first()).toBeVisible();
    await expect(sharedPage.getByText('PENDING').first()).toBeVisible();
  });

  test('Step 3: SEARCH and EXPAND task', async () => {
    await tasksPage.searchTask(taskTitle.substring(0, 10));
    const heading = sharedPage.getByRole('heading', { name: taskTitle });
    await heading.waitFor({ state: 'visible', timeout: 10000 });
    // Expand the task card
    await tasksPage.expandTask(taskTitle);
    await tasksPage.startButton.waitFor({ state: 'visible', timeout: 10000 });
  });

  test('Step 4: START task (PENDING → IN_PROGRESS)', async () => {
    const response = await tasksPage.startTask();
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('IN_PROGRESS');
    expect(body.id).toBe(createdTaskId);
  });

  test('Step 5: COMPLETE task (IN_PROGRESS → COMPLETED)', async () => {
    await tasksPage.completeButton.waitFor({ state: 'visible', timeout: 10000 });
    const response = await tasksPage.completeTask();
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('COMPLETED');
    expect(body.id).toBe(createdTaskId);
  });

  test('Step 6: VERIFY task completed via API', async ({ request }) => {
    const taskResponse = await request.get(
      `${API_BASE}/tasks/${createdTaskId}`,
      { headers: authHeaders() }
    );
    expect(taskResponse.status()).toBe(200);
    const task = await taskResponse.json();
    expect(task.title).toBe(taskTitle);
    expect(task.status).toBe('COMPLETED');
    expect(task.priority).toBe('HIGH');
  });
});
