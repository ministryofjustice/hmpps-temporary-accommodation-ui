import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingNewPage extends BasePage {
  static async goto(page: Page, premisesId: string, bedspaceId: string) {
    await page.goto(`/properties/${premisesId}/bedspaces/${bedspaceId}/bookings/new`)
  }

  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Book bedspace')
    return new BookingNewPage(page)
  }

  async getCrn(): Promise<string> {
    return this.page.getByLabel("What is the person's CRN").inputValue()
  }

  async enterCrn(crn: string) {
    await this.page.getByLabel("What is the person's CRN").fill(crn)
  }

  async getStartDate(): Promise<{ day: string; month: string; year: string }> {
    const dateGroup = this.page.getByRole('group', { name: 'What is the start date?' })
    return {
      day: await dateGroup.getByLabel('Day').inputValue(),
      month: await dateGroup.getByLabel('Month').inputValue(),
      year: await dateGroup.getByLabel('Year').inputValue(),
    }
  }

  async enterStartDate(date: Date) {
    const dateGroup = this.page.getByRole('group', { name: 'What is the start date?' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  async enterEndDate(date: Date) {
    const dateGroup = this.page.getByRole('group', { name: 'What is the end date?' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }
}
