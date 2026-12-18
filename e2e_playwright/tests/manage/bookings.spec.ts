import { fakerEN_GB as faker } from '@faker-js/faker'
import { test } from '../../test'
import { getBedspace, getProperty } from '../../utils/manage'
import { signIn } from '../../steps/signIn'
import { DateFormats } from '../../../server/utils/dateUtils'
import {
  createProperty,
  createBedspaceForExistingProperty,
  createBookingForExistingBedspace,
  editBookingTurnaround,
  cancelBookingWithStatus,
  visitListPropertiesPage,
  confirmProvisionalBooking,
  markBookingAsActive,
  extendOrShortenBooking,
  markBookingAsDeparted,
  changeArrivalDate,
  extendDeparture,
} from '../../steps/manage'

test('Creating a booking, and cancel whilst provisional', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId)
  await cancelBookingWithStatus(page, 'Provisional')
})

test('Creating a booking, and cancel whilst confirmed', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId)
  await confirmProvisionalBooking(page)
  await cancelBookingWithStatus(page, 'Confirmed')
})

test('Creating a booking, confirming, marking as arrived, extending, and marking as departed', async ({
  page,
  assessor,
}) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  await confirmProvisionalBooking(page)
  await markBookingAsActive(page)
  await extendOrShortenBooking(page)
  await markBookingAsDeparted(page)
})

test('Creating a booking, confirming, marking as arrived, change arrival, change arrival error', async ({
  page,
  assessor,
}) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  await confirmProvisionalBooking(page)
  await markBookingAsActive(page)
  await changeArrivalDate(page)
})

test('Creating a booking, confirming, marking as arrived, and reporting an overstay', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  await confirmProvisionalBooking(page)
  await markBookingAsActive(page)
  await extendDeparture(page)
})

test("Editing a booking's turnaround time", async ({ page, assessor }) => {
  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  const premisesId = await createProperty(page, getProperty())
  const newBedspaceId = await createBedspaceForExistingProperty(page, premisesId, getBedspace())
  await createBookingForExistingBedspace(page, premisesId, newBedspaceId)
  await editBookingTurnaround(page, faker.number.int({ min: 0, max: 10 }))
})
