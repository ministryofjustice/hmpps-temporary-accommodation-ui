import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class AssessmentSummaryPage extends BasePage {
  static async initialise(page: Page, personName: string) {
    await expect(page.locator('h1')).toContainText(personName)
    return new AssessmentSummaryPage(page)
  }

  async getAssessmentId(): Promise<string> {
    const { pathname } = new URL(this.page.url())
    const [, , id] = pathname.split('/')
    return id
  }

  async shouldShowStatus(status: string) {
    await expect(this.page.locator('.moj-identity-bar__title .govuk-tag')).toContainText(status)
  }

  async clickAction(action: string) {
    await this.page.getByRole('button', { name: 'Update referral status' }).click()
    await this.page.getByRole('button', { name: action, exact: true }).click()
  }

  async shouldShowBanner(copy: string) {
    await expect(this.page.locator('.govuk-notification-banner')).toContainText(copy)
  }

  async shouldShowNote(title: string, content: Array<string>) {
    const note = this.page.locator('.moj-timeline__item').filter({ hasText: title }).first()
    await expect(note).toBeVisible()

    await Promise.all(
      content.map(async text => {
        await expect(note.locator('.moj-timeline__description')).toContainText(text)
      }),
    )
  }
}
