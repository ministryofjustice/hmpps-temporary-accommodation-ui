import fs from 'fs'
import path from 'path'
import { test as base } from '@playwright/test'
import { TestOptions, WorkerOptions } from '@temporary-accommodation-ui/e2e'
import { cleanupTrackedTestData } from './steps/manage'
import { signIn } from './steps/signIn'
import { workerAuthFile } from './utils/auth'

export const test = base.extend<TestOptions, WorkerOptions>({
  assessor: [
    {
      username: process.env.ASSESSOR_USERNAME as string,
      password: process.env.ASSESSOR_PASSWORD as string,
      probationRegion: {
        // Probation region for user temporary-accommodation-training-1
        id: 'ca979718-b15d-4318-9944-69aaff281cad',
        name: 'East of England',
      },
    },
    { option: true, scope: 'worker' },
  ],
  referrer: [
    {
      username: process.env.REFERRER_USERNAME as string,
      password: process.env.REFERRER_PASSWORD as string,
    },
    { option: true },
  ],
  workerStorageState: [
    async ({ browser, assessor }, use, workerInfo) => {
      const fileName = workerAuthFile(workerInfo.project.name, workerInfo.parallelIndex)
      if (!fs.existsSync(fileName)) {
        fs.mkdirSync(path.dirname(fileName), { recursive: true })
        const page = await browser.newPage({ baseURL: workerInfo.project.use.baseURL })
        await signIn(page, assessor)
        await page.waitForURL(url => !url.pathname.includes('/sign-in'))
        await page.context().storageState({ path: fileName })
        await page.close()
      }
      await use(fileName)
    },
    { scope: 'worker' },
  ],
  storageState: async ({ workerStorageState }, use) => {
    await use(workerStorageState)
  },
  cleanupCreatedBedspaces: [
    async ({ page }, use) => {
      await use()
      await cleanupTrackedTestData(page)
    },
    { auto: true },
  ],
})
