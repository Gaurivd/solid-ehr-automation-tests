const { BasePage } = require('../BasePage');

/**
 * TasksPage — Page object for the Tasks management page.
 *
 * Selectors captured from Playwright codegen recording on 2026-03-16.
 *
 * API endpoints:
 *   CREATE: POST   /api/tasks (201)
 *   LIST:   GET    /api/tasks (200)
 *   START:  PATCH  /api/tasks/:id/status?status=IN_PROGRESS (200)
 *   DONE:   PATCH  /api/tasks/:id/status?status=COMPLETED (200)
 */
class TasksPage extends BasePage {
  constructor(page) {
    super(page);

    // ── Navigation ──
    this.tasksLink = page.getByRole('link', { name: 'Tasks' });
    this.newTaskButton = page.getByRole('button', { name: 'New Task' });

    // ── New Task Form Fields ──
    this.titleInput = page.getByRole('textbox', { name: 'Enter task title' });
    this.descriptionInput = page.getByRole('textbox', { name: 'Describe the task' });
    this.taskTypeSelect = page.getByRole('combobox').first();
    this.categorySelect = page.getByRole('combobox').nth(1);
    this.prioritySelect = page.getByRole('combobox').nth(2);
    this.dueDateInput = page.locator('input[type="date"]');
    this.assignedToSelect = page.getByRole('combobox').nth(3);
    this.patientSearchInput = page.getByRole('textbox', { name: 'Search by name or MRN...' });
    this.notesInput = page.getByRole('textbox', { name: 'Additional notes' });
    this.createTaskButton = page.getByRole('button', { name: 'Create Task' });

    // ── Task List ──
    this.assignedByMeTab = page.getByRole('button', { name: 'Assigned by Me' });
    this.searchInput = page.getByRole('textbox', { name: 'Search tasks by title or' });

    // ── Task Actions ──
    this.startButton = page.getByRole('button', { name: 'Start' });
    this.completeButton = page.getByRole('button', { name: 'Complete', exact: true });
  }

  /**
   * Navigate to the Tasks page.
   */
  async navigateToTasks() {
    await this.click(this.tasksLink);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Open the New Task form.
   */
  async clickNewTask() {
    await this.click(this.newTaskButton);
  }

  /**
   * Fill the New Task form.
   * @param {object} data - { title, description, taskType, category, priority, dueDate, assignedTo, notes }
   */
  async fillTaskForm(data) {
    await this.fill(this.titleInput, data.title);
    await this.fill(this.descriptionInput, data.description);
    if (data.taskType) await this.taskTypeSelect.selectOption(data.taskType);
    if (data.category) await this.categorySelect.selectOption(data.category);
    if (data.priority) await this.prioritySelect.selectOption(data.priority);
    if (data.dueDate) await this.dueDateInput.fill(data.dueDate);
    if (data.assignedTo) await this.assignedToSelect.selectOption(String(data.assignedTo));
    if (data.notes) await this.fill(this.notesInput, data.notes);
  }

  /**
   * Search and select a patient for the task.
   * @param {string} searchText - partial name or MRN
   * @param {string} patientName - full "FirstName LastName" to match
   * @param {string} mrn - MRN string to match
   */
  async searchAndSelectPatient(searchText, patientName, mrn) {
    await this.fill(this.patientSearchInput, searchText);
    await this.page.waitForTimeout(600);
    const resultButton = this.page.getByRole('button', { name: new RegExp(`${patientName}.*MRN: ${mrn}`) });
    await resultButton.waitFor({ state: 'visible', timeout: 10000 });
    await resultButton.click();
  }

  /**
   * Submit the task form and wait for API response.
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async submitTask() {
    return this.clickAndWaitForApi(this.createTaskButton, '/api/tasks', 'POST');
  }

  /**
   * Click "Assigned by Me" tab.
   */
  async clickAssignedByMe() {
    await this.click(this.assignedByMeTab);
    await this.page.waitForTimeout(500);
  }

  /**
   * Search for a task by title.
   * @param {string} searchText
   */
  async searchTask(searchText) {
    await this.fill(this.searchInput, searchText);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(500);
  }

  /**
   * Click on a task card to expand it (by clicking the expand icon).
   * @param {string} taskTitle - title text to locate the task card
   */
  async expandTask(taskTitle) {
    // Click the expand/chevron icon near the task title
    const taskCard = this.page.locator('.flex.items-center.gap-2.shrink-0 > .w-4').first();
    await taskCard.click();
    await this.page.waitForTimeout(300);
  }

  /**
   * Start a task (PENDING → IN_PROGRESS).
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async startTask() {
    return this.clickAndWaitForApi(this.startButton, '/api/tasks', 'PATCH');
  }

  /**
   * Complete a task (IN_PROGRESS → COMPLETED).
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async completeTask() {
    return this.clickAndWaitForApi(this.completeButton, '/api/tasks', 'PATCH');
  }
}

module.exports = { TasksPage };
