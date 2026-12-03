import { Page, expect } from '@playwright/test'
import { ApplyFormPage } from './applyFormPage'

export class CheckYourAnswersPage extends ApplyFormPage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Check your answers')
    return new CheckYourAnswersPage(page)
  }

  async clickContinue() {
    await this.clickSubmitButton('Continue')
  }
}
