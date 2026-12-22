import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class ExtendOrShortenBookingPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Extend or shorten booking')
    return new ExtendOrShortenBookingPage(page)
  }

  async updateDepartureDateByDate(date: Date) {
    const dateGroup = this.page.getByRole('group', { name: 'What is the new departure date?' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  async clearDepartureDate() {
    const dateGroup = this.page.getByRole('group', { name: 'What is the new departure date?' })
    await dateGroup.getByLabel('Day').fill('')
    await dateGroup.getByLabel('Month').fill('')
    await dateGroup.getByLabel('Year').fill('')
  }

  async submitAndExpectSuccess() {
    await this.clickSubmit('Submit')
  }
}
