import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class ApplicationListPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('CAS3 referrals')
    return new ApplicationListPage(page)
  }

  async clickSubmittedTab() {
    await this.page.getByRole('tab', { name: 'Submitted' }).click()
  }

  async expectSubmittedApplicationRow(applicationId: string, personName: string, crn: string) {
    const row = this.applicationRow(applicationId)
    await expect(row).toContainText(personName)
    await expect(row).toContainText(crn)
  }

  async clickSubmittedApplication(applicationId: string) {
    await this.applicationRow(applicationId).getByRole('link').click()
  }

  private applicationRow(applicationId: string) {
    return this.page
      .locator('#applications-submitted .govuk-table__row')
      .filter({ has: this.page.locator(`a[href*="${applicationId}"]`) })
  }
}
