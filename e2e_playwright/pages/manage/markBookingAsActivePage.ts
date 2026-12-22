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

  async submitAndExpectError() {
    await this.clickSubmit('Submit')
    await expect(this.page.locator('.govuk-error-summary')).toBeVisible()
  }

  async clearArrivalDate() {
    const dateGroup = this.page.getByRole('group', { name: 'What was the arrival date?' })

    await dateGroup.getByLabel('Day').fill('')
    await dateGroup.getByLabel('Month').fill('')
    await dateGroup.getByLabel('Year').fill('')
  }

  async clearDepartureDate() {
    const dateGroup = this.page.getByRole('group', { name: 'What is the expected departure date?' })

    await dateGroup.getByLabel('Day').fill('')
    await dateGroup.getByLabel('Month').fill('')
    await dateGroup.getByLabel('Year').fill('')
  }
}
