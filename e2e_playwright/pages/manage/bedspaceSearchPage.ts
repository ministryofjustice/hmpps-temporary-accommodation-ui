import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BedspaceSearchPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Search for available bedspaces')
    return new BedspaceSearchPage(page)
  }

  static async goto(page: Page) {
    await page.goto('/find-a-bedspace')
  }

  async selectProbationDeliveryUnit(pduName: string) {
    await this.page.getByLabel(pduName, { exact: true }).check()
  }

  async enterAvailableFromDate(date: Date) {
    const dateGroup = this.page.getByRole('group', { name: 'Available from' })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  async shouldShowBedspaceResult(premisesId: string, bedspaceReference: string) {
    const resultLink = this.page
      .locator(`.result-card a[href*="/properties/${premisesId}/bedspaces/"]`)
      .filter({ hasText: `Bedspace reference: ${bedspaceReference}` })
    await expect(resultLink).toBeVisible({ timeout: 15000 })
  }

  async clickBedspaceResult(bedspaceReference: string) {
    await this.page.getByRole('link', { name: `Bedspace reference: ${bedspaceReference}` }).click()
  }

  async getFirstResultReference(): Promise<string> {
    const heading = await this.page.locator('.result-card').first().locator('h2').textContent()
    return heading.replace('PDU:', '').split('Bedspace reference:').pop().trim()
  }

  async clickFirstResult() {
    await this.page.locator('.result-card').first().locator('h2 a').click()
  }
}
