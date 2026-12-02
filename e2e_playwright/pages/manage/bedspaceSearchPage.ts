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

  async shouldShowBedspaceResult(bedspaceReference: string) {
    await expect(this.page.getByRole('link', { name: `Bedspace reference: ${bedspaceReference}` })).toBeVisible()
  }
}
