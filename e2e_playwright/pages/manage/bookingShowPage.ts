import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingShowPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('View a booking')
    return new BookingShowPage(page)
  }

  async shouldShowCrn(crn: string) {
    await expect(this.page.locator('main')).toContainText(crn)
  }
}
