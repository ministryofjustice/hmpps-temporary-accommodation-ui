import { test as setup } from './test'
import { signIn } from './steps/signIn'
import { authFile } from './utils/auth'

setup('Authenticate as assessor', async ({ page, assessor }, testInfo) => {
  await signIn(page, assessor)
  await page.waitForURL(url => !url.pathname.includes('/sign-in'))

  const environment = testInfo.project.name.replace(/^setup-/, '')
  await page.context().storageState({ path: authFile(environment) })
})
