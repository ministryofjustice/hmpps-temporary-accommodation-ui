import { test } from '../../test'
import { signIn } from '../../steps/signIn'
import { fillInApplication, seeConfirmation, startApplication, viewSubmittedApplication } from '../../steps/apply'
import { buildApplicationData, person } from '../../utils/apply'
import { personName } from '../../../server/utils/personUtils'

test.use({ storageState: { cookies: [], origins: [] } })

test('Creating an application', async ({ page, referrer }) => {
  test.setTimeout(4 * 60 * 1000)

  const fullName = personName(person)

  await signIn(page, referrer)

  const applicationId = await startApplication(page, person.crn, fullName)

  const applicationData = buildApplicationData()
  await fillInApplication(page, applicationData)

  await seeConfirmation(page)

  await viewSubmittedApplication(page, { applicationId, crn: person.crn, personName: fullName })
})
