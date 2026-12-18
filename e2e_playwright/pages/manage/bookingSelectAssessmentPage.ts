import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingSelectAssessmentPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText(
      /Confirm which referral this booking is for|Book without linking a referral/,
    )
    return new BookingSelectAssessmentPage(page)
  }

  async selectAssessment(assessmentId: string) {
    await this.page.locator(`input[name="assessmentId"][value="${assessmentId}"]`).check()
  }

  async continueWithoutLinkingReferral() {
    const heading = await this.page.locator('h1').textContent()

    if (heading.trim() === 'Confirm which referral this booking is for') {
      await this.page.getByLabel('Book this bedspace without linking a referral').check()
    }
  }
}
