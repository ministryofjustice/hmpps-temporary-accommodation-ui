import applicationDataJson from '../../../cypress_shared/fixtures/applicationData.json'
import { applicationFactory } from '../../testutils/factories'
import { getApplicationSubmissionData, getApplicationUpdateData } from './getApplicationData'

describe('getApplicationUpdateData', () => {
  it('extracts data for updating an application', () => {
    const application = applicationFactory.withData().build()

    expect(getApplicationUpdateData(application)).toEqual({
      data: application.data,
    })
  })
})

describe('getApplicationSubmissionData', () => {
  it('extracts data for submitting an application', () => {
    const application = applicationFactory.build({ data: applicationDataJson })

    expect(getApplicationSubmissionData(application)).toEqual({
      translatedDocument: application.document,
      arrivalDate: applicationDataJson.eligibility['accommodation-required-from-date'].accommodationRequiredFromDate,
      summaryData: {
        isAbleToShare: true,
        releaseType: 'Approved Premises',
        riskToSelfConcerns: true,
        safetyPlanShared: true,
      },
      isDutyToReferSubmitted: true,
      dutyToReferSubmissionDate: '2022-04-12',
      dutyToReferLocalAuthorityAreaName: 'Barking and Dagenham',
      dutyToReferOutcome: applicationDataJson['accommodation-referral-details']['dtr-details'].dutyToReferOutcome,
      needsAccessibleProperty: true,
      isApplicationEligible: true,
      eligibilityReason: applicationDataJson.eligibility['eligibility-reason'].reason,
      personReleaseDate: '2123-09-02',
      isHistoryOfSexualOffence: false,
      isRegisteredSexOffender: undefined,
      isConcerningSexualBehaviour: true,
      hasHistoryOfArson: false,
      isConcerningArsonBehaviour: true,
      prisonReleaseTypes: ['CRD', 'Fixed-term recall'],
      probationDeliveryUnitId: applicationDataJson['contact-details']['probation-practitioner'].pdu.id,
    })
  })

  it('includes out of region ids when the application is out of region', () => {
    const application = applicationFactory.build({
      data: {
        ...applicationDataJson,
        'placement-location': {
          ...applicationDataJson['placement-location'],
          'alternative-region': { alternativeRegion: 'no' },
          'different-region': { regionId: 'region123', regionName: 'London' },
          'placement-pdu': { pduId: 'pdu123', pduName: 'Camden' },
        },
      },
    })

    const result = getApplicationSubmissionData(application)

    expect(result.outOfRegionProbationRegionId).toBe('region123')
    expect(result.outOfRegionPduId).toBe('pdu123')
  })

  it('includes the eligibility override when the application has a referrer', () => {
    const application = {
      ...applicationFactory.build({
        data: {
          ...applicationDataJson,
          'eligibility-exception': {
            'eligibility-reason': {
              exceptionReason: 'other',
              otherDetail: 'Supporting details',
              managerName: 'Manager name',
            },
          },
        },
      }),
      referredBy: 'FAMA',
    }

    expect(getApplicationSubmissionData(application).eligibilityOverride).toEqual({
      reason: 'other',
      supportingInformation: 'Supporting details',
      approvingManagerName: 'Manager name',
    })
  })
})
