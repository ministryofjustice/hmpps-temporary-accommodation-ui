import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class ApplicationsIndexPage extends BasePage {
  static async goto(page: Page) {
    await page.goto('/referrals')
    return ApplicationsIndexPage.initialise(page)
  }

  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('CAS3 referrals')
    return new ApplicationsIndexPage(page)
  }

  async clickStartNow() {
    await this.page.getByRole('button', { name: 'Start now' }).click()
  }
}

export class StartPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Make a referral for CAS3')
    return new StartPage(page)
  }

  async clickStartNow() {
    await this.page.getByRole('button', { name: 'Start now' }).click()
  }
}

export class EnterCrnPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText("Enter the person's CRN")
    return new EnterCrnPage(page)
  }

  async enterCrn(crn: string) {
    await this.page.locator('#crn').fill(crn)
  }

  async clickSubmit() {
    await this.page.getByRole('button', { name: 'Save and continue' }).click()
  }
}

export class ConfirmDetailsPage extends BasePage {
  static async initialise(page: Page, personName: string) {
    await expect(page.locator('h1')).toContainText(`Confirm ${personName}'s details`)
    return new ConfirmDetailsPage(page)
  }

  async clickSubmit() {
    await this.page.getByRole('button', { name: 'Save and continue' }).click()
  }
}

export class SubmissionConfirmationPage extends BasePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Referral complete')
    return new SubmissionConfirmationPage(page)
  }

  async clickBackToDashboard() {
    await this.page.getByRole('button', { name: 'Back to dashboard' }).click()
  }
}
