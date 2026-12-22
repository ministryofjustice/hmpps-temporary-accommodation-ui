import { test } from '../../test'
import {
  cancelBookingWithStatusAndError,
  extendOrShortenBookingWithError,
  markBookingAsActiveWithWError,
  markBookingAsDepartedWithError,
  createProperty,
  createBedspaceForExistingProperty,
  createBookingForExistingBedspace,
  visitListPropertiesPage,
  confirmProvisionalBooking,
  createBookingForExistingBedspaceWithError,
  attemptCreateConflictingBooking,
  markBookingAsActive,
} from '../../steps/manage'
import { getBedspace, getProperty } from '../../utils/manage'
import { signIn } from '../../steps/signIn'
import { DateFormats } from '../../../server/utils/dateUtils'

test('Showing booking creation error', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspaceWithError(page, premisesId, newBedspaceId)
})

test('Showing booking creation conflict errors', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  const booking = await createBookingForExistingBedspace(page, premisesId, newBedspaceId)
  await attemptCreateConflictingBooking(page, premisesId, newBedspaceId, booking)
})

test('Showing booking cancellation errors', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId)
  await cancelBookingWithStatusAndError(page, 'Provisional')
})

test('Showing booking arrival errors', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  await confirmProvisionalBooking(page)
  await markBookingAsActiveWithWError(page)
})

test('Showing booking extension errors', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  await confirmProvisionalBooking(page)
  await markBookingAsActive(page)
  await extendOrShortenBookingWithError(page)
})

test('Showing booking departure errors', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  await confirmProvisionalBooking(page)
  await markBookingAsActive(page)
  await markBookingAsDepartedWithError(page)
})
