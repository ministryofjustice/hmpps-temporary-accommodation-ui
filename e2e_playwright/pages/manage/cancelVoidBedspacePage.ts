import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class CancelVoidBedspacePage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Cancel void booking')
    return new CancelVoidBedspacePage(page)
  }

  async enterCancellationNotes(notes: string) {
    await this.page.getByLabel('Notes').fill(notes)
  }
}
