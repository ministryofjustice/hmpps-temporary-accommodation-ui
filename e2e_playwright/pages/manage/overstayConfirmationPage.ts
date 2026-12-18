import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class OverStayConfirmationPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('nights over the limit')
    return new OverStayConfirmationPage(page)
  }

  async clickYes() {
    await this.page.getByLabel('Yes, authorised').check()
  }

  async clickNo() {
    await this.page.getByLabel('No, unauthorised').check()
  }

  async submitAndExpectSuccess() {
    await this.clickSubmit('Save and continue')
  }
}
