import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingConfirmPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Confirm CRN')
    return new BookingConfirmPage(page)
  }

  async submitAndExpectSuccess() {
    await this.clickSubmit('Submit')
    await expect(this.page.locator('h1'), 'Booking submission was rejected').not.toContainText('Book bedspace')
  }
}
