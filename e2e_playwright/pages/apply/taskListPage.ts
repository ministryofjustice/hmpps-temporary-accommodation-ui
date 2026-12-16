import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export class TaskListPage extends BasePage {
  static async goto(page: Page, applicationId: string) {
    await page.goto(`/referrals/${applicationId}`)
    return TaskListPage.initialise(page)
  }

  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Make a referral for CAS3')
    return new TaskListPage(page)
  }

  async clickTask(task: string) {
    await this.page.locator(`[data-cy-task-name="${task}"]`).click()
  }

  async expectTaskStatus(task: string, status: string) {
    await expect(this.page.locator(`#${task}-status`)).toContainText(status)
  }

  async checkAndSubmitReferral() {
    await this.page.locator('input[value="submit"]').check()
    await this.page.getByRole('button', { name: 'Submit referral' }).click()
  }
}
