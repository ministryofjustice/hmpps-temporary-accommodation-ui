import { Page, expect } from '@playwright/test'
import { AssessmentListPage } from '../pages/assess/assessmentListPage'
import { AssessmentSummaryPage } from '../pages/assess/assessmentSummaryPage'
import { AssessmentConfirmPage } from '../pages/assess/assessmentConfirmPage'
import { AssessmentRejectionConfirmPage } from '../pages/assess/assessmentRejectionConfirmPage'
import { ViewPropertyPage } from '../pages/manage/viewPropertyPage'
import { ViewBedspacePage } from '../pages/manage/viewBedspacePage'
import { BedspaceSearchPage } from '../pages/manage/bedspaceSearchPage'
import { BookingNewPage } from '../pages/manage/bookingNewPage'
import { BookingSelectAssessmentPage } from '../pages/manage/bookingSelectAssessmentPage'
import { BookingConfirmPage } from '../pages/manage/bookingConfirmPage'
import { BookingShowPage } from '../pages/manage/bookingShowPage'
import { visitDashboard } from './signIn'
import { personCrn, personName } from '../utils/assess'

export interface PlacementBedspace {
  reference: string
  pdu: string
}

export const viewActiveBedspaceForPlacement = async (
  page: Page,
  premisesId: string,
  bedspaceId: string,
): Promise<PlacementBedspace> => {
  await ViewPropertyPage.goto(page, premisesId)
  const viewPropertyPage = new ViewPropertyPage(page)
  const pdu = (await viewPropertyPage.getRowTextByLabel('Probation delivery unit').textContent()).trim()

  await ViewBedspacePage.goto(page, premisesId, bedspaceId)
  const heading = await page.locator('h1').textContent()
  const reference = heading.replace('Bedspace reference:', '').trim()

  return { reference, pdu }
}

export const returnToDashboard = async (page: Page) => {
  await visitDashboard(page)
}

export const viewListOfAssessments = async (page: Page) => {
  const dashboardPage = await visitDashboard(page)
  await dashboardPage.clickReviewAndAssessReferral()
  await AssessmentListPage.initialise(page, 'unallocated')
}

export const viewAssessment = async (page: Page): Promise<string> => {
  const unallocatedListPage = await AssessmentListPage.initialise(page, 'unallocated')
  await unallocatedListPage.searchByCrnOrName(personCrn)

  if (await unallocatedListPage.hasResults()) {
    await unallocatedListPage.clickFirstResult()
  } else {
    await AssessmentListPage.goto(page, 'ready_to_place')
    const readyToPlaceListPage = await AssessmentListPage.initialise(page, 'ready_to_place')
    await readyToPlaceListPage.searchByCrnOrName(personCrn)
    await readyToPlaceListPage.clickFirstResult()

    const readyToPlaceSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
    await readyToPlaceSummaryPage.clickAction('In review')
    await AssessmentConfirmPage.initialise(page, 'Mark this referral as in review')
    await new AssessmentConfirmPage(page).clickSubmit('Confirm')

    const inReviewSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
    await inReviewSummaryPage.clickAction('Unallocated')
    await AssessmentConfirmPage.initialise(page, 'Unallocate this referral')
    await new AssessmentConfirmPage(page).clickSubmit('Confirm')
  }

  const assessmentSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await assessmentSummaryPage.shouldShowStatus('Unallocated')
  return assessmentSummaryPage.getAssessmentId()
}

export const markAssessmentReadyToPlace = async (page: Page) => {
  const unallocatedSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await unallocatedSummaryPage.clickAction('In review')
  await AssessmentConfirmPage.initialise(page, 'Mark this referral as in review')
  await new AssessmentConfirmPage(page).clickSubmit('Confirm')

  const inReviewSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await inReviewSummaryPage.shouldShowStatus('In review')
  await inReviewSummaryPage.clickAction('Ready to place')
  await AssessmentConfirmPage.initialise(page, 'Confirm this referral is ready to place')
  await new AssessmentConfirmPage(page).clickSubmit('Confirm')

  const readyToPlaceSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await readyToPlaceSummaryPage.shouldShowStatus('Ready to place')
}

export const placeAssessment = async (page: Page, assessmentId: string, bedspace: PlacementBedspace) => {
  const assessmentSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await assessmentSummaryPage.clickAction('Place referral')

  const bedspaceSearchPage = await BedspaceSearchPage.initialise(page)
  await bedspaceSearchPage.enterAvailableFromDate(new Date())
  await bedspaceSearchPage.selectProbationDeliveryUnit(bedspace.pdu)
  await bedspaceSearchPage.clickSubmit('Search')

  const bookedBedspaceReference = await bedspaceSearchPage.getFirstResultReference()
  await bedspaceSearchPage.clickFirstResult()

  const viewBedspacePage = await ViewBedspacePage.initialise(page, bookedBedspaceReference)
  await viewBedspacePage.clickBookBedspaceLink()

  const bookingNewPage = await BookingNewPage.initialise(page)
  const crn = await bookingNewPage.getCrn()
  expect(crn).toBe(personCrn)

  const { day, month, year } = await bookingNewPage.getStartDate()
  const arrivalDate = new Date(Number(year), Number(month) - 1, Number(day))
  const departureDate = new Date(arrivalDate)
  departureDate.setDate(departureDate.getDate() + 70)
  await bookingNewPage.enterEndDate(departureDate)
  await bookingNewPage.clickSubmit('Continue')

  const selectAssessmentPage = await BookingSelectAssessmentPage.initialise(page)
  await selectAssessmentPage.selectAssessment(assessmentId)
  await selectAssessmentPage.clickSubmit('Continue')

  const bookingConfirmPage = await BookingConfirmPage.initialise(page)
  await bookingConfirmPage.clickSubmit('Submit')

  const bookingShowPage = await BookingShowPage.initialise(page)
  await bookingShowPage.shouldShowCrn(personCrn)
}

export const viewListOfReadyToPlaceAssessments = async (page: Page) => {
  await AssessmentListPage.goto(page, 'ready_to_place')
  await AssessmentListPage.initialise(page, 'ready_to_place')
}

export const viewReadyToPlaceAssessment = async (page: Page): Promise<string> => {
  const readyToPlaceListPage = await AssessmentListPage.initialise(page, 'ready_to_place')
  await readyToPlaceListPage.searchByCrnOrName(personCrn)
  await readyToPlaceListPage.clickFirstResult()

  const assessmentSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await assessmentSummaryPage.shouldShowStatus('Ready to place')
  return assessmentSummaryPage.getAssessmentId()
}

export const rejectAssessmentWithReasonOther = async (page: Page) => {
  const assessmentSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await assessmentSummaryPage.clickAction('Reject')

  const rejectionConfirmPage = await AssessmentRejectionConfirmPage.initialise(page, personName)
  await rejectionConfirmPage.completeForm()
  await rejectionConfirmPage.clickSubmit('Save and continue')
}

export const shouldShowAssessmentRejected = async (page: Page) => {
  const assessmentSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await assessmentSummaryPage.shouldShowStatus('Rejected')
  await assessmentSummaryPage.shouldShowBanner('This referral has been rejected')
}

export const shouldShowRejectionReasonInNotes = async (page: Page) => {
  const assessmentSummaryPage = await AssessmentSummaryPage.initialise(page, personName)
  await assessmentSummaryPage.shouldShowNote('Referral marked as rejected', [
    'Rejection reason: Details about the rejection reason',
    'Withdrawal requested by the probation practitioner: Yes',
  ])
}
