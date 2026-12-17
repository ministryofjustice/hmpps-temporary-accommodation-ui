import { Page, expect } from '@playwright/test'
import { VoidBedspace } from '@temporary-accommodation-ui/e2e'
import { BasePage } from '../basePage'
import { DateFormats } from '../../../server/utils/dateUtils'

const costCentreLabels: Record<string, string> = {
  HMPPS: 'HMPPS',
  SUPPLIER: 'Supplier',
}

export class ViewVoidBedspacePage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Void booking')
    return new ViewVoidBedspacePage(page)
  }

  async shouldShowVoidDetails(voidBedspace: VoidBedspace, status: string = 'Active', checkCostCentre = true) {
    await expect(this.getRowTextByLabel('Status')).toContainText(status)
    await expect(this.getRowTextByLabel('Start date')).toContainText(
      DateFormats.dateObjtoUIDate(voidBedspace.startDate),
    )
    await expect(this.getRowTextByLabel('End date')).toContainText(DateFormats.dateObjtoUIDate(voidBedspace.endDate))
    if (checkCostCentre) {
      await expect(this.getRowTextByLabel('Cost Centre')).toContainText(costCentreLabels[voidBedspace.costCentre])
    }
    await expect(this.getRowTextByLabel('Reason')).toContainText(voidBedspace.reason)
    if (status === 'Active') {
      await expect(this.getRowTextByLabel('Notes')).toContainText(voidBedspace.notes)
    }
  }

  async shouldShowNotes(notes: string) {
    await expect(this.getRowTextByLabel('Notes')).toContainText(notes)
  }

  async clickEditVoidLink() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Edit this void').click()
  }

  async clickCancelVoidLink() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Cancel this void').click()
  }
}
