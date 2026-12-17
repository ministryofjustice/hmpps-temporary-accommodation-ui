import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class CancelBookingPage extends BasePage {
  static async initialise(page: Page, bedspaceUnarchiveDate: string) {
    await expect(page.locator('h1')).toContainText(
      `Cancel booking`,
    )
    return new CancelBookingPage(page)
  }

   async enterCancellationDate(date: Date) {
    const dateGroup = this.page.getByRole('group', { name: 'When was this booking cancelled?' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  async selectCancellationReason() {
    await this.selectOptionAtRandom('What was the reason for cancellation?')
  }

  async clickSubmit(): Promise<void> {
    await this.page.getByRole('button', { name: 'Submit' }).click()
  }

  async assertBookingStatus(status: string): Promise<void> {
    await expect(this.page.locator('main')).toContainText(status)
  }

  async assertBookingCancellation() {
    await expect(this.page.locator('main')).toContainText('Booking cancelled')
  }
}
