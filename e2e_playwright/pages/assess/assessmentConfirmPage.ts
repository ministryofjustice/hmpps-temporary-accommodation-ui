import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class AssessmentConfirmPage extends BasePage {
  static async initialise(page: Page, title: string) {
    await expect(page.locator('h1')).toContainText(title)
    return new AssessmentConfirmPage(page)
  }
}
