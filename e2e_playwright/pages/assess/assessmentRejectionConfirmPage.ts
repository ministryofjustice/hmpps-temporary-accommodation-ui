import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class AssessmentRejectionConfirmPage extends BasePage {
  static async initialise(page: Page, personName: string) {
    await expect(page.locator('h1')).toContainText(`Reject ${personName}'s referral`)
    return new AssessmentRejectionConfirmPage(page)
  }

  async completeForm() {
    await this.page
      .getByLabel('Why are you rejecting this referral?')
      .selectOption({ label: 'Remanded in custody or detained' })

    await this.page
      .getByLabel('Add details about why the referral is being rejected')
      .fill('Details about the rejection reason')

    await this.page
      .getByRole('group', { name: 'Did the probation practitioner ask for it to be withdrawn?' })
      .getByLabel('Yes', { exact: true })
      .check()
  }
}
