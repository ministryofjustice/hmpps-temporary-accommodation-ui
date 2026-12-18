import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class MarkBookingAsConfirmedPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Mark booking as confirmed')
    return new MarkBookingAsConfirmedPage(page)
  }

  async submitAndExpectSuccess() {
    await this.clickSubmit('Submit')
  }
}
