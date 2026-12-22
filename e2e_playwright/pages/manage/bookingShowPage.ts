import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class BookingShowPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('View a booking')
    return new BookingShowPage(page)
  }

  static async goto(page: Page, premisesId: string, bedspaceId: string, bookingId: string) {
    await page.goto(`/properties/${premisesId}/bedspaces/${bedspaceId}/bookings/${bookingId}`)
  }

  async shouldShowCrn(crn: string) {
    await expect(this.page.locator('main')).toContainText(crn)
  }

  async shouldShowBanner(message: string) {
    const isBannerMessageDisplayed = await this.isBannerMessageDisplayed(message)
    expect(isBannerMessageDisplayed).toBe(true)
  }

  async clickChangeTurnaroundButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Change turnaround time').click()
  }

  async clickCancelBookingButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Cancel booking').click()
  }

  async clickConfirmBookingButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Mark as confirmed').click()
  }

  async clickMarkAsActiveButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Mark as active').click()
  }

  async clickMarkAsDepartedButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Mark as departed').click()
  }

  async clickExtendOrShortenBookingButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Extend or shorten booking').click()
  }

  async clickChangeArrivalDateButton() {
    await this.page.getByRole('button').getByText('Actions').click()
    await this.page.getByText('Change arrival date').click()
  }
}
