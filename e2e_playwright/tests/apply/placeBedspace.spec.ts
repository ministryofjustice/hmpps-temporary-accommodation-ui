import { test } from '../../test'
import { signIn } from '../../steps/signIn'
import { bedspaceId, propertyId } from '../../utils/manage'
import {
  markAssessmentReadyToPlace,
  placeAssessment,
  rejectAssessmentWithReasonOther,
  returnToDashboard,
  shouldShowAssessmentRejected,
  shouldShowRejectionReasonInNotes,
  viewActiveBedspaceForPlacement,
  viewAssessment,
  viewListOfAssessments,
  viewListOfReadyToPlaceAssessments,
  viewReadyToPlaceAssessment,
} from '../../steps/assess'


test.describe.serial('Place or reject a referral', () => {
  test('Booking a bedspace from an assessment', async ({ page, assessor }) => {
    await signIn(page, assessor)
    const bedspace = await viewActiveBedspaceForPlacement(page, propertyId, bedspaceId)
    await returnToDashboard(page)
    await viewListOfAssessments(page)
    const assessmentId = await viewAssessment(page)
    await markAssessmentReadyToPlace(page)
    await placeAssessment(page, assessmentId, bedspace)
  })

  test('Rejecting an assessment', async ({ page, assessor }) => {
    await signIn(page, assessor)
    await viewListOfReadyToPlaceAssessments(page)
    await viewReadyToPlaceAssessment(page)
    await rejectAssessmentWithReasonOther(page)
    await shouldShowAssessmentRejected(page)
    await shouldShowRejectionReasonInNotes(page)
  })
})
