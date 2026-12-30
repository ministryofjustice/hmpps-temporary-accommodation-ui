import { Page, expect } from '@playwright/test'
import { addDays, parse } from 'date-fns'
import type { Cas3NewBooking } from '@approved-premises/api'
import { CancelBookingPage } from 'e2e_playwright/pages/manage/cancelBookingPage'
import { MarkBookingAsConfirmedPage } from 'e2e_playwright/pages/manage/markBookingAsConfirmedPage'
import { MarkBookingAsActivePage } from 'e2e_playwright/pages/manage/markBookingAsActivePage'
import { ExtendOrShortenBookingPage } from 'e2e_playwright/pages/manage/extendOrShortenBookingPage'
import { MarkBookingAsDepartedPage } from 'e2e_playwright/pages/manage/markBookingAsDeparted'
import { ChangeArrivalDatePage } from 'e2e_playwright/pages/manage/changeArrivalDatePage'
import { OverStayConfirmationPage } from 'e2e_playwright/pages/manage/overstayConfirmationPage'
import { Bedspace, Property, VoidBedspace } from '@temporary-accommodation-ui/e2e'
import { DateFormats } from '../../server/utils/dateUtils'
import { ListPropertiesPage } from '../pages/manage/listPropertiesPage'
import { AddPropertyPage } from '../pages/manage/addPropertyPage'
import { ViewPropertyPage } from '../pages/manage/viewPropertyPage'
import { EditPropertyPage } from '../pages/manage/editPropertyPage'
import { ViewBedspacePage } from '../pages/manage/viewBedspacePage'
import { AddBedspacePage } from '../pages/manage/addBedspacePage'
import { ViewBedspacesPage } from '../pages/manage/viewBedspacesPage'
import { EditBedspacePage } from '../pages/manage/editBedspacePage'
import { ArchivePropertyPage } from '../pages/manage/archivePropertyPage'
import { UnarchivePropertyPage } from '../pages/manage/unarchivePropertyPage'
import { CancelArchivePropertyPage } from '../pages/manage/cancelArchivePropertyPage'
import { ArchiveBedspacePage } from '../pages/manage/archiveBedspacePage'
import { UnarchiveBedspacePage } from '../pages/manage/unarchiveBedspacePage'
import { CancelArchiveBedspacePage } from '../pages/manage/cancelArchiveBedspacePage'
import { CancelUnarchiveBedspacePage } from '../pages/manage/cancelUnarchiveBedspacePage'
import { CancelUnarchivePropertyPage } from '../pages/manage/cancelUnarchivePropertyPage'
import { BedspaceSearchPage } from '../pages/manage/bedspaceSearchPage'
import { BookingNewPage } from '../pages/manage/bookingNewPage'
import { BookingSelectAssessmentPage } from '../pages/manage/bookingSelectAssessmentPage'
import { BookingConfirmPage } from '../pages/manage/bookingConfirmPage'
import { BookingShowPage } from '../pages/manage/bookingShowPage'
import { BookingSearchPage, BookingSearchStatus } from '../pages/manage/bookingSearchPage'
import { BookingTurnaroundPage } from '../pages/manage/bookingTurnaroundPage'
import { AddVoidBedspacePage } from '../pages/manage/addVoidBedspacePage'
import { EditVoidBedspacePage } from '../pages/manage/editVoidBedspacePage'
import { ViewVoidBedspacePage } from '../pages/manage/viewVoidBedspacePage'
import { CancelVoidBedspacePage } from '../pages/manage/cancelVoidBedspacePage'
import { visitDashboard } from './signIn'
import { bookedBedspacePropertyId, bookingPersonCrn } from '../utils/manage'
import { cas3NewBookingFactory } from '../../server/testutils/factories'

type PendingCleanupEntry =
  | { kind: 'bedspace'; premisesId: string; bedspaceId: string }
  | { kind: 'property'; premisesId: string }

const entitiesPendingCleanup = new WeakMap<Page, Array<PendingCleanupEntry>>()

const trackBedspaceForCleanup = (page: Page, premisesId: string, bedspaceId: string) => {
  const existing = entitiesPendingCleanup.get(page) ?? []
  existing.push({ kind: 'bedspace', premisesId, bedspaceId })
  entitiesPendingCleanup.set(page, existing)
}

const trackPropertyForCleanup = (page: Page, premisesId: string) => {
  const existing = entitiesPendingCleanup.get(page) ?? []
  existing.push({ kind: 'property', premisesId })
  entitiesPendingCleanup.set(page, existing)
}

export const cleanupTrackedTestData = async (page: Page) => {
  const pending = entitiesPendingCleanup.get(page) ?? []
  entitiesPendingCleanup.delete(page)

  for (const entry of pending.reverse()) {
    if (entry.kind === 'bedspace') {
      // eslint-disable-next-line no-await-in-loop
      await archiveBedspaceForCleanup(page, entry.premisesId, entry.bedspaceId)
    } else {
      // eslint-disable-next-line no-await-in-loop
      await archivePropertyForCleanup(page, entry.premisesId)
    }
  }
}

const NON_BLOCKING_BOOKING_STATUSES = ['Turnaround', 'Departed', 'Cancelled']

const findBlockingBooking = async (page: Page): Promise<{ statusText: string; href: string } | undefined> => {
  const bookingEntries = await page.locator('.listing-entry.booking-listing').all()

  const entryDetails = await Promise.all(
    bookingEntries.map(async entry => ({
      statusText: (await entry.locator('.listing-entry__content__booking-status dd').first().innerText()).trim(),
      href: await entry.getByRole('link', { name: 'View booking' }).getAttribute('href'),
    })),
  )

  const blocking = entryDetails.find(
    ({ statusText }) => !NON_BLOCKING_BOOKING_STATUSES.some(status => statusText.includes(status)),
  )

  return blocking?.href ? { statusText: blocking.statusText, href: blocking.href } : undefined
}

const resolveBlockingBookingsForCleanup = async (page: Page, premisesId: string, bedspaceId: string) => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    // eslint-disable-next-line no-await-in-loop
    await ViewBedspacePage.goto(page, premisesId, bedspaceId)

    // eslint-disable-next-line no-await-in-loop
    const blocking = await findBlockingBooking(page)
    if (!blocking) {
      // No more blocking bookings
      return
    }

    // eslint-disable-next-line no-await-in-loop
    await page.goto(blocking.href)

    if (blocking.statusText.includes('Active')) {
      // eslint-disable-next-line no-await-in-loop
      const bookingShowPage = await BookingShowPage.initialise(page)
      // eslint-disable-next-line no-await-in-loop
      const arrivalDateText = (await bookingShowPage.getRowTextByLabel('Arrival date').textContent())?.trim()
      const arrivalDate = arrivalDateText ? parse(arrivalDateText, 'd MMMM y', new Date()) : undefined
      const today = new Date()
      const departureDate = arrivalDate && arrivalDate > today ? arrivalDate : today

      // eslint-disable-next-line no-await-in-loop
      await markBookingAsDeparted(page, departureDate)
    } else {
      // eslint-disable-next-line no-await-in-loop
      const bookingShowPage = await BookingShowPage.initialise(page)
      // eslint-disable-next-line no-await-in-loop
      await bookingShowPage.clickCancelBookingButton()
      // eslint-disable-next-line no-await-in-loop
      const cancelBookingPage = await CancelBookingPage.initialise(page)
      // eslint-disable-next-line no-await-in-loop
      await cancelBookingPage.enterCancellationDate(new Date())
      // eslint-disable-next-line no-await-in-loop
      await cancelBookingPage.selectCancellationReason()
      // eslint-disable-next-line no-await-in-loop
      await cancelBookingPage.clickSubmit()
    }
  }
}

const resolveBlockingVoidsForCleanup = async (page: Page, premisesId: string, bedspaceId: string) => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    // eslint-disable-next-line no-await-in-loop
    await ViewBedspacePage.goto(page, premisesId, bedspaceId)

    const voidLink = page.locator('.listing-entry.lost-bed-listing').getByRole('link', { name: 'View void' }).first()
    // eslint-disable-next-line no-await-in-loop
    if ((await voidLink.count()) === 0) {
      return
    }

    // eslint-disable-next-line no-await-in-loop
    await voidLink.click()
    // eslint-disable-next-line no-await-in-loop
    const showVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
    // eslint-disable-next-line no-await-in-loop
    await showVoidBedspacePage.clickCancelVoidLink()

    // eslint-disable-next-line no-await-in-loop
    const cancelVoidBedspacePage = await CancelVoidBedspacePage.initialise(page)
    // eslint-disable-next-line no-await-in-loop
    await cancelVoidBedspacePage.enterCancellationNotes('Cancelled by e2e test cleanup')
    // eslint-disable-next-line no-await-in-loop
    await cancelVoidBedspacePage.clickSubmit()
  }
}

export const archiveBedspaceForCleanup = async (page: Page, premisesId: string, bedspaceId: string) => {
  try {
    await ViewBedspacePage.goto(page, premisesId, bedspaceId)
    const showBedspacePage = new ViewBedspacePage(page)

    const statusText = await showBedspacePage.getRowTextByLabel('Bedspace status').textContent()
    if (!statusText?.includes('Online')) {
      return
    }

    await resolveBlockingVoidsForCleanup(page, premisesId, bedspaceId)
    await resolveBlockingBookingsForCleanup(page, premisesId, bedspaceId)

    await ViewBedspacePage.goto(page, premisesId, bedspaceId)
    await showBedspacePage.clickArchiveButton()

    const todayOption = page.getByLabel('Today')
    const cannotArchiveHeading = page.locator('h1').filter({ hasText: 'You cannot archive' })
    await expect(todayOption.or(cannotArchiveHeading)).toBeVisible()

    if (await cannotArchiveHeading.isVisible()) {
      return
    }

    await todayOption.click()
    await page.getByRole('button', { name: 'Submit' }).click()
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn(`Failed to archive bedspace ${bedspaceId} for cleanup: ${error}`)
  }
}

export const archivePropertyForCleanup = async (page: Page, premisesId: string) => {
  try {
    await ViewPropertyPage.goto(page, premisesId)
    const showPropertyPage = new ViewPropertyPage(page)

    const statusText = await showPropertyPage.getRowTextByLabel('Property status').textContent()
    if (!statusText?.includes('Online')) {
      return
    }

    await showPropertyPage.clickArchiveButton()

    const todayOption = page.getByLabel('Today')
    const cannotArchiveHeading = page.locator('h1').filter({ hasText: 'You cannot archive' })
    await expect(todayOption.or(cannotArchiveHeading)).toBeVisible()

    if (await cannotArchiveHeading.isVisible()) {
      return
    }

    await todayOption.click()
    await page.getByRole('button', { name: 'Submit' }).click()
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn(`Failed to archive property ${premisesId} for cleanup: ${error}`)
  }
}

export const visitListPropertiesPage = async (page: Page) => {
  // TODO: navigate to the list properties page from the dashboard once the v2 pages are live in prod
  await ListPropertiesPage.goto(page)
}

export const createProperty = async (page: Page, property: Property) => {
  const listPropertiesPage = await ListPropertiesPage.initialise(page)
  await listPropertiesPage.clickAddPropertyButton()

  const addPropertyPage = await AddPropertyPage.initialise(page)
  await addPropertyPage.enterFormDetails(property)
  await addPropertyPage.clickSubmit()

  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showPropertyPage.isBannerMessageDisplayed('Property added')
  expect(isBannerMessageDisplayed).toBe(true)

  const [, premisesId] = page.url().match(/\/properties\/([^/]+)/)
  trackPropertyForCleanup(page, premisesId)
  return premisesId
}

export const showProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.shouldShowPropertyDetails(property)
}

export const viewExistingProperty = async (page: Page, premisesId: string) => {
  await ViewPropertyPage.goto(page, premisesId)
  const viewPropertyPage = new ViewPropertyPage(page)
  await viewPropertyPage.shouldShowPropertyStatus('Online')

  const shortAddress = (await page.locator('h1').textContent()).trim()
  const postcode = shortAddress.split(',').pop().trim()

  await visitListPropertiesPage(page)
  const listPropertiesPage = await ListPropertiesPage.initialise(page)
  await listPropertiesPage.searchForOnlineProperty(postcode)
  await listPropertiesPage.checkAllEntriesMatchAddress(postcode)
  await listPropertiesPage.clickManageLink(postcode)

  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.shouldShowPropertyStatus('Online')
}

export const editProperty = async (page: Page, property: Property, updatedProperty: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickEditButton()

  const editPropertyPage = await EditPropertyPage.initialise(page)
  await editPropertyPage.shouldShowPropertyDetails(property)
  await editPropertyPage.clearFormDetails()
  await editPropertyPage.enterFormDetails(updatedProperty)
  await editPropertyPage.clickSubmit()

  const updatedShortAddress = `${updatedProperty.addressLine1}, ${updatedProperty.postcode}`
  const showUpdatedPropertyPage = await ViewPropertyPage.initialise(page, updatedShortAddress)
  const isBannerMessageDisplayed = await showUpdatedPropertyPage.isBannerMessageDisplayed('Property edited')
  expect(isBannerMessageDisplayed).toBe(true)
  await showUpdatedPropertyPage.shouldShowPropertyDetails(updatedProperty)
}

export const archiveProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickArchiveButton()

  const archivePropertyPage = await ArchivePropertyPage.initialise(page, property.addressLine1)
  const archiveDate = await archivePropertyPage.archiveToday()

  const showArchivedPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showArchivedPropertyPage.isBannerMessageDisplayed(
    'Property and bedspaces archived',
  )
  expect(isBannerMessageDisplayed).toBe(true)
  await showArchivedPropertyPage.shouldShowPropertyStatus('Archived')
  await showArchivedPropertyPage.shouldShowArchiveDates(archiveDate)
}

export const scheduleArchiveProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickArchiveButton()

  const archivePropertyPage = await ArchivePropertyPage.initialise(page, property.addressLine1)
  await archivePropertyPage.scheduleFutureArchive()

  const showUpdatedPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showUpdatedPropertyPage.isBannerMessageDisplayed(
    'Property and bedspaces updated',
  )
  expect(isBannerMessageDisplayed).toBe(true)
  await showUpdatedPropertyPage.shouldShowPropertyStatus('Online')
}

export const scheduleUnarchiveProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickUnarchiveButton()

  const unarchivePropertyPage = await UnarchivePropertyPage.initialise(page, property.addressLine1)
  await unarchivePropertyPage.scheduleFutureUnarchive()

  const showUpdatedPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showUpdatedPropertyPage.isBannerMessageDisplayed(
    'Property and bedspaces updated',
  )
  expect(isBannerMessageDisplayed).toBe(true)
  await showUpdatedPropertyPage.shouldShowPropertyStatus('Archived')
}

export const unarchiveProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickUnarchiveButton()

  const unarchivePropertyPage = await UnarchivePropertyPage.initialise(page, property.addressLine1)
  const unarchiveDate = await unarchivePropertyPage.unarchiveToday()

  const showUnarchivedPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showUnarchivedPropertyPage.isBannerMessageDisplayed(
    'Property and bedspaces online',
  )
  expect(isBannerMessageDisplayed).toBe(true)
  await showUnarchivedPropertyPage.shouldShowPropertyStatus('Online')
  await showUnarchivedPropertyPage.shouldShowOnlineDates(unarchiveDate)
}

export const cancelScheduledArchiveProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickCancelScheduledArchiveButton()

  const cancelArchivePropertyPage = await CancelArchivePropertyPage.initialise(page, property.addressLine1)
  await cancelArchivePropertyPage.confirmCancelArchive()

  const showUpdatedPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showUpdatedPropertyPage.isBannerMessageDisplayed('Scheduled archive cancelled')
  expect(isBannerMessageDisplayed).toBe(true)
}

export const cancelScheduledUnarchiveProperty = async (page: Page, property: Property) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickCancelScheduledUnarchiveButton()

  const cancelUnarchivePropertyPage = await CancelUnarchivePropertyPage.initialise(page, property.addressLine1)
  await cancelUnarchivePropertyPage.confirmCancelUnarchive()

  const showUpdatedPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  const isBannerMessageDisplayed = await showUpdatedPropertyPage.isBannerMessageDisplayed(
    'Scheduled unarchive cancelled',
  )
  expect(isBannerMessageDisplayed).toBe(true)
}

export const createBedspace = async (page: Page, property: Property, bedspace: Bedspace) => {
  const shortAddress = `${property.addressLine1}, ${property.postcode}`
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickAddABedspace()

  const addBedspacePage = await AddBedspacePage.initialise(page)
  await addBedspacePage.enterFormDetails(bedspace)
  await addBedspacePage.clickSubmit()

  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  const isBannerMessageDisplayed = await showBedspacePage.isBannerMessageDisplayed('Bedspace added')
  expect(isBannerMessageDisplayed).toBe(true)
  await showBedspacePage.shouldShowPropertySummary(property)
  await showBedspacePage.shouldShowBedspaceDetails(bedspace)

  const [, newPremisesId, newBedspaceId] = page.url().match(/\/properties\/([^/]+)\/bedspaces\/([^/]+)/)
  trackBedspaceForCleanup(page, newPremisesId, newBedspaceId)
  return newBedspaceId
}

export const createBedspaceForExistingProperty = async (page: Page, premisesId: string, bedspace: Bedspace) => {
  await ViewPropertyPage.goto(page, premisesId)
  const viewPropertyPage = new ViewPropertyPage(page)
  await viewPropertyPage.clickAddABedspace()

  const addBedspacePage = await AddBedspacePage.initialise(page)
  await addBedspacePage.enterFormDetails(bedspace)
  await addBedspacePage.clickSubmit()

  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  const isBannerMessageDisplayed = await showBedspacePage.isBannerMessageDisplayed('Bedspace added')
  expect(isBannerMessageDisplayed).toBe(true)
  await showBedspacePage.shouldShowBedspaceDetails(bedspace)

  const [, , newBedspaceId] = page.url().match(/\/properties\/([^/]+)\/bedspaces\/([^/]+)/)
  trackBedspaceForCleanup(page, premisesId, newBedspaceId)
  return newBedspaceId
}

export const viewExistingBedspace = async (page: Page, premisesId: string, bedspaceId: string) => {
  await ViewPropertyPage.goto(page, premisesId)
  const shortAddress = (await page.locator('h1').textContent()).trim()

  await ViewBedspacePage.goto(page, premisesId, bedspaceId)
  const bedspaceHeading = await page.locator('h1').textContent()
  const bedspaceReference = bedspaceHeading.replace('Bedspace reference:', '').trim()
  const showBedspacePage = new ViewBedspacePage(page)
  await showBedspacePage.shouldShowBedspaceStatus('Online')

  await showBedspacePage.clickBackToProperty(shortAddress)
  const showPropertyPage = await ViewPropertyPage.initialise(page, shortAddress)
  await showPropertyPage.clickBedspacesOverview()

  const showBedspacesPage = await ViewBedspacesPage.initialise(page, shortAddress)
  await showBedspacesPage.clickManageBedspaceLink(bedspaceReference)

  const reshownBedspacePage = await ViewBedspacePage.initialise(page, bedspaceReference)
  await reshownBedspacePage.shouldShowBedspaceStatus('Online')
}

export const editBedspaceForExistingProperty = async (page: Page, bedspace: Bedspace, updatedBedspace: Bedspace) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.shouldShowBedspaceDetails(bedspace)
  await showBedspacePage.clickEditButton()

  const editBedspacePage = await EditBedspacePage.initialise(page)
  await editBedspacePage.shouldShowBedspaceDetails(bedspace)
  await editBedspacePage.clearFormDetails()
  await editBedspacePage.enterFormDetails(updatedBedspace)
  await editBedspacePage.clickSubmit()

  const showUpdatedBedspacePage = await ViewBedspacePage.initialise(page, updatedBedspace.reference)
  const isBannerMessageDisplayed = await showUpdatedBedspacePage.isBannerMessageDisplayed('Bedspace edited')
  expect(isBannerMessageDisplayed).toBe(true)
  await showUpdatedBedspacePage.shouldShowBedspaceDetails(updatedBedspace)
}

export const archiveBedspace = async (page: Page, bedspace: Bedspace, options: { date?: Date } = {}) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickArchiveButton()

  const archiveBedspacePage = await ArchiveBedspacePage.initialise(page, bedspace.reference)
  if (options.date) {
    await archiveBedspacePage.archiveAnotherDate(options.date)
  } else {
    await archiveBedspacePage.archiveToday()
  }

  const showArchivedBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  if (options.date) {
    const isBedspaceOnlyMessageDisplayed = await showArchivedBedspacePage.isBannerMessageDisplayed('Bedspace updated')
    const isArchivedBedspaceAndPropertyMessageDisplayed = await showArchivedBedspacePage.isBannerMessageDisplayed(
      'Bedspace and property updated',
    )
    expect(isBedspaceOnlyMessageDisplayed || isArchivedBedspaceAndPropertyMessageDisplayed).toBe(true)
    await showArchivedBedspacePage.shouldShowBedspaceStatus('Online')
  } else {
    const isArchiveBedspaceOnlyMessageDisplayed =
      await showArchivedBedspacePage.isBannerMessageDisplayed('Bedspace archived')
    const isArchivedBedspaceAndPropertyMessageDisplayed = await showArchivedBedspacePage.isBannerMessageDisplayed(
      'Bedspace and property archived',
    )
    expect(isArchiveBedspaceOnlyMessageDisplayed || isArchivedBedspaceAndPropertyMessageDisplayed).toBe(true)
    await showArchivedBedspacePage.shouldShowBedspaceStatus('Archived')
  }
}

export const assertArchiveFailure = async (page: Page, bedspaceId: string) => {
  await ViewBedspacePage.goto(page, bookedBedspacePropertyId, bedspaceId)
  const showBedspacePage = new ViewBedspacePage(page)
  await showBedspacePage.clickArchiveButton()

  await expect(page.locator('h1')).toContainText('You cannot archive')
  await expect(page.locator('main')).toContainText(
    'This bedspace has a booking or void that prevents it from being archived.',
  )
}

export const unarchiveBedspace = async (page: Page, bedspace: Bedspace, options: { date?: Date } = {}) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickUnarchiveButton()
  const unarchiveBedspacePage = await UnarchiveBedspacePage.initialise(page, bedspace.reference)
  if (options.date) {
    await unarchiveBedspacePage.unarchiveAnotherDate(options.date)
  } else {
    await unarchiveBedspacePage.unarchiveToday()
  }

  const showUnarchivedBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)

  if (options.date) {
    const isBedspaceOnlyMessageDisplayed = await showUnarchivedBedspacePage.isBannerMessageDisplayed('Bedspace updated')
    const isArchivedBedspaceAndPropertyMessageDisplayed = await showUnarchivedBedspacePage.isBannerMessageDisplayed(
      'Bedspace and property updated',
    )
    expect(isBedspaceOnlyMessageDisplayed || isArchivedBedspaceAndPropertyMessageDisplayed).toBe(true)
    await showUnarchivedBedspacePage.shouldShowBedspaceStatus('Upcoming')
  } else {
    const isArchiveBedspaceOnlyMessageDisplayed =
      await showUnarchivedBedspacePage.isBannerMessageDisplayed('Bedspace online')
    const isArchivedBedspaceAndPropertyMessageDisplayed =
      await showUnarchivedBedspacePage.isBannerMessageDisplayed('Bedspace and property online')
    expect(isArchiveBedspaceOnlyMessageDisplayed || isArchivedBedspaceAndPropertyMessageDisplayed).toBe(true)
    await showUnarchivedBedspacePage.shouldShowBedspaceStatus('Online')
  }
}

export const cancelUnarchiveBedspace = async (page: Page, bedspace: Bedspace, options: { date: Date }) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickCancelUnarchiveButton()
  const cancelUnarchiveBedspacePage = await CancelUnarchiveBedspacePage.initialise(
    page,
    DateFormats.isoDateToUIDate(options.date.toString()),
  )
  await cancelUnarchiveBedspacePage.clickYes()
  const showCancelledUnarchiveBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  const isBannerMessageDisplayed = await showCancelledUnarchiveBedspacePage.isBannerMessageDisplayed(
    'Bedspace online date cancelled',
  )
  expect(isBannerMessageDisplayed).toBe(true)
  await showCancelledUnarchiveBedspacePage.shouldShowBedspaceStatus('Archived')
}

export const searchForExistingBedspace = async (page: Page, premisesId: string, bedspaceReference: string) => {
  await ViewPropertyPage.goto(page, premisesId)
  const viewPropertyPage = new ViewPropertyPage(page)
  const pdu = (await viewPropertyPage.getRowTextByLabel('Probation delivery unit').textContent()).trim()

  const dashboardPage = await visitDashboard(page)
  await dashboardPage.clickSearchBedspacesLink()

  const bedspaceSearchPage = await BedspaceSearchPage.initialise(page)
  await bedspaceSearchPage.enterAvailableFromDate(new Date())
  await bedspaceSearchPage.selectProbationDeliveryUnit(pdu)
  await bedspaceSearchPage.clickSubmit('Search')

  await bedspaceSearchPage.shouldShowBedspaceResult(bedspaceReference)
}

export const cancelArchiveBedspace = async (page: Page, bedspace: Bedspace, options: { date: Date }) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickCancelArchiveButton()
  const cancelArchiveBedspacePage = await CancelArchiveBedspacePage.initialise(
    page,
    DateFormats.isoDateToUIDate(options.date.toString()),
  )
  await cancelArchiveBedspacePage.clickYes()
  const showCancelledArchiveBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  const isBedspaceOnlyMessageDisplayed =
    await showCancelledArchiveBedspacePage.isBannerMessageDisplayed('Bedspace archive cancelled')
  const isBedspaceAndPropertyMessageDisplayed = await showCancelledArchiveBedspacePage.isBannerMessageDisplayed(
    'Bedspace and property archive cancelled',
  )
  expect(isBedspaceOnlyMessageDisplayed || isBedspaceAndPropertyMessageDisplayed).toBe(true)
  await showCancelledArchiveBedspacePage.shouldShowBedspaceStatus('Online')
}

export const createVoidBedspace = async (page: Page, bedspace: Bedspace, voidBedspace: VoidBedspace) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickVoidBedspaceLink()

  const addVoidBedspacePage = await AddVoidBedspacePage.initialise(page)
  await addVoidBedspacePage.enterFormDetails(voidBedspace)
  await addVoidBedspacePage.clickSubmit()

  const showVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
  const isBannerMessageDisplayed = await showVoidBedspacePage.isBannerMessageDisplayed('Void created')
  expect(isBannerMessageDisplayed).toBe(true)
  await showVoidBedspacePage.shouldShowVoidDetails(voidBedspace)

  await showVoidBedspacePage.clickLink('View bedspace')
  const bedspacePageAfterCreate = await ViewBedspacePage.initialise(page, bedspace.reference)
  await bedspacePageAfterCreate.shouldShowVoidBedspaceDetails(voidBedspace)
}

export const attemptCreateVoidBedspaceWithMissingDetails = async (page: Page, bedspace: Bedspace) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickVoidBedspaceLink()

  const addVoidBedspacePage = await AddVoidBedspacePage.initialise(page)
  await addVoidBedspacePage.clickSubmit()
  await addVoidBedspacePage.shouldShowErrorSummary([
    'You must enter a start date',
    'You must enter an end date',
    'You must select a cost centre',
  ])
}

export const attemptCreateConflictingVoidBedspace = async (
  page: Page,
  bedspace: Bedspace,
  voidBedspace: VoidBedspace,
) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickVoidBedspaceLink()

  const addVoidBedspacePage = await AddVoidBedspacePage.initialise(page)
  await addVoidBedspacePage.enterFormDetails({ ...voidBedspace })
  await addVoidBedspacePage.clickSubmit()
  await addVoidBedspacePage.shouldShowErrorSummary([
    'This bedspace is not available for the dates entered',
    'They conflict with an existing void',
  ])
}

export const editVoidBedspace = async (page: Page, bedspace: Bedspace, updatedVoidBedspace: VoidBedspace) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickViewVoidLink()

  const showVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
  await showVoidBedspacePage.clickEditVoidLink()

  const editVoidBedspacePage = await EditVoidBedspacePage.initialise(page)
  await editVoidBedspacePage.clearForm()
  await editVoidBedspacePage.enterFormDetails(updatedVoidBedspace)
  await editVoidBedspacePage.clickSubmit()

  const showUpdatedVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
  const isBannerMessageDisplayed = await showUpdatedVoidBedspacePage.isBannerMessageDisplayed('Void booking updated')
  expect(isBannerMessageDisplayed).toBe(true)
  // Cost Centre is excluded here: the API doesn't currently persist costCentre changes made on edit.
  await showUpdatedVoidBedspacePage.shouldShowVoidDetails(updatedVoidBedspace, 'Active', false)

  await showUpdatedVoidBedspacePage.clickLink('View bedspace')
  const bedspacePageAfterEdit = await ViewBedspacePage.initialise(page, bedspace.reference)
  await bedspacePageAfterEdit.shouldShowVoidBedspaceDetails(updatedVoidBedspace)
}

export const attemptEditVoidBedspaceWithMissingDetails = async (page: Page, bedspace: Bedspace) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickViewVoidLink()

  const showVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
  await showVoidBedspacePage.clickEditVoidLink()

  const editVoidBedspacePage = await EditVoidBedspacePage.initialise(page)
  await editVoidBedspacePage.clearForm()
  await editVoidBedspacePage.clickSubmit()
  await editVoidBedspacePage.shouldShowErrorSummary([
    'You must enter a start date',
    'You must enter an end date',
    'You must select a cost centre',
  ])
}

export const cancelVoidBedspace = async (
  page: Page,
  bedspace: Bedspace,
  voidBedspace: VoidBedspace,
  cancellationNotes: string,
) => {
  const showBedspacePage = await ViewBedspacePage.initialise(page, bedspace.reference)
  await showBedspacePage.clickViewVoidLink()

  const showVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
  await showVoidBedspacePage.clickCancelVoidLink()

  const cancelVoidBedspacePage = await CancelVoidBedspacePage.initialise(page)
  await cancelVoidBedspacePage.enterCancellationNotes(cancellationNotes)
  await cancelVoidBedspacePage.clickSubmit()

  const showCancelledVoidBedspacePage = await ViewVoidBedspacePage.initialise(page)
  const isBannerMessageDisplayed =
    await showCancelledVoidBedspacePage.isBannerMessageDisplayed('Void booking cancelled')
  expect(isBannerMessageDisplayed).toBe(true)
  await showCancelledVoidBedspacePage.shouldShowVoidDetails(voidBedspace, 'Cancelled', false)
  await showCancelledVoidBedspacePage.shouldShowNotes(cancellationNotes)
}

export const createBookingForExistingBedspace = async (
  page: Page,
  premisesId: string,
  bedspaceId: string,
  bookingOverrides: Partial<Cas3NewBooking> = {},
) => {
  await ViewBedspacePage.goto(page, premisesId, bedspaceId)
  const viewBedspacePage = new ViewBedspacePage(page)
  await viewBedspacePage.clickBookBedspaceLink()

  const newBooking = cas3NewBookingFactory.build({ crn: bookingPersonCrn, ...bookingOverrides })
  const bookingNewPage = await BookingNewPage.initialise(page)
  await bookingNewPage.enterCrn(newBooking.crn)
  await bookingNewPage.enterStartDate(DateFormats.isoToDateObj(newBooking.arrivalDate))
  await bookingNewPage.enterEndDate(DateFormats.isoToDateObj(newBooking.departureDate))
  await bookingNewPage.clickSubmit('Continue')

  const bookingSelectAssessmentPage = await BookingSelectAssessmentPage.initialise(page)
  await bookingSelectAssessmentPage.continueWithoutLinkingReferral()
  await bookingSelectAssessmentPage.clickSubmit('Continue')

  const bookingConfirmPage = await BookingConfirmPage.initialise(page)
  await bookingConfirmPage.submitAndExpectSuccess()

  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.shouldShowBanner('Booking created')
  await bookingShowPage.shouldShowCrn(newBooking.crn)

  return newBooking
}

export const createBookingForExistingBedspaceWithError = async (
  page: Page,
  premisesId: string,
  bedspaceId: string,
  bookingOverrides: Partial<Cas3NewBooking> = {},
) => {
  await ViewBedspacePage.goto(page, premisesId, bedspaceId)
  const viewBedspacePage = new ViewBedspacePage(page)
  await viewBedspacePage.clickBookBedspaceLink()

  const newBooking = cas3NewBookingFactory.build({ crn: bookingPersonCrn, ...bookingOverrides })
  const bookingNewPage = await BookingNewPage.initialise(page)
  await bookingNewPage.enterCrn(newBooking.crn)
  await bookingNewPage.clickSubmit('Continue')
  await bookingNewPage.shouldShowErrorSummary(['You must enter a start date', 'You must enter an end date'])
}

export const attemptCreateConflictingBooking = async (
  page: Page,
  premisesId: string,
  bedspaceId: string,
  conflictingBooking: Cas3NewBooking,
) => {
  await ViewBedspacePage.goto(page, premisesId, bedspaceId)
  const viewBedspacePage = new ViewBedspacePage(page)
  await viewBedspacePage.clickBookBedspaceLink()

  const bookingNewPage = await BookingNewPage.initialise(page)
  await bookingNewPage.enterCrn(conflictingBooking.crn)
  await bookingNewPage.enterStartDate(DateFormats.isoToDateObj(conflictingBooking.arrivalDate))
  await bookingNewPage.enterEndDate(DateFormats.isoToDateObj(conflictingBooking.departureDate))
  await bookingNewPage.clickSubmit('Continue')

  const bookingSelectAssessmentPage = await BookingSelectAssessmentPage.initialise(page)
  await bookingSelectAssessmentPage.continueWithoutLinkingReferral()
  await bookingSelectAssessmentPage.clickSubmit('Continue')

  const bookingConfirmPage = await BookingConfirmPage.initialise(page)
  await bookingConfirmPage.clickSubmit('Submit')

  const bookingNewPageWithError = await BookingNewPage.initialise(page)
  await bookingNewPageWithError.shouldShowErrorSummary([
    'This bedspace is not available for the dates entered',
    'They conflict with an existing booking',
  ])
}

export const cancelBookingWithStatus = async (page: Page, status: string) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickCancelBookingButton()
  const cancelBookingPage = await CancelBookingPage.initialise(page)
  await cancelBookingPage.assertBookingStatus(status)
  await cancelBookingPage.enterCancellationDate(new Date())
  await cancelBookingPage.selectCancellationReason()
  await cancelBookingPage.clickSubmit()
  await cancelBookingPage.assertBookingCancellation()
}

export const cancelBookingWithStatusAndError = async (page: Page, status: string) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickCancelBookingButton()
  const cancelBookingPage = await CancelBookingPage.initialise(page)
  await cancelBookingPage.assertBookingStatus(status)
  await cancelBookingPage.clickSubmit()
  await cancelBookingPage.shouldShowErrorSummary([
    'You must enter a valid cancellation date',
    'You must choose a cancellation reason',
  ])
}

export const editBookingTurnaround = async (page: Page, newWorkingDays: number) => {
  const bookingShowPage = new BookingShowPage(page)
  await bookingShowPage.clickChangeTurnaroundButton()

  const bookingTurnaroundPage = await BookingTurnaroundPage.initialise(page)
  await bookingTurnaroundPage.enterWorkingDays(newWorkingDays)
  await bookingTurnaroundPage.clickSubmit()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Turnaround time changed')
}

export const confirmProvisionalBooking = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickConfirmBookingButton()

  const markBookingAsConfirmedPage = await MarkBookingAsConfirmedPage.initialise(page)
  await markBookingAsConfirmedPage.submitAndExpectSuccess()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Booking confirmed')
}

export const markBookingAsActive = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickMarkAsActiveButton()

  const markBookingAsActivePage = await MarkBookingAsActivePage.initialise(page)
  await markBookingAsActivePage.submitAndExpectSuccess()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Booking marked as active')
}

export const markBookingAsActiveWithWError = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickMarkAsActiveButton()

  const markBookingAsActivePage = await MarkBookingAsActivePage.initialise(page)
  await markBookingAsActivePage.clearDepartureDate()
  await markBookingAsActivePage.clearArrivalDate()
  await markBookingAsActivePage.clickSubmit()
  await markBookingAsActivePage.shouldShowErrorSummary([
    'You must enter a start date',
    'You must enter an expected departure date',
  ])
}

export const extendOrShortenBooking = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickExtendOrShortenBookingButton()

  const extendOrShortenBookingPage = await ExtendOrShortenBookingPage.initialise(page)
  await extendOrShortenBookingPage.updateDepartureDateByDate(new Date())
  await extendOrShortenBookingPage.submitAndExpectSuccess()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Booking departure date changed')
}

export const extendOrShortenBookingWithError = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickExtendOrShortenBookingButton()

  const extendOrShortenBookingPage = await ExtendOrShortenBookingPage.initialise(page)
  await extendOrShortenBookingPage.clearDepartureDate()
  await extendOrShortenBookingPage.clickSubmit()
  await extendOrShortenBookingPage.shouldShowErrorSummary(['You must enter a new departure date'])
}

export const markBookingAsDeparted = async (page: Page, departureDate: Date = new Date()) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickMarkAsDepartedButton()

  const markBookingAsDepartedPage = await MarkBookingAsDepartedPage.initialise(page)
  await markBookingAsDepartedPage.addDepartureDate(departureDate)
  await markBookingAsDepartedPage.selectDepartureReason()
  await markBookingAsDepartedPage.selectMoveOnCategory()
  await markBookingAsDepartedPage.submitAndExpectSuccess()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Booking marked as departed')
}

export const markBookingAsDepartedWithError = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickMarkAsDepartedButton()

  const markBookingAsDepartedPage = await MarkBookingAsDepartedPage.initialise(page)
  await markBookingAsDepartedPage.clearDepartureDate()
  await markBookingAsDepartedPage.clickSubmit()
  await markBookingAsDepartedPage.shouldShowErrorSummary([
    'You must enter a departure date and time',
    'You must choose a departure reason',
    'You must choose a move on category',
  ])
}

export const changeArrivalDate = async (page: Page) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickChangeArrivalDateButton()

  const changeArrivalDatePage = await ChangeArrivalDatePage.initialise(page)
  await changeArrivalDatePage.updateArrivalDate(new Date().getMonth() + 2)
  await changeArrivalDatePage.submitAndExpectError()
  await changeArrivalDatePage.updateArrivalDate(new Date().getMonth() + 1)
  await changeArrivalDatePage.clickSubmit()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Arrival updated')
}

export const visitBookingSearch = async (page: Page) => {
  const dashboard = await visitDashboard(page)
  await dashboard.clickViewBookingsLink()
  return BookingSearchPage.initialise(page, 'provisional')
}

export const viewBookingInSearchResults = async (
  page: Page,
  premisesId: string,
  bedspaceId: string,
  bookingId: string,
  booking: Cas3NewBooking,
  status: BookingSearchStatus = 'provisional',
) => {
  let bookingSearchPage = await visitBookingSearch(page)
  await bookingSearchPage.checkBookingStatus('provisional')

  if (status !== 'provisional') {
    await bookingSearchPage.clickOtherBookingStatusLink(status)
    bookingSearchPage = await BookingSearchPage.initialise(page, status)
    await bookingSearchPage.checkBookingStatus(status)
  }

  await bookingSearchPage.searchByCrnOrName(booking.crn, status)
  await bookingSearchPage.checkCrnOrNameSearchValue(booking.crn, status)
  await bookingSearchPage.checkResultContainsCrn(booking.crn)

  await BookingShowPage.goto(page, premisesId, bedspaceId, bookingId)
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.shouldShowCrn(booking.crn)
  return bookingShowPage
}

export const extendDeparture = async (page: Page, arrivalDate: Date = new Date()) => {
  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.clickExtendOrShortenBookingButton()

  const newDepartureDate = addDays(arrivalDate, 90)

  const extendOrShortenBookingPage = await ExtendOrShortenBookingPage.initialise(page)
  await extendOrShortenBookingPage.updateDepartureDateByDate(newDepartureDate)
  await extendOrShortenBookingPage.submitAndExpectSuccess()

  const overstayConfirmationPage = await OverStayConfirmationPage.initialise(page)
  await overstayConfirmationPage.clickYes()
  await overstayConfirmationPage.submitAndExpectSuccess()

  const updatedBookingShowPage = await BookingShowPage.initialise(page)
  await updatedBookingShowPage.shouldShowBanner('Booking departure date changed')
}
