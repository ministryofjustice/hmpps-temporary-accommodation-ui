import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class ChangeArrivalDatePage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Change arrival')
    return new ChangeArrivalDatePage(page)
  }

  async updateArrivalDate(month: number) {
    const date = new Date()
    const dateGroup = this.page.getByRole('group', { name: 'What is the new arrival date?' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill(month.toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  async clickSubmit() {
    await super.clickSubmit()
  }

  async submitAndExpectError() {
    await this.clickSubmit()
    await expect(this.page.locator('main')).toContainText('The arrival date must be today or in the past')
  }
}
