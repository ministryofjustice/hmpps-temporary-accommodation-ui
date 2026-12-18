import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingTurnaroundPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Change turnaround time')
    return new BookingTurnaroundPage(page)
  }

  async getWorkingDays(): Promise<string> {
    return this.page.getByLabel('What is the new turnaround time?').inputValue()
  }

  async enterWorkingDays(workingDays: number) {
    await this.page.getByLabel('What is the new turnaround time?').fill(workingDays.toString())
  }
}
