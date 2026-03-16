const { BasePage } = require('../BasePage');

/**
 * FormTemplatePage — Page object for the Form Template builder/editor.
 *
 * Selectors captured from Playwright codegen recording (forms-crud-raw.spec.js).
 *
 * The form builder allows creating sections with different field types:
 *   - Text Field (Aa), Text Area (¶), Date, Select
 *
 * API payload: { name, formType, templateJson, isActive }
 * formType values: 'INTAKE', 'CUSTOM'
 */
class FormTemplatePage extends BasePage {
  constructor(page) {
    super(page);

    // ── Form Header ──
    // Source: recording line 24 — page.getByRole('textbox', { name: 'e.g. Annual Physical Template' })
    this.nameInput = page.getByRole('textbox', { name: 'e.g. Annual Physical Template' });
    // Source: recording line 29 — page.getByRole('combobox').first()
    this.formTypeSelect = page.getByRole('combobox').first();

    // ── Section Builder ──
    // Source: recording line 35 — page.getByRole('button', { name: 'Add Section' }).nth(1)
    this.addSectionButton = page.getByRole('button', { name: 'Add Section' });

    // ── Field Type Buttons (inside a section) ──
    // Source: recording line 31 — page.getByRole('button', { name: 'Aa Text Field' })
    this.addTextFieldButton = page.getByRole('button', { name: 'Aa Text Field' });
    // Source: recording line 36 — page.getByRole('button', { name: '¶ Text Area' })
    this.addTextAreaButton = page.getByRole('button', { name: '¶ Text Area' });
    // Date and Select field buttons (from HAR — used in previous recording)
    this.addDateFieldButton = page.getByRole('button', { name: 'Date' });
    this.addSelectFieldButton = page.getByRole('button', { name: 'Select' });

    // ── Field Configuration ──
    // Source: recording line 32 — page.getByRole('textbox', { name: 'Enter field label...' })
    this.fieldLabelInput = page.getByRole('textbox', { name: 'Enter field label...' });
    // Source: recording line 34 — page.getByRole('button', { name: 'Full Width' })
    this.fullWidthButton = page.getByRole('button', { name: 'Full Width' });
    this.halfWidthButton = page.getByRole('button', { name: 'Half Width' });

    // ── Action Buttons ──
    // Source: recording line 42 — page.getByRole('button', { name: 'Preview' })
    this.previewButton = page.getByRole('button', { name: 'Preview' });
    // Source: recording line 43 — page.getByRole('button', { name: 'Save Template' })
    this.saveButton = page.getByRole('button', { name: 'Save Template' });
  }

  /**
   * Fill the form template header (name + type).
   * @param {object} data - { name, formType }
   */
  async fillHeader(data) {
    if (data.name !== undefined) {
      await this.fill(this.nameInput, data.name);
    }
    if (data.formType !== undefined) {
      await this.formTypeSelect.selectOption(data.formType);
    }
  }

  /**
   * Add a text field to the current section.
   * @param {string} label - Field label
   * @param {'full'|'half'} [width='full'] - Field width
   */
  async addTextField(label, width = 'full') {
    await this.click(this.addTextFieldButton);
    await this.fill(this.fieldLabelInput, label);
    if (width === 'full') {
      await this.click(this.fullWidthButton);
    }
  }

  /**
   * Add a text area field to the current section.
   * @param {string} label - Field label
   */
  async addTextArea(label) {
    await this.click(this.addTextAreaButton);
    await this.fill(this.fieldLabelInput, label);
  }

  /**
   * Add a new section to the form.
   * Uses nth(1) because the first "Add Section" may be the initial empty state.
   */
  async addSection() {
    // If there are multiple "Add Section" buttons, click the last one
    const count = await this.addSectionButton.count();
    await this.click(this.addSectionButton.nth(count - 1));
  }

  /**
   * Build a simple form with one section and one text field.
   * Use this for quick CREATE tests.
   * @param {object} data - { name, formType, fieldLabel }
   */
  async buildSimpleForm(data) {
    await this.fillHeader(data);
    // The first section may auto-appear or need a click on the empty state
    await this.addTextField(data.fieldLabel || 'Notes', 'full');
  }

  /**
   * Submit (save) the form template and wait for API response.
   * @param {'POST'|'PUT'} [method='POST'] - POST for create, PUT for update
   * @returns {Promise<import('@playwright/test').Response>}
   */
  async saveTemplate(method = 'POST') {
    return this.clickAndWaitForApi(this.saveButton, '/api/settings/form-templates', method);
  }
}

module.exports = { FormTemplatePage };
