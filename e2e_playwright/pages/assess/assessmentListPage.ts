import { Page, expect } from '@playwright/test'
import { BasePage } from '../basePage'

export type AssessmentListStatus = 'unallocated' | 'in_review' | 'ready_to_place' | 'archived'

const pathByStatus: Record<AssessmentListStatus, string> = {
  unallocated: '/review-and-assess/unallocated',
  in_review: '/review-and-assess/in-review',
  ready_to_place: '/review-and-assess/ready-to-place',
  archived: '/review-and-assess/archive',
}

const titleByStatus: Record<AssessmentListStatus, string> = {
  unallocated: 'Unallocated referrals',
  in_review: 'In review referrals',
  ready_to_place: 'Ready to place referrals',
  archived: 'Archived referrals',
}

export class AssessmentListPage extends BasePage {
  static async goto(page: Page, status: AssessmentListStatus) {
    await page.goto(pathByStatus[status])
  }

  static async initialise(page: Page, status: AssessmentListStatus) {
    await expect(page.locator('h1')).toContainText(titleByStatus[status])
    return new AssessmentListPage(page)
  }

  async searchByCrnOrName(crnOrName: string) {
    await this.page.locator('#crnOrName').fill(crnOrName)
    await this.clickSubmit('Search')
  }

  async hasResults(): Promise<boolean> {
    return (await this.page.locator('main table').count()) > 0
  }

  async clickFirstResult() {
    await this.page.locator('main table tbody tr').first().locator('a').first().click()
  }
}
