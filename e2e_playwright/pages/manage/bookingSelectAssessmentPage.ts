import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingSelectAssessmentPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Confirm which referral this booking is for')
    return new BookingSelectAssessmentPage(page)
  }

  async selectAssessment(assessmentId: string) {
    await this.page.locator(`input[name="assessmentId"][value="${assessmentId}"]`).check()
  }
}
