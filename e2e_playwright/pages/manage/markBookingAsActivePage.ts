import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class MarkBookingAsActivePage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Mark booking as active')
    return new MarkBookingAsActivePage(page)
  }

  async submitAndExpectSuccess() {
    await this.clickSubmit('Submit')
  }
}
