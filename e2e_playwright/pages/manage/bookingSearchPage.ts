import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export type BookingSearchStatus = 'provisional' | 'confirmed' | 'active' | 'departed'

const statusHeading: Record<BookingSearchStatus, string> = {
  provisional: 'Provisional bookings',
  confirmed: 'Confirmed bookings',
  active: 'Active bookings',
  departed: 'Departed bookings',
}

export class BookingSearchPage extends BasePage {
  static async initialise(page: Page, status: BookingSearchStatus = 'provisional') {
    await expect(page.locator('h1')).toContainText(statusHeading[status])
    return new BookingSearchPage(page)
  }

  async checkBookingStatus(status: BookingSearchStatus) {
    await expect(this.page.locator('h1')).toContainText(statusHeading[status])
    await expect(this.page.locator('.moj-sub-navigation a[aria-current="page"]')).toContainText(statusHeading[status])
  }

  async clickOtherBookingStatusLink(status: BookingSearchStatus) {
    await this.page.locator('.moj-sub-navigation').getByRole('link', { name: statusHeading[status] }).click()
  }

  async searchByCrnOrName(crnOrName: string, status: BookingSearchStatus) {
    await this.page.getByLabel(`Search ${status} bookings with the person’s name or CRN`).fill(crnOrName)
    await this.clickSubmit('Search')
  }

  async checkCrnOrNameSearchValue(value: string, status: BookingSearchStatus) {
    await expect(this.page.getByLabel(`Search ${status} bookings with the person’s name or CRN`)).toHaveValue(value)
  }

  async checkNoResultsByCrn(status: BookingSearchStatus, crn: string) {
    await expect(this.page.locator('main')).toContainText(`There are no results for ‘${crn}’ in ${status} bookings.`)
  }

  async checkResultContainsCrn(crn: string) {
    await expect(this.page.locator('main table tbody')).toContainText(crn)
  }
}
