import { fakerEN_GB as faker } from '@faker-js/faker'
import { test } from '../../test'
import { bedspaceId, propertyId } from '../../utils/manage'
import { signIn } from '../../steps/signIn'
import { createBookingForExistingBedspace, editBookingTurnaround } from '../../steps/manage'

test("Editing a booking's turnaround time", async ({ page, assessor }) => {
  await signIn(page, assessor)
  await createBookingForExistingBedspace(page, propertyId, bedspaceId)
  await editBookingTurnaround(page, faker.number.int({ min: 0, max: 10 }))
})
