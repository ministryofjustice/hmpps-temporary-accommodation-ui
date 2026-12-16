import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class ApplicationFullPage extends BasePage {
  static async initialise(page: Page, personName: string) {
    await expect(page.locator('h1')).toContainText(personName)
    return new ApplicationFullPage(page)
  }

  async expectToContain(text: string) {
    await expect(this.page.locator('body')).toContainText(text)
  }
}
