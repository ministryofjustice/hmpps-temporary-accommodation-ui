import { expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class ApplyFormPage extends BasePage {
  async expectNoValidationErrors() {
    await expect(this.page.locator('.govuk-error-summary')).toHaveCount(0)
  }

  async checkRadio(name: string, value: string) {
    await this.page.locator(`input[name="${name}"][value="${value}"]`).check()
  }

  async checkYesNoWithDetail(name: string, data: Record<string, string>) {
    await this.checkRadio(name, data[name])

    if (data[name] === 'yes') {
      await this.fillField(`${name}Detail`, data[`${name}Detail`])
    }
  }

  async fillField(id: string, value: string) {
    await this.page.locator(`#${id}`).fill(value)
  }

  async fillFieldByLabel(label: string, value: string) {
    await this.page.getByLabel(label).fill(value)
  }

  async checkCheckbox(name: string, value: string) {
    await this.page.locator(`input[name="${name}[]"][value="${value}"]`).check()
  }

  async checkCheckboxesWithDetails(name: string, values: Array<string>, data: Record<string, unknown>) {
    for (const value of values) {
      // eslint-disable-next-line no-await-in-loop
      await this.checkCheckbox(name, value)
      // eslint-disable-next-line no-await-in-loop
      await this.fillField(`${value}Detail`, data[`${value}Detail`] as string)
    }
  }

  async fillDate(prefix: string, date: { day: string; month: string; year: string }) {
    await this.page.locator(`#${prefix}-day`).fill(date.day)
    await this.page.locator(`#${prefix}-month`).fill(date.month)
    await this.page.locator(`#${prefix}-year`).fill(date.year)
  }

  async selectOption(id: string, value: string) {
    await this.page.locator(`#${id}`).selectOption({ label: value })
  }

  async selectAutocompleteOptionByLabel(label: string, optionText: string) {
    await this.page.getByLabel(label).fill(optionText.slice(0, 3))
    await this.page.getByRole('option', { name: optionText, exact: true }).click()
  }

  async clickSubmitButton(text: string | RegExp = /^(Save and continue|Next)$/) {
    await this.page.getByRole('button', { name: text }).click({ timeout: 10_000 })
    await this.expectNoValidationErrors()
  }
}
