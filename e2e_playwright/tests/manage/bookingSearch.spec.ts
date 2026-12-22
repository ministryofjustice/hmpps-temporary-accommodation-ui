import { test } from '../../test'
import { signIn } from '../../steps/signIn'
import { DateFormats } from '../../../server/utils/dateUtils'
import {
  confirmProvisionalBooking,
  createBedspaceForExistingProperty,
  createBookingForExistingBedspace,
  markBookingAsActive,
  markBookingAsDeparted,
  viewBookingInSearchResults,
  visitBookingSearch,
} from '../../steps/manage'
import { getBedspace, propertyId } from '../../utils/manage'

const getBookingId = (page: { url: () => string }) => {
  const [, , , bookingId] = page.url().match(/\/properties\/([^/]+)\/bedspaces\/([^/]+)\/bookings\/([^/?]+)/)
  return bookingId
}

test('Finding a booking at each status via booking search', async ({ page, assessor }) => {
  await signIn(page, assessor)
  const newBedspaceId = await createBedspaceForExistingProperty(page, propertyId, getBedspace())
  const booking = await createBookingForExistingBedspace(page, propertyId, newBedspaceId, {
    arrivalDate: DateFormats.dateObjToIsoDate(new Date()),
  })
  const bookingId = getBookingId(page)

  await viewBookingInSearchResults(page, propertyId, newBedspaceId, bookingId, booking, 'provisional')
  await confirmProvisionalBooking(page)

  await viewBookingInSearchResults(page, propertyId, newBedspaceId, bookingId, booking, 'confirmed')
  await markBookingAsActive(page)

  await viewBookingInSearchResults(page, propertyId, newBedspaceId, bookingId, booking, 'active')
  await markBookingAsDeparted(page)

  await viewBookingInSearchResults(page, propertyId, newBedspaceId, bookingId, booking, 'departed')
})

test('Searching for a booking by CRN', async ({ page, assessor }) => {
  await signIn(page, assessor)
  const newBedspaceId = await createBedspaceForExistingProperty(page, propertyId, getBedspace())
  const booking = await createBookingForExistingBedspace(page, propertyId, newBedspaceId)
  const nonExistentCrn = 'N000000'

  const bookingSearchPage = await visitBookingSearch(page)

  await bookingSearchPage.searchByCrnOrName(nonExistentCrn, 'provisional')
  await bookingSearchPage.checkNoResultsByCrn('provisional', nonExistentCrn)

  await bookingSearchPage.clickOtherBookingStatusLink('departed')
  await bookingSearchPage.checkNoResultsByCrn('departed', nonExistentCrn)

  await bookingSearchPage.clickOtherBookingStatusLink('provisional')
  await bookingSearchPage.searchByCrnOrName(booking.crn, 'provisional')
  await bookingSearchPage.checkCrnOrNameSearchValue(booking.crn, 'provisional')
  await bookingSearchPage.checkResultContainsCrn(booking.crn)
})
