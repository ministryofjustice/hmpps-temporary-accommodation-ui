import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class MarkBookingAsDepartedPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Mark booking as departed')
    return new MarkBookingAsDepartedPage(page)
  }

  async addDepartureDate(date: Date = new Date()) {
    const dateGroup = this.page.getByRole('group', { name: 'What was the departure date?' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  async clearDepartureDate() {
    const dateGroup = this.page.getByRole('group', { name: 'What was the departure date?' })
    await dateGroup.getByLabel('Day').fill('')
    await dateGroup.getByLabel('Month').fill('')
    await dateGroup.getByLabel('Year').fill('')
  }

  async selectDepartureReason() {
    await this.selectOptionAtRandom('What was the departure reason?', 'Select a departure reason')
  }

  async selectMoveOnCategory() {
    await this.selectOptionAtRandom('What was the move on category?', 'Select a move on category')
  }

  async submitAndExpectSuccess() {
    await this.clickSubmit('Submit')
  }
}
